import Phaser from "phaser";

import UISoundEffects from "../audio/UISoundEffects.js";

import ProgressManager from "../systems/ProgressManager.js";
import TransitionFactory from "../systems/TransitionFactory.js";

import AnimatedBackground from "../ui/AnimatedBackground.js";
import Button from "../ui/Button.js";

import { GAME_CONSTANTS } from "../config/gameConstants.js";
import { THEME } from "../config/theme.js";
import { TRANSITION_CONFIG } from "../config/transitionConfig.js";

export default class LevelSelectScene extends Phaser.Scene {
  constructor() {
    super("LevelSelectScene");
  }

  init(data) {
    const requestedLevel =
      data?.level ?? ProgressManager.load().highestUnlockedLevel;

    this.selectedLevel = Phaser.Math.Clamp(
      Number.isInteger(requestedLevel) ? requestedLevel : 1,
      1,
      GAME_CONSTANTS.LEVELS.TOTAL_LEVELS,
    );
  }

  create() {
    this.page = 0;
    this.totalPages = 1;

    this.isNavigating = false;

    this.pageObjects = [];

    this.backgroundEffect = new AnimatedBackground(this);

    this.transitions = TransitionFactory.create(this);

    this.calculateLayout();

    this.page = Math.floor((this.selectedLevel - 1) / this.levelsPerPage);

    this.clampPage();

    this.createMainMenuButton();

    this.render();

    this.createKeyboardControls();

    this.scale.on("resize", this.handleResize, this);

    this.events.once("shutdown", () => {
      this.scale.off("resize", this.handleResize, this);

      this.input.keyboard.off("keydown-LEFT", this.previousPage, this);

      this.input.keyboard.off("keydown-RIGHT", this.nextPage, this);

      this.input.keyboard.off("keydown-ESC", this.returnToMenu, this);

      this.clearPageObjects();

      this.backgroundEffect?.destroy();
    });

    this.time.delayedCall(0, () => {
      if (!this.isNavigating) {
        this.transitions.fadeIn(TRANSITION_CONFIG.DURATIONS.DEFAULT_FADE_IN);
      }
    });
  }

  // ==========================================
  // GRID CALCULATIONS
  // ==========================================

  calculateLayout() {
    this.screenWidth = this.scale.width;

    this.screenHeight = this.scale.height;

    this.centerX = this.screenWidth / 2;

    this.contentWidth = Math.min(this.screenWidth - 24, 1000);

    this.compact = this.screenHeight < 500;

    this.columns =
      this.contentWidth >= 850
        ? 10
        : this.contentWidth >= 650
          ? 8
          : this.contentWidth >= 450
            ? 6
            : 4;

    this.gap = this.compact ? 7 : 12;

    this.headerHeight = this.compact ? 90 : 155;

    this.footerHeight = this.compact ? 60 : 85;

    this.cardWidth = Math.min(
      92,
      (this.contentWidth - this.gap * (this.columns - 1)) / this.columns,
    );

    this.cardHeight = this.compact ? 44 : 78;

    const availableHeight = Math.max(
      this.cardHeight,
      this.screenHeight - this.headerHeight - this.footerHeight,
    );

    this.rows = Math.max(
      1,
      Math.min(
        6,
        Math.floor((availableHeight + this.gap) / (this.cardHeight + this.gap)),
      ),
    );

    this.levelsPerPage = this.rows * this.columns;

    this.totalPages = Math.max(
      1,
      Math.ceil(GAME_CONSTANTS.LEVELS.TOTAL_LEVELS / this.levelsPerPage),
    );

    this.clampPage();
  }

  clampPage() {
    this.page = Phaser.Math.Clamp(
      Number.isInteger(this.page) ? this.page : 0,
      0,
      Math.max(0, this.totalPages - 1),
    );
  }

  trackObject(object) {
    this.pageObjects.push(object);
    return object;
  }

  clearPageObjects() {
    for (const object of this.pageObjects) {
      if (object?.scene) {
        this.tweens.killTweensOf(object);
        object.destroy();
      }
    }

    this.pageObjects = [];
  }

  // ==========================================
  // RENDERING
  // ==========================================

  render() {
    if (this.isNavigating) {
      return;
    }

    this.clampPage();

    this.clearPageObjects();

    this.progress = ProgressManager.load();

    this.stats = ProgressManager.getStats();

    this.createHeader();

    this.createLevelGrid();

    this.createPagination();
  }

  // ==========================================
  // HEADER
  // ==========================================

