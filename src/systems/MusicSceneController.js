import MusicManager from "./MusicManager.js";
import MusicTransitionManager from "./MusicTransitionManager.js";

import { MUSIC_TRACKS } from "../audio/MusicTracks.js";

import { MUSIC_CONFIG } from "../config/musicConfig.js";

export default class MusicSceneController {
  constructor(game) {
    this.game = game;

    this.music = MusicManager.getInstance();

    this.transitions = MusicTransitionManager.getInstance();

    this.currentProfile = null;

    this.currentTrack = null;

    this.currentIntensity = null;

    this.lastSettingsSignature = null;

    this.lastAudioReady = false;

    this.isDestroyed = false;

    this.updateInterval = 100;

    this.updateTimer = null;

    this.start();

    console.log("[MusicSceneController] Initialized.");
  }

  // ==========================================
  // CONTROLLER LIFECYCLE
  // ==========================================

  start() {
    if (this.isDestroyed || this.updateTimer !== null) {
      return;
    }

    this.updateTimer = setInterval(() => this.update(), this.updateInterval);

    this.update();
  }

  stop() {
    if (this.updateTimer !== null) {
      clearInterval(this.updateTimer);

      this.updateTimer = null;
    }
  }

  // ==========================================
  // SCENE UTILITIES
  // ==========================================

  getScene(key) {
    const scenes = this.game?.scene?.scenes;

    if (!Array.isArray(scenes)) {
      return null;
    }

    return scenes.find((scene) => scene.sys?.settings?.key === key) ?? null;
  }

  isSceneActive(key) {
    const scene = this.getScene(key);

    return Boolean(scene?.sys?.isActive());
  }

  isScenePaused(key) {
    const scene = this.getScene(key);

    return Boolean(scene?.sys?.isPaused());
  }

  // ==========================================
  // MUSIC PROFILES
  // ==========================================

  createProfile(name, track, intensity) {
    return {
      name,

      track,

      intensity,
    };
  }

  // ==========================================
  // GAMEPLAY PROFILE
  // ==========================================

  getGameplayProfile() {
    const scene =
      this.getScene("EndlessScene")?.sys?.isActive() ||
      this.getScene("EndlessScene")?.sys?.isPaused()
        ? this.getScene("EndlessScene")
        : this.getScene("GameScene");

    if (!scene) {
      return null;
    }

    const intensity = MUSIC_CONFIG.INTENSITY;

    const state = scene.gameState;

    // Level completed.

    if (state?.isLevelComplete?.()) {
      return this.createProfile(
        "level-complete",

        MUSIC_TRACKS.GAMEPLAY,

        intensity.LEVEL_COMPLETE,
      );
    }

    // Game over.

    if (state?.isGameOver?.()) {
      return this.createProfile(
        "game-over",

        MUSIC_TRACKS.GAMEPLAY,

        intensity.GAME_OVER,
      );
    }

    // Game paused.

    if (scene.isPaused || this.isScenePaused("GameScene")) {
      return this.createProfile(
        "paused",

        MUSIC_TRACKS.GAMEPLAY,

        intensity.PAUSED,
      );
    }

    // Level introduction.

    if (scene.levelIntroActive || scene.levelIntro?.isShowing?.()) {
      return this.createProfile(
        "level-intro",

        MUSIC_TRACKS.GAMEPLAY,

        intensity.LEVEL_INTRO,
      );
    }

    // Normal gameplay.

    return this.createProfile(
      "gameplay",

      MUSIC_TRACKS.GAMEPLAY,

      intensity.GAMEPLAY,
    );
  }

  // ==========================================
  // DETERMINE ACTIVE MUSIC PROFILE
  // ==========================================

  getDesiredProfile() {
    const intensity = MUSIC_CONFIG.INTENSITY;

    // Settings has the highest priority
    // because it can appear over other scenes.

    if (this.isSceneActive("SettingsScene")) {
      const gameplayAvailable =
        this.isSceneActive("GameScene") ||
        this.isScenePaused("GameScene") ||
        this.isSceneActive("EndlessScene") ||
        this.isScenePaused("EndlessScene");

      const track = gameplayAvailable
        ? MUSIC_TRACKS.GAMEPLAY
        : MUSIC_TRACKS.MENU;

      return this.createProfile(
        "settings",

        track,

        intensity.SETTINGS,
      );
    }

    // Pause overlay.

    if (this.isSceneActive("PauseScene")) {
      return this.createProfile(
        "paused",

        MUSIC_TRACKS.GAMEPLAY,

        intensity.PAUSED,
      );
    }

    // Gameplay.

    if (
      this.isSceneActive("GameScene") ||
      this.isScenePaused("GameScene") ||
      this.isSceneActive("EndlessScene") ||
      this.isScenePaused("EndlessScene")
    ) {
      return this.getGameplayProfile();
    }

    // Level selection.

    if (this.isSceneActive("LevelSelectScene")) {
      return this.createProfile(
        "level-select",

        MUSIC_TRACKS.MENU,

        intensity.MENU,
      );
    }

    // Main menu.

    if (
      this.isSceneActive("MainMenuScene") ||
      this.isSceneActive("GameModeSelectScene")
    ) {
      return this.createProfile(
        "main-menu",

        MUSIC_TRACKS.MENU,

        intensity.MENU,
      );
    }

    // Boot, loading or inactive game.

    return this.createProfile(
      "silent",

      null,

      0,
    );
  }

