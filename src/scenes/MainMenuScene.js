import Phaser from "phaser";

import Button from "../ui/Button.js";
import AnimatedBackground from "../ui/AnimatedBackground.js";

import ProgressManager from "../systems/ProgressManager.js";
import TransitionFactory from "../systems/TransitionFactory.js";
import SettingsManager from "../systems/SettingsManager.js";

import { THEME } from "../config/theme.js";
import { GAME_CONSTANTS } from "../config/gameConstants.js";
import { TRANSITION_CONFIG } from "../config/transitionConfig.js";

export default class MainMenuScene extends Phaser.Scene {
  constructor() {
    super("MainMenuScene");
  }

  create() {
    this.stats = ProgressManager.getStats();

    this.menuButtons = [];
    this.isNavigating = false;

    this.backgroundEffect = new AnimatedBackground(this);

    this.transitions = TransitionFactory.create(this);

    this.createTitle();
    this.createButtons();
    this.createStatistics();
    this.createFooter();
    this.createNotification();

    this.layout();

    this.createEntranceAnimation();

    this.scale.on("resize", this.handleResize, this);

    this.events.once("shutdown", () => {
      this.scale.off("resize", this.handleResize, this);

      this.notificationTimer?.remove(false);

      this.backgroundEffect?.destroy();
    });
  }

  createTitle() {
    this.title = this.add
      .text(0, 0, "BRICK\nBREAKER", {
        fontFamily: THEME.FONT.FAMILY,
        fontSize: "64px",
        fontStyle: "bold",
        color: THEME.TEXT.PRIMARY,
        align: "center",
        lineSpacing: -6,
        stroke: "#0f172a",
        strokeThickness: 5,
      })
      .setOrigin(0.5);

    this.title.setShadow(0, 5, "#38bdf8", 20, true, true);

    this.subtitle = this.add
      .text(0, 0, "BREAK. BOUNCE. CONQUER.", {
        fontFamily: THEME.FONT.FAMILY,
        fontSize: "13px",
        fontStyle: "bold",
        color: THEME.TEXT.ACCENT,
        align: "center",
      })
      .setOrigin(0.5);
  }

  createButtons() {
    this.playButton = new Button(this, 0, 0, {
      text: "PLAY",
      soundType: "confirm",
      color: THEME.COLORS.PRIMARY,
      hoverColor: THEME.COLORS.PRIMARY_HOVER,
      textColor: "#082f49",

      onClick: () => {
        this.openLevelSelection();
      },
    });

    this.continueButton = new Button(this, 0, 0, {
      text: `CONTINUE — LEVEL ` + this.stats.highestUnlockedLevel,
      soundType: "confirm",

      color: THEME.COLORS.SUCCESS,
      hoverColor: THEME.COLORS.SUCCESS_HOVER,
      textColor: "#052e16",

      onClick: () => {
        this.continueGame();
      },
    });

    this.modesButton = new Button(this, 0, 0, {
      text: "GAME MODES",
      color: THEME.COLORS.SECONDARY,
      hoverColor: THEME.COLORS.SECONDARY_HOVER,

      onClick: () => {
        this.showNotification("More game modes coming soon!");
      },
    });

    this.settingsButton = new Button(this, 0, 0, {
      text: "SETTINGS",
      color: THEME.COLORS.PANEL_LIGHT,
      hoverColor: THEME.COLORS.BORDER,

      onClick: () => {
        this.navigateTo("SettingsScene", {
          returnScene: "MainMenuScene",
          overlayMode: false,
        });
      },
    });

    this.menuButtons = [
      this.playButton,
      this.continueButton,
      this.modesButton,
      this.settingsButton,
    ];
  }

