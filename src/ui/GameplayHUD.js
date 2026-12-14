import Phaser from "phaser";

import Button from "./Button.js";
import ProgressBar from "./ProgressBar.js";

import { THEME } from "../config/theme.js";
import { GAME_CONSTANTS } from "../config/gameConstants.js";

export default class GameplayHUD extends Phaser.GameObjects.Container {
  constructor(scene) {
    super(scene, 0, 0);

    this.gameScene = scene;

    this.displayedScore = 0;
    this.targetScore = 0;

    this.previousLives = null;

    this.maxLives = GAME_CONSTANTS.POWER_UPS.MAX_LIVES;

    this.scoreTween = null;

    scene.add.existing(this);

    this.setDepth(11);

    this.createBackground();
    this.createNavigation();
    this.createLevelIndicator();
    this.createScoreIndicator();
    this.createLivesIndicator();
    this.createBrickIndicator();
    this.createProgressIndicator();

    this.layout();

    this.refresh(false);
  }

  createBackground() {
    this.background = this.scene.add.graphics();

    this.add(this.background);
  }

  createNavigation() {
    this.backButton = new Button(this.scene, 0, 0, {
      width: 70,
      height: 30,

      text: "‹ LEVELS",

      soundType: "back",

      fontSize: 11,

      color: THEME.COLORS.PANEL_LIGHT,

      hoverColor: THEME.COLORS.BORDER,

      textColor: THEME.TEXT.ACCENT,

      onClick: () => {
        this.gameScene.returnToLevels();
      },
    });

    this.pauseButton = new Button(this.scene, 0, 0, {
      width: 70,
      height: 30,

      text: "Ⅱ PAUSE",

      soundType: "none",

      fontSize: 11,

      color: THEME.COLORS.SECONDARY,

      hoverColor: THEME.COLORS.SECONDARY_HOVER,

      onClick: () => {
        this.gameScene.pauseController?.pause();
      },
    });

    for (const button of [this.backButton, this.pauseButton]) {
      button.on("pointerdown", (pointer, localX, localY, event) => {
        event?.stopPropagation();
      });

      this.add(button);
    }
  }

  createLevelIndicator() {
    this.levelLabel = this.createText("LEVEL", 10, THEME.TEXT.SECONDARY);

    this.levelValue = this.createText("1", 22, THEME.TEXT.ACCENT, true);
  }

  createScoreIndicator() {
    this.scoreLabel = this.createText("SCORE", 10, THEME.TEXT.SECONDARY);

    this.scoreValue = this.createText("0", 20, THEME.TEXT.PRIMARY, true);
  }

  createLivesIndicator() {
    this.livesLabel = this.createText("LIVES", 10, THEME.TEXT.SECONDARY);

    this.hearts = [];

    for (let i = 0; i < this.maxLives; i++) {
      const heart = this.createText("♥", 17, "#fb7185", true);

      this.hearts.push(heart);
    }
  }

  createBrickIndicator() {
    this.bricksLabel = this.createText("BRICKS LEFT", 10, THEME.TEXT.SECONDARY);

    this.bricksValue = this.createText("0", 18, THEME.TEXT.PRIMARY, true);
  }

  createProgressIndicator() {
    this.progressBar = new ProgressBar(this.scene, 0, 0, {
      width: 160,

      height: 7,

      fillColor: THEME.COLORS.SUCCESS,
    });

    this.add(this.progressBar);

    this.progressText = this.createText("0%", 10, THEME.TEXT.SUCCESS, true);
  }

  createText(text, fontSize, color, bold = false) {
    const object = this.scene.add
      .text(0, 0, text, {
        fontFamily: THEME.FONT.FAMILY,

        fontSize: `${fontSize}px`,

        fontStyle: bold ? "bold" : "normal",

        color,

        align: "center",
      })
      .setOrigin(0.5);

    this.add(object);

    return object;
  }

  drawBackground() {
    const game = this.gameScene;

    const width = game.playWidth;

    const height = game.playTop;

    this.background.clear();

    this.background.fillStyle(THEME.COLORS.BACKGROUND, 1);

    this.background.fillRect(game.left, 0, width, height);

    this.background.fillStyle(THEME.COLORS.PANEL, 0.65);

    this.background.fillRect(game.left, 0, width, height - 3);

    this.background.lineStyle(2, THEME.COLORS.PRIMARY, 0.45);

    this.background.lineBetween(game.left, height - 1, game.right, height - 1);
  }

  layout() {
    this.drawBackground();

    if (this.gameScene.playWidth < 500) {
      this.layoutCompact();
    } else {
      this.layoutWide();
    }
  }

  layoutWide() {
    const game = this.gameScene;

    const width = game.playWidth;

    const left = game.left;

    const right = game.right;

    const centerX = left + width / 2;

    const levelX = left + width * 0.27;

    const scoreX = centerX;

    const bricksX = left + width * 0.73;

    // Navigation buttons.
    this.backButton.resize(76, 30);

    this.backButton.setPosition(left + 45, 23);

    this.backButton.label.setFontSize(11);

    this.pauseButton.resize(76, 30);

    this.pauseButton.setPosition(right - 45, 23);

    this.pauseButton.label.setFontSize(11);

    // Level.
    this.levelLabel.setPosition(levelX, 12);

    this.levelValue.setPosition(levelX, 31);

    this.levelValue.setFontSize(22);

    // Score.
    this.scoreLabel.setPosition(scoreX, 12);

    this.scoreValue.setPosition(scoreX, 31);

    this.scoreValue.setFontSize(21);

    // Remaining bricks.
    this.bricksLabel.setFontSize(10);

    this.bricksLabel.setPosition(bricksX, 12);

    this.bricksValue.setPosition(bricksX, 31);

    this.bricksValue.setFontSize(20);

    // Lives.
    const livesX = left + width * 0.17;

    this.livesLabel.setPosition(livesX, 51);

    this.layoutHearts(livesX, 69, 17, 18);

    // Level progress.
    this.progressBar.resize(Math.min(width * 0.38, 320), 8);

    this.progressBar.setPosition(centerX, 69);

    this.progressText.setPosition(centerX, 52);
  }