  // ==========================================
  // SETTINGS SYNCHRONIZATION
  // ==========================================

  synchronizeSettings() {
    const audio = this.music.audio;

    const settings = audio.settings;

    if (!settings) {
      return;
    }

    const signature = [settings.musicEnabled, settings.musicVolume].join(":");

    const audioReady = audio.isReady();

    const settingsChanged = signature !== this.lastSettingsSignature;

    const audioJustUnlocked = audioReady && !this.lastAudioReady;

    this.lastSettingsSignature = signature;

    this.lastAudioReady = audioReady;

    if (settingsChanged || audioJustUnlocked) {
      this.transitions.refreshSettings();
    }
  }

  // ==========================================
  // APPLY MUSIC PROFILE
  // ==========================================

  applyProfile(profile) {
    if (this.isDestroyed || !profile) {
      return;
    }

    const previousTrack = this.currentTrack;

    this.currentProfile = profile.name;

    this.currentTrack = profile.track;

    this.currentIntensity = profile.intensity;

    // Silent screens.

    if (!profile.track) {
      if (this.music.isPlaying || this.transitions.isTransitioning) {
        this.transitions.stopTrack();
      }

      return;
    }

    // Different soundtrack, or music
    // has not been started yet.

    const needsTrackChange =
      previousTrack !== profile.track ||
      this.music.currentTrackName !== profile.track ||
      !this.music.isPlaying;

    if (needsTrackChange) {
      this.transitions.playTrack(profile.track, {
        intensity: profile.intensity,
      });

      return;
    }

    // If a transition is already running,
    // update its destination intensity
    // without restarting the same soundtrack.

    if (this.transitions.isTransitioning) {
      this.transitions.playTrack(profile.track, {
        intensity: profile.intensity,
      });

      return;
    }

    // Same soundtrack: adjust volume only.

    this.transitions.setIntensity(
      profile.intensity,

      300,
    );
  }

  // ==========================================
  // UPDATE
  // ==========================================

  update() {
    if (this.isDestroyed || !this.game) {
      return;
    }

    this.synchronizeSettings();

    const profile = this.getDesiredProfile();

    if (!profile) {
      return;
    }

    const profileChanged =
      profile.name !== this.currentProfile ||
      profile.track !== this.currentTrack ||
      profile.intensity !== this.currentIntensity;

    if (profileChanged) {
      this.applyProfile(profile);

      return;
    }

    // Recover if music was manually stopped,
    // without interfering with an active
    // soundtrack transition.

    if (
      profile.track &&
      !this.transitions.isTransitioning &&
      (!this.music.isPlaying || this.music.currentTrackName !== profile.track)
    ) {
      this.applyProfile(profile);
    }
  }

  // ==========================================
  // FORCE REFRESH
  // ==========================================

  refresh() {
    this.currentProfile = null;

    this.currentTrack = null;

    this.currentIntensity = null;

    this.lastSettingsSignature = null;

    this.update();
  }

  // ==========================================
  // DIAGNOSTICS
  // ==========================================

  getStatus() {
    return {
      currentProfile: this.currentProfile,

      desiredTrack: this.currentTrack,

      desiredIntensity: this.currentIntensity,

      playingTrack: this.music.currentTrackName,

      actualIntensity: this.transitions.currentIntensity,

      musicEnabled: this.music.audio.isMusicEnabled(),

      audioReady: this.music.audio.isReady(),

      isTransitioning: this.transitions.isTransitioning,

      controllerActive: this.updateTimer !== null,

      activeScenes: (this.game?.scene?.scenes ?? [])
        .filter((scene) => scene.sys?.isActive())
        .map((scene) => scene.sys.settings.key),

      pausedScenes: (this.game?.scene?.scenes ?? [])
        .filter((scene) => scene.sys?.isPaused())
        .map((scene) => scene.sys.settings.key),
    };
  }

  // ==========================================
  // DESTROY
  // ==========================================

  destroy() {
    if (this.isDestroyed) {
      return;
    }

    this.stop();

    this.isDestroyed = true;

    this.game = null;

    this.currentProfile = null;

    this.currentTrack = null;

    this.currentIntensity = null;

    console.log("[MusicSceneController] Destroyed.");
  }
}
