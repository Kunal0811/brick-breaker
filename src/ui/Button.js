import Phaser from "phaser";

import { THEME } from "../config/theme.js";

import UISoundEffects from "../audio/UISoundEffects.js";

export default class Button extends Phaser.GameObjects.Container {
  constructor(scene, x, y, options = {}) {
    super(scene, x, y);

    this.options = {
      width: 300,

      height: THEME.BUTTON.HEIGHT,

      text: "Button",

      color: THEME.COLORS.PRIMARY,

      hoverColor: THEME.COLORS.PRIMARY_HOVER,

      textColor: THEME.TEXT.PRIMARY,

      fontSize: THEME.BUTTON.FONT_SIZE,

      enabled: true,

      soundEnabled: true,

      soundType: "click",

      hoverSound: false,

      onClick: () => {},

      ...options,
    };

    this.enabled = this.options.enabled;

    this.isHovered = false;

    this.background = scene.add.graphics();

    this.label = scene.add
      .text(0, 0, this.options.text, {
        fontFamily: THEME.FONT.FAMILY,

        fontSize: `${this.options.fontSize}px`,

        fontStyle: "bold",

        color: this.options.textColor,

        align: "center",
      })
      .setOrigin(0.5);

    this.add([this.background, this.label]);

    scene.add.existing(this);

    this.setSize(this.options.width, this.options.height);

    this.setInteractive({
      useHandCursor: this.enabled,
    });

    this.drawBackground();

    this.createEvents();
  }

  // ==========================================
  // DRAW BUTTON
  // ==========================================

  drawBackground() {
    const width = this.options.width;

    const height = this.options.height;

    let color = this.options.color;

    if (!this.enabled) {
      color = THEME.COLORS.DISABLED;
    } else if (this.isHovered) {
      color = this.options.hoverColor;
    }

    this.background.clear();

    // Button shadow.
    this.background.fillStyle(0x000000, 0.3);

    this.background.fillRoundedRect(
      -width / 2,
      -height / 2 + 4,
      width,
      height,
      THEME.BUTTON.RADIUS,
    );

    // Button background.
    this.background.fillStyle(color, 1);

    this.background.fillRoundedRect(
      -width / 2,
      -height / 2,
      width,
      height,
      THEME.BUTTON.RADIUS,
    );

    // Subtle outline.
    this.background.lineStyle(1, 0xffffff, 0.12);

    this.background.strokeRoundedRect(
      -width / 2,
      -height / 2,
      width,
      height,
      THEME.BUTTON.RADIUS,
    );

    this.label.setAlpha(this.enabled ? 1 : 0.5);
  }

  // ==========================================
  // INPUT EVENTS
  // ==========================================

  createEvents() {
    this.on("pointerover", () => {
      if (!this.enabled) {
        return;
      }

      this.isHovered = true;

      this.drawBackground();

      this.animateScale(1.035);

      if (this.options.soundEnabled && this.options.hoverSound) {
        UISoundEffects.hover();
      }
    });

    this.on("pointerout", () => {
      this.isHovered = false;

      this.drawBackground();

      this.animateScale(1);
    });

    this.on("pointerdown", () => {
      if (!this.enabled) {
        return;
      }

      this.animateScale(0.96);
    });

    this.on("pointerup", () => {
      if (!this.enabled) {
        return;
      }

      this.animateScale(this.isHovered ? 1.035 : 1);

      this.playClickSound();

      this.options.onClick();
    });
  }

  // ==========================================
  // AUDIO
  // ==========================================

  playClickSound() {
    if (!this.enabled || !this.options.soundEnabled) {
      return;
    }

    UISoundEffects.play(this.options.soundType);
  }

  setSoundEnabled(enabled) {
    this.options.soundEnabled = Boolean(enabled);

    return this;
  }

  setSoundType(type) {
    this.options.soundType = type ?? "click";

    return this;
  }

  setHoverSound(enabled) {
    this.options.hoverSound = Boolean(enabled);

    return this;
  }

  // ==========================================
  // ANIMATION
  // ==========================================

  animateScale(scale) {
    if (!this.scene?.tweens) {
      return;
    }

    this.scene.tweens.killTweensOf(this);

    this.scene.tweens.add({
      targets: this,

      scaleX: scale,

      scaleY: scale,

      duration: THEME.BUTTON.ANIMATION_DURATION,

      ease: "Quad.easeOut",
    });
  }

  // ==========================================
  // TEXT
  // ==========================================

  setText(text) {
    this.options.text = text;

    this.label.setText(text);

    return this;
  }

  // ==========================================
  // ENABLE / DISABLE
  // ==========================================

  setEnabled(enabled) {
    this.enabled = enabled;

    this.isHovered = false;

    this.drawBackground();

    if (this.input) {
      this.input.enabled = enabled;
    }

    return this;
  }

  // ==========================================
  // RESIZE
  // ==========================================

  resize(width, height) {
    this.options.width = width;

    this.options.height = height;

    this.setSize(width, height);

    if (this.input?.hitArea) {
      this.input.hitArea.setTo(0, 0, width, height);
    }

    this.drawBackground();

    return this;
  }
}
