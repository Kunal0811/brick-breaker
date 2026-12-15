import Phaser from "phaser";
import Ball from "../objects/Ball.js";
import SoundEffects from "../audio/SoundEffects.js";
import { GAME_CONSTANTS } from "../config/gameConstants.js";

export default class BallManager {
  constructor(scene, startingSpeed) {
    this.scene = scene;
    this.group = scene.physics.add.group({
      allowGravity: false, immovable: false,
      bounceX: 1, bounceY: 1, collideWorldBounds: true,
    });
    this.baseSpeed = startingSpeed ?? GAME_CONSTANTS.BALL.INITIAL_SPEED;
    this.speedMultiplier = 1;
    this.fireballEnabled = false;
    this.magneticEnabled = false;
    const world = scene.physics.world;
    world.on("worldbounds", this.handleWorldBounds, this);
    scene.events.once("shutdown", () => world?.off("worldbounds", this.handleWorldBounds, this));
    this.createInitialBall();
  }

  getBalls() {
    return this.group.getChildren().filter((ball) => ball.active && ball.body);
  }

  isBall(object) { return object instanceof Ball; }
  getBallCount() { return this.getBalls().length; }
  getEffectiveSpeed() { return this.baseSpeed * this.speedMultiplier; }

  createBall(x, y) {
    const ball = new Ball(this.scene, x, y, GAME_CONSTANTS.BALL.RADIUS);
    this.group.add(ball);
    ball.configurePhysics();
    ball.speed = this.baseSpeed;
    ball.setSpeedMultiplier(this.speedMultiplier);
    ball.setFireball(this.fireballEnabled);
    ball.body.onWorldBounds = true;
    return ball;
  }

  createInitialBall() {
    const paddle = this.scene.paddle;
    const ball = this.createBall(paddle.x, paddle.y - 20);
    ball.attachToPaddle(paddle);
    return ball;
  }

  launchAttachedBalls() {
    const attached = this.getBalls().filter((ball) => !ball.isLaunched);
    if (!attached.length) return false;
    let count = 0;
    attached.forEach((ball, index) => {
      ball.followPaddle(this.scene.paddle);
      const angle = attached.length === 1 ? null : -130 + 80 * index / (attached.length - 1);
      if (ball.launch(angle)) count++;
    });
    if (count) SoundEffects.ballLaunch();
    return count > 0;
  }

  hasAttachedBalls() { return this.getBalls().some((ball) => !ball.isLaunched); }
  followPaddle() {
    for (const ball of this.getBalls()) {
      if (!ball.isLaunched) ball.followPaddle(this.scene.paddle);
    }
  }

  handleWorldBounds(body, up, down, left, right) {
    const ball = body?.gameObject;
    if (!this.isBall(ball) || !ball.active || !ball.isLaunched) return;
    if (!this.scene.gameState.isPlaying() || this.scene.isPaused || this.scene.levelIntroActive) return;
    if (up || left || right) SoundEffects.wallHit();
  }

  increaseSpeed() {
    this.baseSpeed = Math.min(this.baseSpeed * GAME_CONSTANTS.BALL.SPEED_MULTIPLIER, GAME_CONSTANTS.BALL.MAX_SPEED);
    for (const ball of this.getBalls()) {
      ball.speed = this.baseSpeed;
      ball.normalizeVelocity();
    }
  }

  setSpeedMultiplier(multiplier) {
    this.speedMultiplier = multiplier;
    for (const ball of this.getBalls()) ball.setSpeedMultiplier(multiplier);
  }

  setFireball(enabled) {
    this.fireballEnabled = enabled;
    for (const ball of this.getBalls()) ball.setFireball(enabled);
  }

  setMagnetic(enabled) {
    const wasEnabled = this.magneticEnabled;
    this.magneticEnabled = Boolean(enabled);
    this.scene.paddle.setFillStyle(enabled ? 0x14b8a6 : 0x38bdf8);
    // Release balls when the magnetic effect expires.
    if (wasEnabled && !enabled && this.scene.gameState.isPlaying()) this.launchAttachedBalls();
  }

