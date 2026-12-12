import Phaser from "phaser";

import SettingsManager from "../systems/SettingsManager.js";

export default class LoadingScene extends Phaser.Scene {
  constructor() {
    super("LoadingScene");
  }

  init() {
    this.loadingProgress = 0;
    this.displayedProgress = 0;

    this.elapsed = 0;

    this.assetsLoaded = false;
    this.isLeaving = false;

    this.settings = SettingsManager.load();
  }

  preload() {
    this.createInterface();

    this.load.on("progress", this.handleProgress, this);

    this.load.on("fileprogress", this.handleFileProgress, this);

    this.load.on("loaderror", this.handleLoadError, this);

    this.load.once("complete", this.handleLoadComplete, this);

    // ==========================================
    // LOAD SHARED GAME ASSETS HERE
    // ==========================================

    // Future examples:
    //
    // this.load.image("logo", "assets/logo.png");
    // this.load.audio("brick-hit", "audio/brick-hit.mp3");
    // this.load.audio("background-music", "audio/music.mp3");

    this.events.once("shutdown", this.handleShutdown, this);
  }

  create() {
    this.assetsLoaded = true;
    this.loadingProgress = 1;

    this.statusText.setText("Ready to play!");

    this.scale.on("resize", this.handleResize, this);

    if (!this.settings.visualEffectsEnabled) {
      this.displayedProgress = 1;

      this.drawProgress();

      this.finishLoading();
    }
  }

  // ==========================================
  // INTERFACE
  // ==========================================

  createInterface() {
    this.background = this.add.graphics();

    this.decoration = this.add.graphics();

    this.animationGraphics = this.add.graphics();

    this.progressGraphics = this.add.graphics();

    this.title = this.add
      .text(0, 0, "BRICK BREAKER", {
        fontFamily: "Arial",
        fontSize: "42px",
        fontStyle: "bold",
        color: "#ffffff",
        stroke: "#0f172a",
        strokeThickness: 5,
      })
      .setOrigin(0.5);

    this.subtitle = this.add
      .text(0, 0, "BREAK • BOUNCE • CONQUER", {
        fontFamily: "Arial",
        fontSize: "12px",
        fontStyle: "bold",
        color: "#38bdf8",
      })
      .setOrigin(0.5);

    this.statusText = this.add
      .text(0, 0, "Initializing game...", {
        fontFamily: "Arial",
        fontSize: "13px",
        color: "#94a3b8",
      })
      .setOrigin(0.5);

    this.percentageText = this.add
      .text(0, 0, "0%", {
        fontFamily: "Arial",
        fontSize: "18px",
        fontStyle: "bold",
        color: "#ffffff",
      })
      .setOrigin(0.5);

    this.footer = this.add
      .text(0, 0, "200 LEVELS • ENDLESS POSSIBILITIES", {
        fontFamily: "Arial",
        fontSize: "10px",
        color: "#64748b",
      })
      .setOrigin(0.5);

    this.layout();
  }

  // ==========================================
  // RESPONSIVE LAYOUT
  // ==========================================

  layout() {
    const width = this.scale.width;
    const height = this.scale.height;

    const centerX = width / 2;

    const compact = height < 500;

    this.centerX = centerX;

    this.animationY = height * 0.29;

    this.progressWidth = Math.min(width * 0.76, 360);

    this.progressHeight = compact ? 8 : 12;

    this.progressY = height * 0.72;

    this.title.setFontSize(Math.min(compact ? 32 : 48, width / 9.5));

    this.title.setPosition(centerX, height * 0.48);

    this.subtitle.setFontSize(Math.min(12, width / 30));

    this.subtitle.setPosition(centerX, height * 0.55);

    this.percentageText.setPosition(centerX, this.progressY - 25);

    this.statusText.setPosition(centerX, this.progressY + 28);

    this.footer.setPosition(centerX, height - 22);

    this.drawBackground();

    this.drawDecorations();

    this.drawProgress();

    this.drawAnimation();
  }

