import BallTrailEffect from "../effects/BallTrailEffect.js";
import PaddleGlowEffect from "../effects/PaddleGlowEffect.js";
import BrickParticleEffect from "../effects/BrickParticleEffect.js";
import ScoreEffect from "../effects/ScoreEffect.js";

import { BRICK_CONFIG } from "../config/brickConfig.js";

export default class VisualEffectsManager {
  constructor(scene) {
    this.scene = scene;

    this.enabled = true;

    this.ballTrail = new BallTrailEffect(scene);

    this.paddleGlow = new PaddleGlowEffect(scene);

    this.brickParticles = new BrickParticleEffect(scene);

    this.scoreEffect = new ScoreEffect(scene);

    // Hide the original rectangular paddle rendering.
    // Its physics body remains active.
    this.scene.paddle.setAlpha(0);
  }

  update(delta) {
    if (!this.enabled) return;

    const balls = this.scene.ballManager.getBalls();

    this.ballTrail.update(delta, balls);

    this.paddleGlow.update(delta);

    this.brickParticles.update(delta);
  }

  onBrickDestroyed(brick, multiplier = 1) {
    if (!this.enabled) return;

    const config = BRICK_CONFIG[brick.brickType];

    const color = config?.color ?? 0x38bdf8;

    this.brickParticles.emit(brick.x, brick.y, color, 10);

    this.scoreEffect.show(
      brick.x,
      brick.y,
      brick.points * multiplier,
      multiplier,
    );
  }

  clearTrails() {
    this.ballTrail.clear();
  }

  clear() {
    this.ballTrail.clear();

    this.paddleGlow.clear();

    this.brickParticles.clear();

    this.scoreEffect.clear();
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);

    this.scene.paddle.setAlpha(this.enabled ? 0 : 1);

    if (!this.enabled) {
      this.clear();
    }
  }

  destroy() {
    this.ballTrail.destroy();

    this.paddleGlow.destroy();

    this.brickParticles.destroy();

    this.scoreEffect.destroy();

    if (this.scene.paddle?.scene) {
      this.scene.paddle.setAlpha(1);
    }
  }
}