  createHeader() {
    const totalLevels = GAME_CONSTANTS.LEVELS.TOTAL_LEVELS;

    const titleY = this.compact ? 23 : 32;

    const titleSize = this.compact
      ? this.screenWidth < 400
        ? 17
        : 22
      : this.screenWidth < 400
        ? 22
        : 30;

    this.trackObject(
      this.add
        .text(this.centerX, titleY, "SELECT LEVEL", {
          fontFamily: THEME.FONT.FAMILY,
          fontSize: `${titleSize}px`,
          fontStyle: "bold",
          color: THEME.TEXT.PRIMARY,
        })
        .setOrigin(0.5),
    );

    const statsY = this.compact ? 53 : 77;

    const statsText =
      `Completed: ${this.stats.completedLevels}/${totalLevels}` +
      `   •   Stars: ${this.stats.totalStars}/${totalLevels * 3}`;

    this.trackObject(
      this.add
        .text(this.centerX, statsY, statsText, {
          fontFamily: THEME.FONT.FAMILY,
          fontSize: this.screenWidth < 380 ? "11px" : "13px",
          color: THEME.TEXT.SECONDARY,
          align: "center",
        })
        .setOrigin(0.5),
    );

    if (!this.compact) {
      this.createProgressBar();
    }

    const firstLevel = this.page * this.levelsPerPage + 1;

    const lastLevel = Math.min(
      firstLevel + this.levelsPerPage - 1,
      totalLevels,
    );

    this.trackObject(
      this.add
        .text(
          this.centerX,
          this.compact ? 74 : 135,
          `LEVELS ${firstLevel} – ${lastLevel}`,
          {
            fontFamily: THEME.FONT.FAMILY,
            fontSize: this.compact ? "10px" : "12px",
            fontStyle: "bold",
            color: THEME.TEXT.ACCENT,
          },
        )
        .setOrigin(0.5),
    );
  }

  createProgressBar() {
    const totalLevels = GAME_CONSTANTS.LEVELS.TOTAL_LEVELS;

    const progress = Phaser.Math.Clamp(
      this.stats.completedLevels / totalLevels,
      0,
      1,
    );

    const width = Math.min(340, this.contentWidth - 30);

    const height = 8;

    const x = this.centerX - width / 2;

    const y = 100;

    const bar = this.trackObject(this.add.graphics());

    bar.fillStyle(THEME.COLORS.BORDER, 1);

    bar.fillRoundedRect(x, y, width, height, 4);

    if (progress > 0) {
      const filledWidth = width * progress;

      bar.fillStyle(THEME.COLORS.SUCCESS, 1);

      bar.fillRoundedRect(
        x,
        y,
        filledWidth,
        height,
        Math.min(4, filledWidth / 2),
      );
    }

    this.trackObject(
      this.add
        .text(this.centerX, 119, `${(progress * 100).toFixed(1)}% completed`, {
          fontFamily: THEME.FONT.FAMILY,
          fontSize: "10px",
          color: THEME.TEXT.SECONDARY,
        })
        .setOrigin(0.5),
    );
  }

  // ==========================================
  // LEVEL GRID
  // ==========================================

  createLevelGrid() {
    const totalLevels = GAME_CONSTANTS.LEVELS.TOTAL_LEVELS;

    const gridWidth =
      this.columns * this.cardWidth + (this.columns - 1) * this.gap;

    const startX = this.centerX - gridWidth / 2 + this.cardWidth / 2;

    const startY = this.headerHeight + this.cardHeight / 2;

    const firstLevel = this.page * this.levelsPerPage + 1;

    const lastLevel = Math.min(
      firstLevel + this.levelsPerPage - 1,
      totalLevels,
    );

    for (let level = firstLevel; level <= lastLevel; level++) {
      if (level < 1 || level > totalLevels) {
        continue;
      }

      const index = level - firstLevel;

      const row = Math.floor(index / this.columns);

      const column = index % this.columns;

      const x = startX + column * (this.cardWidth + this.gap);

      const y = startY + row * (this.cardHeight + this.gap);

      this.createLevelCard(level, x, y);
    }
  }

  // ==========================================
  // LEVEL CARD
  // ==========================================

