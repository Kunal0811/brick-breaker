import Phaser from "phaser";

export default class Slider extends Phaser.GameObjects.Container {
  constructor(scene, x, y, options = {}) {
    super(scene, x, y);

    this.options = {
      width: 280,

      height: 76,

      label: "Volume",

      min: 0,

      max: 1,

      value: 0.5,

      step: 0.05,

      trackHeight: 8,

      thumbRadius: 10,

      fontFamily: "Arial",

      labelFontSize: 15,

      valueFontSize: 15,

      rangeFontSize: 11,

      trackColor: 0x263449,

      fillColor: 0x22d3ee,

      thumbColor: 0xffffff,

      thumbBorderColor: 0x22d3ee,

      focusColor: 0x67e8f9,

      labelColor: "#e2e8f0",

      valueColor: "#22d3ee",

      rangeColor: "#94a3b8",

      disabledAlpha: 0.45,

      enabled: true,

      showRange: true,

      keyboardEnabled: true,

      formatValue: (value) => `${Math.round(value * 100)}%`,

      onChange: null,

      onChangeEnd: null,

      ...options,
    };

    this.validateOptions();

    this.sliderWidth = this.options.width;

    this.sliderHeight = this.options.height;

    this.min = this.options.min;

    this.max = this.options.max;

    this.step = this.options.step;

    this.value = this.normalizeValue(this.options.value);

    this.enabled = Boolean(this.options.enabled);

    this.isDragging = false;

    this.isHovered = false;

    this.isFocused = false;

    this.isDestroyed = false;

    this.activePointerId = null;

    this.dragStartValue = this.value;

    this.trackStartX = 0;

    this.trackEndX = 0;

    this.trackY = 0;

    this.trackWidth = 0;

    this.localPointer = new Phaser.Math.Vector2();

    this.worldMatrix = new Phaser.GameObjects.Components.TransformMatrix();

    this.parentMatrix = new Phaser.GameObjects.Components.TransformMatrix();

    this.createComponents();

    this.createInputArea();

    this.createEvents();

    this.layout();

    this.refreshAppearance();

    scene.add.existing(this);
  }

  // ==========================================
  // OPTION VALIDATION
  // ==========================================

  validateOptions() {
    if (!Number.isFinite(this.options.min)) {
      this.options.min = 0;
    }

    if (
      !Number.isFinite(this.options.max) ||
      this.options.max <= this.options.min
    ) {
      this.options.max = this.options.min + 1;
    }

    if (!Number.isFinite(this.options.step) || this.options.step <= 0) {
      this.options.step = 0.05;
    }

    this.options.width = Math.max(100, Number(this.options.width) || 280);

    this.options.height = Math.max(64, Number(this.options.height) || 76);

    this.options.thumbRadius = Math.max(
      6,
      Number(this.options.thumbRadius) || 10,
    );

    this.options.trackHeight = Math.max(
      4,
      Number(this.options.trackHeight) || 8,
    );
  }

  // ==========================================
  // CREATE UI COMPONENTS
  // ==========================================

  createComponents() {
    this.labelText = this.scene.add
      .text(0, 0, this.options.label, {
        fontFamily: this.options.fontFamily,

        fontSize: `${this.options.labelFontSize}px`,

        color: this.options.labelColor,

        fontStyle: "bold",
      })
      .setOrigin(0, 0.5);

    this.valueText = this.scene.add
      .text(0, 0, "", {
        fontFamily: this.options.fontFamily,

        fontSize: `${this.options.valueFontSize}px`,

        color: this.options.valueColor,

        fontStyle: "bold",
      })
      .setOrigin(1, 0.5);

    this.trackGraphics = this.scene.add.graphics();

    this.thumbGraphics = this.scene.add.graphics();

    this.focusGraphics = this.scene.add.graphics();

    this.minText = this.scene.add
      .text(0, 0, this.formatValue(this.min), {
        fontFamily: this.options.fontFamily,

        fontSize: `${this.options.rangeFontSize}px`,

        color: this.options.rangeColor,
      })
      .setOrigin(0, 0.5);

    this.maxText = this.scene.add
      .text(0, 0, this.formatValue(this.max), {
        fontFamily: this.options.fontFamily,

        fontSize: `${this.options.rangeFontSize}px`,

        color: this.options.rangeColor,
      })
      .setOrigin(1, 0.5);

    this.add([
      this.labelText,

      this.valueText,

      this.trackGraphics,

      this.thumbGraphics,

      this.focusGraphics,

      this.minText,

      this.maxText,
    ]);
  }

