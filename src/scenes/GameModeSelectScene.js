import Phaser from "phaser";

import Button from "../ui/Button.js";
import AnimatedBackground from "../ui/AnimatedBackground.js";

import GameModeManager from "../systems/GameModeManager.js";
import GameModeProgressManager from "../systems/GameModeProgressManager.js";
import ProgressManager from "../systems/ProgressManager.js";
import TransitionFactory from "../systems/TransitionFactory.js";

import { GAME_MODES } from "../config/gameModes.js";
import { GAME_CONSTANTS } from "../config/gameConstants.js";
import { THEME } from "../config/theme.js";
import { TRANSITION_CONFIG } from "../config/transitionConfig.js";

export default class GameModeSelectScene extends Phaser.Scene {
  constructor() {
    super("GameModeSelectScene");
  }

  // ==========================================
  // INITIALIZATION
  // ==========================================

  create() {
    this.isNavigating = false;
    this.cards = [];

    this.backgroundEffect = new AnimatedBackground(this);
    this.transitions = TransitionFactory.create(this);

    this.classicStats = ProgressManager.getStats();
    this.modeProgress = GameModeProgressManager.getAllStats();

    this.createHeader();
    this.createModeCards();
    this.createBackButton();

    this.layout();

    this.scale.on("resize", this.handleResize, this);

    this.input.keyboard?.on("keydown-ESC", this.returnToMenu, this);

    this.events.once("shutdown", this.handleShutdown, this);

    this.time.delayedCall(0, () => {
      if (!this.isNavigating) {
        this.transitions.fadeIn(TRANSITION_CONFIG.DURATIONS.DEFAULT_FADE_IN);
      }
    });
  }

  // ==========================================
  // HEADER
  // ==========================================

  createHeader() {
    this.title = this.add
      .text(0, 0, "GAME MODES", {
        fontFamily: THEME.FONT.FAMILY,
        fontSize: "32px",
        fontStyle: "bold",
        color: THEME.TEXT.PRIMARY,
      })
      .setOrigin(0.5);

    this.subtitle = this.add
      .text(0, 0, "Choose your next challenge", {
        fontFamily: THEME.FONT.FAMILY,
        fontSize: "14px",
        color: THEME.TEXT.SECONDARY,
      })
      .setOrigin(0.5);
  }

  // ==========================================
  // MODE STATISTICS
  // ==========================================

  getModeStatistics(mode) {
    if (mode.id === GAME_MODES.CLASSIC) {
      return (
        `${this.classicStats.completedLevels}/` +
        `${GAME_CONSTANTS.LEVELS.TOTAL_LEVELS} levels completed`
      );
    }

    if (mode.id === GAME_MODES.DAILY_CHALLENGE) {
      const stats = GameModeProgressManager.getDailyChallengeStats();

      return stats.completed
        ? `Today's best: ${stats.highScore}`
        : "A new challenge every day";
    }

    const stats = this.modeProgress.modes[mode.id];

    return `Best score: ${stats?.highScore ?? 0}`;
  }

  // ==========================================
  // MODE CARDS
  // ==========================================

  createModeCards() {
    const modes = GameModeManager.getModes();

    for (const mode of modes) {
      this.createModeCard(mode);
    }
  }

  createModeCard(mode) {
    const accentColor = "#" + mode.color.toString(16).padStart(6, "0");

    const background = this.add.graphics();

    const iconBackground = this.add.graphics();

    const icon = this.add
      .text(0, 0, mode.icon, {
        fontFamily: THEME.FONT.FAMILY,
        fontSize: "24px",
        fontStyle: "bold",
        color: accentColor,
      })
      .setOrigin(0.5);

    const title = this.add
      .text(0, 0, mode.name.toUpperCase(), {
        fontFamily: THEME.FONT.FAMILY,
        fontSize: "18px",
        fontStyle: "bold",
        color: THEME.TEXT.PRIMARY,
      })
      .setOrigin(0, 0.5);

    const description = this.add
      .text(0, 0, mode.description, {
        fontFamily: THEME.FONT.FAMILY,
        fontSize: "12px",
        color: THEME.TEXT.SECONDARY,
      })
      .setOrigin(0, 0.5);

    const statistics = this.add
      .text(0, 0, this.getModeStatistics(mode), {
        fontFamily: THEME.FONT.FAMILY,
        fontSize: "11px",
        color: accentColor,
      })
      .setOrigin(0, 0.5);

    const button = new Button(this, 0, 0, {
      width: 130,
      height: 36,

      text: mode.available ? "PLAY" : "COMING SOON",

      fontSize: 12,

      color: mode.available ? mode.color : THEME.COLORS.DISABLED,

      hoverColor: mode.available ? mode.color : THEME.COLORS.DISABLED,

      textColor: mode.available ? "#080b16" : THEME.TEXT.SECONDARY,

      soundType: "confirm",

      enabled: mode.available,

      onClick: () => {
        this.selectMode(mode.id);
      },
    });

    button.setEnabled(mode.available);

    this.cards.push({
      mode,
      background,
      iconBackground,
      icon,
      title,
      description,
      statistics,
      button,
    });
  }

