import { GAME_MODES } from "../config/gameModes.js";
import GameModeManager from "./GameModeManager.js";

export default class GameModeProgressManager {
  static STORAGE_KEY = "brick-breaker-mode-progress-v1";
  static VERSION = 1;
  static DURATIONS = [60, 120, 180, 300];

  static createDefaultStats() {
    return {
      gamesPlayed: 0, highScore: 0, highestWave: 0, totalScore: 0,
      totalBricksDestroyed: 0, totalPlayTime: 0, longestRun: 0, lastPlayed: null,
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
      // Records are separate for 1, 2, 3 and 5-minute sessions.
      timeAttackRecords: Object.fromEntries(this.DURATIONS.map((seconds) => [seconds, { highScore: 0, gamesPlayed: 0 }])),
    };
  }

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
      lastPlayed: typeof stats.lastPlayed === "string" ? stats.lastPlayed : null,
    };
  }

  static validate(data) {
    const result = this.getDefaults();
    if (!data || typeof data !== "object") return result;
    for (const mode of Object.keys(result.modes)) {
      result.modes[mode] = this.normalizeStats(data.modes?.[mode]);
    }
    for (const [date, challenge] of Object.entries(data.dailyChallenges ?? {})) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(date) && challenge && typeof challenge === "object") {
        result.dailyChallenges[date] = {
          highScore: this.normalizeNumber(challenge.highScore),
          attempts: this.normalizeNumber(challenge.attempts),
          completed: challenge.completed === true,
        };
      }
    }
    for (const seconds of this.DURATIONS) {
      const record = data.timeAttackRecords?.[seconds];
      if (record) result.timeAttackRecords[seconds] = {
        highScore: this.normalizeNumber(record.highScore),
        gamesPlayed: this.normalizeNumber(record.gamesPlayed),
      };
    }
    return result;
  }

  static load() {
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      return raw ? this.validate(JSON.parse(raw)) : this.getDefaults();
    } catch (error) {
      console.warn("[GameModeProgress] Load failed:", error);
      return this.getDefaults();
    }
  }

  static save(data) {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.validate(data)));
      return true;
    } catch (error) {
      console.warn("[GameModeProgress] Save failed:", error);
      return false;
    }
  }

  static getModeStats(mode) {
    return this.load().modes[mode] ?? this.createDefaultStats();
  }
  static getHighScore(mode) { return this.getModeStats(mode).highScore; }

  static getTimeAttackStats(durationSeconds = 120) {
    return this.load().timeAttackRecords[durationSeconds] ?? { highScore: 0, gamesPlayed: 0 };
  }

  static recordRun(mode, result = {}) {
    if (!GameModeManager.isValidMode(mode) || mode === GAME_MODES.CLASSIC) return null;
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
    let durationRecord = null;
    let previousDurationHighScore = 0;
    if (mode === GAME_MODES.TIME_ATTACK) {
      const seconds = this.normalizeNumber(result.durationSeconds);
      if (this.DURATIONS.includes(seconds)) {
        durationRecord = data.timeAttackRecords[seconds];
        previousDurationHighScore = durationRecord.highScore;
        durationRecord.highScore = Math.max(durationRecord.highScore, score);
        durationRecord.gamesPlayed++;
      }
    }
    if (mode === GAME_MODES.DAILY_CHALLENGE) {
      const date = result.dailyChallengeId ?? GameModeManager.getDailyChallengeId();
      const previous = data.dailyChallenges[date] ?? { highScore: 0, attempts: 0, completed: false };
      data.dailyChallenges[date] = {
        highScore: Math.max(previous.highScore, score),
        attempts: previous.attempts + 1,
        completed: previous.completed || result.completed === true,
      };
    }
    const saved = this.save(data);
    return {
      saved,
      newRecord: mode === GAME_MODES.TIME_ATTACK && durationRecord
        ? score > previousDurationHighScore : score > previousHighScore,
      previousHighScore,
      durationHighScore: durationRecord?.highScore ?? null,
      ...stats,
    };
  }

  static getDailyChallengeStats(date = GameModeManager.getDailyChallengeId()) {
    return this.load().dailyChallenges[date] ?? { highScore: 0, attempts: 0, completed: false };
  }
  static getAllStats() { return this.load(); }
  static reset() { return this.save(this.getDefaults()); }
}