  // ==========================================
  // INPUT AREA
  // ==========================================

  createInputArea() {
    this.hitArea = new Phaser.Geom.Rectangle(0, 0, this.sliderWidth, 44);

    this.setInteractive(this.hitArea, Phaser.Geom.Rectangle.Contains);

    this.input.cursor = this.enabled ? "pointer" : "default";

    this.input.enabled = this.enabled;
  }

  // ==========================================
  // INPUT EVENTS
  // ==========================================

  createEvents() {
    this.on("pointerdown", this.handlePointerDown, this);

    this.on("pointerover", this.handlePointerOver, this);

    this.on("pointerout", this.handlePointerOut, this);

    this.scene.input.on("pointermove", this.handlePointerMove, this);

    this.scene.input.on("pointerup", this.handlePointerUp, this);

    this.scene.input.on("pointerupoutside", this.handlePointerUp, this);

    this.scene.input.on("pointerdown", this.handleGlobalPointerDown, this);

    this.scene.input.on("gameout", this.handleInputCancel, this);

    if (this.options.keyboardEnabled && this.scene.input.keyboard) {
      this.scene.input.keyboard.on("keydown", this.handleKeyDown, this);
    }

    this.scene.game.events.on(
      Phaser.Core.Events.BLUR,
      this.handleInputCancel,
      this,
    );

    this.scene.events.once(
      Phaser.Scenes.Events.SHUTDOWN,
      this.handleSceneShutdown,
      this,
    );
  }

  // ==========================================
  // VALUE UTILITIES
  // ==========================================

  normalizeValue(value) {
    const numericValue = Number(value);

    if (!Number.isFinite(numericValue)) {
      return this.min;
    }

    const clamped = Phaser.Math.Clamp(numericValue, this.min, this.max);

    if (clamped === this.max) {
      return this.max;
    }

    const snapped =
      this.min + Math.round((clamped - this.min) / this.step) * this.step;

    return Number(Phaser.Math.Clamp(snapped, this.min, this.max).toFixed(8));
  }

  formatValue(value) {
    if (typeof this.options.formatValue === "function") {
      return String(this.options.formatValue(value));
    }

    return String(value);
  }

  getValue() {
    return this.value;
  }

  getNormalizedValue() {
    return (this.value - this.min) / (this.max - this.min);
  }

  getPercentage() {
    return Math.round(this.getNormalizedValue() * 100);
  }

  // ==========================================
  // SET VALUE
  // ==========================================

  setValue(value, emitChange = false) {
    if (this.isDestroyed) {
      return this;
    }

    const previousValue = this.value;

    const nextValue = this.normalizeValue(value);

    this.value = nextValue;

    this.refreshAppearance();

    if (emitChange && previousValue !== nextValue) {
      this.emitChange();
    }

    return this;
  }

  emitChange() {
    if (typeof this.options.onChange === "function") {
      this.options.onChange(this.value, this);
    }

    this.emit("change", this.value, this);
  }

  emitChangeEnd() {
    if (typeof this.options.onChangeEnd === "function") {
      this.options.onChangeEnd(this.value, this);
    }

    this.emit("changeend", this.value, this);
  }

  // ==========================================
  // POINTER COORDINATES
  // ==========================================

  getLocalPointer(pointer) {
    const camera = pointer.camera ?? this.scene.cameras.main;

    const worldPoint = camera.getWorldPoint(pointer.x, pointer.y);

    const matrix = this.getWorldTransformMatrix(
      this.worldMatrix,
      this.parentMatrix,
    );

    matrix.applyInverse(worldPoint.x, worldPoint.y, this.localPointer);

    return this.localPointer;
  }

  updateValueFromPointer(pointer) {
    if (!this.enabled || this.trackWidth <= 0) {
      return;
    }

    const local = this.getLocalPointer(pointer);

    const progress = Phaser.Math.Clamp(
      (local.x - this.trackStartX) / this.trackWidth,
      0,
      1,
    );

    const value = this.min + progress * (this.max - this.min);

    this.setValue(value, true);
  }

  // ==========================================
  // POINTER DOWN
  // ==========================================

  handlePointerDown(pointer, localX, localY, event) {
    if (!this.enabled || this.isDestroyed || this.isDragging) {
      return;
    }

    event?.stopPropagation();

    this.setFocused(true);

    this.isDragging = true;

    this.activePointerId = pointer.id;

    this.dragStartValue = this.value;

    this.updateValueFromPointer(pointer);

    this.refreshAppearance();
  }

