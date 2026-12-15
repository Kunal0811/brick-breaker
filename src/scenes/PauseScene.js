import Phaser from "phaser";
import UISoundEffects from "../audio/UISoundEffects.js";
import Button from "../ui/Button.js";
import SettingsManager from "../systems/SettingsManager.js";
import TransitionFactory from "../systems/TransitionFactory.js";
import { THEME } from "../config/theme.js";
import { TRANSITION_CONFIG } from "../config/transitionConfig.js";

export default class PauseScene extends Phaser.Scene {
  constructor() { super("PauseScene"); }

  init(data = {}) {
    this.currentLevel = data.level ?? 1;
    this.gameSceneKey = data.gameSceneKey ?? "GameScene";
    this.isDaily = this.gameSceneKey === "DailyChallengeScene";
    this.isInfinite = ["EndlessScene", "TimeAttackScene", "SurvivalScene"].includes(this.gameSceneKey);
  }

  create() {
    this.isLeaving = false;
    this.buttons = [];
    this.transitions = TransitionFactory.create(this);
    this.overlay = this.add.graphics();
    this.panel = this.add.graphics();
    this.title = this.add.text(0, 0, "GAME PAUSED", {
      fontFamily: THEME.FONT.FAMILY, fontSize: "30px", fontStyle: "bold", color: THEME.TEXT.PRIMARY,
    }).setOrigin(0.5);
    const modeTitle = {
      EndlessScene: "ENDLESS MODE", TimeAttackScene: "TIME ATTACK",
      SurvivalScene: "SURVIVAL MODE", DailyChallengeScene: "DAILY CHALLENGE",
    }[this.gameSceneKey] ?? `LEVEL ${this.currentLevel}`;
    this.levelText = this.add.text(0, 0, modeTitle, {
      fontFamily: THEME.FONT.FAMILY, fontSize: "15px", fontStyle: "bold", color: THEME.TEXT.ACCENT,
    }).setOrigin(0.5);
    this.footer = this.add.text(0, 0, "Press P or ESC to resume", {
      fontFamily: THEME.FONT.FAMILY, fontSize: "12px", color: THEME.TEXT.SECONDARY,
    }).setOrigin(0.5);
    this.createButtons();
    this.layout();
    this.scale.on("resize", this.layout, this);
    this.input.keyboard?.on("keydown-P", this.handleResumeKey, this);
    this.input.keyboard?.on("keydown-ESC", this.handleResumeKey, this);
    this.events.on("resume", this.handleSceneResume, this);
    this.events.once("shutdown", () => {
      this.scale.off("resize", this.layout, this);
      this.input.keyboard?.off("keydown-P", this.handleResumeKey, this);
      this.input.keyboard?.off("keydown-ESC", this.handleResumeKey, this);
      this.events.off("resume", this.handleSceneResume, this);
    });
  }

