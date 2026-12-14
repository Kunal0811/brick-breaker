import Phaser from "phaser";

import UISoundEffects from "../audio/UISoundEffects.js";

import Button from "../ui/Button.js";

import SettingsManager from "../systems/SettingsManager.js";
import TransitionFactory from "../systems/TransitionFactory.js";

import { THEME } from "../config/theme.js";
import { TRANSITION_CONFIG } from "../config/transitionConfig.js";

export default class PauseScene extends Phaser.Scene {
  constructor() {
    super("PauseScene");
  }

  init(data) {
    this.currentLevel = data?.level ?? 1;

    this.gameSceneKey = data?.gameSceneKey ?? "GameScene";

    this.isDailyChallenge = this.gameSceneKey === "DailyChallengeScene";

    this.isEndless =
      this.gameSceneKey === "EndlessScene" ||
      this.gameSceneKey === "TimeAttackScene" ||
      this.gameSceneKey === "SurvivalScene" ||
      this.isDailyChallenge;
  }

  create() {
    this.isLeaving = false;

    this.buttons = [];

    this.transitions = TransitionFactory.create(this);

    this.overlay = this.add.graphics();

    this.panel = this.add.graphics();

    this.title = this.add
      .text(0, 0, "GAME PAUSED", {
        fontFamily: THEME.FONT.FAMILY,
        fontSize: "30px",
        fontStyle: "bold",
        color: THEME.TEXT.PRIMARY,
      })
      .setOrigin(0.5);

    this.levelText = this.add
      .text(0, 0, `LEVEL ${this.currentLevel}`, {
        fontFamily: THEME.FONT.FAMILY,
        fontSize: "15px",
        fontStyle: "bold",
        color: THEME.TEXT.ACCENT,
      })
      .setOrigin(0.5);

    this.footer = this.add
      .text(0, 0, "Press P or ESC to resume", {
        fontFamily: THEME.FONT.FAMILY,
        fontSize: "12px",
        color: THEME.TEXT.SECONDARY,
      })
      .setOrigin(0.5);

    this.createButtons();

    if (this.isEndless) {
      this.levelText.setText(`WAVE ${this.currentLevel}`);

      this.buttons[1].setText("RESTART RUN");

      this.buttons[3].setText("GAME MODES");
    }

    if (this.isDailyChallenge) {
      this.levelText.setText("DAILY CHALLENGE");

      this.buttons[1].setText("RESTART CHALLENGE");

      this.buttons[3].setText("GAME MODES");
    }

    this.layout();

    this.scale.on("resize", this.layout, this);

    this.input.keyboard.on("keydown-P", this.handleResumeKey, this);

    this.input.keyboard.on("keydown-ESC", this.handleResumeKey, this);

    this.events.on("resume", this.handleSceneResume, this);

    this.events.once("shutdown", () => {
      this.scale.off("resize", this.layout, this);

      this.input.keyboard.off("keydown-P", this.handleResumeKey, this);

      this.input.keyboard.off("keydown-ESC", this.handleResumeKey, this);

      this.events.off("resume", this.handleSceneResume, this);
    });
  }

  // ==========================================
  // BUTTONS
  // ==========================================

  createButtons() {
    this.addMenuButton(
      "RESUME",
      THEME.COLORS.SUCCESS,
      THEME.COLORS.SUCCESS_HOVER,
      () => this.resumeGame(),
    );

    this.buttons[this.buttons.length - 1].setSoundType("none");

    this.addMenuButton(
      "RESTART LEVEL",
      THEME.COLORS.PRIMARY,
      THEME.COLORS.PRIMARY_HOVER,
      () => this.restartGame(),
    );

    this.buttons[this.buttons.length - 1].setSoundType("confirm");

    this.addMenuButton(
      "SETTINGS",
      THEME.COLORS.SECONDARY,
      THEME.COLORS.SECONDARY_HOVER,
      () => this.openSettings(),
    );

    this.addMenuButton(
      "LEVEL SELECTION",
      THEME.COLORS.PANEL_LIGHT,
      THEME.COLORS.BORDER,
      () => this.openLevels(),
    );

    this.buttons[this.buttons.length - 1].setSoundType("back");

    this.addMenuButton(
      "MAIN MENU",
      THEME.COLORS.PANEL_LIGHT,
      THEME.COLORS.BORDER,
      () => this.openMainMenu(),
    );

    this.buttons[this.buttons.length - 1].setSoundType("back");
  }

  addMenuButton(text, color, hoverColor, onClick) {
    const button = new Button(this, 0, 0, {
      text,
      color,
      hoverColor,
      fontSize: 16,
      onClick,
    });

    this.buttons.push(button);

    return button;
  }

  // ==========================================
  // LAYOUT
  // ==========================================

