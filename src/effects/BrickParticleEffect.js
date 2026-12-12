import Phaser from "phaser";

export default class BrickParticleEffect {
  constructor(scene) {
    this.scene = scene;

    this.particles = [];

    this.maxParticles = 180;

    this.graphics = scene.add.graphics().setDepth(5);
  }

  emit(x, y, color, count = 10) {
    const available = this.maxParticles - this.particles.length;

    const particleCount = Math.min(count, available);

    for (let i = 0; i < particleCount; i++) {
      const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);

      const speed = Phaser.Math.FloatBetween(50, 190);

      const lifetime = Phaser.Math.Between(250, 550);

      this.particles.push({
        x,
        y,

        velocityX: Math.cos(angle) * speed,
        velocityY: Math.sin(angle) * speed,

        rotation: Phaser.Math.FloatBetween(0, Math.PI * 2),

        rotationSpeed: Phaser.Math.FloatBetween(-5, 5),

        size: Phaser.Math.FloatBetween(2, 5),

        color,

        age: 0,

        lifetime,
      });
    }
  }

  update(delta) {
    if (!this.graphics?.scene) return;

    this.graphics.clear();

    const dt = Math.min(delta, 50) / 1000;

    for (const particle of this.particles) {
      particle.age += delta;

      particle.x += particle.velocityX * dt;

      particle.y += particle.velocityY * dt;

      particle.velocityY += 100 * dt;

      particle.rotation += particle.rotationSpeed * dt;
    }

    this.particles = this.particles.filter(
      (particle) => particle.age < particle.lifetime,
    );

    for (const particle of this.particles) {
      this.drawParticle(particle);
    }
  }

  drawParticle(particle) {
    const life = Phaser.Math.Clamp(1 - particle.age / particle.lifetime, 0, 1);

    const size = particle.size * (0.4 + life * 0.6);

    const cos = Math.cos(particle.rotation);

    const sin = Math.sin(particle.rotation);

    const half = size / 2;

    const corners = [
      { x: -half, y: -half },
      { x: half, y: -half },
      { x: half, y: half },
      { x: -half, y: half },
    ].map((corner) => ({
      x: particle.x + corner.x * cos - corner.y * sin,

      y: particle.y + corner.x * sin + corner.y * cos,
    }));

    this.graphics.fillStyle(particle.color, life);

    this.graphics.beginPath();

    this.graphics.moveTo(corners[0].x, corners[0].y);

    for (let i = 1; i < corners.length; i++) {
      this.graphics.lineTo(corners[i].x, corners[i].y);
    }

    this.graphics.closePath();

    this.graphics.fillPath();
  }

  clear() {
    this.particles = [];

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
