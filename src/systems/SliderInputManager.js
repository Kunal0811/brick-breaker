export default class SliderInputManager {
  constructor(scene) {
    this.scene = scene;

    this.sliders = [];

    this.focusedSlider = null;

    this.isDestroyed = false;

    this.pointerHandlers = new Map();

    this.handleKeyDown = this.handleKeyDown.bind(this);

    this.handlePointerDown = this.handlePointerDown.bind(this);

    this.handleBlur = this.handleBlur.bind(this);

    this.scene.input.keyboard?.on("keydown", this.handleKeyDown);

    this.scene.input.on("pointerdown", this.handlePointerDown);

    this.scene.game.events.on("blur", this.handleBlur);

    this.scene.events.once("shutdown", this.destroy, this);
  }

  register(slider) {
    if (this.isDestroyed || !slider || this.sliders.includes(slider)) {
      return this;
    }

    this.sliders.push(slider);

    const handler = () => {
      if (slider.enabled) {
        this.focus(slider);
      }
    };

    slider.on("pointerdown", handler);

    this.pointerHandlers.set(slider, handler);

    return this;
  }

  unregister(slider) {
    const handler = this.pointerHandlers.get(slider);

    if (handler) {
      slider.off("pointerdown", handler);
    }

    this.pointerHandlers.delete(slider);

    this.sliders = this.sliders.filter((item) => item !== slider);

    if (this.focusedSlider === slider) {
      this.focusedSlider = null;
    }

    return this;
  }

  getAvailableSliders() {
    return this.sliders.filter(
      (slider) =>
        !slider.isDestroyed &&
        slider.enabled &&
        slider.visible &&
        slider.active,
    );
  }

  focus(slider) {
    if (this.isDestroyed || !this.getAvailableSliders().includes(slider)) {
      return false;
    }

    for (const item of this.sliders) {
      if (!item.isDestroyed) {
        if (item !== slider) {
          item.finishDragging();
        }

        item.setFocused(item === slider);
      }
    }

    this.focusedSlider = slider;

    return true;
  }

  clearFocus() {
    for (const slider of this.sliders) {
      if (!slider.isDestroyed) {
        slider.setFocused(false);
      }
    }

    this.focusedSlider = null;
  }

  focusNext(reverse = false) {
    const available = this.getAvailableSliders();

    if (available.length === 0) {
      this.clearFocus();

      return false;
    }

    const currentIndex = available.indexOf(this.focusedSlider);

    let nextIndex;

    if (currentIndex === -1) {
      nextIndex = reverse ? available.length - 1 : 0;
    } else {
      const direction = reverse ? -1 : 1;

      nextIndex =
        (currentIndex + direction + available.length) % available.length;
    }

    return this.focus(available[nextIndex]);
  }

  handleKeyDown(event) {
    if (this.isDestroyed || !this.scene?.sys?.isActive()) {
      return;
    }

    if (event.key === "Tab") {
      if (this.focusNext(event.shiftKey)) {
        event.preventDefault();
      }
    }

    if (event.key === "Escape") {
      this.clearFocus();
    }
  }

  handlePointerDown(pointer, currentlyOver = []) {
    const selected = this.sliders.find(
      (slider) => currentlyOver.includes(slider) && slider.enabled,
    );

    if (selected) {
      this.focus(selected);
    } else {
      this.clearFocus();
    }
  }

  handleBlur() {
    for (const slider of this.sliders) {
      if (!slider.isDestroyed) {
        slider.finishDragging();
      }
    }

    this.clearFocus();
  }

  getStatus() {
    return {
      registeredSliders: this.sliders.length,

      availableSliders: this.getAvailableSliders().length,

      focusedSlider: this.focusedSlider?.options?.label ?? null,

      activeDragging: this.sliders.filter((slider) => slider.isDragging).length,
    };
  }

  destroy() {
    if (this.isDestroyed) {
      return;
    }

    this.isDestroyed = true;

    const scene = this.scene;

    scene?.input?.keyboard?.off("keydown", this.handleKeyDown);

    scene?.input?.off("pointerdown", this.handlePointerDown);

    scene?.game?.events?.off("blur", this.handleBlur);

    scene?.events?.off("shutdown", this.destroy, this);

    for (const slider of [...this.sliders]) {
      this.unregister(slider);
    }

    this.pointerHandlers.clear();

    this.focusedSlider = null;

    this.scene = null;
  }
}
