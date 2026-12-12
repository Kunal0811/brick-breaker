import Phaser from "phaser";

export default class PaddleGlowEffect {
  constructor(scene) {
    this.scene = scene;

    this.elapsed = 0;

    this.graphics = scene.add.graphics().setDepth(3);
  }

  update(delta) {
    const paddle = this.scene.paddle;

    if (!this.graphics?.scene) return;

    this.graphics.clear();

    if (!paddle?.active || !paddle.visible) {
      return;
    }

    this.elapsed += delta;

    const magnetic = this.scene.ballManager?.magneticEnabled ?? false;

    const expanded =
      this.scene.powerUpManager?.activeEffects.has("EXPAND_PADDLE") ?? false;

    let color = 0x38bdf8;

    if (magnetic) {
      color = 0x14b8a6;
    } else if (expanded) {
      color = 0x22c55e;
    }

    const width = paddle.width;

    const height = paddle.height;

    const x = paddle.x - width / 2;

    const y = paddle.y - height / 2;

    const pulse = 0.85 + Math.sin(this.elapsed / 250) * 0.15;

    // Outer glow.
    for (let i = 4; i >= 1; i--) {
      const spread = i * 3;

      this.graphics.fillStyle(color, (0.035 + (4 - i) * 0.015) * pulse);

      this.graphics.fillRoundedRect(
        x - spread,
        y - spread,
        width + spread * 2,
        height + spread * 2,
        height / 2 + spread,
      );
    }

    // Main rounded paddle.
    this.graphics.fillStyle(color, 1);

    this.graphics.fillRoundedRect(x, y, width, height, height / 2);

    // Upper highlight.
    this.graphics.fillStyle(0xffffff, 0.25);

    this.graphics.fillRoundedRect(x + 4, y + 2, Math.max(1, width - 8), 3, 2);

    // Magnetic effect.
    if (magnetic) {
      this.drawMagneticEffect(paddle, pulse);
    }
  }

  drawMagneticEffect(paddle, pulse) {
    const width = paddle.width;

    this.graphics.lineStyle(1, 0x5eead4, 0.25 * pulse);

    for (let i = 1; i <= 3; i++) {
      const waveWidth = width * (0.5 + i * 0.15);

      this.graphics.beginPath();

      this.graphics.moveTo(paddle.x - waveWidth / 2, paddle.y - 12 - i * 5);

      this.graphics.lineTo(paddle.x + waveWidth / 2, paddle.y - 12 - i * 5);

      this.graphics.strokePath();
    }
  }

  clear() {
    this.graphics?.clear();
  }

  destroy() {
    if (this.graphics?.scene) {
      this.graphics.destroy();
    }

    this.graphics = null;
  }
}