  // ==========================================
  // BACK BUTTON
  // ==========================================

  createBackButton() {
    this.backButton = new Button(this, 0, 0, {
      text: "‹ MAIN MENU",

      width: 180,
      height: 42,

      fontSize: 14,

      color: THEME.COLORS.PANEL_LIGHT,
      hoverColor: THEME.COLORS.BORDER,

      soundType: "back",

      onClick: () => {
        this.returnToMenu();
      },
    });
  }

  // ==========================================
  // RESPONSIVE LAYOUT
  // ==========================================

  layout() {
    const width = this.scale.width;
    const height = this.scale.height;

    const landscape = width >= 560 && width > height * 1.2;

    const columns = landscape ? 2 : 1;

    const rows = Math.ceil(this.cards.length / columns);

    const compact = height < 650;

    const margin = compact ? 10 : 20;

    const gap = compact ? 7 : 12;

    const headerHeight = compact ? 65 : 100;

    const footerHeight = compact ? 50 : 70;

    const contentWidth = Math.min(width - margin * 2, landscape ? 1000 : 520);

    const cardWidth = (contentWidth - gap * (columns - 1)) / columns;

    const availableHeight = height - headerHeight - footerHeight;

    const cardHeight = Math.max(
      1,
      Math.min(
        landscape ? 125 : 135,
        (availableHeight - gap * (rows - 1)) / rows,
      ),
    );

    this.title
      .setFontSize(compact ? 23 : 32)
      .setPosition(width / 2, compact ? 20 : 32);

    this.subtitle
      .setFontSize(compact ? 11 : 14)
      .setPosition(width / 2, compact ? 43 : 65);

    const gridHeight = rows * cardHeight + (rows - 1) * gap;

    const startY =
      headerHeight + Math.max(0, (availableHeight - gridHeight) / 2);

    const startX = (width - contentWidth) / 2;

    this.cards.forEach((card, index) => {
      const row = Math.floor(index / columns);
      const column = index % columns;

      const remainingCards = this.cards.length - row * columns;

      const cardsInRow = Math.min(columns, remainingCards);

      const rowWidth = cardsInRow * cardWidth + (cardsInRow - 1) * gap;

      const rowStartX = cardsInRow < columns ? (width - rowWidth) / 2 : startX;

      const x = rowStartX + column * (cardWidth + gap);

      const y = startY + row * (cardHeight + gap);

      this.layoutCard(card, x, y, cardWidth, cardHeight);
    });

    this.backButton.resize(Math.min(180, width - 24), compact ? 36 : 44);

    this.backButton.setPosition(width / 2, height - footerHeight / 2);
  }

  // ==========================================
  // CARD LAYOUT
  // ==========================================

