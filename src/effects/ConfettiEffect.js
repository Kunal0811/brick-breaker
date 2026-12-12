import Phaser from "phaser";

export default class ConfettiEffect {
  constructor(scene) {
    this.scene = scene;

    this.particles = [];

    this.maxParticles = 150;

    this.colors = [
      0x38bdf8, 0x22c55e, 0xfacc15, 0xf97316, 0xec4899, 0xa855f7, 0xffffff,
    ];

    this.graphics = scene.add.graphics().setDepth(35);
  }

  burst(x, y, count = 70) {
    const available = this.maxParticles - this.particles.length;

    const amount = Math.min(count, available);

    for (let i = 0; i < amount; i++) {
      this.particles.push({
        x,
        y,

        velocityX: Phaser.Math.Between(-280, 280),

        velocityY: Phaser.Math.Between(-450, -120),

        rotation: Phaser.Math.FloatBetween(0, Math.PI * 2),

        rotationSpeed: Phaser.Math.FloatBetween(-8, 8),

        width: Phaser.Math.Between(4, 9),

        height: Phaser.Math.Between(6, 12),

        color: Phaser.Utils.Array.GetRandom(this.colors),

        age: 0,

        lifetime: Phaser.Math.Between(1800, 3200),
      });
    }
  }

  celebrate() {
    const width = this.scene.scale.width;

    const height = this.scene.scale.height;

    this.burst(width * 0.2, height * 0.45, 60);

    this.burst(width * 0.8, height * 0.45, 60);
  }

  update(delta) {
    if (!this.graphics?.scene) return;

    const dt = Math.min(delta, 50) / 1000;

    this.graphics.clear();

    for (const particle of this.particles) {
      particle.age += delta;

      particle.velocityY += 260 * dt;

      particle.velocityX *= Math.pow(0.98, dt * 60);

      particle.x += particle.velocityX * dt;

      particle.y += particle.velocityY * dt;

      particle.rotation += particle.rotationSpeed * dt;
    }

    this.particles = this.particles.filter(
      (particle) =>
        particle.age < particle.lifetime &&
        particle.y < this.scene.scale.height + 30,
    );

    for (const particle of this.particles) {
      const progress = particle.age / particle.lifetime;

      const alpha = progress < 0.7 ? 1 : Math.max(0, (1 - progress) / 0.3);

      this.graphics.save();

      this.graphics.translateCanvas(particle.x, particle.y);

      this.graphics.rotateCanvas(particle.rotation);

      this.graphics.fillStyle(particle.color, alpha);

      this.graphics.fillRect(
        -particle.width / 2,
        -particle.height / 2,
        particle.width,
        particle.height,
      );

      this.graphics.restore();
    }
  }

  clear() {
    this.particles = [];

    if (this.graphics?.scene) {
      this.graphics.clear();
    }
  }

  destroy() {
    this.clear();

    if (this.graphics?.scene) {
      this.graphics.destroy();
    }

    this.graphics = null;
  }
}
