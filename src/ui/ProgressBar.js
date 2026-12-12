import Phaser from "phaser";

export default class ProgressBar extends Phaser.GameObjects.Container {
  constructor(scene, x, y, options = {}) {
    super(scene, x, y);

    this.options = {
      width: 200,
      height: 8,
      backgroundColor: 0x334155,
      fillColor: 0x22c55e,
      borderColor: 0x475569,
      animationDuration: 180,
      ...options,
    };

    this.progress = 0;
    this.targetProgress = 0;

    this.graphics = scene.add.graphics();

    this.add(this.graphics);

    scene.add.existing(this);

    this.draw();
  }

  draw() {
    const { width, height, backgroundColor, fillColor, borderColor } =
      this.options;

    const radius = height / 2;

    this.graphics.clear();

    // Background.
    this.graphics.fillStyle(backgroundColor, 1);

    this.graphics.fillRoundedRect(
      -width / 2,
      -height / 2,
      width,
      height,
      radius,
    );

    // Progress fill.
    if (this.progress > 0) {
      const filledWidth = width * this.progress;

      this.graphics.fillStyle(fillColor, 1);

      this.graphics.fillRoundedRect(
        -width / 2,
        -height / 2,
        filledWidth,
        height,
        Math.min(radius, filledWidth / 2),
      );
    }

    // Border.
    this.graphics.lineStyle(1, borderColor, 0.5);

    this.graphics.strokeRoundedRect(
      -width / 2,
      -height / 2,
      width,
      height,
      radius,
    );
  }

  setProgress(value, animate = true) {
    const progress = Phaser.Math.Clamp(Number(value) || 0, 0, 1);

    if (progress === this.targetProgress && animate) {
      return this;
    }

    this.targetProgress = progress;

    this.scene.tweens.killTweensOf(this);

    if (!animate) {
      this.progress = progress;

      this.draw();

      return this;
    }

    this.scene.tweens.add({
      targets: this,

      progress,

      duration: this.options.animationDuration,

      ease: "Quad.easeOut",

      onUpdate: () => {
        this.draw();
      },
    });

    return this;
  }

  resize(width, height = this.options.height) {
    this.options.width = Math.max(1, width);

    this.options.height = Math.max(1, height);

    this.draw();

    return this;
  }
}
