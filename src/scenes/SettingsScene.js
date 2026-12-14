import Phaser from "phaser";

import Button from "../ui/Button.js";
import ToggleSwitch from "../ui/ToggleSwitch.js";
import Slider from "../ui/Slider.js";
import AnimatedBackground from "../ui/AnimatedBackground.js";

import SettingsManager from "../systems/SettingsManager.js";
import VolumeController from "../systems/VolumeController.js";
import SliderInputManager from "../systems/SliderInputManager.js";
import SettingsLayoutManager from "../systems/SettingsLayoutManager.js";
import TransitionFactory from "../systems/TransitionFactory.js";

import UISoundEffects from "../audio/UISoundEffects.js";

import { THEME } from "../config/theme.js";
import { TRANSITION_CONFIG } from "../config/transitionConfig.js";

export default class SettingsScene extends Phaser.Scene {
  constructor() {
    super("SettingsScene");
  }

  // ==========================================
  // INITIALIZATION
  // ==========================================

  init(data) {
    this.returnScene = data?.returnScene ?? "MainMenuScene";

    this.overlayMode = data?.overlayMode ?? false;
  }

  create() {
    this.settings = SettingsManager.load();

    this.rows = [];

    this.isLeaving = false;

    this.notificationTimer = null;

    this.volumeController = new VolumeController();

    this.sliderInputManager = new SliderInputManager(this);

    this.backgroundEffect = new AnimatedBackground(this);

    this.transitions = TransitionFactory.create(this);

    // All Settings UI elements are placed
    // inside a common responsive container.

    this.contentContainer = this.add.container(0, 0);

    this.contentContainer.setDepth(10);

    this.createTitle();

    this.createSettingsPanel();

    this.createButtons();

    this.createNotification();

    this.layout();

    this.scale.on("resize", this.handleResize, this);

    this.input.keyboard?.on("keydown-ESC", this.goBack, this);

    this.events.once("shutdown", this.handleShutdown, this);

    if (!this.overlayMode) {
      this.time.delayedCall(0, () => {
        if (!this.isLeaving) {
          this.transitions.fadeIn(TRANSITION_CONFIG.DURATIONS.DEFAULT_FADE_IN);
        }
      });
    }
  }

  // ==========================================
  // CONTENT CONTAINER
  // ==========================================

  addToContent(...objects) {
    this.contentContainer.add(objects);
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

    this.addToContent(this.title, this.subtitle);
  }

  // ==========================================
  // SETTINGS PANEL
  // ==========================================

