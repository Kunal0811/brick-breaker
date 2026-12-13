import Phaser from "phaser";

import Button from "../ui/Button.js";
import ToggleSwitch from "../ui/ToggleSwitch.js";
import AnimatedBackground from "../ui/AnimatedBackground.js";

import SettingsManager from "../systems/SettingsManager.js";
import AudioManager from "../systems/AudioManager.js";
import TransitionFactory from "../systems/TransitionFactory.js";

import { THEME } from "../config/theme.js";
import { TRANSITION_CONFIG } from "../config/transitionConfig.js";

export default class SettingsScene extends Phaser.Scene {
  constructor() {
    super("SettingsScene");
  }

  init(data) {
    this.returnScene = data?.returnScene ?? "MainMenuScene";

    this.overlayMode = data?.overlayMode ?? false;
  }

  create() {
    this.settings = SettingsManager.load();

    this.rows = [];
    this.isLeaving = false;

    this.backgroundEffect = new AnimatedBackground(this);

    this.transitions = TransitionFactory.create(this);

    this.createTitle();
    this.createSettingsPanel();
    this.createButtons();
    this.createNotification();

    this.layout();

    this.scale.on("resize", this.handleResize, this);

    this.input.keyboard.on("keydown-ESC", this.goBack, this);

    this.events.once("shutdown", () => {
      this.scale.off("resize", this.handleResize, this);

      this.input.keyboard.off("keydown-ESC", this.goBack, this);

      this.notificationTimer?.remove(false);

      this.backgroundEffect?.destroy();
    });

    if (!this.overlayMode) {
      this.time.delayedCall(0, () => {
        if (!this.isLeaving) {
          this.transitions.fadeIn(TRANSITION_CONFIG.DURATIONS.DEFAULT_FADE_IN);
        }
      });
    }
  }

  // ==========================================
  // TITLE
  // ==========================================

  createTitle() {
    this.title = this.add
      .text(0, 0, "SETTINGS", {
        fontFamily: THEME.FONT.FAMILY,
        fontSize: "32px",
        fontStyle: "bold",
        color: THEME.TEXT.PRIMARY,
      })
      .setOrigin(0.5);

    this.subtitle = this.add
      .text(0, 0, "Customize your gameplay experience", {
        fontFamily: THEME.FONT.FAMILY,
        fontSize: "13px",
        color: THEME.TEXT.SECONDARY,
      })
      .setOrigin(0.5);
  }

  // ==========================================
  // SETTINGS
  // ==========================================

  createSettingsPanel() {
    this.panel = this.add.graphics();

    this.createSettingRow(
      "Sound Effects",
      "Gameplay sound effects",
      "soundEnabled",
    );

    this.createSettingRow(
      "Background Music",
      "Music during gameplay",
      "musicEnabled",
    );

    this.createSettingRow(
      "Visual Effects",
      "Glow, trails and particles",
      "visualEffectsEnabled",
    );

    this.createSettingRow(
      "Automatic Pause",
      "Pause when leaving the game tab",
      "autoPauseEnabled",
    );
  }

  createSettingRow(title, description, key) {
    const background = this.add.graphics();

    const titleText = this.add
      .text(0, 0, title, {
        fontFamily: THEME.FONT.FAMILY,
        fontSize: "17px",
        fontStyle: "bold",
        color: THEME.TEXT.PRIMARY,
      })
      .setOrigin(0, 0.5);

    const descriptionText = this.add
      .text(0, 0, description, {
        fontFamily: THEME.FONT.FAMILY,
        fontSize: "12px",
        color: THEME.TEXT.SECONDARY,
      })
      .setOrigin(0, 0.5);

    const toggle = new ToggleSwitch(this, 0, 0, {
      enabled: this.settings[key],

      onChange: (enabled) => {
        this.changeSetting(key, enabled);
      },
    });

    this.rows.push({
      key,
      background,
      titleText,
      descriptionText,
      toggle,
    });
  }

  // ==========================================
  // BUTTONS
  // ==========================================

  createButtons() {
    this.backButton = new Button(this, 0, 0, {
      text: "â€¹ BACK",
      color: THEME.COLORS.PRIMARY,
      hoverColor: THEME.COLORS.PRIMARY_HOVER,

      onClick: () => {
        this.goBack();
      },
    });

    this.resetButton = new Button(this, 0, 0, {
      text: "RESET DEFAULTS",
      color: THEME.COLORS.PANEL_LIGHT,
      hoverColor: THEME.COLORS.BORDER,
      fontSize: 14,

      onClick: () => {
        this.resetSettings();
      },
    });
  }

  // ==========================================
  // NOTIFICATION
  // ==========================================

  createNotification() {
    this.notification = this.add
      .text(0, 0, "", {
        fontFamily: THEME.FONT.FAMILY,
        fontSize: "13px",
        color: THEME.TEXT.SUCCESS,
        align: "center",
      })
      .setOrigin(0.5)
      .setDepth(100)
      .setVisible(false);

    this.notificationTimer = null;
  }

  changeSetting(key, value) {
    const result = SettingsManager.set(key, value);

    this.settings = result.settings;

    AudioManager.getInstance().refreshSettings();

    this.showNotification(
      result.saved ? "Settings saved" : "Settings could not be saved",
      result.saved,
    );
  }