  layout() {
    const width = this.scale.width;

    const height = this.scale.height;

    const centerX = width / 2;

    const compact = height < 540;

    const landscape = width > height * 1.3 && width >= 600;

    const columns = landscape ? 2 : 1;

    const panelWidth = Math.min(width - 24, landscape ? 600 : 360);

    const buttonHeight = compact ? 38 : 48;

    const gap = compact ? 8 : 12;

    const padding = compact ? 14 : 22;

    const headerHeight = compact ? 65 : 90;

    const footerHeight = compact ? 28 : 36;

    const rows = Math.ceil(this.buttons.length / columns);

    const buttonsHeight = rows * buttonHeight + (rows - 1) * gap;

    const panelHeight =
      headerHeight + buttonsHeight + footerHeight + padding * 2;

    const panelX = centerX - panelWidth / 2;

    const panelY = Math.max(6, (height - panelHeight) / 2);

    this.overlay.clear();

    this.overlay.fillStyle(0x020617, 0.78);

    this.overlay.fillRect(0, 0, width, height);

    this.panel.clear();

    this.panel.fillStyle(THEME.COLORS.PANEL, 1);

    this.panel.fillRoundedRect(panelX, panelY, panelWidth, panelHeight, 16);

    this.panel.lineStyle(1, THEME.COLORS.PRIMARY, 0.4);

    this.panel.strokeRoundedRect(panelX, panelY, panelWidth, panelHeight, 16);

    this.title.setFontSize(compact ? 24 : 30);

    this.title.setPosition(centerX, panelY + padding + 15);

    this.levelText.setPosition(centerX, panelY + padding + 43);

    const buttonWidth =
      (panelWidth - padding * 2 - gap * (columns - 1)) / columns;

    const firstButtonY = panelY + padding + headerHeight + buttonHeight / 2;

    this.buttons.forEach((button, index) => {
      const row = Math.floor(index / columns);

      const column = index % columns;

      const lastSingleButton =
        columns === 2 &&
        index === this.buttons.length - 1 &&
        this.buttons.length % 2 !== 0;

      const x = lastSingleButton
        ? centerX
        : panelX + padding + buttonWidth / 2 + column * (buttonWidth + gap);

      const y = firstButtonY + row * (buttonHeight + gap);

      button.resize(buttonWidth, buttonHeight);

      button.setPosition(x, y);

      button.label.setFontSize(compact ? 13 : 16);
    });

    this.footer.setPosition(centerX, panelY + panelHeight - padding - 5);
  }

  // ==========================================
  // RESUME
  // ==========================================

  handleResumeKey(event) {
    if (event?.repeat) {
      return;
    }

    this.resumeGame();
  }

  handleSceneResume() {
    this.isLeaving = false;

    for (const button of this.buttons) {
      button.setEnabled(true);
    }

    this.layout();
  }

  lockNavigation() {
    if (this.isLeaving || this.transitions?.isBusy()) {
      return false;
    }

    this.isLeaving = true;

    for (const button of this.buttons) {
      button.setEnabled(false);
    }

    return true;
  }

  resumeGame() {
    if (!this.lockNavigation()) {
      return;
    }

    const gameScene = this.scene.get(this.gameSceneKey);

    UISoundEffects.resume();

    const settings = SettingsManager.load();

    gameScene.visualEffects?.setEnabled(settings.visualEffectsEnabled);

    gameScene.isPaused = false;

    gameScene.input.keyboard?.resetKeys();

    this.scene.resume(this.gameSceneKey);

    this.scene.stop();
  }

  // ==========================================
  // TRANSITION HELPERS
  // ==========================================

  leavePause(destination, data = {}) {
    if (!this.lockNavigation()) {
      return;
    }

    const duration = TRANSITION_CONFIG.DURATIONS.DEFAULT_FADE_OUT;

    const finish = () => {
      this.scene.stop(this.gameSceneKey);

      this.scene.start(destination, data);
    };

    const started = this.transitions.fadeOut(finish, duration);

    if (!started) {
      finish();
    }
  }

  restartGame() {
    const gameScene = this.scene.get(this.gameSceneKey);

    if (this.isDailyChallenge) {
      this.leavePause(this.gameSceneKey, {
        dailyChallengeId: gameScene.dailyChallengeId,
      });

      return;
    }

    this.leavePause(this.gameSceneKey, {
      level: this.currentLevel,
    });
  }

  // ==========================================
  // SETTINGS
  // ==========================================

  openSettings() {
    if (!this.lockNavigation()) {
      return;
    }

    this.scene.launch("SettingsScene", {
      returnScene: "PauseScene",
      overlayMode: true,
    });

    this.scene.pause();
  }

  // ==========================================
  // OTHER NAVIGATION
  // ==========================================

  openLevels() {
    if (this.isEndless) {
      this.leavePause("GameModeSelectScene");

      return;
    }

    this.leavePause("LevelSelectScene", {
      level: this.currentLevel,
    });
  }

  openMainMenu() {
    this.leavePause("MainMenuScene");
  }
}
