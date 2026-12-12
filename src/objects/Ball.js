import Phaser from "phaser";
import { GAME_CONSTANTS } from "../config/gameConstants.js";

export default class Ball extends Phaser.GameObjects.Arc {
  constructor(scene, x, y, radius) {
    super(scene, x, y, radius, 0, 360, false, 0xffffff);

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.ballRadius = radius;

    this.speed = GAME_CONSTANTS.BALL.INITIAL_SPEED;
    this.speedMultiplier = 1;

    this.isLaunched = false;
    this.isFireball = false;
    this.paddleOffset = 0;

    this.configurePhysics();
  }

  configurePhysics() {
    this.body.enable = true;
    this.body.setCircle(this.ballRadius);
    this.body.setAllowGravity(false);
    this.body.setImmovable(false);
    this.body.setBounce(1, 1);
    this.body.setCollideWorldBounds(true);
    this.body.setDrag(0, 0);
    this.body.setAcceleration(0, 0);
    this.body.setMaxVelocity(2000, 2000);
    this.body.moves = true;
  }

  followPaddle(paddle) {
    if (this.isLaunched || !this.body) return;

    const radius = this.ballRadius;

    const maxOffset = Math.max(0, paddle.width / 2 - radius);

    const offset = Phaser.Math.Clamp(this.paddleOffset, -maxOffset, maxOffset);

    const x = Phaser.Math.Clamp(
      paddle.x + offset,
      this.scene.left + radius,
      this.scene.right - radius,
    );

    const y = paddle.y - paddle.height / 2 - radius - 2;

    this.body.reset(x, y);
  }

  attachToPaddle(paddle, offset = 0) {
    this.stop();

    this.paddleOffset = offset;

    this.body.enable = true;

    this.setVisible(true);

    this.followPaddle(paddle);
  }

  getEffectiveSpeed() {
    return this.speed * this.speedMultiplier;
  }

  setSpeedMultiplier(multiplier) {
    this.speedMultiplier = multiplier;

    this.normalizeVelocity();
  }

  setFireball(enabled) {
    this.isFireball = enabled;

    this.setFillStyle(enabled ? 0xffa500 : 0xffffff);
  }

  launch(angle = null) {
    if (this.isLaunched || !this.body) return false;

    this.body.enable = true;
    this.body.moves = true;

    this.isLaunched = true;

    if (angle === null) {
      const direction = Phaser.Math.Between(0, 1) ? 1 : -1;

      angle = -90 + direction * Phaser.Math.Between(15, 35);
    }

    const radians = Phaser.Math.DegToRad(angle);

    const speed = this.getEffectiveSpeed();

    this.body.setVelocity(Math.cos(radians) * speed, Math.sin(radians) * speed);

    return true;
  }

  increaseSpeed() {
    this.speed = Math.min(
      this.speed * GAME_CONSTANTS.BALL.SPEED_MULTIPLIER,
      GAME_CONSTANTS.BALL.MAX_SPEED,
    );

    this.normalizeVelocity();
  }

  normalizeVelocity() {
    if (!this.isLaunched || !this.body || !this.body.enable) {
      return;
    }

    const velocity = this.body.velocity;

    const speed = this.getEffectiveSpeed();

    if (velocity.lengthSq() === 0) {
      this.body.setVelocity(speed * 0.4, -speed * Math.sqrt(0.84));

      return;
    }

    let x = velocity.x;
    let y = velocity.y;

    const minX = speed * GAME_CONSTANTS.BALL.MIN_HORIZONTAL_RATIO;

    const minY = speed * GAME_CONSTANTS.BALL.MIN_VERTICAL_RATIO;

    if (Math.abs(x) < minX) {
      x = (x < 0 ? -1 : 1) * minX;
    }

    if (Math.abs(y) < minY) {
      y = (y < 0 ? -1 : 1) * minY;
    }

    const direction = new Phaser.Math.Vector2(x, y);

    direction.normalize().scale(speed);

    this.body.setVelocity(direction.x, direction.y);
  }

  stop() {
    if (this.body) {
      this.body.setVelocity(0, 0);
    }

    this.isLaunched = false;
  }

  reset(paddle) {
    this.attachToPaddle(paddle);
  }

  resetSpeed() {
    this.speed = GAME_CONSTANTS.BALL.INITIAL_SPEED;

    this.normalizeVelocity();
  }
}
