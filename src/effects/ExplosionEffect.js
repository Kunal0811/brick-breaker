import Phaser from "phaser";

import { EXPLOSION_CONFIG } from "../config/brickConfig.js";

export default class ExplosionEffect {
  static play(scene, x, y, width, height) {
    const radius = Math.max(width, height) * 1.5;

    this.createFlash(scene, x, y, radius);

    this.createShockwave(scene, x, y, radius);

    this.createParticles(scene, x, y, radius);
  }

  static createFlash(scene, x, y, radius) {
    const flash = scene.add
      .circle(x, y, radius * 0.35, EXPLOSION_CONFIG.FLASH_COLOR, 0.9)
      .setDepth(15);

    scene.tweens.add({
      targets: flash,

      scaleX: 2,
      scaleY: 2,
      alpha: 0,

      duration: 180,

      ease: "Quad.easeOut",

      onComplete: () => {
        flash.destroy();
      },
    });
  }

  static createShockwave(scene, x, y, radius) {
    const ring = scene.add
      .circle(x, y, radius * 0.25)
      .setStrokeStyle(3, EXPLOSION_CONFIG.COLOR, 1)
      .setDepth(14);

    scene.tweens.add({
      targets: ring,

      scaleX: 4,
      scaleY: 4,
      alpha: 0,

      duration: EXPLOSION_CONFIG.ANIMATION_DURATION,

      ease: "Cubic.easeOut",

      onComplete: () => {
        ring.destroy();
      },
    });
  }

  static createParticles(scene, x, y, radius) {
    const count = EXPLOSION_CONFIG.PARTICLE_COUNT;

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count;

      const distance = radius * Phaser.Math.FloatBetween(0.5, 1.2);

      const size = Phaser.Math.Between(2, 5);

      const color =
        i % 2 === 0 ? EXPLOSION_CONFIG.COLOR : EXPLOSION_CONFIG.FLASH_COLOR;

      const particle = scene.add.circle(x, y, size, color).setDepth(15);

      scene.tweens.add({
        targets: particle,

        x: x + Math.cos(angle) * distance,

        y: y + Math.sin(angle) * distance,

        alpha: 0,

        scaleX: 0.2,
        scaleY: 0.2,

        duration: Phaser.Math.Between(200, 350),

        ease: "Quad.easeOut",

        onComplete: () => {
          particle.destroy();
        },
      });
    }
  }
}