  createSettingsPanel() {
    this.panel = this.add.graphics();

    this.addToContent(this.panel);

    this.createSettingRow(
      "Sound Effects",
      "Gameplay sound effects",
      "soundEnabled",
      "soundVolume",
    );

    this.createSettingRow(
      "Background Music",
      "Menu and gameplay music",
      "musicEnabled",
      "musicVolume",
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

  // ==========================================
  // SETTINGS CARD
  // ==========================================

  createSettingRow(title, description, key, volumeKey = null) {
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

    this.addToContent(background, titleText, descriptionText, toggle);

    let slider = null;

    let divider = null;

    if (volumeKey) {
      divider = this.add.graphics();

      slider = new Slider(this, 0, 0, {
        width: 280,

        height: 64,

        label: "Volume",

        min: 0,

        max: 1,

        step: 0.05,

        value: this.settings[volumeKey],

        enabled: this.settings[key],

        showRange: false,

        fontFamily: THEME.FONT.FAMILY,

        labelFontSize: 12,

        valueFontSize: 13,

        trackHeight: 7,

        thumbRadius: 9,

        fillColor: 0x22d3ee,

        trackColor: 0x334155,

        thumbColor: 0xffffff,

        thumbBorderColor: 0x22d3ee,

        onChange: (value) => {
          this.changeVolume(volumeKey, value);
        },

        onChangeEnd: (value) => {
          this.finishVolumeChange(volumeKey, value);
        },
      });

      slider.settingKey = volumeKey;

      this.addToContent(divider, slider);

      this.sliderInputManager.register(slider);
    }

    this.rows.push({
      key,
      volumeKey,
      background,
      titleText,
      descriptionText,
      toggle,
      slider,
      divider,
    });
  }

  // ==========================================
  // BUTTONS
  // ==========================================

  createButtons() {
    this.backButton = new Button(this, 0, 0, {
      text: "< BACK",

      color: THEME.COLORS.PRIMARY,

      hoverColor: THEME.COLORS.PRIMARY_HOVER,

      soundType: "none",

      onClick: () => {
        this.goBack();
      },
    });

    this.resetButton = new Button(this, 0, 0, {
      text: "RESET DEFAULTS",

      color: THEME.COLORS.PANEL_LIGHT,

      hoverColor: THEME.COLORS.BORDER,

      fontSize: 14,

      soundType: "none",

      onClick: () => {
        this.resetSettings();
      },
    });

    this.addToContent(this.backButton, this.resetButton);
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
      .setVisible(false);

    this.addToContent(this.notification);
  }

  showNotification(message, success = true) {
    if (this.isLeaving) {
      return;
    }

    this.notificationTimer?.remove(false);

    this.notification
      .setText(message)
      .setColor(success ? "#4ade80" : "#fb7185")
      .setVisible(true);

    this.notificationTimer = this.time.delayedCall(1800, () => {
      this.notification?.setVisible(false);
    });
  }

  // ==========================================
  // SETTINGS TOGGLES
  // ==========================================

  changeSetting(key, value) {
    if (this.isLeaving) {
      return;
    }

    this.finishActiveSliders();

    this.volumeController.commitPendingVolumes();

    const result = SettingsManager.set(key, value);

    this.settings = result.settings;

    this.volumeController.synchronize(this.settings);

    this.synchronizeControls();

    this.sliderInputManager.clearFocus();

    this.showNotification(
      result.saved ? "Settings saved" : "Settings could not be saved",

      result.saved,
    );
  }

  // ==========================================
  // LIVE VOLUME PREVIEW
  // ==========================================

  changeVolume(key, value) {
    if (this.isLeaving) {
      return;
    }

    this.volumeController.previewVolume(key, value);
  }

  // ==========================================
  // COMMIT VOLUME
  // ==========================================

  finishVolumeChange(key, value) {
    if (this.isLeaving) {
      return;
    }

    const result = this.volumeController.commitVolume(key, value);

    this.settings = result.settings;

    const percentage = Math.round(this.settings[key] * 100);

    const label = key === "soundVolume" ? "Sound volume" : "Music volume";

    this.showNotification(
      result.saved ? `${label}: ${percentage}%` : "Volume could not be saved",

      result.saved,
    );
  }

  // ==========================================
  // FINISH ACTIVE SLIDER INTERACTIONS
  // ==========================================

  finishActiveSliders(emitChangeEnd = true) {
    for (const row of this.rows) {
      row.slider?.finishDragging(emitChangeEnd);
    }
  }

  // ==========================================
  // SYNCHRONIZE CONTROLS
  // ==========================================

  synchronizeControls() {
    for (const row of this.rows) {
      row.toggle.setChecked(this.settings[row.key], true, false);

      if (row.slider) {
        row.slider.setValue(this.settings[row.volumeKey], false);

        row.slider.setEnabled(this.settings[row.key]);
      }
    }
  }

  // ==========================================
  // RESET DEFAULT SETTINGS
  // ==========================================

  resetSettings() {
    if (this.isLeaving) {
      return;
    }

    this.finishActiveSliders(false);

    this.sliderInputManager.clearFocus();

    this.volumeController.cancelPendingVolumes();

    const result = SettingsManager.reset();

    this.settings = result.settings;

    this.volumeController.synchronize(this.settings);

    this.synchronizeControls();

    if (result.saved) {
      UISoundEffects.success();
    } else {
      UISoundEffects.error();
    }

    this.showNotification(
      result.saved
        ? "Default settings restored"
        : "Settings could not be saved",

      result.saved,
    );
  }

  // ==========================================
  // RESPONSIVE SETTINGS LAYOUT
  // ==========================================

  layout() {
    if (!this.contentContainer || this.isLeaving) {
      return;
    }

    const width = this.scale.width;

    const height = this.scale.height;

    const layout = SettingsLayoutManager.calculate(width, height, this.rows);

    this.currentLayout = layout;

    const {
      compact,
      ultraCompact,
      columns,
      panelWidth,
      panelHeight,
      gap,
      padding,
      headerHeight,
      buttonHeight,
      titleHeight,
      rowCount,
      rowWidth,
      rowHeights,
      scale,
      startY,
    } = layout;

    // Coordinates below are relative to
    // the common Settings container.

    this.contentContainer.setScale(scale);

    this.contentContainer.setPosition(width / 2, startY);

    // ======================================
    // HEADER
    // ======================================

    this.title.setFontSize(titleHeight);

    this.title.setPosition(0, titleHeight / 2);

    this.subtitle.setFontSize(width < 350 || ultraCompact ? 10 : 13);

    this.subtitle.setPosition(0, titleHeight + 12);

    // ======================================
    // PANEL
    // ======================================

    const panelX = -panelWidth / 2;

    const panelY = headerHeight;

    this.panel.clear();

    this.panel.fillStyle(THEME.COLORS.PANEL, 0.95);

    this.panel.fillRoundedRect(panelX, panelY, panelWidth, panelHeight, 14);

    this.panel.lineStyle(1, THEME.COLORS.BORDER, 1);

    this.panel.strokeRoundedRect(panelX, panelY, panelWidth, panelHeight, 14);

    // ======================================
    // SETTINGS CARDS
    // ======================================

    let currentY = panelY + padding;

    for (let rowIndex = 0; rowIndex < rowCount; rowIndex++) {
      const rowHeight = rowHeights[rowIndex];

      for (let column = 0; column < columns; column++) {
        const index = rowIndex * columns + column;

        const row = this.rows[index];

        if (!row) {
          continue;
        }

        const x = panelX + padding + column * (rowWidth + gap);

        this.layoutRow(row, x, currentY, rowWidth, rowHeight, compact);
      }

      currentY += rowHeight + gap;
    }

    // ======================================
    // BOTTOM BUTTONS
    // ======================================

    const buttonWidth = Math.min(200, (panelWidth - gap) / 2);

    const buttonY = panelY + panelHeight + gap + buttonHeight / 2;

    this.backButton.resize(buttonWidth, buttonHeight);

    this.resetButton.resize(buttonWidth, buttonHeight);

    this.backButton.setPosition(-(buttonWidth + gap) / 2, buttonY);

    this.resetButton.setPosition((buttonWidth + gap) / 2, buttonY);

    this.backButton.label.setFontSize(compact ? 13 : 16);

    this.resetButton.label.setFontSize(compact ? 11 : 13);

    // ======================================
    // NOTIFICATION
    // ======================================

    this.notification.setFontSize(compact ? 11 : 13);

    this.notification.setPosition(0, buttonY + buttonHeight / 2 + 12);
  }

  // ==========================================
  // INDIVIDUAL SETTINGS CARD
  // ==========================================

  layoutRow(row, x, y, width, height, compact) {
    row.background.clear();

    row.background.fillStyle(THEME.COLORS.PANEL_LIGHT, 0.85);

    row.background.fillRoundedRect(x, y, width, height, 9);

    const small = width < 300;

    const hasSlider = Boolean(row.slider);

    const titleFontSize = small || compact ? 13 : 16;

    const descriptionFontSize = small || compact ? 10 : 12;

    const headerHeight = hasSlider ? (compact ? 42 : 62) : height;

    row.titleText.setFontSize(titleFontSize);

    row.descriptionText.setFontSize(descriptionFontSize);

    row.descriptionText.setWordWrapWidth(Math.max(80, width - 85));

    row.titleText.setPosition(x + 12, y + headerHeight * 0.3);

    row.descriptionText.setPosition(x + 12, y + headerHeight * 0.72);

    row.toggle.resize(small || compact ? 44 : 54, small || compact ? 24 : 28);

    row.toggle.setPosition(
      x + width - (small || compact ? 32 : 39),

      y + headerHeight / 2,
    );

    if (!hasSlider) {
      return;
    }

    // ======================================
    // VOLUME DIVIDER
    // ======================================

    const dividerY = y + headerHeight;

    row.divider.clear();

    row.divider.lineStyle(1, THEME.COLORS.BORDER, 0.5);

    row.divider.lineBetween(x + 12, dividerY, x + width - 12, dividerY);

    // ======================================
    // VOLUME SLIDER
    // ======================================

    const sliderHeight = Math.max(64, height - headerHeight);

    row.slider.resize(width - 12, sliderHeight);

    row.slider.setPosition(
      x + width / 2,

      dividerY + (height - headerHeight) / 2,
    );
  }

  // ==========================================
  // DISABLE SETTINGS INTERACTION
  // ==========================================

  disableControls() {
    this.sliderInputManager.clearFocus();

    for (const row of this.rows) {
      row.slider?.setEnabled(false);

      if (row.toggle.input) {
        row.toggle.input.enabled = false;
      }
    }

    this.backButton.setEnabled(false);

    this.resetButton.setEnabled(false);
  }

  // ==========================================
  // NAVIGATION
  // ==========================================

  goBack() {
    if (this.isLeaving || this.transitions?.isBusy()) {
      return;
    }

    this.finishActiveSliders();

    this.volumeController.commitPendingVolumes();

    this.isLeaving = true;

    this.disableControls();

    UISoundEffects.back();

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

  // ==========================================
  // RESIZE AND ROTATION
  // ==========================================

  handleResize() {
    if (this.isLeaving) {
      return;
    }

    this.finishActiveSliders();

    this.volumeController.commitPendingVolumes();

    this.settings = SettingsManager.load();

    this.sliderInputManager.clearFocus();

    this.backgroundEffect?.resize();

    this.layout();

    this.synchronizeControls();
  }

  // ==========================================
  // DIAGNOSTICS
  // ==========================================

  getSettingsStatus() {
    return {
      settings: {
        ...this.settings,
      },

      layout: {
        ...this.currentLayout,
      },

      volume: this.volumeController?.getStatus(),

      input: this.sliderInputManager?.getStatus(),

      isLeaving: this.isLeaving,

      overlayMode: this.overlayMode,
    };
  }

  // ==========================================
  // SCENE SHUTDOWN
  // ==========================================

  handleShutdown() {
    this.scale.off("resize", this.handleResize, this);

    this.input.keyboard?.off("keydown-ESC", this.goBack, this);

    this.notificationTimer?.remove(false);

    this.notificationTimer = null;

    this.sliderInputManager?.destroy();

    this.volumeController?.destroy();

    this.backgroundEffect?.destroy();

    this.sliderInputManager = null;

    this.volumeController = null;

    this.backgroundEffect = null;

    this.contentContainer = null;

    this.rows = [];

    this.currentLayout = null;
  }

  // ==========================================
  // UPDATE
  // ==========================================

  update(time, delta) {
    this.backgroundEffect?.update(delta);
  }
}
