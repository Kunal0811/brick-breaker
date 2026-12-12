import Phaser from "phaser";

export default class StarRating extends Phaser.GameObjects.Container {
  constructor(scene, x, y, options = {}) {
    super(scene, x, y);

    this.options = {
      starCount: 3,

      fontSize: 52,

      spacing: 65,

      activeColor: "#facc15",

      inactiveColor: "#475569",

      ...options,
    };

    this.stars = [];

    this.timers = [];

    this.rating = 0;

    scene.add.existing(this);

    this.createStars();
  }

  createStars() {
    for (let i = 0; i < this.options.starCount; i++) {
      const star = this.scene.add
        .text(0, 0, "★", {
          fontFamily: "Arial",

          fontSize: `${this.options.fontSize}px`,

          fontStyle: "bold",

          color: this.options.inactiveColor,

          stroke: "#0f172a",

          strokeThickness: 3,
        })
        .setOrigin(0.5);

      this.add(star);

      this.stars.push(star);
    }

    this.layout();
  }

  layout() {
    const totalWidth = (this.stars.length - 1) * this.options.spacing;

    const startX = -totalWidth / 2;

    this.stars.forEach((star, index) => {
      star.setPosition(startX + index * this.options.spacing, 0);

      star.setFontSize(this.options.fontSize);
    });
  }

  clearAnimations() {
    for (const timer of this.timers) {
      timer.remove(false);
    }

    this.timers = [];

    for (const star of this.stars) {
      this.scene.tweens.killTweensOf(star);

      star.setScale(1);
    }
  }

  setRating(rating, animate = true) {
    this.clearAnimations();

    this.rating = Phaser.Math.Clamp(
      Math.floor(Number(rating) || 0),
      0,
      this.options.starCount,
    );

    this.stars.forEach((star, index) => {
      star.setScale(1);

      star.setAlpha(1);

      star.setColor(this.options.inactiveColor);

      if (index >= this.rating) {
        return;
      }

      if (!animate) {
        star.setColor(this.options.activeColor);

        return;
      }

      star.setScale(0.5);

      const timer = this.scene.time.delayedCall(
        180 + index * 220,

        () => {
          if (!star.scene) return;

          star.setColor(this.options.activeColor);

          this.scene.tweens.add({
            targets: star,

            scaleX: 1.25,

            scaleY: 1.25,

            duration: 180,

            ease: "Back.easeOut",

            onComplete: () => {
              if (!star.scene) return;

              this.scene.tweens.add({
                targets: star,

                scaleX: 1,

                scaleY: 1,

                duration: 150,

                ease: "Quad.easeOut",
              });
            },
          });
        },
      );

      this.timers.push(timer);
    });

    return this;
  }

  resize(fontSize, spacing) {
    this.options.fontSize = fontSize;

    this.options.spacing = spacing;

    this.layout();

    return this;
  }

  destroy(fromScene) {
    if (this.scene) {
      this.clearAnimations();
    }

    super.destroy(fromScene);
  }
}
