import Phaser from "phaser";

import SettingsManager from "./SettingsManager.js";

import UISoundEffects from "../audio/UISoundEffects.js";

export default class PauseController {
  constructor(scene) {
    this.scene = scene;

    this.scene.isPaused = false;

    this.settings = SettingsManager.load();

    this.scene.visualEffects?.setEnabled(this.settings.visualEffectsEnabled);

    this.pauseKey = scene.input.keyboard.addKey(
      Phaser.Input.Keyboard.KeyCodes.P,
    );

    this.handleVisibilityChange = this.handleVisibilityChange.bind(this);

    this.handleWindowBlur = this.handleWindowBlur.bind(this);

    this.handleResume = this.handleResume.bind(this);

    document.addEventListener("visibilitychange", this.handleVisibilityChange);

    window.addEventListener("blur", this.handleWindowBlur);

    scene.events.on("resume", this.handleResume);

    scene.events.once("shutdown", () => {
      this.destroy();
    });
  }

  canPause() {
    const scene = this.scene;

    if (!scene?.sys?.isActive()) {
      return false;
    }

    if (scene.isLeaving || scene.isPaused) {
      return false;
    }

    if (scene.levelIntroActive) {
      return false;
    }

    if (scene.levelIntro?.isShowing()) {
      return false;
    }

    if (scene.transitions?.isBusy()) {
      return false;
    }

    if (scene.gameState.isGameOver() || scene.gameState.isLevelComplete()) {
      return false;
    }

    return true;
  }

  pause() {
    if (!this.canPause()) {
      return false;
    }

    const scene = this.scene;

    scene.isPaused = true;

    UISoundEffects.pause();

    scene.paddle.stop();

    scene.physics.pause();

    scene.input.keyboard?.resetKeys();

    scene.scene.launch("PauseScene", {
      level: scene.levelManager.getCurrentLevel(),
      gameSceneKey: scene.sys.settings.key,
    });

    scene.scene.pause();

    return true;
  }

  handleResume() {
    const scene = this.scene;

    if (!scene?.sys) {
      return;
    }

    scene.isPaused = false;

    this.settings = SettingsManager.load();

    scene.visualEffects?.setEnabled(this.settings.visualEffectsEnabled);

    scene.input.keyboard?.resetKeys();

    if (scene.levelIntroActive) {
      scene.physics.pause();
    } else {
      scene.physics.resume();
    }

    scene.visualEffects?.update(0);
  }

  handleVisibilityChange() {
    if (!document.hidden) {
      return;
    }

    this.settings = SettingsManager.load();

    if (this.settings.autoPauseEnabled) {
      this.pause();
    }
  }

  handleWindowBlur() {
    this.settings = SettingsManager.load();

    if (this.settings.autoPauseEnabled) {
      this.pause();
    }
  }

  update() {
    if (this.scene.isPaused) {
      return true;
    }

    if (Phaser.Input.Keyboard.JustDown(this.pauseKey)) {
      return this.pause();
    }

    return false;
  }

  destroy() {
    document.removeEventListener(
      "visibilitychange",
      this.handleVisibilityChange,
    );

    window.removeEventListener("blur", this.handleWindowBlur);

    this.scene?.events.off("resume", this.handleResume);
  }
}