  resetSettings() {
    const result = SettingsManager.reset();

    this.settings = result.settings;

    AudioManager.getInstance().refreshSettings();

    for (const row of this.rows) {
      row.toggle.setChecked(this.settings[row.key], true, false);
    }

    this.showNotification(
      result.saved
        ? "Default settings restored"
        : "Settings could not be saved",
      result.saved,
    );
  }

  showNotification(message, success = true) {
    this.notificationTimer?.remove(false);

    this.notification
      .setText(message)
      .setColor(success ? "#4ade80" : "#fb7185")
      .setVisible(true);

    this.notificationTimer = this.time.delayedCall(1800, () => {
      this.notification.setVisible(false);
    });
  }

  // ==========================================
  // LAYOUT
  // ==========================================

  layout() {
    const width = this.scale.width;

    const height = this.scale.height;

    const centerX = width / 2;

    const compact = height < 580;

    const landscape = width > height * 1.3 && width >= 600;

    const columns = landscape ? 2 : 1;

    const panelWidth = Math.min(width - 24, landscape ? 850 : 480);

    const rowHeight = compact ? 54 : 72;

    const gap = compact ? 8 : 12;

    const padding = compact ? 10 : 14;

    const rowWidth = (panelWidth - padding * 2 - gap * (columns - 1)) / columns;

    const rowCount = Math.ceil(this.rows.length / columns);

    const panelHeight =
      rowCount * rowHeight + (rowCount - 1) * gap + padding * 2;

    const titleHeight = compact ? 22 : 32;

    const headerHeight = compact ? 55 : 80;

    const buttonHeight = compact ? 36 : 48;

    const footerHeight = compact ? 30 : 40;

    const contentHeight =
      headerHeight + panelHeight + gap + buttonHeight + footerHeight;

    const startY = Math.max(8, (height - contentHeight) / 2);

    this.title.setFontSize(titleHeight);

    this.title.setPosition(centerX, startY + titleHeight / 2);

    this.subtitle.setFontSize(width < 350 ? 11 : 13);

    this.subtitle.setPosition(centerX, startY + titleHeight + 14);

    const panelX = centerX - panelWidth / 2;

    const panelY = startY + headerHeight;

    this.panel.clear();

    this.panel.fillStyle(THEME.COLORS.PANEL, 0.95);

    this.panel.fillRoundedRect(panelX, panelY, panelWidth, panelHeight, 14);

    this.panel.lineStyle(1, THEME.COLORS.BORDER, 1);

    this.panel.strokeRoundedRect(panelX, panelY, panelWidth, panelHeight, 14);

    this.rows.forEach((row, index) => {
      const column = index % columns;

      const rowIndex = Math.floor(index / columns);

      const x = panelX + padding + column * (rowWidth + gap);

      const y = panelY + padding + rowIndex * (rowHeight + gap);

      this.layoutRow(row, x, y, rowWidth, rowHeight);
    });

    const buttonWidth = Math.min(200, (panelWidth - gap) / 2);

    const buttonY = panelY + panelHeight + gap + buttonHeight / 2;

    this.backButton.resize(buttonWidth, buttonHeight);

    this.resetButton.resize(buttonWidth, buttonHeight);

    this.backButton.setPosition(centerX - (buttonWidth + gap) / 2, buttonY);

    this.resetButton.setPosition(centerX + (buttonWidth + gap) / 2, buttonY);

    this.backButton.label.setFontSize(compact ? 13 : 16);

    this.resetButton.label.setFontSize(compact ? 11 : 13);

    this.notification.setPosition(centerX, buttonY + buttonHeight / 2 + 16);
  }

  layoutRow(row, x, y, width, height) {
    row.background.clear();

    row.background.fillStyle(THEME.COLORS.PANEL_LIGHT, 0.85);

    row.background.fillRoundedRect(x, y, width, height, 9);

    const small = width < 300;

    row.titleText.setFontSize(small ? 13 : 16);

    row.descriptionText.setFontSize(small ? 10 : 12);

    row.descriptionText.setWordWrapWidth(Math.max(80, width - 85));

    row.titleText.setPosition(x + 12, y + height * 0.32);

    row.descriptionText.setPosition(x + 12, y + height * 0.72);

    row.toggle.resize(small ? 44 : 54, small ? 24 : 28);

    row.toggle.setPosition(x + width - (small ? 32 : 39), y + height / 2);
  }

  // ==========================================
  // NAVIGATION
  // ==========================================

  goBack() {
    if (this.isLeaving || this.transitions?.isBusy()) {
      return;
    }

    this.isLeaving = true;

    if (this.overlayMode) {
      this.scene.resume(this.returnScene);

      this.scene.stop();

      return;
    }

    const started = this.transitions.start(
      this.returnScene,
      {},
      {
        duration: TRANSITION_CONFIG.DURATIONS.SETTINGS,
      },
    );

    if (!started) {
      this.scene.start(this.returnScene);
    }
  }

  handleResize() {
    this.backgroundEffect.resize();
    this.layout();
  }

  update(time, delta) {
    this.backgroundEffect?.update(delta);
  }
}
