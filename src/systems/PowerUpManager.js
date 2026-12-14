import Phaser from "phaser";

import PowerUp from "../objects/PowerUp.js";

import SoundEffects from "../audio/SoundEffects.js";

import { GAME_CONSTANTS } from "../config/gameConstants.js";

import { GAME_MODES, GAME_MODE_CONFIG } from "../config/gameModes.js";

const SETTINGS = GAME_CONSTANTS.POWER_UPS;

const TYPES = SETTINGS.TYPES;

export default class PowerUpManager {
  constructor(scene) {
    this.scene = scene;

    this.group = scene.physics.add.group();

    this.activeEffects = new Map();

    this.scoreMultiplier = 1;

    this.overlap = scene.physics.add.overlap(
      scene.paddle,
      this.group,
      this.handleCollection,
      undefined,
      this,
    );
  }

  // ==========================================
  // GAME MODE CONFIGURATION
  // ==========================================

  getModeConfig() {
    const mode = this.scene.mode ?? GAME_MODES.CLASSIC;

    return GAME_MODE_CONFIG[mode] ?? GAME_MODE_CONFIG[GAME_MODES.CLASSIC];
  }

  arePowerUpsEnabled() {
    return this.getModeConfig().powerUpsEnabled !== false;
  }

  isPowerUpAllowed(type) {
    if (!TYPES[type]) {
      return false;
    }

    if (!this.arePowerUpsEnabled()) {
      return false;
    }

    const config = this.getModeConfig();

    if (type === "EXTRA_LIFE") {
      // Extra lives are unnecessary when
      // the game mode has unlimited lives.

      if (config.unlimitedLives) {
        return false;
      }

      // Survival and other single-life modes
      // must not allow additional lives.

      if (config.maxLives <= 1) {
        return false;
      }
    }

    return true;
  }

  getAvailablePowerUps() {
    return Object.entries(TYPES).filter(
      ([type, config]) => this.isPowerUpAllowed(type) && config.weight > 0,
    );
  }

  // ==========================================
  // RANDOM POWER-UP
  // ==========================================

  getRandomType() {
    const entries = this.getAvailablePowerUps();

    if (entries.length === 0) {
      return null;
    }

    const totalWeight = entries.reduce(
      (total, [, config]) => total + config.weight,
      0,
    );

    if (totalWeight <= 0) {
      return null;
    }

    let random = Math.random() * totalWeight;

    for (const [type, config] of entries) {
      random -= config.weight;

      if (random < 0) {
        return type;
      }
    }

    return entries[0][0];
  }

  // ==========================================
  // SPAWN
  // ==========================================

  trySpawn(x, y, guaranteed = false) {
    if (!this.scene.gameState.isPlaying()) {
      return;
    }

    if (!this.arePowerUpsEnabled()) {
      return;
    }

    if (!guaranteed && Math.random() >= SETTINGS.DROP_CHANCE) {
      return;
    }

    const type = this.getRandomType();

    if (!type) {
      return;
    }

    return this.spawn(x, y, type);
  }

  spawn(x, y, type) {
    if (!this.isPowerUpAllowed(type)) {
      return;
    }

    const powerUp = new PowerUp(this.scene, x, y, type);

    this.group.add(powerUp);

    powerUp.body.setAllowGravity(false);

    powerUp.body.setVelocityY(SETTINGS.FALL_SPEED);

    SoundEffects.powerUpDrop();

    return powerUp;
  }

  // ==========================================
  // COLLECTION
  // ==========================================

  handleCollection(paddle, powerUp) {
    if (!this.scene.gameState.isPlaying()) {
      return;
    }

    if (!powerUp.active) {
      return;
    }

    const type = powerUp.type;

    const x = powerUp.x;
    const y = powerUp.y;

    // Remove unsupported power-ups without
    // applying their effects.

    if (!this.isPowerUpAllowed(type)) {
      powerUp.collect();

      return;
    }

    powerUp.collect();

    SoundEffects.playPowerUp(type);

    this.activate(type);

    this.showCollectionEffect(x, y, type);
  }

  // ==========================================
  // ACTIVATE POWER-UP
  // ==========================================