  createStatistics() {
    this.statsPanel = this.add.graphics();

    this.statsTitle = this.add
      .text(0, 0, "YOUR PROGRESS", {
        fontFamily: THEME.FONT.FAMILY,
        fontSize: "12px",
        fontStyle: "bold",
        color: THEME.TEXT.SECONDARY,
      })
      .setOrigin(0.5);

    this.levelsValue = this.createStatValue(
      `${this.stats.completedLevels}/${GAME_CONSTANTS.LEVELS.TOTAL_LEVELS}`,
      THEME.TEXT.ACCENT,
    );

    this.levelsLabel = this.createStatLabel("LEVELS");

    this.starsValue = this.createStatValue(
      String(this.stats.totalStars),
      THEME.TEXT.WARNING,
    );

    this.starsLabel = this.createStatLabel("STARS");

    this.scoreValue = this.createStatValue(
      this.formatNumber(this.stats.totalScore),
      THEME.TEXT.SUCCESS,
    );

    this.scoreLabel = this.createStatLabel("TOTAL SCORE");

    this.progressBar = this.add.graphics();

    this.progressText = this.add
      .text(0, 0, "", {
        fontFamily: THEME.FONT.FAMILY,
        fontSize: "11px",
        color: THEME.TEXT.SECONDARY,
      })
      .setOrigin(0.5);
  }

  createStatValue(value, color) {
    return this.add
      .text(0, 0, value, {
        fontFamily: THEME.FONT.FAMILY,
        fontSize: "22px",
        fontStyle: "bold",
        color,
      })
      .setOrigin(0.5);
  }

  createStatLabel(text) {
    return this.add
      .text(0, 0, text, {
        fontFamily: THEME.FONT.FAMILY,
        fontSize: "10px",
        fontStyle: "bold",
        color: THEME.TEXT.SECONDARY,
      })
      .setOrigin(0.5);
  }

  formatNumber(value) {
    if (value >= 1000000) {
      return `${(value / 1000000).toFixed(1)}M`;
    }

    if (value >= 1000) {
      return `${(value / 1000).toFixed(1)}K`;
    }

    return String(value);
  }

  createFooter() {
    this.footer = this.add
      .text(
        0,
        0,
        `${GAME_CONSTANTS.LEVELS.TOTAL_LEVELS} LEVELS  •  8 BRICK TYPES  •  7 POWER-UPS`,
        {
          fontFamily: THEME.FONT.FAMILY,
          fontSize: "10px",
          color: THEME.TEXT.MUTED,
          align: "center",
        },
      )
      .setOrigin(0.5);
  }

  createNotification() {
    this.notificationBackground = this.add
      .graphics()
      .setDepth(100)
      .setVisible(false);

    this.notificationText = this.add
      .text(0, 0, "", {
        fontFamily: THEME.FONT.FAMILY,
        fontSize: "14px",
        fontStyle: "bold",
        color: THEME.TEXT.PRIMARY,
        align: "center",
      })
      .setOrigin(0.5)
      .setDepth(101)
      .setVisible(false);
  }

  showNotification(message) {
    this.notificationTimer?.remove(false);

    const width = this.scale.width;
    const height = this.scale.height;

    const notificationWidth = Math.min(width - 24, 360);

    const notificationHeight = 52;

    const x = (width - notificationWidth) / 2;

    const y = height - notificationHeight - 18;

    this.notificationBackground.clear();

    this.notificationBackground.fillStyle(THEME.COLORS.PANEL_LIGHT, 0.98);

    this.notificationBackground.fillRoundedRect(
      x,
      y,
      notificationWidth,
      notificationHeight,
      12,
    );

    this.notificationBackground.lineStyle(1, THEME.COLORS.PRIMARY, 0.5);

    this.notificationBackground.strokeRoundedRect(
      x,
      y,
      notificationWidth,
      notificationHeight,
      12,
    );

    this.notificationText.setText(message);

    this.notificationText.setWordWrapWidth(notificationWidth - 20);

    this.notificationText.setPosition(width / 2, y + notificationHeight / 2);

    this.notificationBackground.setVisible(true);

    this.notificationText.setVisible(true);

    this.notificationTimer = this.time.delayedCall(2500, () => {
      this.notificationBackground.setVisible(false);

      this.notificationText.setVisible(false);
    });
  }

