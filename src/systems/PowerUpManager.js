import Phaser from "phaser";
import PowerUp from "../objects/PowerUp.js";
import { GAME_CONSTANTS } from "../config/gameConstants.js";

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

  getRandomType() {
    const entries = Object.entries(TYPES);

    const totalWeight = entries.reduce(
      (total, [, config]) => total + config.weight,
      0,
    );

    let random = Math.random() * totalWeight;

    for (const [type, config] of entries) {
      random -= config.weight;

      if (random < 0) {
        return type;
      }
    }

    return entries[0][0];
  }

  trySpawn(x, y, guaranteed = false) {
    if (!this.scene.gameState.isPlaying()) {
      return;
    }

    if (!guaranteed && Math.random() >= SETTINGS.DROP_CHANCE) {
      return;
    }

    return this.spawn(x, y, this.getRandomType());
  }

  spawn(x, y, type) {
    if (!TYPES[type]) return;

    const powerUp = new PowerUp(this.scene, x, y, type);

    this.group.add(powerUp);

    // Set velocity after adding to the group.
    powerUp.body.setAllowGravity(false);

    powerUp.body.setVelocityY(SETTINGS.FALL_SPEED);

    return powerUp;
  }

  handleCollection(paddle, powerUp) {
    if (!this.scene.gameState.isPlaying()) {
      return;
    }

    if (!powerUp.active) return;

    const type = powerUp.type;
    const x = powerUp.x;
    const y = powerUp.y;

    powerUp.collect();

    this.activate(type);

    this.showCollectionEffect(x, y, type);
  }

  activate(type) {
    const config = TYPES[type];

    if (!config) return;

    if (type === "EXTRA_LIFE") {
      this.scene.gameState.lives = Math.min(
        SETTINGS.MAX_LIVES,
        this.scene.gameState.lives + 1,
      );

      this.scene.updateHUD();

      return;
    }

    if (type === "MULTIBALL") {
      this.scene.ballManager.spawnMultiball();

      this.scene.updateHUD();

      return;
    }

    const existing = this.activeEffects.get(type);

    if (existing) {
      existing.timer.remove(false);
    }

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

    const timer = this.scene.time.delayedCall(config.duration, () =>
      this.expire(type),
    );

    this.activeEffects.set(type, {
      timer,
      config,
    });

    this.updateEffectsHUD();
    this.scene.updateHUD();
  }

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

  expire(type) {
    if (!this.activeEffects.has(type)) return;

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

    this.updateEffectsHUD();
    this.scene.updateHUD();
  }

  getScoreMultiplier() {
    return this.scoreMultiplier;
  }

  showCollectionEffect(x, y, type) {
    const config = TYPES[type];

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

  updateEffectsHUD() {
    this.scene.powerUpIndicator?.refresh(this.activeEffects);
  }

  update() {
    for (const powerUp of [...this.group.getChildren()]) {
      if (!powerUp.active) continue;

      powerUp.update();

      if (powerUp.y > this.scene.playHeight + 30) {
        powerUp.destroy();
      }
    }

    this.updateEffectsHUD();
  }

  clearDrops() {
    this.group.clear(true, true);
  }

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