  // ==========================================
  // POINTER MOVE
  // ==========================================

  handlePointerMove(pointer) {
    if (
      !this.enabled ||
      !this.isDragging ||
      pointer.id !== this.activePointerId
    ) {
      return;
    }

    if (!pointer.isDown) {
      this.finishDragging();

      return;
    }

    this.updateValueFromPointer(pointer);
  }

  // ==========================================
  // POINTER UP
  // ==========================================

  handlePointerUp(pointer) {
    if (!this.isDragging || pointer.id !== this.activePointerId) {
      return;
    }

    this.updateValueFromPointer(pointer);

    this.finishDragging();
  }

  finishDragging(emitChangeEnd = true) {
    if (!this.isDragging) {
      return;
    }

    const changed = this.dragStartValue !== this.value;

    this.isDragging = false;

    this.activePointerId = null;

    this.refreshAppearance();

    if (changed && emitChangeEnd) {
      this.emitChangeEnd();
    }
  }

  handleInputCancel() {
    this.finishDragging();

    this.isHovered = false;

    this.setFocused(false);
  }

  // ==========================================
  // HOVER STATE
  // ==========================================

  handlePointerOver() {
    if (!this.enabled) {
      return;
    }

    this.isHovered = true;

    this.refreshAppearance();
  }

  handlePointerOut() {
    this.isHovered = false;

    this.refreshAppearance();
  }

  // ==========================================
  // FOCUS MANAGEMENT
  // ==========================================

  handleGlobalPointerDown(pointer, currentlyOver = []) {
    if (!this.isFocused) {
      return;
    }

    if (!currentlyOver.includes(this)) {
      this.setFocused(false);
    }
  }

  setFocused(focused) {
    this.isFocused = Boolean(focused) && this.enabled;

    this.refreshAppearance();

    return this;
  }

  // ==========================================
  // KEYBOARD SUPPORT
  // ==========================================

  handleKeyDown(event) {
    if (
      !this.enabled ||
      !this.isFocused ||
      this.isDestroyed ||
      !this.scene.sys.isActive()
    ) {
      return;
    }

    let nextValue = this.value;

    switch (event.key) {
      case "ArrowLeft":
      case "ArrowDown":
        nextValue -= this.step;

        break;

      case "ArrowRight":
      case "ArrowUp":
        nextValue += this.step;

        break;

      case "Home":
        nextValue = this.min;

        break;

      case "End":
        nextValue = this.max;

        break;

      case "Escape":
        this.setFocused(false);

        return;

      default:
        return;
    }

    event.preventDefault();

    const previousValue = this.value;

    this.setValue(nextValue, true);

    if (previousValue !== this.value) {
      this.emitChangeEnd();
    }
  }

  // ==========================================
  // RESPONSIVE LAYOUT
  // ==========================================

  layout() {
    const padding = Math.max(12, this.options.thumbRadius + 3);

    this.trackStartX = -this.sliderWidth / 2 + padding;

    this.trackEndX = this.sliderWidth / 2 - padding;

    this.trackWidth = this.trackEndX - this.trackStartX;

    this.trackY = 2;

    const labelY = -this.sliderHeight / 2 + 10;

    const rangeY = this.sliderHeight / 2 - 9;

    this.labelText.setPosition(this.trackStartX, labelY);

    this.valueText.setPosition(this.trackEndX, labelY);

    this.minText.setPosition(this.trackStartX, rangeY);

    this.maxText.setPosition(this.trackEndX, rangeY);

    this.minText.setVisible(this.options.showRange);

    this.maxText.setVisible(this.options.showRange);

    // Container hit areas use local coordinates.

    this.hitArea.setTo(
      -this.sliderWidth / 2,
      this.trackY - 22,
      this.sliderWidth,
      44,
    );

    this.refreshAppearance();
  }

  // ==========================================
  // DRAW TRACK
  // ==========================================

  drawTrack() {
    const graphics = this.trackGraphics;

    const trackHeight = this.options.trackHeight;

    const trackTop = this.trackY - trackHeight / 2;

    const fillWidth = this.trackWidth * this.getNormalizedValue();

    graphics.clear();

    graphics.fillStyle(this.options.trackColor, 1);

    graphics.fillRoundedRect(
      this.trackStartX,
      trackTop,
      this.trackWidth,
      trackHeight,
      trackHeight / 2,
    );

    if (fillWidth > 0) {
      graphics.fillStyle(this.options.fillColor, 1);

      graphics.fillRoundedRect(
        this.trackStartX,
        trackTop,
        fillWidth,
        trackHeight,
        Math.min(trackHeight / 2, fillWidth / 2),
      );
    }
  }

