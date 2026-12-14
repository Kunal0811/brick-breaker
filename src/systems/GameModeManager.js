import {
  GAME_MODES,
  GAME_MODE_CONFIG,
  GAME_MODE_ORDER,
} from "../config/gameModes.js";

export default class GameModeManager {
  constructor(mode = GAME_MODES.CLASSIC) {
    this.currentMode = this.normalizeMode(mode);
  }

  // ==========================================
  // MODE VALIDATION
  // ==========================================

  static isValidMode(mode) {
    return Object.hasOwn(GAME_MODE_CONFIG, mode);
  }

  normalizeMode(mode) {
    return GameModeManager.isValidMode(mode) ? mode : GAME_MODES.CLASSIC;
  }

  // ==========================================
  // CONFIGURATION
  // ==========================================

  static getConfig(mode = GAME_MODES.CLASSIC) {
    if (!this.isValidMode(mode)) {
      return GAME_MODE_CONFIG[GAME_MODES.CLASSIC];
    }

    return GAME_MODE_CONFIG[mode];
  }

  static getModes() {
    return GAME_MODE_ORDER.map((mode) => this.getConfig(mode));
  }

  static getAvailableModes() {
    return this.getModes().filter((mode) => mode.available);
  }

  static isAvailable(mode) {
    return this.isValidMode(mode) && this.getConfig(mode).available;
  }

  // ==========================================
  // CURRENT MODE
  // ==========================================

  setMode(mode) {
    if (!GameModeManager.isAvailable(mode)) {
      return false;
    }

    this.currentMode = mode;

    return true;
  }

  getMode() {
    return this.currentMode;
  }

  getConfig() {
    return GameModeManager.getConfig(this.currentMode);
  }

  // ==========================================
  // MODE CHECKS
  // ==========================================

  isClassic() {
    return this.currentMode === GAME_MODES.CLASSIC;
  }

  isEndless() {
    return this.currentMode === GAME_MODES.ENDLESS;
  }

  isTimeAttack() {
    return this.currentMode === GAME_MODES.TIME_ATTACK;
  }

  isSurvival() {
    return this.currentMode === GAME_MODES.SURVIVAL;
  }

  isDailyChallenge() {
    return this.currentMode === GAME_MODES.DAILY_CHALLENGE;
  }

  // ==========================================
  // GAMEPLAY RULES
  // ==========================================

  getStartingLives() {
    return this.getConfig().startingLives;
  }

  getMaxLives() {
    return this.getConfig().maxLives;
  }

  hasUnlimitedLives() {
    return this.getConfig().unlimitedLives;
  }

  hasTimeLimit() {
    return this.getConfig().timeLimit !== null;
  }

  getTimeLimit() {
    return this.getConfig().timeLimit;
  }

  hasContinuousWaves() {
    return this.getConfig().continuousWaves;
  }

  isProgressionEnabled() {
    return this.getConfig().progressionEnabled;
  }

  arePowerUpsEnabled() {
    return this.getConfig().powerUpsEnabled;
  }

  // ==========================================
  // DAILY CHALLENGE
  // ==========================================

  static getDailyChallengeId(date = new Date()) {
    return date.toISOString().slice(0, 10);
  }

  static getDailySeed(date = new Date()) {
    const id = this.getDailyChallengeId(date);

    let hash = 2166136261;

    for (let i = 0; i < id.length; i++) {
      hash ^= id.charCodeAt(i);

      hash = Math.imul(hash, 16777619);
    }

    return hash >>> 0;
  }

  // ==========================================
  // SESSION CREATION
  // ==========================================

  static createSession(mode, options = {}) {
    if (!this.isAvailable(mode)) {
      return null;
    }

    const config = this.getConfig(mode);

    const requestedLevel = Number(options.level);

    const level = Number.isFinite(requestedLevel)
      ? Math.max(1, Math.floor(requestedLevel))
      : 1;

    const date = new Date();

    const dailyChallenge = mode === GAME_MODES.DAILY_CHALLENGE;

    return {
      mode,

      level: mode === GAME_MODES.CLASSIC ? level : 1,

      wave: 1,

      score: 0,

      lives: config.startingLives,

      maxLives: config.maxLives,

      remainingTime: config.timeLimit,

      unlimitedLives: config.unlimitedLives,

      continuousWaves: config.continuousWaves,

      progressionEnabled: config.progressionEnabled,

      powerUpsEnabled: config.powerUpsEnabled,

      dailyChallengeId: dailyChallenge ? this.getDailyChallengeId(date) : null,

      seed: dailyChallenge ? this.getDailySeed(date) : null,

      startedAt: Date.now(),
    };
  }

  // ==========================================
  // DIAGNOSTICS
  // ==========================================

  getStatus() {
    return {
      mode: this.currentMode,

      ...this.getConfig(),
    };
  }
}
