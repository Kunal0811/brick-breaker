import AudioManager from "./AudioManager.js";

import MusicManager from "./MusicManager.js";

import { MUSIC_CONFIG } from "../config/musicConfig.js";

export default class MusicTransitionManager {
  static instance = null;

  static getInstance() {
    if (!MusicTransitionManager.instance) {
      MusicTransitionManager.instance = new MusicTransitionManager();
    }

    return MusicTransitionManager.instance;
  }

  constructor() {
    this.audio = AudioManager.getInstance();

    this.music = MusicManager.getInstance();

    this.currentIntensity = 1;

    this.baseIntensity = 1;

    this.targetIntensity = 1;

    this.animationTimer = null;

    this.duckTimer = null;

    this.transitionId = 0;

    this.duckId = 0;

    this.isTransitioning = false;

    this.isDucked = false;

    this.isDestroyed = false;

    this.pendingResolver = null;

    console.log("[MusicTransitionManager] Initialized.");
  }

  // ==========================================
  // UTILITIES
  // ==========================================

  clampIntensity(value) {
    const number = Number(value);

    if (!Number.isFinite(number)) {
      return 1;
    }

    return Math.max(0, Math.min(1, number));
  }

  normalizeDuration(duration) {
    const number = Number(duration);

    if (!Number.isFinite(number)) {
      return 0;
    }

    return Math.max(0, Math.min(10000, number));
  }

  easeInOut(progress) {
    return progress * progress * (3 - 2 * progress);
  }

  // ==========================================
  // MUSIC GAIN CONTROL
  // ==========================================

  applyIntensity(intensity) {
    this.currentIntensity = this.clampIntensity(intensity);

    const context = this.audio.context;

    const musicGain = this.audio.musicGain;

    if (!context || !musicGain) {
      return;
    }

    const settings = this.audio.settings;

    const enabled = this.audio.isMusicEnabled();

    const rawVolume = Number(settings?.musicVolume ?? 0.5);

    const userVolume = Number.isFinite(rawVolume)
      ? Math.max(0, Math.min(1, rawVolume))
      : 0.5;

    const targetGain = enabled ? userVolume * this.currentIntensity : 0;

    const now = context.currentTime;

    musicGain.gain.cancelScheduledValues(now);

    musicGain.gain.setTargetAtTime(targetGain, now, 0.015);
  }

  // ==========================================
  // ANIMATION CANCELLATION
  // ==========================================

  cancelAnimation() {
    if (this.animationTimer !== null) {
      clearInterval(this.animationTimer);

      this.animationTimer = null;
    }

    if (this.pendingResolver) {
      const resolve = this.pendingResolver;

      this.pendingResolver = null;

      resolve(false);
    }
  }

  cancelDuckTimer() {
    this.duckId++;

    if (this.duckTimer !== null) {
      clearTimeout(this.duckTimer);

      this.duckTimer = null;
    }
  }

  cancelTransition() {
    this.transitionId++;

    this.cancelAnimation();

    this.cancelDuckTimer();

    this.isTransitioning = false;

    this.isDucked = false;
  }

  // ==========================================
  // INTENSITY ANIMATION
  // ==========================================

  animateIntensity(target, duration = 400) {
    if (this.isDestroyed) {
      return Promise.resolve(false);
    }

    this.cancelAnimation();

    const startIntensity = this.currentIntensity;

    const endIntensity = this.clampIntensity(target);

    const animationDuration = this.normalizeDuration(duration);

    this.targetIntensity = endIntensity;

    if (
      !MUSIC_CONFIG.TRANSITIONS.ENABLED ||
      animationDuration === 0 ||
      Math.abs(startIntensity - endIntensity) < 0.001
    ) {
      this.applyIntensity(endIntensity);

      return Promise.resolve(true);
    }

    return new Promise((resolve) => {
      const startTime = performance.now();

      this.pendingResolver = resolve;

      this.animationTimer = setInterval(() => {
        if (this.isDestroyed) {
          this.cancelAnimation();

          return;
        }

        const elapsed = performance.now() - startTime;

        const progress = Math.min(1, elapsed / animationDuration);

        const eased = this.easeInOut(progress);

        const intensity =
          startIntensity + (endIntensity - startIntensity) * eased;

        this.applyIntensity(intensity);

        if (progress >= 1) {
          clearInterval(this.animationTimer);

          this.animationTimer = null;

          this.pendingResolver = null;

          this.applyIntensity(endIntensity);

          resolve(true);
        }
      }, MUSIC_CONFIG.TRANSITIONS.UPDATE_INTERVAL);
    });
  }

  // ==========================================
  // FADE IN
  // ==========================================

  fadeIn(
    duration = MUSIC_CONFIG.TRANSITIONS.FADE_IN_DURATION,
    intensity = this.baseIntensity,
  ) {
    return this.animateIntensity(intensity, duration);
  }

  // ==========================================
  // FADE OUT
  // ==========================================

  fadeOut(duration = MUSIC_CONFIG.TRANSITIONS.FADE_OUT_DURATION) {
    return this.animateIntensity(0, duration);
  }

  // ==========================================
  // PLAY TRACK
  // ==========================================