  layout() {
    const width = this.scale.width;
    const height = this.scale.height;

    const centerX = width / 2;

    const landscape = width > height * 1.3 && width >= 650;

    if (landscape) {
      this.layoutLandscape(width, height);
    } else {
      this.layoutPortrait(width, height, centerX);
    }

    this.footer.setPosition(centerX, height - 13);

    this.footer.setFontSize(width < 380 ? "8px" : "10px");

    this.footer.setVisible(height >= 350);
  }

  layoutPortrait(width, height, centerX) {
    const compact = height < 650;

    const buttonWidth = Math.min(width - 40, THEME.BUTTON.MAX_WIDTH);

    const buttonHeight = compact ? 42 : 54;

    const buttonGap = compact ? 9 : 13;

    const titleSize = Math.min(compact ? 44 : 68, width * 0.15);

    this.title.setText("BRICK\nBREAKER");

    this.title.setFontSize(titleSize);

    const titleY = compact ? 65 : height * 0.17;

    this.title.setPosition(centerX, titleY);

    this.subtitle.setPosition(centerX, titleY + this.title.height / 2 + 18);

    this.subtitle.setFontSize(compact ? "10px" : "13px");

    const firstButtonY = this.subtitle.y + (compact ? 35 : 52);

    this.menuButtons.forEach((button, index) => {
      button.resize(buttonWidth, buttonHeight);

      button.label.setFontSize(compact ? "14px" : "18px");

      button.setPosition(
        centerX,
        firstButtonY + index * (buttonHeight + buttonGap),
      );
    });

    const statsY = this.settingsButton.y + buttonHeight / 2 + 22;

    const statsHeight = compact ? 110 : 130;

    this.layoutStatistics(centerX, statsY, buttonWidth, statsHeight);

    this.setStatisticsVisible(statsY + statsHeight < height - 24);
  }

  layoutLandscape(width, height) {
    const contentWidth = Math.min(width - 48, 1000);

    const left = (width - contentWidth) / 2;

    const leftCenter = left + contentWidth * 0.25;

    const rightCenter = left + contentWidth * 0.75;

    const compact = height < 450;

    const buttonWidth = Math.min(contentWidth * 0.43, 340);

    const buttonHeight = compact ? 42 : 54;

    const buttonGap = compact ? 9 : 14;

    const titleSize = Math.min(compact ? 48 : 76, contentWidth * 0.1);

    this.title.setText("BRICK\nBREAKER");

    this.title.setFontSize(titleSize);

    this.title.setPosition(leftCenter, height * 0.32);

    this.subtitle.setPosition(
      leftCenter,
      this.title.y + this.title.height / 2 + 18,
    );

    this.subtitle.setFontSize(compact ? "10px" : "13px");

    const totalButtonsHeight =
      buttonHeight * this.menuButtons.length +
      buttonGap * (this.menuButtons.length - 1);

    const firstButtonY = (height - totalButtonsHeight) / 2 + buttonHeight / 2;

    this.menuButtons.forEach((button, index) => {
      button.resize(buttonWidth, buttonHeight);

      button.label.setFontSize(compact ? "14px" : "18px");

      button.setPosition(
        rightCenter,
        firstButtonY + index * (buttonHeight + buttonGap),
      );
    });

    const statsY = this.subtitle.y + 25;

    const statsHeight = compact ? 105 : 130;

    this.layoutStatistics(leftCenter, statsY, buttonWidth, statsHeight);

    this.setStatisticsVisible(statsY + statsHeight < height - 24);
  }