  catchBall(ball) {
    if (!this.isBall(ball) || !ball.active || !ball.body) return;
    const paddle = this.scene.paddle;
    const attachedCount = this.getBalls().filter((item) => !item.isLaunched).length;
    const offset = attachedCount === 0 ? 0 : Math.ceil(attachedCount / 2) * 18 * (attachedCount % 2 ? -1 : 1);
    const maxOffset = Math.max(0, paddle.width / 2 - ball.ballRadius);
    ball.attachToPaddle(paddle, Phaser.Math.Clamp(offset, -maxOffset, maxOffset));
    SoundEffects.magneticCatch();
  }

  // Pull descending balls towards the paddle in its lower magnetic field.
  // Unlike the old sticky-only logic, a near miss is rescued and attached.
  applyMagneticAttraction(ball, delta = 16) {
    if (!this.magneticEnabled || !ball.isLaunched || !ball.body?.enable) return false;
    const paddle = this.scene.paddle;
    if (ball.body.velocity.y <= 0) return false;
    const captureY = paddle.y - paddle.height / 2 - ball.ballRadius - 2;
    const range = Math.max(125, Math.min(265, this.scene.playHeight * 0.38));
    if (ball.y < captureY - range || ball.y > paddle.y + ball.ballRadius * 2) return false;

    const distance = Math.max(0, captureY - ball.y);
    const speedY = Math.max(80, ball.body.velocity.y);
    const timeUntilPaddle = Math.max(0.035, distance / speedY);
    const desiredVX = Phaser.Math.Clamp(
      (paddle.x - ball.x) / timeUntilPaddle,
      -this.getEffectiveSpeed() * 2.1,
      this.getEffectiveSpeed() * 2.1,
    );
    const blend = Phaser.Math.Clamp((delta / 1000) * 11, 0.12, 0.75);
    ball.body.setVelocityX(Phaser.Math.Linear(ball.body.velocity.x, desiredVX, blend));

    // Final magnetic catch works even if the paddle was moved late.
    // The ball cannot slip below the paddle while attraction is active.
    if (ball.y >= captureY - Math.max(10, speedY * delta / 1000 + 4)) {
      this.catchBall(ball);
    }
    return true;
  }

  spawnMultiball() {
    const available = (GAME_CONSTANTS.POWER_UPS.MAX_BALLS ?? 5) - this.getBallCount();
    const count = Math.min(2, available);
    if (count <= 0) return;
    const source = this.getBalls().find((ball) => ball.isLaunched);
    const paddle = this.scene.paddle;
    const radius = GAME_CONSTANTS.BALL.RADIUS;
    for (let i = 0; i < count; i++) {
      const x = source?.x ?? paddle.x;
      const y = source?.y ?? paddle.y - paddle.height / 2 - radius - 4;
      const spawnX = Phaser.Math.Clamp(x + (i === 0 ? -12 : 12), this.scene.left + radius, this.scene.right - radius);
      const spawnY = Phaser.Math.Clamp(y, this.scene.playTop + radius, paddle.y - paddle.height / 2 - radius - 2);
      this.createBall(spawnX, spawnY).launch(i === 0 ? -125 : -55);
    }
  }

  update(delta = 16) {
    for (const ball of this.getBalls()) {
      if (!ball.isLaunched) {
        ball.followPaddle(this.scene.paddle);
        continue;
      }
      // Magnet must run BEFORE checking whether the ball fell out.
      if (this.applyMagneticAttraction(ball, delta)) continue;
      if (ball.y > this.scene.playHeight + ball.ballRadius + 20) {
        ball.destroy();
        continue;
      }
      ball.normalizeVelocity();
    }
    if (this.getBallCount() === 0 && this.scene.gameState.isPlaying()) this.scene.loseLife();
  }

  clearBalls() { this.group.clear(true, true); }
  resetRound() {
    this.clearBalls();
    this.createInitialBall();
  }
}