  async playTrack(name, options = {}) {
    if (this.isDestroyed || !this.music.hasTrack(name)) {
      return false;
    }

    const restart = options.restart ?? false;

    const targetIntensity = this.clampIntensity(options.intensity ?? 1);

    const fadeInDuration =
      options.fadeInDuration ?? MUSIC_CONFIG.TRANSITIONS.SWITCH_FADE_IN;

    const fadeOutDuration =
      options.fadeOutDuration ?? MUSIC_CONFIG.TRANSITIONS.SWITCH_FADE_OUT;

    this.cancelTransition();

    const transitionId = this.transitionId;

    this.baseIntensity = targetIntensity;

    this.isTransitioning = true;

    try {
      const sameTrack =
        this.music.currentTrackName === name &&
        this.music.isPlaying &&
        !restart;

      // Keep the existing soundtrack playing
      // without restarting it.

      if (sameTrack) {
        this.music.play(name);

        return await this.fadeIn(fadeInDuration, targetIntensity);
      }

      // Fade out the existing soundtrack.

      if (this.music.isPlaying) {
        const faded = await this.fadeOut(fadeOutDuration);

        if (!faded || transitionId !== this.transitionId || this.isDestroyed) {
          return false;
        }
      }

      // Stop the previous track.

      this.music.stop();

      this.applyIntensity(0);

      // Start the new soundtrack.

      const started = this.music.play(name, {
        restart: true,
      });

      if (!started) {
        return false;
      }

      // Gradually restore music intensity.

      const completed = await this.fadeIn(fadeInDuration, targetIntensity);

      return completed && transitionId === this.transitionId;
    } finally {
      if (transitionId === this.transitionId) {
        this.isTransitioning = false;
      }
    }
  }

  // ==========================================
  // STOP TRACK
  // ==========================================

  async stopTrack(options = {}) {
    if (this.isDestroyed) {
      return false;
    }

    this.cancelTransition();

    const transitionId = this.transitionId;

    const duration =
      options.duration ?? MUSIC_CONFIG.TRANSITIONS.FADE_OUT_DURATION;

    this.isTransitioning = true;

    try {
      const completed = await this.fadeOut(duration);

      if (!completed || transitionId !== this.transitionId) {
        return false;
      }

      this.music.stop();

      return true;
    } finally {
      if (transitionId === this.transitionId) {
        this.isTransitioning = false;
      }
    }
  }

  // ==========================================
  // SET BASE INTENSITY
  // ==========================================

  setIntensity(intensity, duration = 250) {
    if (this.isDestroyed || this.isTransitioning) {
      return Promise.resolve(false);
    }

    this.cancelDuckTimer();

    this.isDucked = false;

    this.baseIntensity = this.clampIntensity(intensity);

    return this.animateIntensity(this.baseIntensity, duration);
  }

  // ==========================================
  // MUSIC DUCKING
  // ==========================================

  async duck(intensity = 0.25, holdDuration = 1000, options = {}) {
    if (this.isDestroyed || this.isTransitioning || !this.music.isPlaying) {
      return false;
    }

    this.cancelDuckTimer();

    const duckId = this.duckId;

    const transitionId = this.transitionId;

    this.isDucked = true;

    const target = Math.min(
      this.baseIntensity,

      this.clampIntensity(intensity),
    );

    const fadeDuration =
      options.fadeDuration ?? MUSIC_CONFIG.DUCKING.FADE_DURATION;

    const restoreDuration =
      options.restoreDuration ?? MUSIC_CONFIG.DUCKING.RESTORE_DURATION;

    const completed = await this.animateIntensity(target, fadeDuration);

    if (
      !completed ||
      duckId !== this.duckId ||
      transitionId !== this.transitionId ||
      this.isDestroyed
    ) {
      return false;
    }

    this.duckTimer = setTimeout(() => {
      this.duckTimer = null;

      if (
        duckId !== this.duckId ||
        transitionId !== this.transitionId ||
        this.isDestroyed
      ) {
        return;
      }

      this.restoreIntensity(restoreDuration);
    }, this.normalizeDuration(holdDuration));

    return true;
  }

  // ==========================================
  // RESTORE INTENSITY
  // ==========================================

  restoreIntensity(duration = MUSIC_CONFIG.DUCKING.RESTORE_DURATION) {
    if (this.isDestroyed || this.isTransitioning) {
      return Promise.resolve(false);
    }

    this.cancelDuckTimer();

    this.isDucked = false;

    return this.animateIntensity(this.baseIntensity, duration);
  }

  // ==========================================
  // PAUSE SCREEN
  // ==========================================

  enterPauseMode() {
    return this.setIntensity(MUSIC_CONFIG.INTENSITY.PAUSED, 300);
  }

  exitPauseMode() {
    return this.setIntensity(MUSIC_CONFIG.INTENSITY.GAMEPLAY, 400);
  }

  // ==========================================
  // SETTINGS SCREEN
  // ==========================================

  enterSettingsMode() {
    return this.setIntensity(MUSIC_CONFIG.INTENSITY.SETTINGS, 300);
  }

  // ==========================================
  // SETTINGS REFRESH
  // ==========================================

  refreshSettings() {
    if (this.isDestroyed) {
      return;
    }

    this.music.refreshSettings();

    this.applyIntensity(this.currentIntensity);
  }

  // ==========================================
  // STATUS
  // ==========================================

  getStatus() {
    return {
      currentTrack: this.music.currentTrackName,

      currentIntensity: Number(this.currentIntensity.toFixed(3)),

      baseIntensity: this.baseIntensity,

      targetIntensity: this.targetIntensity,

      isTransitioning: this.isTransitioning,

      isDucked: this.isDucked,

      animationActive: this.animationTimer !== null,

      duckTimerActive: this.duckTimer !== null,

      musicEnabled: this.audio.isMusicEnabled(),

      audioReady: this.audio.isReady(),
    };
  }

  // ==========================================
  // DESTROY
  // ==========================================

  destroy() {
    if (this.isDestroyed) {
      return;
    }

    this.cancelTransition();

    this.isDestroyed = true;

    if (MusicTransitionManager.instance === this) {
      MusicTransitionManager.instance = null;
    }

    console.log("[MusicTransitionManager] Destroyed.");
  }
}
