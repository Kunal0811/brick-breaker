import Phaser from "phaser";

import {
  BRICK_TYPES,
  BRICK_CONFIG,
  MOVING_BRICK_CONFIG,
  REGENERATING_BRICK_CONFIG,
} from "../config/brickConfig.js";

export default class Brick extends Phaser.GameObjects.Rectangle {
  constructor(scene, x, y, width, height, brickType) {
    const config = BRICK_CONFIG[brickType] ?? BRICK_CONFIG[BRICK_TYPES.NORMAL];

    super(scene, x, y, width, height, config.color);

    this.brickType = brickType;
    this.config = config;

    this.health = config.health;
    this.maxHealth = config.health;

    this.points = config.points;
    this.breakable = config.breakable;

    this.isDestroyed = false;

    this.baseX = x;
    this.baseY = y;

    this.slotWidth = width;
    this.slotHeight = height;

    this.movementTime = 0;
    this.movementPhase = 0;
    this.movementAmplitude = 0;

    this.regenerationElapsed = 0;

    this.symbolText = null;
    this.healthText = null;

    scene.add.existing(this);
    scene.physics.add.existing(this, true);

    this.setStrokeStyle(1, 0xffffff, 0.25);

    this.configureSpecialBrick();

    this.createSymbol();
    this.createHealthText();

    this.on("destroy", () => {
      if (this.symbolText?.scene) {
        this.symbolText.destroy();
      }

      if (this.healthText?.scene) {
        this.healthText.destroy();
      }
    });
  }

  configureSpecialBrick() {
    if (this.isMovingBrick()) {
      this.configureMovement();
    }
  }

  configureMovement() {
    const movingWidth = this.slotWidth * MOVING_BRICK_CONFIG.WIDTH_RATIO;

    this.movementAmplitude =
      ((this.slotWidth - movingWidth) / 2) * MOVING_BRICK_CONFIG.MOVEMENT_RATIO;

    this.setSize(movingWidth, this.slotHeight);

    this.body.setSize(movingWidth, this.slotHeight);

    this.body.updateFromGameObject();
  }

  setMovementPhase(phase) {
    this.movementPhase = phase;
  }

  createSymbol() {
    if (!this.config.symbol) return;

    this.symbolText = this.scene.add
      .text(this.x, this.y, this.config.symbol, {
        fontFamily: "Arial",
        fontSize: `${this.getSymbolSize()}px`,
        fontStyle: "bold",
        color: "#ffffff",
      })
      .setOrigin(0.5)
      .setDepth(2);

    this.updateTextPositions();
  }

  createHealthText() {
    if (!this.isMovingBrick() && !this.isRegeneratingBrick()) {
      return;
    }

    this.healthText = this.scene.add
      .text(this.x, this.y, String(this.health), {
        fontFamily: "Arial",
        fontSize: `${this.getHealthTextSize()}px`,
        fontStyle: "bold",
        color: "#ffffff",
      })
      .setOrigin(0.5)
      .setDepth(3);

    this.updateTextPositions();
  }

  getSymbolSize() {
    return Math.max(6, Math.min(18, this.height * 0.65, this.width * 0.4));
  }

  getHealthTextSize() {
    return Math.max(6, Math.min(12, this.height * 0.45, this.width * 0.25));
  }

  updateTextPositions() {
    const hasHealthText = this.isMovingBrick() || this.isRegeneratingBrick();

    if (this.symbolText) {
      this.symbolText.setPosition(
        this.x - (hasHealthText ? this.width * 0.18 : 0),
        this.y,
      );
    }

    if (this.healthText) {
      this.healthText.setPosition(this.x + this.width * 0.23, this.y);
    }
  }

  isBreakable() {
    return this.breakable;
  }

  isRewardBrick() {
    return this.brickType === BRICK_TYPES.REWARD;
  }

  isExplosiveBrick() {
    return this.brickType === BRICK_TYPES.EXPLOSIVE;
  }

  isMovingBrick() {
    return this.brickType === BRICK_TYPES.MOVING;
  }

  isRegeneratingBrick() {
    return this.brickType === BRICK_TYPES.REGENERATING;
  }

  hit(damage = 1) {
    if (this.isDestroyed || !this.active) {
      return false;
    }

    if (!this.breakable) {
      this.flashHit();

      return false;
    }

    this.health = Math.max(0, this.health - damage);

    if (this.health <= 0) {
      this.breakBrick();

      return true;
    }

    if (this.isRegeneratingBrick()) {
      this.regenerationElapsed = 0;
    }

    this.updateAppearance();

    return false;
  }