  layoutStatistics(centerX, y, width, height) {
    const left = centerX - width / 2;

    const compact = height < 120;

    this.statsPanel.clear();

    this.statsPanel.fillStyle(THEME.COLORS.PANEL, 0.85);

    this.statsPanel.fillRoundedRect(left, y, width, height, 14);

    this.statsPanel.lineStyle(1, THEME.COLORS.BORDER, 0.8);

    this.statsPanel.strokeRoundedRect(left, y, width, height, 14);

    this.statsTitle.setPosition(centerX, y + 15);

    const positions = [left + width / 6, centerX, left + (width * 5) / 6];

    const valueY = y + (compact ? 38 : 45);

    const labelY = y + (compact ? 56 : 68);

    this.levelsValue.setPosition(positions[0], valueY);

    this.starsValue.setPosition(positions[1], valueY);

    this.scoreValue.setPosition(positions[2], valueY);

    this.levelsLabel.setPosition(positions[0], labelY);

    this.starsLabel.setPosition(positions[1], labelY);

    this.scoreLabel.setPosition(positions[2], labelY);

    const valueSize = compact ? 18 : 22;

    this.levelsValue.setFontSize(valueSize);
    this.starsValue.setFontSize(valueSize);
    this.scoreValue.setFontSize(valueSize);

    const progress = Phaser.Math.Clamp(
      this.stats.completedLevels / GAME_CONSTANTS.LEVELS.TOTAL_LEVELS,
      0,
      1,
    );

    const barWidth = width - 28;

    const barX = left + 14;

    const barY = y + height - 30;

    const barHeight = 7;

    this.progressBar.clear();

    this.progressBar.fillStyle(THEME.COLORS.BORDER, 1);

    this.progressBar.fillRoundedRect(barX, barY, barWidth, barHeight, 4);

    if (progress > 0) {
      this.progressBar.fillStyle(THEME.COLORS.SUCCESS, 1);

      this.progressBar.fillRoundedRect(
        barX,
        barY,
        barWidth * progress,
        barHeight,
        Math.min(4, (barWidth * progress) / 2),
      );
    }

    this.progressText.setText(`${(progress * 100).toFixed(1)}% completed`);

    this.progressText.setPosition(centerX, y + height - 12);
  }

  setStatisticsVisible(visible) {
    const objects = [
      this.statsPanel,
      this.statsTitle,
      this.levelsValue,
      this.levelsLabel,
      this.starsValue,
      this.starsLabel,
      this.scoreValue,
      this.scoreLabel,
      this.progressBar,
      this.progressText,
    ];

    objects.forEach((object) => {
      object.setVisible(visible);
    });
  }

  createEntranceAnimation() {
    const animate = SettingsManager.get("visualEffectsEnabled");

    if (animate) {
      this.title.setAlpha(0);
      this.subtitle.setAlpha(0);

      this.tweens.add({
        targets: [this.title, this.subtitle],

        alpha: 1,
        duration: 450,
        ease: "Quad.easeOut",
      });

      this.menuButtons.forEach((button, index) => {
        button.setAlpha(0);

        this.tweens.add({
          targets: button,
          alpha: 1,
          delay: 100 + index * 70,
          duration: 250,
          ease: "Quad.easeOut",
        });
      });
    }

    this.time.delayedCall(0, () => {
      if (!this.isNavigating) {
        this.transitions.fadeIn(TRANSITION_CONFIG.DURATIONS.DEFAULT_FADE_IN);
      }
    });
  }

  openLevelSelection() {
    this.navigateTo("LevelSelectScene", {
      level: this.stats.highestUnlockedLevel,
    });
  }

  continueGame() {
    this.navigateTo("GameScene", {
      level: this.stats.highestUnlockedLevel,
    });
  }

  navigateTo(sceneName, data = {}) {
    if (this.isNavigating || this.transitions.isBusy()) {
      return;
    }

    this.isNavigating = true;

    this.menuButtons.forEach((button) => {
      button.setEnabled(false);
    });

    let duration = TRANSITION_CONFIG.DURATIONS.DEFAULT_FADE_OUT;

    if (sceneName === "LevelSelectScene") {
      duration = TRANSITION_CONFIG.DURATIONS.MENU_TO_LEVELS;
    }

    if (sceneName === "SettingsScene") {
      duration = TRANSITION_CONFIG.DURATIONS.SETTINGS;
    }

    const started = this.transitions.start(sceneName, data, { duration });

    if (!started) {
      this.scene.start(sceneName, data);
    }
  }

  handleResize() {
    if (this.isNavigating) {
      return;
    }

    this.backgroundEffect.resize();

    this.notificationBackground.setVisible(false);

    this.notificationText.setVisible(false);

    this.layout();
  }

  update(time, delta) {
    this.backgroundEffect?.update(delta);
  }
}
