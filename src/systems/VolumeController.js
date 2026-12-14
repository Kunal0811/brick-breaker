import AudioManager from "./AudioManager.js";
import SettingsManager from "./SettingsManager.js";
import MusicTransitionManager from "./MusicTransitionManager.js";

import UISoundEffects from "../audio/UISoundEffects.js";

export default class VolumeController {
  constructor() {
    this.audio = AudioManager.getInstance();

    this.musicTransitions = MusicTransitionManager.getInstance();

    this.settings = SettingsManager.load();

    this.pendingVolumes = new Map();

    this.previewTimer = null;

    this.previewInterval = 25;

    this.lastPreviewTime = -Infinity;

    this.previewCooldown = 150;

    this.isDestroyed = false;
  }

  isValidKey(key) {
    return key === "soundVolume" || key === "musicVolume";
  }

  normalizeVolume(value) {
    const number = Number(value);

    if (!Number.isFinite(number)) {
      return 0;
    }

    return Number(Math.max(0, Math.min(1, number)).toFixed(2));
  }

  getVolume(key) {
    if (!this.isValidKey(key)) {
      return 0;
    }

    return this.pendingVolumes.has(key)
      ? this.pendingVolumes.get(key)
      : this.settings[key];
  }

  previewVolume(key, value) {
    if (this.isDestroyed || !this.isValidKey(key)) {
      return false;
    }

    const volume = this.normalizeVolume(value);

    this.pendingVolumes.set(key, volume);

    this.applyRuntimeVolume(key, volume);

    this.startPreviewTimer();

    return true;
  }

  applyRuntimeVolume(key, volume) {
    const context = this.audio.context;

    if (!context || context.state !== "running") {
      return;
    }

    let gain;

    let target;

    if (key === "soundVolume") {
      gain = this.audio.soundGain?.gain;

      target = this.audio.isSoundEnabled() ? volume : 0;
    } else if (key === "musicVolume") {
      gain = this.audio.musicGain?.gain;

      target = this.audio.isMusicEnabled()
        ? volume * this.musicTransitions.currentIntensity
        : 0;
    }

    if (!gain) {
      return;
    }

    const now = context.currentTime;

    gain.cancelScheduledValues(now);

    gain.setTargetAtTime(target, now, 0.015);
  }

  startPreviewTimer() {
    if (
      this.previewTimer !== null ||
      this.pendingVolumes.size === 0 ||
      this.isDestroyed
    ) {
      return;
    }

    this.previewTimer = setInterval(() => {
      if (this.isDestroyed || this.pendingVolumes.size === 0) {
        this.stopPreviewTimer();

        return;
      }

      for (const [key, volume] of this.pendingVolumes) {
        this.applyRuntimeVolume(key, volume);
      }
    }, this.previewInterval);
  }

  stopPreviewTimer() {
    if (this.previewTimer !== null) {
      clearInterval(this.previewTimer);

      this.previewTimer = null;
    }
  }

  commitVolume(key, value = this.getVolume(key), options = {}) {
    if (this.isDestroyed || !this.isValidKey(key)) {
      return {
        saved: false,
        settings: this.settings,
      };
    }

    const volume = this.normalizeVolume(value);

    this.pendingVolumes.delete(key);

    if (this.pendingVolumes.size === 0) {
      this.stopPreviewTimer();
    }

    const result = SettingsManager.set(key, volume);

    this.settings = result.settings;

    this.refreshAudioSettings();

    if (result.saved && (options.preview ?? true) && key === "soundVolume") {
      this.playSoundPreview();
    }

    return result;
  }

  commitPendingVolumes() {
    if (this.isDestroyed) {
      return [];
    }

    const results = [];

    for (const [key, value] of [...this.pendingVolumes.entries()]) {
      const result = this.commitVolume(key, value, {
        preview: false,
      });

      results.push({
        key,
        value,
        saved: result.saved,
      });
    }

    this.stopPreviewTimer();

    return results;
  }

  playSoundPreview() {
    if (
      this.isDestroyed ||
      !this.audio.isReady() ||
      !this.audio.isSoundEnabled() ||
      this.getVolume("soundVolume") <= 0
    ) {
      return false;
    }

    const now = performance.now();

    if (now - this.lastPreviewTime < this.previewCooldown) {
      return false;
    }

    this.lastPreviewTime = now;

    UISoundEffects.click();

    return true;
  }

  refreshAudioSettings() {
    this.musicTransitions.refreshSettings();

    for (const [key, value] of this.pendingVolumes) {
      this.applyRuntimeVolume(key, value);
    }
  }

  synchronize(settings = null) {
    if (this.isDestroyed) {
      return;
    }

    this.stopPreviewTimer();

    this.pendingVolumes.clear();

    this.settings = settings ?? SettingsManager.load();

    this.refreshAudioSettings();
  }

  cancelPendingVolumes() {
    this.stopPreviewTimer();

    this.pendingVolumes.clear();

    this.settings = SettingsManager.load();

    this.refreshAudioSettings();
  }

  getStatus() {
    return {
      soundVolume: this.getVolume("soundVolume"),

      musicVolume: this.getVolume("musicVolume"),

      savedSoundVolume: this.settings.soundVolume,

      savedMusicVolume: this.settings.musicVolume,

      pendingChanges: this.pendingVolumes.size,

      pendingVolumes: Object.fromEntries(this.pendingVolumes),

      previewTimerActive: this.previewTimer !== null,

      soundEnabled: this.audio.isSoundEnabled(),

      musicEnabled: this.audio.isMusicEnabled(),

      audioReady: this.audio.isReady(),

      musicIntensity: this.musicTransitions.currentIntensity,
    };
  }

  destroy() {
    if (this.isDestroyed) {
      return;
    }

    this.commitPendingVolumes();

    this.stopPreviewTimer();

    this.pendingVolumes.clear();

    this.isDestroyed = true;
  }
}