  // ==========================================
  // BACKGROUND
  // ==========================================

  drawBackground() {
    const width = this.scale.width;
    const height = this.scale.height;

    this.background.clear();

    this.background.fillGradientStyle(
      0x080b16,
      0x101827,
      0x020617,
      0x080b16,
      1,
    );

    this.background.fillRect(0, 0, width, height);

    this.background.lineStyle(1, 0x38bdf8, 0.035);

    const gridSize = 40;

    for (let x = 0; x < width; x += gridSize) {
      this.background.lineBetween(x, 0, x, height);
    }

    for (let y = 0; y < height; y += gridSize) {
      this.background.lineBetween(0, y, width, y);
    }

    // Soft central glow.
    for (let i = 8; i >= 1; i--) {
      this.background.fillStyle(0x38bdf8, 0.006);

      this.background.fillCircle(width / 2, height * 0.35, i * 35);
    }
  }

  // ==========================================
  // DECORATIVE BRICKS
  // ==========================================

  drawDecorations() {
    this.decoration.clear();

    const width = this.scale.width;
    const height = this.scale.height;

    const colors = [0x38bdf8, 0x6366f1, 0x22c55e, 0xfacc15, 0xf97316];

    const brickWidth = Math.min(42, width * 0.085);

    const brickHeight = Math.min(15, height * 0.035);

    const gap = 5;

    const columns = 5;

    const totalWidth = columns * brickWidth + (columns - 1) * gap;

    const startX = this.centerX - totalWidth / 2;

    const startY = this.animationY - brickHeight * 2.5;

    for (let row = 0; row < 2; row++) {
      for (let column = 0; column < columns; column++) {
        const x = startX + column * (brickWidth + gap);

        const y = startY + row * (brickHeight + gap);

        const color = colors[(column + row) % colors.length];

        this.decoration.fillStyle(color, 0.12);

        this.decoration.fillRoundedRect(
          x - 2,
          y - 2,
          brickWidth + 4,
          brickHeight + 4,
          4,
        );

        this.decoration.fillStyle(color, 0.95);

        this.decoration.fillRoundedRect(x, y, brickWidth, brickHeight, 3);

        this.decoration.fillStyle(0xffffff, 0.2);

        this.decoration.fillRoundedRect(x + 3, y + 2, brickWidth - 6, 3, 1);
      }
    }
  }

  // ==========================================
  // PADDLE AND BALL ANIMATION
  // ==========================================

  drawAnimation() {
    this.animationGraphics.clear();

    const width = this.scale.width;
    const height = this.scale.height;

    const time = this.settings.visualEffectsEnabled ? this.elapsed : 0;

    const amplitude = Math.min(75, width * 0.18);

    const paddleWidth = Math.min(82, width * 0.2);

    const paddleHeight = 8;

    const paddleX = this.centerX + Math.sin(time * 0.003) * amplitude;

    const paddleY = this.animationY + Math.min(65, height * 0.1);

    const bounceHeight = Math.min(45, height * 0.075);

    const ballX = paddleX;

    const ballY =
      paddleY - 13 - Math.abs(Math.sin(time * 0.006)) * bounceHeight;

    // Paddle glow.
    this.animationGraphics.fillStyle(0x38bdf8, 0.12);

    this.animationGraphics.fillRoundedRect(
      paddleX - paddleWidth / 2 - 5,
      paddleY - 5,
      paddleWidth + 10,
      paddleHeight + 10,
      7,
    );

    // Paddle.
    this.animationGraphics.fillStyle(0x38bdf8, 1);

    this.animationGraphics.fillRoundedRect(
      paddleX - paddleWidth / 2,
      paddleY,
      paddleWidth,
      paddleHeight,
      4,
    );

    // Paddle highlight.
    this.animationGraphics.fillStyle(0xffffff, 0.5);

    this.animationGraphics.fillRoundedRect(
      paddleX - paddleWidth / 2 + 5,
      paddleY + 1,
      paddleWidth - 10,
      2,
      1,
    );

    // Ball glow.
    this.animationGraphics.fillStyle(0x38bdf8, 0.12);

    this.animationGraphics.fillCircle(ballX, ballY, 14);

    this.animationGraphics.fillStyle(0x38bdf8, 0.25);

    this.animationGraphics.fillCircle(ballX, ballY, 9);

    // Ball.
    this.animationGraphics.fillStyle(0xffffff, 1);

    this.animationGraphics.fillCircle(ballX, ballY, 5);
  }