  layoutCard(card, x, y, width, height) {
    const {
      mode,
      background,
      iconBackground,
      icon,
      title,
      description,
      statistics,
      button,
    } = card;

    const compact = height < 100;

    const ultraCompact = height < 78;

    const padding = compact ? 9 : 14;

    const radius = compact ? 9 : 14;

    background.clear();

    background.fillStyle(THEME.COLORS.PANEL, 0.96);

    background.fillRoundedRect(x, y, width, height, radius);

    background.lineStyle(
      mode.available ? 2 : 1,
      mode.available ? mode.color : THEME.COLORS.BORDER,
      mode.available ? 0.9 : 0.7,
    );

    background.strokeRoundedRect(x, y, width, height, radius);

    // Accent stripe.

    background.fillStyle(mode.color, mode.available ? 1 : 0.45);

    background.fillRoundedRect(x + 4, y + 8, 3, Math.max(1, height - 16), 2);

    // Mode icon.

    const iconSize = ultraCompact ? 26 : compact ? 34 : 46;

    const iconX = x + padding + iconSize / 2 + 4;

    const iconY = y + height / 2;

    iconBackground.clear();

    iconBackground.fillStyle(mode.color, 0.14);

    iconBackground.fillRoundedRect(
      iconX - iconSize / 2,
      iconY - iconSize / 2,
      iconSize,
      iconSize,
      8,
    );

    icon
      .setFontSize(ultraCompact ? 14 : compact ? 18 : 24)
      .setPosition(iconX, iconY);

    // Action button.

    const buttonWidth = Math.min(ultraCompact ? 90 : 120, width * 0.32);

    const buttonHeight = ultraCompact ? 28 : compact ? 32 : 38;

    const buttonX = x + width - padding - buttonWidth / 2;

    const buttonY = y + height / 2;

    button.resize(buttonWidth, buttonHeight);

    button.label.setFontSize(ultraCompact ? 9 : compact ? 10 : 12);

    button.setPosition(buttonX, buttonY);

    // Text content.

    const textX = iconX + iconSize / 2 + padding;

    const textWidth = Math.max(35, buttonX - buttonWidth / 2 - padding - textX);

    title
      .setFontSize(ultraCompact ? 11 : compact ? 13 : 17)
      .setWordWrapWidth(textWidth)
      .setPosition(textX, y + height * (ultraCompact ? 0.32 : 0.22));

    description
      .setFontSize(compact ? 10 : 12)
      .setWordWrapWidth(textWidth)
      .setPosition(textX, y + height * 0.51);

    description.setVisible(!ultraCompact && width >= 340);

    statistics
      .setFontSize(ultraCompact ? 9 : 11)
      .setWordWrapWidth(textWidth)
      .setPosition(textX, y + height * (ultraCompact ? 0.72 : 0.83));

    statistics.setVisible(height >= 55);
  }

  // ==========================================
  // MODE SELECTION
  // ==========================================

  selectMode(mode) {
    if (this.isNavigating || this.transitions.isBusy()) {
      return;
    }

    if (!GameModeManager.isAvailable(mode)) {
      return;
    }

    if (mode === GAME_MODES.CLASSIC) {
      this.navigateTo("LevelSelectScene", {
        level: this.classicStats.highestUnlockedLevel,
      });

      return;
    }

    const session = GameModeManager.createSession(mode);

    if (!session) {
      return;
    }
    const destinations = {
      [GAME_MODES.ENDLESS]: "EndlessScene",

      [GAME_MODES.TIME_ATTACK]: "TimeAttackScene",

      [GAME_MODES.SURVIVAL]: "SurvivalScene",

      [GAME_MODES.DAILY_CHALLENGE]: "DailyChallengeScene",
    };

    const destination = destinations[mode] ?? "GameScene";

    this.navigateTo(destination, session);
  }

  // ==========================================
  // NAVIGATION
  // ==========================================

  returnToMenu() {
    this.navigateTo("MainMenuScene");
  }

  navigateTo(sceneName, data = {}) {
    if (this.isNavigating || this.transitions.isBusy()) {
      return;
    }

    this.isNavigating = true;

    this.backButton.setEnabled(false);

    for (const card of this.cards) {
      card.button.setEnabled(false);
    }

    const started = this.transitions.start(sceneName, data, {
      duration: TRANSITION_CONFIG.DURATIONS.DEFAULT_FADE_OUT,
    });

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

    this.backgroundEffect?.resize();

    this.layout();
  }

  // ==========================================
  // CLEANUP
  // ==========================================

  handleShutdown() {
    this.scale.off("resize", this.handleResize, this);

    this.input.keyboard?.off("keydown-ESC", this.returnToMenu, this);

    this.backgroundEffect?.destroy();

    this.backgroundEffect = null;

    this.cards = [];
  }

  // ==========================================
  // UPDATE
  // ==========================================

  update(time, delta) {
    this.backgroundEffect?.update(delta);
  }
}