  activate(type) {
    if (!this.isPowerUpAllowed(type)) {
      return;
    }

    const config = TYPES[type];

    // ========================================
    // EXTRA LIFE
    // ========================================

    if (type === "EXTRA_LIFE") {
      const modeConfig = this.getModeConfig();

      const maxLives = modeConfig.maxLives ?? SETTINGS.MAX_LIVES;

      this.scene.gameState.lives = Math.min(
        maxLives,
        this.scene.gameState.lives + 1,
      );

      this.scene.updateHUD();

      return;
    }

    // ========================================
    // MULTIBALL
    // ========================================

    if (type === "MULTIBALL") {
      this.scene.ballManager.spawnMultiball();

      this.scene.updateHUD();

      return;
    }

    // Refresh the timer if this effect
    // is already active.

    const existing = this.activeEffects.get(type);

    if (existing) {
      existing.timer.remove(false);
    }

    // ========================================
    // TIMED POWER-UPS
    // ========================================

    switch (type) {
      case "EXPAND_PADDLE":
        this.resizePaddle(config.multiplier);
        break;

      case "SLOW_BALL":
        this.scene.ballManager.setSpeedMultiplier(config.multiplier);
        break;

      case "DOUBLE_SCORE":
        this.scoreMultiplier = config.multiplier;
        break;

      case "FIREBALL":
        this.scene.ballManager.setFireball(true);
        break;

      case "MAGNETIC_PADDLE":
        this.scene.ballManager.setMagnetic(true);
        break;
    }

    const timer = this.scene.time.delayedCall(config.duration, () => {
      this.expire(type);
    });

    this.activeEffects.set(type, {
      timer,
      config,
    });

    this.updateEffectsHUD();

    this.scene.updateHUD();
  }

  // ==========================================
  // EXPAND PADDLE
  // ==========================================

  resizePaddle(multiplier = 1) {
    const paddle = this.scene.paddle;

    const width = Math.min(
      this.scene.getPaddleWidth() * multiplier,
      this.scene.playWidth,
    );

    const height = GAME_CONSTANTS.PADDLE.HEIGHT;

    paddle.setSize(width, height);

    paddle.body.setSize(width, height, true);

    const x = Phaser.Math.Clamp(
      paddle.x,
      this.scene.left + width / 2,
      this.scene.right - width / 2,
    );

    paddle.body.reset(x, paddle.y);
  }

  // ==========================================
  // EXPIRE POWER-UP
  // ==========================================

  expire(type) {
    if (!this.activeEffects.has(type)) {
      return;
    }

    this.activeEffects.delete(type);

    switch (type) {
      case "EXPAND_PADDLE":
        this.resizePaddle(1);
        break;

      case "SLOW_BALL":
        this.scene.ballManager.setSpeedMultiplier(1);
        break;

      case "DOUBLE_SCORE":
        this.scoreMultiplier = 1;
        break;

      case "FIREBALL":
        this.scene.ballManager.setFireball(false);
        break;

      case "MAGNETIC_PADDLE":
        this.scene.ballManager.setMagnetic(false);
        break;
    }

    SoundEffects.powerUpExpired();

    this.updateEffectsHUD();

    this.scene.updateHUD();
  }

  // ==========================================
  // SCORE
  // ==========================================

  getScoreMultiplier() {
    return this.scoreMultiplier;
  }

  // ==========================================
  // COLLECTION EFFECT
  // ==========================================

  showCollectionEffect(x, y, type) {
    const config = TYPES[type];

    if (!config) {
      return;
    }

    const text = this.scene.add
      .text(x, y, config.label, {
        fontFamily: "Arial",

        fontSize: "15px",

        fontStyle: "bold",

        color: "#ffffff",

        stroke: "#101525",

        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(15);

    const halfWidth = text.width / 2;

    text.x = Phaser.Math.Clamp(
      x,
      this.scene.left + halfWidth,
      this.scene.right - halfWidth,
    );

    this.scene.tweens.add({
      targets: text,

      y: y - 45,

      alpha: 0,

      duration: 900,

      onComplete: () => {
        text.destroy();
      },
    });
  }

  // ==========================================
  // POWER-UP HUD
  // ==========================================

  updateEffectsHUD() {
    this.scene.powerUpIndicator?.refresh(this.activeEffects);
  }

  // ==========================================
  // UPDATE
  // ==========================================

  update() {
    for (const powerUp of [...this.group.getChildren()]) {
      if (!powerUp.active) {
        continue;
      }

      powerUp.update();

      if (powerUp.y > this.scene.playHeight + 30) {
        powerUp.destroy();
      }
    }

    this.updateEffectsHUD();
  }

  // ==========================================
  // CLEAR DROPS
  // ==========================================

  clearDrops() {
    this.group.clear(true, true);
  }

  // ==========================================
  // CLEAR ALL EFFECTS
  // ==========================================

  clearAll() {
    for (const effect of this.activeEffects.values()) {
      effect.timer.remove(false);
    }

    this.activeEffects.clear();

    this.clearDrops();

    this.scoreMultiplier = 1;

    this.resizePaddle(1);

    this.scene.ballManager.setSpeedMultiplier(1);

    this.scene.ballManager.setFireball(false);

    this.scene.ballManager.setMagnetic(false);

    this.updateEffectsHUD();
  }
}