  createLevelCard(level, x, y) {
    const unlocked = level <= this.progress.highestUnlockedLevel;

    const saved = this.progress.levels[level];

    const completed = Boolean(saved?.completed);

    const stars = Phaser.Math.Clamp(
      Math.floor(Number(saved?.stars) || 0),
      0,
      3,
    );

    const isCurrentLevel =
      unlocked && !completed && level === this.progress.highestUnlockedLevel;

    const width = this.cardWidth;

    const height = this.cardHeight;

    const card = this.trackObject(this.add.container(x, y));

    const background = this.add.graphics();

    const numberText = this.add
      .text(0, this.compact ? -8 : -15, String(level), {
        fontFamily: THEME.FONT.FAMILY,
        fontSize: this.compact ? "17px" : "25px",
        fontStyle: "bold",
        color: unlocked ? "#ffffff" : "#64748b",
      })
      .setOrigin(0.5);

    let statusText;

    if (!unlocked) {
      statusText = "LOCKED";
    } else if (completed) {
      statusText = "★".repeat(stars) + "☆".repeat(3 - stars);
    } else if (isCurrentLevel) {
      statusText = "PLAY";
    } else {
      statusText = "☆☆☆";
    }

    const status = this.add
      .text(0, this.compact ? 11 : 18, statusText, {
        fontFamily: THEME.FONT.FAMILY,
        fontSize: this.compact ? "10px" : completed ? "15px" : "11px",
        fontStyle: "bold",
        color: !unlocked ? "#64748b" : completed ? "#facc15" : "#bae6fd",
      })
      .setOrigin(0.5);

    card.add([background, numberText, status]);

    card.setSize(width, height);

    const drawCard = (hovered = false) => {
      background.clear();

      let fillColor;
      let borderColor;

      if (!unlocked) {
        fillColor = 0x151d30;
        borderColor = 0x293548;
      } else if (completed) {
        fillColor = hovered ? 0x166534 : 0x123d2a;

        borderColor = 0x22c55e;
      } else if (isCurrentLevel) {
        fillColor = hovered ? 0x0369a1 : 0x075985;

        borderColor = 0x38bdf8;
      } else {
        fillColor = hovered ? 0x334155 : 0x1e293b;

        borderColor = 0x64748b;
      }

      const radius = this.compact ? 7 : 11;

      background.fillStyle(0x000000, 0.25);

      background.fillRoundedRect(
        -width / 2,
        -height / 2 + 3,
        width,
        height,
        radius,
      );

      background.fillStyle(fillColor, 1);

      background.fillRoundedRect(
        -width / 2,
        -height / 2,
        width,
        height,
        radius,
      );

      background.lineStyle(
        isCurrentLevel ? 2 : 1,
        borderColor,
        unlocked ? 1 : 0.6,
      );

      background.strokeRoundedRect(
        -width / 2,
        -height / 2,
        width,
        height,
        radius,
      );

      if (isCurrentLevel) {
        background.fillStyle(0x38bdf8, 1);

        background.fillRoundedRect(
          -width * 0.2,
          -height / 2 + 3,
          width * 0.4,
          3,
          2,
        );
      }
    };

    drawCard();

    if (!unlocked) {
      return;
    }

    card.setInteractive({
      useHandCursor: true,
    });

    card.on("pointerover", () => {
      if (this.isNavigating || this.transitions?.isBusy()) {
        return;
      }

      drawCard(true);

      this.animateCard(card, 1.045);
    });

    card.on("pointerout", () => {
      drawCard(false);

      this.animateCard(card, 1);
    });

    card.on("pointerdown", () => {
      if (this.isNavigating) {
        return;
      }

      this.animateCard(card, 0.95);
    });

    card.on("pointerup", () => {
      this.openLevel(level);
    });
  }

  animateCard(card, scale) {
    this.tweens.killTweensOf(card);

    this.tweens.add({
      targets: card,
      scaleX: scale,
      scaleY: scale,
      duration: 100,
      ease: "Quad.easeOut",
    });
  }

  // ==========================================
  // PAGINATION
  // ==========================================

  createPagination() {
    const y = this.screenHeight - (this.compact ? 29 : 38);

    const offset = Math.min(155, this.contentWidth * 0.36);

    const buttonWidth = Math.min(100, this.contentWidth * 0.27);

    const buttonHeight = this.compact ? 34 : 42;

    this.trackObject(
      this.add
        .text(
          this.centerX,
          y - 7,
          `PAGE ${this.page + 1} OF ${this.totalPages}`,
          {
            fontFamily: THEME.FONT.FAMILY,
            fontSize: this.screenWidth < 400 ? "11px" : "13px",
            fontStyle: "bold",
            color: THEME.TEXT.PRIMARY,
          },
        )
        .setOrigin(0.5),
    );

    this.trackObject(
      this.add
        .text(
          this.centerX,
          y + 11,
          `${GAME_CONSTANTS.LEVELS.TOTAL_LEVELS} LEVELS`,
          {
            fontFamily: THEME.FONT.FAMILY,
            fontSize: "9px",
            color: THEME.TEXT.SECONDARY,
          },
        )
        .setOrigin(0.5),
    );

    this.previousButton = this.trackObject(
      new Button(this, this.centerX - offset, y, {
        width: buttonWidth,
        height: buttonHeight,
        text: "‹ PREV",
        soundType: "none",
        fontSize: 13,
        color: THEME.COLORS.PANEL_LIGHT,
        hoverColor: THEME.COLORS.BORDER,
        enabled: this.page > 0,

        onClick: () => {
          this.previousPage();
        },
      }),
    );

    this.nextButton = this.trackObject(
      new Button(this, this.centerX + offset, y, {
        width: buttonWidth,
        height: buttonHeight,
        text: "NEXT ›",
        soundType: "none",
        fontSize: 13,
        color: THEME.COLORS.PANEL_LIGHT,
        hoverColor: THEME.COLORS.BORDER,
        enabled: this.page < this.totalPages - 1,

        onClick: () => {
          this.nextPage();
        },
      }),
    );

    this.previousButton.setEnabled(this.page > 0);

    this.nextButton.setEnabled(this.page < this.totalPages - 1);
  }