  // ==========================================
  // DRAW THUMB
  // ==========================================

  drawThumb() {
    const graphics = this.thumbGraphics;

    const thumbX =
      this.trackStartX + this.trackWidth * this.getNormalizedValue();

    let radius = this.options.thumbRadius;

    if (this.isDragging) {
      radius *= 1.15;
    } else if (this.isHovered) {
      radius *= 1.08;
    }

    graphics.clear();

    // Soft outer glow.

    if (this.enabled && (this.isHovered || this.isDragging || this.isFocused)) {
      graphics.fillStyle(this.options.fillColor, 0.15);

      graphics.fillCircle(thumbX, this.trackY, radius + 6);
    }

    // Thumb shadow.

    graphics.fillStyle(0x000000, 0.25);

    graphics.fillCircle(thumbX, this.trackY + 2, radius + 1);

    // Main thumb.

    graphics.fillStyle(this.options.thumbColor, 1);

    graphics.fillCircle(thumbX, this.trackY, radius);

    // Thumb border.

    graphics.lineStyle(2, this.options.thumbBorderColor, 1);

    graphics.strokeCircle(thumbX, this.trackY, radius);
  }

  // ==========================================
  // DRAW KEYBOARD FOCUS
  // ==========================================

  drawFocus() {
    this.focusGraphics.clear();

    if (!this.isFocused || !this.enabled) {
      return;
    }

    this.focusGraphics.lineStyle(1, this.options.focusColor, 0.5);

    this.focusGraphics.strokeRoundedRect(
      -this.sliderWidth / 2,
      -this.sliderHeight / 2,
      this.sliderWidth,
      this.sliderHeight,
      10,
    );
  }

  // ==========================================
  // REFRESH APPEARANCE
  // ==========================================

  refreshAppearance() {
    if (this.isDestroyed || !this.valueText) {
      return;
    }

    this.valueText.setText(this.formatValue(this.value));

    this.drawTrack();

    this.drawThumb();

    this.drawFocus();

    this.setAlpha(this.enabled ? 1 : this.options.disabledAlpha);
  }

  // ==========================================
  // PUBLIC CONFIGURATION METHODS
  // ==========================================

  setLabel(label) {
    this.options.label = String(label);

    this.labelText.setText(this.options.label);

    return this;
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);

    if (!this.enabled) {
      this.finishDragging();

      this.isFocused = false;

      this.isHovered = false;
    }

    if (this.input) {
      this.input.enabled = this.enabled;

      this.input.cursor = this.enabled ? "pointer" : "default";
    }

    this.refreshAppearance();

    return this;
  }

  setOnChange(callback) {
    this.options.onChange = callback;

    return this;
  }

  setOnChangeEnd(callback) {
    this.options.onChangeEnd = callback;

    return this;
  }

  resize(width, height = this.sliderHeight) {
    if (this.isDestroyed) {
      return this;
    }

    this.finishDragging();

    this.sliderWidth = Math.max(100, Number(width) || this.sliderWidth);

    this.sliderHeight = Math.max(64, Number(height) || this.sliderHeight);

    this.options.width = this.sliderWidth;

    this.options.height = this.sliderHeight;

    this.layout();

    return this;
  }

  // ==========================================
  // SCENE SHUTDOWN
  // ==========================================

  handleSceneShutdown() {
    this.destroy();
  }

  // ==========================================
  // RESOURCE CLEANUP
  // ==========================================

  destroy(fromScene) {
    if (this.isDestroyed) {
      return;
    }

    this.isDestroyed = true;

    const scene = this.scene;

    if (scene) {
      scene.input?.off("pointermove", this.handlePointerMove, this);

      scene.input?.off("pointerup", this.handlePointerUp, this);

      scene.input?.off("pointerupoutside", this.handlePointerUp, this);

      scene.input?.off("pointerdown", this.handleGlobalPointerDown, this);

      scene.input?.off("gameout", this.handleInputCancel, this);

      scene.input?.keyboard?.off("keydown", this.handleKeyDown, this);

      scene.game?.events?.off(
        Phaser.Core.Events.BLUR,
        this.handleInputCancel,
        this,
      );

      scene.events?.off(
        Phaser.Scenes.Events.SHUTDOWN,
        this.handleSceneShutdown,
        this,
      );
    }

    this.isDragging = false;

    this.activePointerId = null;

    this.options.onChange = null;

    this.options.onChangeEnd = null;

    super.destroy(fromScene);
  }
}
