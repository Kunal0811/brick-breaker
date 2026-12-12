import Phaser from "phaser";

export default class BallTrailEffect {
  constructor(scene) {
    this.scene = scene;

    this.trails = new Map();

    this.maxTrailPoints = 14;

    this.pointLifetime = 180;

    this.sampleInterval = 12;

    this.graphics = scene.add.graphics().setDepth(2);
  }

  createTrail(ball) {
    const trail = {
      points: [],
      elapsed: 0,
      lastX: ball.x,
      lastY: ball.y,
    };

    this.trails.set(ball, trail);

    return trail;
  }

  update(delta, balls) {
    if (!this.graphics?.scene) return;

    this.graphics.clear();

    const activeBalls = new Set(balls);

    // Remove trails belonging to destroyed balls.
    for (const ball of this.trails.keys()) {
      if (!activeBalls.has(ball) || !ball.active) {
        this.trails.delete(ball);
      }
    }

    for (const ball of balls) {
      if (!ball.active || !ball.visible) {
        this.trails.delete(ball);
        continue;
      }

      let trail = this.trails.get(ball);

      if (!trail) {
        trail = this.createTrail(ball);
      }

      // Clear the trail while attached to the paddle.
      if (!ball.isLaunched) {
        trail.points = [];
        trail.elapsed = 0;

        trail.lastX = ball.x;
        trail.lastY = ball.y;

        this.drawGlow(ball);

        continue;
      }

      // Prevent long trails after teleportation or resize.
      const distance = Phaser.Math.Distance.Between(
        trail.lastX,
        trail.lastY,
        ball.x,
        ball.y,
      );

      if (distance > 100) {
        trail.points = [];
      }

      trail.elapsed += delta;

      for (const point of trail.points) {
        point.age += delta;
      }

      trail.points = trail.points.filter(
        (point) => point.age < this.pointLifetime,
      );

      if (trail.elapsed >= this.sampleInterval) {
        trail.elapsed %= this.sampleInterval;

        trail.points.push({
          x: ball.x,
          y: ball.y,
          age: 0,
        });

        if (trail.points.length > this.maxTrailPoints) {
          trail.points.shift();
        }
      }

      trail.lastX = ball.x;
      trail.lastY = ball.y;

      this.drawTrail(ball, trail);

      this.drawGlow(ball);
    }
  }

  drawTrail(ball, trail) {
    const radius = ball.ballRadius ?? 8;

    const isFireball = ball.isFireball;

    for (const point of trail.points) {
      const life = Phaser.Math.Clamp(1 - point.age / this.pointLifetime, 0, 1);

      const size = radius * (0.25 + life * 0.75);

      if (isFireball) {
        // Outer flame.
        this.graphics.fillStyle(0xf97316, life * 0.15);

        this.graphics.fillCircle(point.x, point.y, size * 1.8);

        // Inner flame.
        this.graphics.fillStyle(0xfacc15, life * 0.4);

        this.graphics.fillCircle(point.x, point.y, size);
      } else {
        // Outer cyan trail.
        this.graphics.fillStyle(0x38bdf8, life * 0.12);

        this.graphics.fillCircle(point.x, point.y, size * 1.5);

        // Inner white trail.
        this.graphics.fillStyle(0xffffff, life * 0.25);

        this.graphics.fillCircle(point.x, point.y, size * 0.75);
      }
    }
  }

  drawGlow(ball) {
    const radius = ball.ballRadius ?? 8;

    const color = ball.isFireball ? 0xf97316 : 0x38bdf8;

    this.graphics.fillStyle(color, 0.06);

    this.graphics.fillCircle(ball.x, ball.y, radius * 2.6);

    this.graphics.fillStyle(color, 0.1);

    this.graphics.fillCircle(ball.x, ball.y, radius * 1.9);

    this.graphics.fillStyle(color, 0.18);

    this.graphics.fillCircle(ball.x, ball.y, radius * 1.35);
  }

  clear() {
    this.trails.clear();

    this.graphics?.clear();
  }

  destroy() {
    this.clear();

    if (this.graphics?.scene) {
      this.graphics.destroy();
    }

    this.graphics = null;
  }
}