  // ==========================================
  // LOADING PROGRESS
  // ==========================================

  handleProgress(value) {
    this.loadingProgress = Phaser.Math.Clamp(value, 0, 1);
  }

  handleFileProgress(file) {
    this.statusText.setText(`Loading ${file.key}...`);
  }

  handleLoadError(file) {
    console.warn(`Unable to load asset: ${file.key}`);
  }

  handleLoadComplete() {
    this.assetsLoaded = true;

    this.loadingProgress = 1;

    this.statusText.setText("Ready to play!");
  }

  drawProgress() {
    this.progressGraphics.clear();

    const width = this.progressWidth;
    const height = this.progressHeight;

    const x = this.centerX - width / 2;

    const y = this.progressY - height / 2;

    const progress = Phaser.Math.Clamp(this.displayedProgress, 0, 1);

    this.progressGraphics.fillStyle(0x1e293b, 1);

    this.progressGraphics.fillRoundedRect(x, y, width, height, height / 2);

    if (progress > 0) {
      const filledWidth = width * progress;

      this.progressGraphics.fillStyle(0x38bdf8, 1);

      this.progressGraphics.fillRoundedRect(
        x,
        y,
        filledWidth,
        height,
        Math.min(height / 2, filledWidth / 2),
      );
    }

    this.progressGraphics.lineStyle(1, 0x475569, 0.7);

    this.progressGraphics.strokeRoundedRect(x, y, width, height, height / 2);

    this.percentageText.setText(`${Math.floor(progress * 100)}%`);
  }

  // ==========================================
  // COMPLETE LOADING
  // ==========================================

  finishLoading() {
    if (this.isLeaving) return;

    this.isLeaving = true;

    if (!this.settings.visualEffectsEnabled) {
      this.scene.start("MainMenuScene");
      return;
    }

    this.cameras.main.fadeOut(220, 8, 11, 22);

    this.cameras.main.once("camerafadeoutcomplete", () => {
      this.scene.start("MainMenuScene");
    });
  }

  // ==========================================
  // RESIZE
  // ==========================================

  handleResize() {
    if (this.isLeaving) return;

    this.layout();
  }

  // ==========================================
  // UPDATE LOOP
  // ==========================================

  update(time, delta) {
    if (this.isLeaving) return;

    this.elapsed += delta;

    if (this.settings.visualEffectsEnabled) {
      this.drawAnimation();
    }

    // Smoothly display actual loader progress.
    const difference = this.loadingProgress - this.displayedProgress;

    if (Math.abs(difference) > 0.001) {
      this.displayedProgress += difference * Math.min(1, delta / 65);
    } else {
      this.displayedProgress = this.loadingProgress;
    }

    if (this.assetsLoaded && this.displayedProgress >= 0.99) {
      this.displayedProgress = 1;

      this.drawProgress();

      this.finishLoading();

      return;
    }

    this.drawProgress();
  }

  // ==========================================
  // CLEANUP
  // ==========================================

  handleShutdown() {
    this.scale.off("resize", this.handleResize, this);

    this.load.off("progress", this.handleProgress, this);

    this.load.off("fileprogress", this.handleFileProgress, this);

    this.load.off("loaderror", this.handleLoadError, this);

    this.load.off("complete", this.handleLoadComplete, this);
  }
}
