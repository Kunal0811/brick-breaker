import Phaser from "phaser";
import { THEME } from "../config/theme.js";

export default class AnimatedBackground {
  constructor(scene) {
    this.scene = scene;

    this.bricks = [];

    this.colors = [
      0x38bdf8, 0x6366f1, 0x22c55e, 0xf59e0b, 0xef4444, 0xa855f7, 0x14b8a6,
    ];

    this.background = scene.add.graphics().setDepth(-100);

    this.drawBackground();

    this.createFloatingBricks();
  }

  drawBackground() {
    const width = this.scene.scale.width;
    const height = this.scene.scale.height;

    this.background.clear();

    this.background.fillGradientStyle(
      0x080b16,
      0x111b35,
      0x080b16,
      0x15132b,
      1,
    );

    this.background.fillRect(0, 0, width, height);

    // Decorative background grid.
    this.background.lineStyle(1, THEME.COLORS.PRIMARY, 0.035);

    const gridSize = 45;

    for (let x = 0; x < width; x += gridSize) {
      this.background.lineBetween(x, 0, x, height);
    }

    for (let y = 0; y < height; y += gridSize) {
      this.background.lineBetween(0, y, width, y);
    }
  }

  createFloatingBricks() {
    const width = this.scene.scale.width;
    const height = this.scene.scale.height;

    const count = Phaser.Math.Clamp(
      Math.floor((width * height) / 22000),
      12,
      45,
    );

    for (let i = 0; i < count; i++) {
      this.createBrick();
    }
  }

  createBrick() {
    const width = this.scene.scale.width;
    const height = this.scene.scale.height;

    const brickWidth = Phaser.Math.Between(30, 90);

    const brickHeight = Phaser.Math.Between(12, 30);

    const color = Phaser.Utils.Array.GetRandom(this.colors);

    const brick = this.scene.add
      .rectangle(
        Phaser.Math.Between(0, width),
        Phaser.Math.Between(0, height),
        brickWidth,
        brickHeight,
        color,
        Phaser.Math.FloatBetween(0.04, 0.13),
      )
      .setDepth(-90)
      .setRotation(Phaser.Math.FloatBetween(-0.5, 0.5));

    brick.floatSpeed = Phaser.Math.FloatBetween(10, 35);

    brick.rotationSpeed = Phaser.Math.FloatBetween(-0.15, 0.15);

    brick.horizontalSpeed = Phaser.Math.FloatBetween(-8, 8);

    this.bricks.push(brick);
  }

  update(delta) {
    const width = this.scene.scale.width;
    const height = this.scene.scale.height;

    const dt = delta / 1000;

    for (const brick of this.bricks) {
      brick.y -= brick.floatSpeed * dt;

      brick.x += brick.horizontalSpeed * dt;

      brick.rotation += brick.rotationSpeed * dt;

      if (brick.y < -60) {
        brick.y = height + 60;

        brick.x = Phaser.Math.Between(0, width);
      }

      if (brick.x < -100) {
        brick.x = width + 100;
      }

      if (brick.x > width + 100) {
        brick.x = -100;
      }
    }
  }

  resize() {
    this.drawBackground();

    for (const brick of this.bricks) {
      brick.destroy();
    }

    this.bricks = [];

    this.createFloatingBricks();
  }

  destroy() {
    for (const brick of this.bricks) {
      if (brick.active) {
        brick.destroy();
      }
    }

    this.bricks = [];

    if (this.background?.scene) {
      this.background.destroy();
    }
  }
}
