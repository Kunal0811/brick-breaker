import Phaser from "phaser";
import Ball from "../objects/Ball.js";
import { GAME_CONSTANTS } from "../config/gameConstants.js";

export default class BallManager {
  constructor(scene, startingSpeed) {
    this.scene = scene;

    this.group = scene.physics.add.group({
      allowGravity: false,
      immovable: false,
      bounceX: 1,
      bounceY: 1,
      collideWorldBounds: true,
    });

    this.baseSpeed = startingSpeed ?? GAME_CONSTANTS.BALL.INITIAL_SPEED;

    this.speedMultiplier = 1;

    this.fireballEnabled = false;
    this.magneticEnabled = false;

    this.createInitialBall();
  }

  getBalls() {
    return this.group.getChildren().filter((ball) => ball.active && ball.body);
  }

  isBall(object) {
    return object instanceof Ball;
  }

  getBallCount() {
    return this.getBalls().length;
  }

  getEffectiveSpeed() {
    return this.baseSpeed * this.speedMultiplier;
  }

  createBall(x, y) {
    const ball = new Ball(this.scene, x, y, GAME_CONSTANTS.BALL.RADIUS);

    this.group.add(ball);

    // Reapply settings after adding to the group.
    ball.configurePhysics();

    ball.speed = this.baseSpeed;

    ball.setSpeedMultiplier(this.speedMultiplier);

    ball.setFireball(this.fireballEnabled);

    return ball;
  }

  createInitialBall() {
    const paddle = this.scene.paddle;

    const ball = this.createBall(paddle.x, paddle.y - 20);

    ball.attachToPaddle(paddle);

    return ball;
  }

  launchAttachedBalls() {
    const attachedBalls = this.getBalls().filter((ball) => !ball.isLaunched);

    if (attachedBalls.length === 0) {
      return false;
    }

    attachedBalls.forEach((ball, index) => {
      ball.followPaddle(this.scene.paddle);

      if (attachedBalls.length === 1) {
        ball.launch();
      } else {
        const angle = -130 + (80 * index) / (attachedBalls.length - 1);

        ball.launch(angle);
      }
    });

    return true;
  }

  hasAttachedBalls() {
    return this.getBalls().some((ball) => !ball.isLaunched);
  }

  followPaddle() {
    for (const ball of this.getBalls()) {
      if (!ball.isLaunched) {
        ball.followPaddle(this.scene.paddle);
      }
    }
  }

  increaseSpeed() {
    this.baseSpeed = Math.min(
      this.baseSpeed * GAME_CONSTANTS.BALL.SPEED_MULTIPLIER,
      GAME_CONSTANTS.BALL.MAX_SPEED,
    );

    for (const ball of this.getBalls()) {
      ball.speed = this.baseSpeed;

      ball.normalizeVelocity();
    }
  }

  setSpeedMultiplier(multiplier) {
    this.speedMultiplier = multiplier;

    for (const ball of this.getBalls()) {
      ball.setSpeedMultiplier(multiplier);
    }
  }

  setFireball(enabled) {
    this.fireballEnabled = enabled;

    for (const ball of this.getBalls()) {
      ball.setFireball(enabled);
    }
  }

  setMagnetic(enabled) {
    const wasEnabled = this.magneticEnabled;

    this.magneticEnabled = enabled;

    this.scene.paddle.setFillStyle(enabled ? 0x14b8a6 : 0x38bdf8);

    if (wasEnabled && !enabled && this.scene.gameState.isPlaying()) {
      this.launchAttachedBalls();
    }
  }

  catchBall(ball) {
    if (!this.isBall(ball) || !ball.active) {
      return;
    }

    const paddle = this.scene.paddle;

    const attachedCount = this.getBalls().filter(
      (item) => !item.isLaunched,
    ).length;

    const offset =
      attachedCount === 0
        ? 0
        : Math.ceil(attachedCount / 2) * 18 * (attachedCount % 2 ? -1 : 1);

    const maxOffset = Math.max(0, paddle.width / 2 - ball.ballRadius);

    ball.attachToPaddle(
      paddle,
      Phaser.Math.Clamp(offset, -maxOffset, maxOffset),
    );
  }

  spawnMultiball() {
    const maxBalls = GAME_CONSTANTS.POWER_UPS.MAX_BALLS ?? 5;

    const availableSlots = maxBalls - this.getBallCount();

    const count = Math.min(2, availableSlots);

    if (count <= 0) return;

    const source = this.getBalls().find((ball) => ball.isLaunched);

    const paddle = this.scene.paddle;

    const radius = GAME_CONSTANTS.BALL.RADIUS;

    for (let i = 0; i < count; i++) {
      const x = source?.x ?? paddle.x;

      const y = source?.y ?? paddle.y - paddle.height / 2 - radius - 4;

      const spawnX = Phaser.Math.Clamp(
        x + (i === 0 ? -12 : 12),
        this.scene.left + radius,
        this.scene.right - radius,
      );

      const spawnY = Phaser.Math.Clamp(
        y,
        this.scene.playTop + radius,
        paddle.y - paddle.height / 2 - radius - 2,
      );

      const ball = this.createBall(spawnX, spawnY);

      ball.launch(i === 0 ? -125 : -55);
    }
  }

  update() {
    for (const ball of this.getBalls()) {
      if (!ball.isLaunched) {
        ball.followPaddle(this.scene.paddle);

        continue;
      }

      if (ball.y > this.scene.playHeight + ball.ballRadius + 20) {
        ball.destroy();

        continue;
      }

      ball.normalizeVelocity();
    }

    if (this.getBallCount() === 0 && this.scene.gameState.isPlaying()) {
      this.scene.loseLife();
    }
  }

  clearBalls() {
    this.group.clear(true, true);
  }

  resetRound() {
    this.clearBalls();

    this.createInitialBall();
  }
}