  layoutCompact() {
    const game = this.gameScene;

    const width = game.playWidth;

    const left = game.left;

    const right = game.right;

    const centerX = left + width / 2;

    const small = width < 350;

    const buttonWidth = small ? 48 : 60;

    // Levels button.
    this.backButton.resize(buttonWidth, 30);

    this.backButton.label.setFontSize(small ? 8 : 10);

    this.backButton.setPosition(left + buttonWidth / 2 + 5, 21);

    // Pause button.
    this.pauseButton.resize(buttonWidth, 30);

    this.pauseButton.label.setFontSize(small ? 9 : 10);

    this.pauseButton.setPosition(right - buttonWidth / 2 - 5, 21);

    // Level.
    const levelX = left + width * 0.34;

    this.levelLabel.setPosition(levelX, 10);

    this.levelValue.setPosition(levelX, 28);

    this.levelValue.setFontSize(18);

    // Score.
    const scoreX = left + width * 0.65;

    this.scoreLabel.setPosition(scoreX, 10);

    this.scoreValue.setPosition(scoreX, 28);

    this.scoreValue.setFontSize(small ? 14 : 17);

    // Lives.
    const livesX = left + width * 0.19;

    this.livesLabel.setPosition(livesX, 46);

    this.layoutHearts(livesX, 65, small ? 13 : 15, small ? 13 : 16);

    // Bricks.
    const bricksX = right - width * 0.17;

    this.bricksLabel.setPosition(bricksX, 46);

    this.bricksLabel.setFontSize(small ? 8 : 10);

    this.bricksValue.setPosition(bricksX, 65);

    this.bricksValue.setFontSize(16);

    // Progress.
    this.progressBar.resize(width * 0.28, 7);

    this.progressBar.setPosition(centerX, 70);

    this.progressText.setPosition(centerX, 54);
  }

  layoutHearts(centerX, y, fontSize, spacing) {
    const totalWidth = (this.hearts.length - 1) * spacing;

    const startX = centerX - totalWidth / 2;

    this.hearts.forEach((heart, index) => {
      heart.setFontSize(fontSize);

      heart.setPosition(startX + index * spacing, y);
    });
  }

  refresh(animate = true) {
    const game = this.gameScene;

    const level = game.levelManager.getCurrentLevel();

    const score = game.gameState.score;

    const lives = game.gameState.lives;

    const remainingBricks = game.brickManager.remainingBricks;

    const totalBricks = game.levelData.breakableBricks;

    this.levelValue.setText(String(level));

    this.updateScore(score, animate);

    this.updateLives(lives, animate);

    this.bricksValue.setText(String(remainingBricks));

    const progress =
      totalBricks > 0
        ? Phaser.Math.Clamp((totalBricks - remainingBricks) / totalBricks, 0, 1)
        : 0;

    this.progressBar.setProgress(progress, animate);

    this.progressText.setText(`${Math.round(progress * 100)}%`);

    const finished =
      game.gameState.isGameOver() || game.gameState.isLevelComplete();

    this.pauseButton.setEnabled(!finished);
  }

  updateScore(score, animate = true) {
    if (score === this.targetScore && animate) {
      return;
    }

    this.targetScore = score;

    if (this.scoreTween) {
      this.scoreTween.stop();

      this.scoreTween = null;
    }

    if (!animate) {
      this.displayedScore = score;

      this.renderScore();

      return;
    }

    this.scoreTween = this.scene.tweens.add({
      targets: this,

      displayedScore: score,

      duration: 220,

      ease: "Quad.easeOut",

      onUpdate: () => {
        this.renderScore();
      },

      onComplete: () => {
        this.displayedScore = score;

        this.renderScore();

        this.scoreTween = null;
      },
    });

    this.animateScoreValue();
  }

  renderScore() {
    const score = Math.round(this.displayedScore);

    this.scoreValue.setText(score.toLocaleString("en-US"));
  }

  animateScoreValue() {
    this.scene.tweens.killTweensOf(this.scoreValue);

    this.scoreValue.setScale(1.12);

    this.scoreValue.setColor(THEME.TEXT.SUCCESS);

    this.scene.tweens.add({
      targets: this.scoreValue,

      scaleX: 1,

      scaleY: 1,

      duration: 220,

      ease: "Quad.easeOut",

      onComplete: () => {
        this.scoreValue.setColor(THEME.TEXT.PRIMARY);
      },
    });
  }

  updateLives(lives, animate = true) {
    const currentLives = Phaser.Math.Clamp(lives, 0, this.maxLives);

    this.hearts.forEach((heart, index) => {
      const isActive = index < currentLives;

      heart.setText(isActive ? "♥" : "♡");

      heart.setColor(isActive ? "#fb7185" : "#475569");

      if (animate && this.previousLives !== null) {
        const wasActive = index < this.previousLives;

        if (wasActive !== isActive) {
          this.animateHeart(heart, isActive);
        }
      }
    });

    this.previousLives = currentLives;
  }

  animateHeart(heart, gainedLife) {
    this.scene.tweens.killTweensOf(heart);

    heart.setScale(gainedLife ? 1.5 : 0.5);

    this.scene.tweens.add({
      targets: heart,

      scaleX: 1,

      scaleY: 1,

      duration: 250,

      ease: "Back.easeOut",
    });
  }
}
