import Phaser from "phaser";

import Button from "./Button.js";
import StarRating from "./StarRating.js";
import ProgressBar from "./ProgressBar.js";

import { THEME } from "../config/theme.js";

export default class ResultPanel extends Phaser.GameObjects.Container {
  constructor(scene) {
    super(scene, 0, 0);

    this.gameScene = scene;

    this.result = null;

    this.buttons = [];

    this.displayedScore = 0;

    this.isLeaving = false;

    scene.add.existing(this);

    this.setDepth(30);

    this.createBackground();
    this.createHeader();
    this.createStars();
    this.createStatistics();
    this.createProgress();
    this.createButtons();
    this.createFooter();

    this.setVisible(false);
  }

  createBackground() {
    this.overlay = this.scene.add.graphics();

    this.panel = this.scene.add.graphics();

    this.add([this.overlay, this.panel]);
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

  createHeader() {
    this.title = this.createText(
      "LEVEL COMPLETE!",
      30,
      THEME.TEXT.SUCCESS,
      true,
    );

    this.subtitle = this.createText("LEVEL 1", 14, THEME.TEXT.SECONDARY, true);

    this.recordText = this.createText(
      "NEW PERSONAL BEST!",
      13,
      THEME.TEXT.WARNING,
      true,
    );

    this.recordText.setVisible(false);
  }

  createStars() {
    this.starRating = new StarRating(this.scene, 0, 0);

    this.add(this.starRating);
  }

  createStatistics() {
    this.statsBackground = this.scene.add.graphics();

    this.add(this.statsBackground);

    this.scoreLabel = this.createText(
      "FINAL SCORE",
      11,
      THEME.TEXT.SECONDARY,
      true,
    );

    this.scoreValue = this.createText("0", 32, THEME.TEXT.PRIMARY, true);

    this.bestLabel = this.createText("PERSONAL BEST", 11, THEME.TEXT.SECONDARY);

    this.bestValue = this.createText("0", 20, THEME.TEXT.WARNING, true);

    this.bricksLabel = this.createText(
      "BRICKS DESTROYED",
      11,
      THEME.TEXT.SECONDARY,
    );

    this.bricksValue = this.createText("0", 20, THEME.TEXT.PRIMARY, true);
  }

  createProgress() {
    this.progressLabel = this.createText(
      "LEVEL PROGRESS",
      11,
      THEME.TEXT.SECONDARY,
      true,
    );

    this.progressBar = new ProgressBar(this.scene, 0, 0, {
      width: 250,

      height: 10,

      fillColor: THEME.COLORS.SUCCESS,
    });

    this.add(this.progressBar);

    this.progressValue = this.createText("0%", 12, THEME.TEXT.SUCCESS, true);
  }

  createButtons() {
    this.primaryButton = this.addButton(
      "NEXT LEVEL",
      THEME.COLORS.SUCCESS,
      THEME.COLORS.SUCCESS_HOVER,

      () => {
        this.executeAction(this.result?.onPrimary);
      },
    );

    this.retryButton = this.addButton(
      "RETRY LEVEL",
      THEME.COLORS.PRIMARY,
      THEME.COLORS.PRIMARY_HOVER,

      () => {
        this.executeAction(this.result?.onRetry);
      },
    );

    this.levelsButton = this.addButton(
      "LEVELS",
      THEME.COLORS.PANEL_LIGHT,
      THEME.COLORS.BORDER,

      () => {
        this.executeAction(this.result?.onLevels);
      },
    );

    this.menuButton = this.addButton(
      "MAIN MENU",
      THEME.COLORS.PANEL_LIGHT,
      THEME.COLORS.BORDER,

      () => {
        this.executeAction(this.result?.onMenu);
      },
    );

    this.primaryButton.setSoundType("confirm");
    this.retryButton.setSoundType("confirm");
    this.levelsButton.setSoundType("back");
    this.menuButton.setSoundType("back");
  }

  addButton(text, color, hoverColor, onClick) {
    const button = new Button(this.scene, 0, 0, {
      width: 240,

      height: 44,

      text,

      color,

      hoverColor,

      fontSize: 14,

      onClick,
    });

    button.on(
      "pointerdown",

      (pointer, localX, localY, event) => {
        event?.stopPropagation();
      },
    );

    this.add(button);

    this.buttons.push(button);

    return button;
  }

  createFooter() {
    this.footer = this.createText("", 11, THEME.TEXT.SECONDARY);
  }

  show(result) {
    this.result = result;

    this.isLeaving = false;

    const won = Boolean(result.won);

    this.scene.tweens.killTweensOf(this);

    this.title.setText(result.title ?? (won ? "LEVEL COMPLETE!" : "GAME OVER"));

    this.title.setColor(won ? THEME.TEXT.SUCCESS : "#fb7185");

    this.subtitle.setText(`LEVEL ${result.level}`);

    this.recordText.setVisible(won && Boolean(result.newRecord));

    this.starRating.setVisible(won);

    this.starRating.setRating(
      won ? result.stars : 0,

      won && result.animate !== false,
    );

    this.bestValue.setText(
      Number(result.bestScore ?? 0).toLocaleString("en-US"),
    );

    this.bricksValue.setText(
      `${result.destroyedBricks} / ${result.totalBricks}`,
    );

    const progress =
      result.totalBricks > 0
        ? Phaser.Math.Clamp(result.destroyedBricks / result.totalBricks, 0, 1)
        : 0;

    this.progressBar.setProgress(0, false);

    this.progressBar.setProgress(progress, result.animate !== false);

    this.progressValue.setText(`${Math.round(progress * 100)}%`);

    this.primaryButton.setText(
      result.primaryText ?? (won ? "NEXT LEVEL" : "TRY AGAIN"),
    );

    this.retryButton.setVisible(won);

    this.retryButton.setEnabled(won);

    this.footer.setText(
      result.saved === false
        ? "Progress could not be saved"
        : won
          ? `${result.lives} lives remaining`
          : "Try again to improve your score!",
    );

    for (const button of this.buttons) {
      if (button.visible) {
        button.setEnabled(true);
      }
    }

    this.layout();

    this.setVisible(true);

    this.setAlpha(result.animate === false ? 1 : 0);

    if (result.animate !== false) {
      this.scene.tweens.add({
        targets: this,

        alpha: 1,

        duration: 250,

        ease: "Quad.easeOut",
      });
    }

    this.animateScore(
      result.score,

      result.animate !== false,
    );
  }

  animateScore(score, animate = true) {
    this.displayedScore = 0;

    if (!animate) {
      this.displayedScore = score;

      this.renderScore();

      return;
    }

    this.scene.tweens.add({
      targets: this,

      displayedScore: score,

      duration: 700,

      ease: "Quad.easeOut",

      onUpdate: () => {
        this.renderScore();
      },

      onComplete: () => {
        this.displayedScore = score;

        this.renderScore();
      },
    });
  }

  renderScore() {
    this.scoreValue.setText(
      Math.round(this.displayedScore).toLocaleString("en-US"),
    );
  }

  executeAction(action) {
    if (this.isLeaving || typeof action !== "function") {
      return;
    }

    this.isLeaving = true;

    for (const button of this.buttons) {
      button.setEnabled(false);
    }

    action();
  }

  executePrimaryAction() {
    this.executeAction(this.result?.onPrimary);
  }

  layout() {
    if (!this.result) return;

    const width = this.scene.scale.width;

    const height = this.scene.scale.height;

    const centerX = width / 2;

    const won = Boolean(this.result.won);

    const compact = height < 580;

    const landscape = width > height * 1.3 && width >= 600;

    this.overlay.clear();

    this.overlay.fillStyle(0x020617, 0.88);

    this.overlay.fillRect(0, 0, width, height);

    if (landscape) {
      this.layoutLandscape(width, height, won);

      return;
    }

    const panelWidth = Math.min(width - 20, 390);

    const panelHeight = Math.min(
      height - 16,

      won ? (compact ? 470 : 550) : compact ? 400 : 460,
    );

    const panelX = centerX - panelWidth / 2;

    const panelY = (height - panelHeight) / 2;

    this.drawPanel(panelX, panelY, panelWidth, panelHeight, won);

    const scale = Math.min(1, panelHeight / (won ? 550 : 460));

    const positionY = (value) => panelY + value * scale;

    this.title.setFontSize(Math.min(compact ? 23 : 29, panelWidth / 13));

    this.title.setPosition(centerX, positionY(32));

    this.subtitle.setPosition(centerX, positionY(58));

    this.starRating.resize(compact ? 40 : 50, compact ? 48 : 60);

    this.starRating.setPosition(centerX, positionY(104));

    this.recordText.setPosition(centerX, positionY(142));

    const statsTop = won ? 160 : 85;

    const statsHeight = 140 * scale;

    this.layoutStatistics(
      panelX + 14,

      positionY(statsTop),

      panelWidth - 28,

      statsHeight,
    );

    const progressY = positionY(won ? 325 : 250);

    this.layoutProgress(
      centerX,

      progressY,

      panelWidth - 60,
    );

    const buttonWidth = panelWidth - 36;

    const buttonHeight = Math.max(24, 42 * scale);

    const firstButtonY = positionY(won ? 375 : 305);

    this.primaryButton.resize(buttonWidth, buttonHeight);

    this.primaryButton.setPosition(centerX, firstButtonY);

    let navigationY = firstButtonY + buttonHeight + 8 * scale;

    if (won) {
      this.retryButton.resize(buttonWidth, buttonHeight);

      this.retryButton.setPosition(centerX, navigationY);

      navigationY += buttonHeight + 8 * scale;
    }

    const halfWidth = (buttonWidth - 8) / 2;

    this.levelsButton.resize(halfWidth, buttonHeight);

    this.menuButton.resize(halfWidth, buttonHeight);

    this.levelsButton.setPosition(centerX - (halfWidth + 8) / 2, navigationY);

    this.menuButton.setPosition(centerX + (halfWidth + 8) / 2, navigationY);

    for (const button of this.buttons) {
      button.label.setFontSize(compact ? 11 : 14);
    }

    this.footer.setPosition(
      centerX,

      panelY + panelHeight - 15,
    );
  }

  layoutLandscape(width, height, won) {
    const panelWidth = Math.min(width - 24, 720);

    const panelHeight = Math.min(height - 16, 390);

    const panelX = (width - panelWidth) / 2;

    const panelY = (height - panelHeight) / 2;

    const leftCenter = panelX + panelWidth * 0.25;

    const rightCenter = panelX + panelWidth * 0.75;

    const scale = panelHeight / 390;

    const positionY = (value) => panelY + value * scale;

    this.drawPanel(panelX, panelY, panelWidth, panelHeight, won);

    this.title.setFontSize(panelWidth < 600 ? 21 : 26);

    this.title.setPosition(width / 2, positionY(26));

    this.subtitle.setPosition(width / 2, positionY(50));

    this.starRating.resize(38, 48);

    this.starRating.setPosition(leftCenter, positionY(98));

    this.recordText.setPosition(leftCenter, positionY(135));

    const columnWidth = panelWidth / 2 - 30;

    this.layoutStatistics(
      leftCenter - columnWidth / 2,

      positionY(won ? 155 : 85),

      columnWidth,

      125 * scale,
    );

    this.layoutProgress(
      leftCenter,

      positionY(won ? 310 : 250),

      columnWidth - 20,
    );

    const buttonHeight = Math.max(24, 42 * scale);

    const visibleButtons = this.buttons.filter((button) => button.visible);

    visibleButtons.forEach((button, index) => {
      button.resize(columnWidth, buttonHeight);

      button.label.setFontSize(12);

      button.setPosition(
        rightCenter,

        positionY(100 + index * 55),
      );
    });

    this.footer.setPosition(width / 2, positionY(370));
  }

  drawPanel(x, y, width, height, won) {
    this.panel.clear();

    this.panel.fillStyle(THEME.COLORS.PANEL, 1);

    this.panel.fillRoundedRect(x, y, width, height, 16);

    this.panel.lineStyle(
      2,

      won ? THEME.COLORS.SUCCESS : THEME.COLORS.DANGER,

      0.55,
    );

    this.panel.strokeRoundedRect(x, y, width, height, 16);
  }

  layoutStatistics(x, y, width, height) {
    this.statsBackground.clear();

    this.statsBackground.fillStyle(THEME.COLORS.PANEL_LIGHT, 0.9);

    this.statsBackground.fillRoundedRect(x, y, width, height, 10);

    const centerX = x + width / 2;

    this.scoreLabel.setPosition(centerX, y + height * 0.13);

    this.scoreValue.setFontSize(height < 100 ? 23 : 30);

    this.scoreValue.setPosition(centerX, y + height * 0.34);

    const leftX = x + width * 0.25;

    const rightX = x + width * 0.75;

    const small = width < 290;

    this.bestLabel.setFontSize(small ? 9 : 11);

    this.bricksLabel.setFontSize(small ? 9 : 11);

    this.bestLabel.setPosition(leftX, y + height * 0.64);

    this.bricksLabel.setPosition(rightX, y + height * 0.64);

    this.bestValue.setPosition(leftX, y + height * 0.83);

    this.bricksValue.setPosition(rightX, y + height * 0.83);

    this.bestValue.setFontSize(height < 100 ? 14 : 20);

    this.bricksValue.setFontSize(height < 100 ? 14 : 20);
  }

  layoutProgress(centerX, y, width) {
    this.progressLabel.setPosition(centerX, y - 14);

    this.progressBar.resize(Math.max(1, width), 8);

    this.progressBar.setPosition(centerX, y);

    this.progressValue.setPosition(centerX, y + 15);
  }

  hide() {
    this.setVisible(false);

    this.starRating.clearAnimations();

    this.scene.tweens.killTweensOf(this);

    for (const button of this.buttons) {
      button.setEnabled(false);
    }
  }
}
