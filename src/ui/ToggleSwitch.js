import Phaser from "phaser";

import UISoundEffects from "../audio/UISoundEffects.js";

export default class ToggleSwitch extends Phaser.GameObjects.Container {
  constructor(scene, x, y, options = {}) {
    super(scene, x, y);

    this.options = {
      width: 54,

      height: 28,

      enabled: true,

      activeColor: 0x22c55e,

      inactiveColor: 0x475569,

      soundEnabled: true,

      onChange: () => {},

      ...options,
    };

    this.checked = Boolean(this.options.enabled);

    this.knobProgress = this.checked ? 1 : 0;

    this.graphics = scene.add.graphics();

    this.add(this.graphics);

    scene.add.existing(this);

    this.setSize(this.options.width, this.options.height);

    this.setInteractive({
      useHandCursor: true,
    });

    this.createEvents();

    this.draw();
  }

  // ==========================================
  // INPUT EVENTS
  // ==========================================

  createEvents() {
    this.on("pointerdown", (pointer, localX, localY, event) => {
      event?.stopPropagation();
    });

    this.on("pointerup", (pointer, localX, localY, event) => {
      event?.stopPropagation();

      this.toggle();
    });
  }

  // ==========================================
  // DRAW SWITCH
  // ==========================================

  draw() {
    const width = this.options.width;

    const height = this.options.height;

    const radius = height / 2;

    const color = this.checked
      ? this.options.activeColor
      : this.options.inactiveColor;

    this.graphics.clear();

    // Switch background.
    this.graphics.fillStyle(color, 1);

    this.graphics.fillRoundedRect(
      -width / 2,
      -height / 2,
      width,
      height,
      radius,
    );

    // Subtle border.
    this.graphics.lineStyle(1, 0xffffff, 0.15);

    this.graphics.strokeRoundedRect(
      -width / 2,
      -height / 2,
      width,
      height,
      radius,
    );

    const knobRadius = radius - 4;

    const startX = -width / 2 + radius;

    const endX = width / 2 - radius;

    const knobX = Phaser.Math.Linear(startX, endX, this.knobProgress);

    // Knob shadow.
    this.graphics.fillStyle(0x000000, 0.2);

    this.graphics.fillCircle(knobX, 2, knobRadius);

    // Knob.
    this.graphics.fillStyle(0xffffff, 1);

    this.graphics.fillCircle(knobX, 0, knobRadius);
  }

  // ==========================================
  // UPDATE CHECKED STATE
  // ==========================================

  setChecked(checked, animate = true, notify = false) {
    this.checked = Boolean(checked);

    const target = this.checked ? 1 : 0;

    this.scene.tweens.killTweensOf(this);

    if (!animate) {
      this.knobProgress = target;

      this.draw();
    } else {
      this.scene.tweens.add({
        targets: this,

        knobProgress: target,

        duration: 150,

        ease: "Quad.easeOut",

        onUpdate: () => {
          this.draw();
        },
      });
    }

    if (notify) {
      this.options.onChange(this.checked);
    }

    return this;
  }

  // ==========================================
  // TOGGLE
  // ==========================================

  toggle() {
    const nextChecked = !this.checked;

    // Apply the setting before playing audio.
    this.setChecked(nextChecked, true, true);

    if (this.options.soundEnabled) {
      if (nextChecked) {
        UISoundEffects.toggleOn();
      } else {
        UISoundEffects.toggleOff();
      }
    }

    return this;
  }

  // ==========================================
  // AUDIO
  // ==========================================

  setSoundEnabled(enabled) {
    this.options.soundEnabled = Boolean(enabled);

    return this;
  }

  // ==========================================
  // GET STATE
  // ==========================================

  isChecked() {
    return this.checked;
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

    this.draw();

    return this;
  }
}