  updateAppearance() {
    const standardBricks = [
      BRICK_TYPES.NORMAL,
      BRICK_TYPES.STRONG,
      BRICK_TYPES.HEAVY,
    ];

    if (standardBricks.includes(this.brickType)) {
      const config = BRICK_CONFIG[this.health];

      if (config) {
        this.setFillStyle(config.color);
      }
    } else {
      this.setFillStyle(this.config.color);
    }

    if (this.healthText) {
      this.healthText.setText(String(this.health));
    }

    if (this.isRegeneratingBrick()) {
      const healthRatio = this.health / this.maxHealth;

      this.setFillStyle(this.config.color, 0.45 + healthRatio * 0.55);
    }
  }

  update(delta) {
    if (!this.active || this.isDestroyed) {
      return;
    }

    if (this.isMovingBrick()) {
      this.updateMovement(delta);
    }

    if (this.isRegeneratingBrick()) {
      this.updateRegeneration(delta);
    }
  }

  updateMovement(delta) {
    this.movementTime += delta / 1000;

    const offset =
      Math.sin(
        this.movementTime * MOVING_BRICK_CONFIG.SPEED + this.movementPhase,
      ) * this.movementAmplitude;

    this.setPosition(this.baseX + offset, this.baseY);

    // Synchronize the static physics body.
    this.body.updateFromGameObject();

    this.updateTextPositions();
  }

  updateRegeneration(delta) {
    if (this.health >= this.maxHealth || this.health <= 0) {
      this.regenerationElapsed = 0;

      return;
    }

    this.regenerationElapsed += delta;

    if (
      this.regenerationElapsed < REGENERATING_BRICK_CONFIG.REGENERATION_DELAY
    ) {
      return;
    }

    this.regenerationElapsed = 0;

    this.health = Math.min(
      this.maxHealth,
      this.health + REGENERATING_BRICK_CONFIG.HEAL_AMOUNT,
    );

    this.updateAppearance();

    this.playHealEffect();
  }

  playHealEffect() {
    this.setStrokeStyle(2, REGENERATING_BRICK_CONFIG.HEAL_COLOR, 1);

    const healText = this.scene.add
      .text(this.x, this.y, "+1", {
        fontFamily: "Arial",
        fontSize: "14px",
        fontStyle: "bold",
        color: "#86efac",
      })
      .setOrigin(0.5)
      .setDepth(15);

    this.scene.tweens.add({
      targets: healText,

      y: this.y - 25,
      alpha: 0,

      duration: 600,

      ease: "Quad.easeOut",

      onComplete: () => {
        healText.destroy();
      },
    });

    this.scene.time.delayedCall(
      REGENERATING_BRICK_CONFIG.HEAL_FLASH_DURATION,
      () => {
        if (this.active && !this.isDestroyed) {
          this.setStrokeStyle(1, 0xffffff, 0.25);
        }
      },
    );
  }

  flashHit() {
    this.scene.tweens.killTweensOf(this);

    this.setAlpha(0.45);

    this.scene.tweens.add({
      targets: this,

      alpha: 1,

      duration: 120,
    });
  }

  breakBrick() {
    if (this.isDestroyed || !this.breakable) {
      return;
    }

    this.isDestroyed = true;

    this.health = 0;
    this.regenerationElapsed = 0;

    if (this.body) {
      this.body.enable = false;
    }

    if (this.symbolText) {
      this.symbolText.setVisible(false);
    }

    if (this.healthText) {
      this.healthText.setVisible(false);
    }

    this.scene.tweens.killTweensOf(this);

    this.scene.tweens.add({
      targets: this,

      scaleX: 0,
      scaleY: 0,
      alpha: 0,

      duration: 120,

      onComplete: () => {
        if (this.active) {
          this.destroy();
        }
      },
    });
  }

  resizeBrick(x, y, width, height) {
    if (this.isDestroyed) return;

    this.baseX = x;
    this.baseY = y;

    this.slotWidth = width;
    this.slotHeight = height;

    this.setPosition(x, y);

    this.setSize(width, height);

    this.body.setSize(width, height);

    if (this.isMovingBrick()) {
      this.configureMovement();
    }

    this.body.updateFromGameObject();

    if (this.symbolText) {
      this.symbolText.setFontSize(this.getSymbolSize());
    }

    if (this.healthText) {
      this.healthText.setFontSize(this.getHealthTextSize());
    }

    this.updateTextPositions();
  }
}
