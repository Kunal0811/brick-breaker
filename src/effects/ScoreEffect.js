import Phaser from "phaser";

export default class ScoreEffect {
  constructor(scene) {
    this.scene = scene;

    this.activeTexts = new Set();

    this.maxTexts = 15;
  }

  show(x, y, points, multiplier = 1) {
    if (points <= 0) return;

    if (this.activeTexts.size >= this.maxTexts) {
      return;
    }

    const boosted = multiplier > 1;

    const color = boosted ? "#facc15" : "#4ade80";

    const text = this.scene.add
      .text(x, y, `+${points.toLocaleString("en-US")}`, {
        fontFamily: "Arial",

        fontSize: boosted ? "18px" : "15px",

        fontStyle: "bold",

        color,

        stroke: "#080b16",

        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(16);

    const halfWidth = text.width / 2;

    const minX = this.scene.left + halfWidth;

    const maxX = this.scene.right - halfWidth;

    if (minX <= maxX) {
      text.x = Phaser.Math.Clamp(text.x, minX, maxX);
    } else {
      text.x = (this.scene.left + this.scene.right) / 2;
    }

    this.activeTexts.add(text);

    text.setScale(0.65);

    this.scene.tweens.add({
      targets: text,

      scaleX: 1,
      scaleY: 1,

      duration: 120,

      ease: "Back.easeOut",
    });

    this.scene.tweens.add({
      targets: text,

      y: y - 35,

      alpha: 0,

      duration: 750,

      ease: "Quad.easeOut",

      onComplete: () => {
        this.activeTexts.delete(text);

        if (text.scene) {
          text.destroy();
        }
      },
    });
  }

  clear() {
    for (const text of this.activeTexts) {
      if (text.scene) {
        this.scene.tweens.killTweensOf(text);

        text.destroy();
      }
    }

    this.activeTexts.clear();
  }

  destroy() {
    this.clear();
  }
}