  changePage(direction) {
    if (this.isNavigating || this.transitions?.isBusy()) {
      return;
    }

    const newPage = Phaser.Math.Clamp(
      this.page + direction,
      0,
      this.totalPages - 1,
    );

    if (newPage === this.page) {
      return;
    }

    this.page = newPage;

    UISoundEffects.pageChange();

    this.render();
  }

  previousPage() {
    this.changePage(-1);
  }

  nextPage() {
    this.changePage(1);
  }

  // ==========================================
  // MENU BUTTON
  // ==========================================

  createMainMenuButton() {
    this.mainMenuButton = new Button(this, 48, 24, {
      width: 72,
      height: 34,
      text: "‹ MENU",
      soundType: "none",
      fontSize: 12,
      color: THEME.COLORS.PANEL_LIGHT,
      hoverColor: THEME.COLORS.BORDER,
      textColor: THEME.TEXT.ACCENT,

      onClick: () => {
        this.returnToMenu();
      },
    });

    this.mainMenuButton.setDepth(100);

    this.layoutMainMenuButton();
  }

  layoutMainMenuButton() {
    const smallScreen = this.screenWidth < 400;

    const width = smallScreen ? 58 : 80;

    const height = smallScreen ? 28 : 36;

    this.mainMenuButton.resize(width, height);

    this.mainMenuButton.label.setFontSize(smallScreen ? "10px" : "12px");

    this.mainMenuButton.setPosition(8 + width / 2, this.compact ? 23 : 32);
  }

  // ==========================================
  // KEYBOARD
  // ==========================================

  createKeyboardControls() {
    this.input.keyboard.on("keydown-LEFT", this.previousPage, this);

    this.input.keyboard.on("keydown-RIGHT", this.nextPage, this);

    this.input.keyboard.on("keydown-ESC", this.returnToMenu, this);
  }

  // ==========================================
  // NAVIGATION
  // ==========================================

  openLevel(level) {
    if (this.isNavigating || this.transitions?.isBusy()) {
      return;
    }

    const totalLevels = GAME_CONSTANTS.LEVELS.TOTAL_LEVELS;

    if (!Number.isInteger(level) || level < 1 || level > totalLevels) {
      return;
    }

    if (!ProgressManager.isUnlocked(level)) {
      return;
    }

    UISoundEffects.levelSelect();

    this.navigateTo("GameScene", { level });
  }

  returnToMenu() {
    if (this.isNavigating || this.transitions?.isBusy()) {
      return;
    }

    UISoundEffects.back();

    this.navigateTo("MainMenuScene");
  }

  navigateTo(sceneName, data = {}) {
    if (this.isNavigating || this.transitions?.isBusy()) {
      return;
    }

    this.isNavigating = true;

    this.mainMenuButton.setEnabled(false);

    this.previousButton?.setEnabled(false);

    this.nextButton?.setEnabled(false);

    const duration =
      sceneName === "GameScene"
        ? TRANSITION_CONFIG.DURATIONS.LEVELS_TO_GAME
        : TRANSITION_CONFIG.DURATIONS.DEFAULT_FADE_OUT;

    const started = this.transitions.start(sceneName, data, { duration });

    if (!started) {
      this.scene.start(sceneName, data);
    }
  }

  // ==========================================
  // RESIZE
  // ==========================================

  handleResize() {
    if (this.isNavigating) {
      return;
    }

    const firstVisibleLevel = this.page * this.levelsPerPage + 1;

    this.calculateLayout();

    this.page = Math.floor((firstVisibleLevel - 1) / this.levelsPerPage);

    this.clampPage();

    this.backgroundEffect.resize();

    this.layoutMainMenuButton();

    this.render();
  }

  update(time, delta) {
    this.backgroundEffect?.update(delta);
  }
}
