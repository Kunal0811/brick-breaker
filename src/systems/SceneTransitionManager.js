import Phaser from "phaser";

import SettingsManager from "./SettingsManager.js";

export default class SceneTransitionManager {
  constructor(scene, options = {}) {
    this.scene = scene;

    this.options = {
      fadeInDuration: 200,
      fadeOutDuration: 180,

      color: {
        red: 8,
        green: 11,
        blue: 22,
      },

      ...options,
    };

    this.isTransitioning = false;
    this.isDestroyed = false;

    this.previousInputState = null;

    this.activeCamera = null;
    this.pendingEvent = null;
    this.pendingCallback = null;

    this.scene.events.once("shutdown", this.destroy, this);
  }

  // ==========================================
  // SETTINGS
  // ==========================================

  animationsEnabled() {
    return SettingsManager.get("visualEffectsEnabled");
  }

  isBusy() {
    return this.isTransitioning;
  }

  canTransition() {
    return (
      !this.isDestroyed && !this.isTransitioning && this.scene?.sys?.isActive()
    );
  }

  // ==========================================
  // INPUT MANAGEMENT
  // ==========================================

  lockInput() {
    if (!this.scene?.input) {
      return;
    }

    if (this.previousInputState === null) {
      this.previousInputState = this.scene.input.enabled;
    }

    this.scene.input.enabled = false;

    this.scene.input.keyboard?.resetKeys();
  }

  unlockInput() {
    if (!this.scene?.input) {
      return;
    }

    if (this.previousInputState !== null) {
      this.scene.input.enabled = this.previousInputState;
    }

    this.previousInputState = null;

    this.scene.input.keyboard?.resetKeys();
  }

  // ==========================================
  // CAMERA EVENT MANAGEMENT
  // ==========================================

  registerCameraEvent(camera, event, callback) {
    this.removeCameraEvent();

    this.activeCamera = camera;
    this.pendingEvent = event;
    this.pendingCallback = callback;

    camera.once(event, callback);
  }

  removeCameraEvent() {
    if (this.activeCamera && this.pendingEvent && this.pendingCallback) {
      this.activeCamera.off(this.pendingEvent, this.pendingCallback);
    }

    this.activeCamera = null;
    this.pendingEvent = null;
    this.pendingCallback = null;
  }

  // ==========================================
  // FADE IN
  // ==========================================

  fadeIn(duration = this.options.fadeInDuration) {
    if (!this.canTransition()) {
      return false;
    }

    if (!this.animationsEnabled() || duration <= 0) {
      return true;
    }

    const camera = this.scene.cameras.main;

    const { red, green, blue } = this.options.color;

    this.isTransitioning = true;

    this.lockInput();

    this.registerCameraEvent(
      camera,

      Phaser.Cameras.Scene2D.Events.FADE_IN_COMPLETE,

      () => {
        this.removeCameraEvent();

        if (this.isDestroyed) {
          return;
        }

        this.isTransitioning = false;

        this.unlockInput();
      },
    );

    // Phaser 3 fadeIn expects an optional
    // callback as its fifth parameter.
    // Do not pass a Boolean.

    camera.fadeIn(duration, red, green, blue);

    return true;
  }

  // ==========================================
  // FADE OUT
  // ==========================================

  fadeOut(onComplete, duration = this.options.fadeOutDuration) {
    if (!this.canTransition() || typeof onComplete !== "function") {
      return false;
    }

    this.isTransitioning = true;

    this.lockInput();

    if (!this.animationsEnabled() || duration <= 0) {
      onComplete();

      return true;
    }

    const camera = this.scene.cameras.main;

    const { red, green, blue } = this.options.color;

    this.registerCameraEvent(
      camera,

      Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE,

      () => {
        this.removeCameraEvent();

        if (this.isDestroyed) {
          return;
        }

        onComplete();
      },
    );

    // Phaser 3 fadeOut expects an optional
    // callback as its fifth parameter.
    // Completion is already handled by
    // the registered camera event.

    camera.fadeOut(duration, red, green, blue);

    return true;
  }

  // ==========================================
  // START ANOTHER SCENE
  // ==========================================

  start(sceneKey, data = {}, options = {}) {
    if (typeof sceneKey !== "string" || !sceneKey.trim()) {
      console.warn("Invalid destination scene:", sceneKey);

      return false;
    }

    if (!this.scene?.scene?.manager?.keys[sceneKey]) {
      console.warn(`Scene "${sceneKey}" is not registered.`);

      return false;
    }

    const duration = options.duration ?? this.options.fadeOutDuration;

    return this.fadeOut(
      () => {
        this.scene.scene.start(sceneKey, data);
      },

      duration,
    );
  }

  // ==========================================
  // RESTART CURRENT SCENE
  // ==========================================

  restart(data = {}, options = {}) {
    const duration = options.duration ?? this.options.fadeOutDuration;

    return this.fadeOut(
      () => {
        this.scene.scene.restart(data);
      },

      duration,
    );
  }

  // ==========================================
  // CANCEL TRANSITION
  // ==========================================

  cancel() {
    if (this.isDestroyed) {
      return;
    }

    this.removeCameraEvent();

    const camera = this.scene?.cameras?.main;

    camera?.fadeEffect?.reset();

    this.isTransitioning = false;

    this.unlockInput();
  }

  // ==========================================
  // CLEANUP
  // ==========================================

  destroy() {
    if (this.isDestroyed) {
      return;
    }

    this.removeCameraEvent();

    this.unlockInput();

    this.scene?.events.off("shutdown", this.destroy, this);

    this.isDestroyed = true;
    this.isTransitioning = false;

    this.scene = null;
  }
}