  createButtons() {
    const create = (text, color, hoverColor, action, soundType = "click") => {
      const button = new Button(this, 0, 0, {
        text, color, hoverColor, fontSize: 16, onClick: action,
      });
      button.setSoundType(soundType);
      this.buttons.push(button);
      return button;
    };
    create("RESUME", THEME.COLORS.SUCCESS, THEME.COLORS.SUCCESS_HOVER, () => this.resumeGame(), "none");
    create(this.isDaily ? "RESTART CHALLENGE" : this.isInfinite ? "RESTART RUN" : "RESTART LEVEL",
      THEME.COLORS.PRIMARY, THEME.COLORS.PRIMARY_HOVER, () => this.restartGame(), "confirm");
    create("SETTINGS", THEME.COLORS.SECONDARY, THEME.COLORS.SECONDARY_HOVER, () => this.openSettings());
    create(this.isDaily || this.isInfinite ? "GAME MODES" : "LEVEL SELECTION",
      THEME.COLORS.PANEL_LIGHT, THEME.COLORS.BORDER, () => this.openLevels(), "back");
    create("MAIN MENU", THEME.COLORS.PANEL_LIGHT, THEME.COLORS.BORDER, () => this.openMainMenu(), "back");
  }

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
    const panelHeight = headerHeight + rows * buttonHeight + (rows - 1) * gap + footerHeight + padding * 2;
    const panelX = centerX - panelWidth / 2;
    const panelY = Math.max(6, (height - panelHeight) / 2);
    this.overlay.clear().fillStyle(0x020617, 0.78).fillRect(0, 0, width, height);
    this.panel.clear().fillStyle(THEME.COLORS.PANEL, 1)
      .fillRoundedRect(panelX, panelY, panelWidth, panelHeight, 16)
      .lineStyle(1, THEME.COLORS.PRIMARY, 0.4)
      .strokeRoundedRect(panelX, panelY, panelWidth, panelHeight, 16);
    this.title.setFontSize(compact ? 24 : 30).setPosition(centerX, panelY + padding + 15);
    this.levelText.setPosition(centerX, panelY + padding + 43);
    const bw = (panelWidth - padding * 2 - gap * (columns - 1)) / columns;
    const firstY = panelY + padding + headerHeight + buttonHeight / 2;
    this.buttons.forEach((button, index) => {
      const row = Math.floor(index / columns);
      const column = index % columns;
      const lastSingle = columns === 2 && index === this.buttons.length - 1 && this.buttons.length % 2 !== 0;
      const x = lastSingle ? centerX : panelX + padding + bw / 2 + column * (bw + gap);
      const y = firstY + row * (buttonHeight + gap);
      button.resize(bw, buttonHeight);
      button.setPosition(x, y);
      button.label.setFontSize(compact ? 13 : 16);
    });
    this.footer.setPosition(centerX, panelY + panelHeight - padding - 5);
  }

  handleResumeKey(event) { if (!event?.repeat) this.resumeGame(); }
  handleSceneResume() {
    this.isLeaving = false;
    for (const button of this.buttons) button.setEnabled(true);
    this.layout();
  }
  lockNavigation() {
    if (this.isLeaving || this.transitions?.isBusy()) return false;
    this.isLeaving = true;
    for (const button of this.buttons) button.setEnabled(false);
    return true;
  }
  resumeGame() {
    if (!this.lockNavigation()) return;
    const gameScene = this.scene.get(this.gameSceneKey);
    UISoundEffects.resume();
    const settings = SettingsManager.load();
    gameScene.visualEffects?.setEnabled(settings.visualEffectsEnabled);
    gameScene.isPaused = false;
    gameScene.input.keyboard?.resetKeys();
    this.scene.resume(this.gameSceneKey);
    this.scene.stop();
  }
  leavePause(destination, data = {}) {
    if (!this.lockNavigation()) return;
    const finish = () => {
      this.scene.stop(this.gameSceneKey);
      this.scene.start(destination, data);
    };
    const started = this.transitions.fadeOut(finish, TRANSITION_CONFIG.DURATIONS.DEFAULT_FADE_OUT);
    if (!started) finish();
  }
  restartGame() {
    const gameScene = this.scene.get(this.gameSceneKey);
    if (this.isDaily) {
      this.leavePause(this.gameSceneKey, { dailyChallengeId: gameScene.dailyChallengeId });
    } else if (this.gameSceneKey === "TimeAttackScene") {
      this.leavePause(this.gameSceneKey, { durationSeconds: gameScene.selectedDuration });
    } else if (this.isInfinite) {
      this.leavePause(this.gameSceneKey);
    } else {
      this.leavePause(this.gameSceneKey, { level: this.currentLevel });
    }
  }
  openSettings() {
    if (!this.lockNavigation()) return;
    this.scene.launch("SettingsScene", { returnScene: "PauseScene", overlayMode: true });
    this.scene.pause();
  }
  openLevels() {
    if (this.isDaily || this.isInfinite) this.leavePause("GameModeSelectScene");
    else this.leavePause("LevelSelectScene", { level: this.currentLevel });
  }
  openMainMenu() { this.leavePause("MainMenuScene"); }
}
