import { GAME_MODES } from "../config/gameModes.js";

import GameModeManager from "./GameModeManager.js";

export default class GameModeProgressManager {
  static STORAGE_KEY = "brick-breaker-mode-progress-v1";

  static VERSION = 1;

  // ==========================================
  // DEFAULT DATA
  // ==========================================

  static createDefaultStats() {
    return {
      gamesPlayed: 0,

      highScore: 0,

      highestWave: 0,

      totalScore: 0,

      totalBricksDestroyed: 0,

      totalPlayTime: 0,

      longestRun: 0,

      lastPlayed: null,
    };
  }

  static getDefaults() {
    return {
      version: this.VERSION,

      modes: {
        [GAME_MODES.ENDLESS]: this.createDefaultStats(),

        [GAME_MODES.TIME_ATTACK]: this.createDefaultStats(),

        [GAME_MODES.SURVIVAL]: this.createDefaultStats(),

        [GAME_MODES.DAILY_CHALLENGE]: this.createDefaultStats(),
      },

      dailyChallenges: {},
    };
  }

  // ==========================================
  // VALIDATION
  // ==========================================

  static normalizeNumber(value) {
    return Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
  }

  static normalizeStats(stats = {}) {
    stats = stats ?? {};

    return {
      gamesPlayed: this.normalizeNumber(stats.gamesPlayed),

      highScore: this.normalizeNumber(stats.highScore),

      highestWave: this.normalizeNumber(stats.highestWave),

      totalScore: this.normalizeNumber(stats.totalScore),

      totalBricksDestroyed: this.normalizeNumber(stats.totalBricksDestroyed),

      totalPlayTime: this.normalizeNumber(stats.totalPlayTime),

      longestRun: this.normalizeNumber(stats.longestRun),

      lastPlayed:
        typeof stats.lastPlayed === "string" ? stats.lastPlayed : null,
    };
  }

  static validate(data) {
    const defaults = this.getDefaults();

    if (!data || typeof data !== "object") {
      return defaults;
    }

    for (const mode of Object.keys(defaults.modes)) {
      defaults.modes[mode] = this.normalizeStats(data.modes?.[mode]);
    }

    const dailyChallenges = data.dailyChallenges ?? {};

    for (const [date, challenge] of Object.entries(dailyChallenges)) {
      if (
        /^\d{4}-\d{2}-\d{2}$/.test(date) &&
        challenge &&
        typeof challenge === "object"
      ) {
        defaults.dailyChallenges[date] = {
          highScore: this.normalizeNumber(challenge.highScore),

          attempts: this.normalizeNumber(challenge.attempts),

          completed: challenge.completed === true,
        };
      }
    }

    return defaults;
  }

  // ==========================================
  // STORAGE
  // ==========================================

  static load() {
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);

      if (!raw) {
        return this.getDefaults();
      }

      return this.validate(JSON.parse(raw));
    } catch (error) {
      console.warn("[GameModeProgress] Load failed:", error);

      return this.getDefaults();
    }
  }

  static save(data) {
    try {
      localStorage.setItem(
        this.STORAGE_KEY,

        JSON.stringify(this.validate(data)),
      );

      return true;
    } catch (error) {
      console.warn("[GameModeProgress] Save failed:", error);

      return false;
    }
  }

  // ==========================================
  // MODE STATISTICS
  // ==========================================

  static getModeStats(mode) {
    const data = this.load();

    return data.modes[mode] ?? this.createDefaultStats();
  }

  static getHighScore(mode) {
    return this.getModeStats(mode).highScore;
  }

  // ==========================================
  // RECORD COMPLETED RUN
  // ==========================================

  static recordRun(mode, result = {}) {
    if (!GameModeManager.isValidMode(mode) || mode === GAME_MODES.CLASSIC) {
      return null;
    }

    const data = this.load();

    const stats = data.modes[mode];

    const score = this.normalizeNumber(result.score);

    const wave = this.normalizeNumber(result.wave);

    const playTime = this.normalizeNumber(result.playTime);

    const bricksDestroyed = this.normalizeNumber(result.bricksDestroyed);

    const previousHighScore = stats.highScore;

    stats.gamesPlayed++;

    stats.highScore = Math.max(stats.highScore, score);

    stats.highestWave = Math.max(stats.highestWave, wave);

    stats.totalScore += score;

    stats.totalBricksDestroyed += bricksDestroyed;

    stats.totalPlayTime += playTime;

    stats.longestRun = Math.max(stats.longestRun, playTime);

    stats.lastPlayed = new Date().toISOString();

    // Daily challenge statistics.

    if (mode === GAME_MODES.DAILY_CHALLENGE) {
      const date =
        result.dailyChallengeId ?? GameModeManager.getDailyChallengeId();

      const previous = data.dailyChallenges[date] ?? {
        highScore: 0,

        attempts: 0,

        completed: false,
      };

      data.dailyChallenges[date] = {
        highScore: Math.max(previous.highScore, score),

        attempts: previous.attempts + 1,

        completed: previous.completed || result.completed === true,
      };
    }

    const saved = this.save(data);

    return {
      saved,

      newRecord: score > previousHighScore,

      previousHighScore,

      ...stats,
    };
  }

  // ==========================================
  // DAILY CHALLENGE
  // ==========================================

  static getDailyChallengeStats(date = GameModeManager.getDailyChallengeId()) {
    const data = this.load();

    return (
      data.dailyChallenges[date] ?? {
        highScore: 0,

        attempts: 0,

        completed: false,
      }
    );
  }

  // ==========================================
  // OVERALL STATISTICS
  // ==========================================

  static getAllStats() {
    return this.load();
  }

  // ==========================================
  // RESET
  // ==========================================

  static reset() {
    return this.save(this.getDefaults());
  }
}
