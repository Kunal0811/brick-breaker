import { ACHIEVEMENTS, ACHIEVEMENT_TIERS } from '../config/achievementDefinitions.js';
import PlayerStatisticsManager from './PlayerStatisticsManager.js';
import ProgressManager from './ProgressManager.js';
import GameModeProgressManager from './GameModeProgressManager.js';
import { GAME_MODES } from '../config/gameModes.js';

export default class AchievementManager {
  static STORAGE_KEY = 'brick-breaker-achievements-v1';

  static load() {
    try {
      const raw = JSON.parse(localStorage.getItem(this.STORAGE_KEY) ?? '{}');
      const unlocked = {};
      if (raw?.version === 1 && raw.unlocked && typeof raw.unlocked === 'object') {
        const allowed = new Set(ACHIEVEMENTS.map(a => a.id));
        for (const [key, timestamp] of Object.entries(raw.unlocked)) {
          if (allowed.has(key) && typeof timestamp === 'string' && !Number.isNaN(Date.parse(timestamp))) unlocked[key] = timestamp;
        }
      }
      return { version: 1, unlocked };
    } catch { return { version: 1, unlocked: {} }; }
  }

  static save(data) {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(data));
      return true;
    } catch (error) {
      console.warn('[Achievements] Save failed:', error);
      return false;
    }
  }

  static countStreaks(dailyChallenges = {}) {
    const completedDates = Object.entries(dailyChallenges)
      .filter(([date, stats]) => /^\d{4}-\d{2}-\d{2}$/.test(date) && stats.completed === true)
      .map(([date]) => date).sort();
    let best = 0, running = 0, previousDay = null;
    for (const id of completedDates) {
      const day = Date.parse(`${id}T00:00:00Z`) / 86400000;
      if (!Number.isFinite(day)) continue;
      running = previousDay !== null && day === previousDay + 1 ? running + 1 : 1;
      best = Math.max(best, running);
      previousDay = day;
    }
    const utcToday = Math.floor(Date.now() / 86400000);
    const last = previousDay;
    const current = last === utcToday || last === utcToday - 1 ? running : 0;
    return { current, best, completed: completedDates.length };
  }

  static snapshot() {
    const player = PlayerStatisticsManager.load();
    const classic = ProgressManager.getStats();
    const modes = GameModeProgressManager.getAllStats();
    const streaks = this.countStreaks(modes.dailyChallenges);
    const timeRecords = modes.timeAttackRecords ?? {};
    return {
      gamesPlayed: player.gamesPlayed,
      bricksDestroyed: player.bricksDestroyed,
      totalScoreEarned: player.totalScoreEarned,
      totalPlayTime: player.totalPlayTime,
      powerUpsCollected: player.powerUpsCollected,
      multiballsCollected: player.powerUpTypes.MULTIBALL ?? 0,
      magneticCollected: player.powerUpTypes.MAGNETIC_PADDLE ?? 0,
      classicLevels: classic.completedLevels,
      classicStars: classic.totalStars,
      endlessBest: modes.modes?.[GAME_MODES.ENDLESS]?.highScore ?? 0,
      survivalLongest: modes.modes?.[GAME_MODES.SURVIVAL]?.longestRun ?? 0,
      timeAttack60: timeRecords[60]?.highScore ?? 0,
      timeAttack300: timeRecords[300]?.highScore ?? 0,
      dailyCompleted: streaks.completed,
      dailyBestStreak: streaks.best,
      dailyCurrentStreak: streaks.current,
      player, classic, modes, streaks,
    };
  }

  static sync(onUnlock = null) {
    const data = this.load();
    const snapshot = this.snapshot();
    const newlyUnlocked = [];
    for (const achievement of ACHIEVEMENTS) {
      if (data.unlocked[achievement.id]) continue;
      if ((snapshot[achievement.metric] ?? 0) >= achievement.target) {
        data.unlocked[achievement.id] = new Date().toISOString();
        newlyUnlocked.push(achievement);
      }
    }
    if (newlyUnlocked.length) this.save(data);
    if (typeof onUnlock === 'function') {
      for (const achievement of newlyUnlocked) onUnlock(achievement);
    }
    return newlyUnlocked;
  }

  static getAll() {
    this.sync();
    const { unlocked } = this.load();
    const snapshot = this.snapshot();
    return ACHIEVEMENTS.map(a => {
      const value = Math.max(0, Number(snapshot[a.metric]) || 0);
      return {
        ...a,
        ...ACHIEVEMENT_TIERS[a.tier],
        value,
        progress: Math.min(1, value / a.target),
        unlockedAt: unlocked[a.id] ?? null,
        unlocked: Boolean(unlocked[a.id]),
      };
    });
  }

  static summary() {
    const all = this.getAll();
    const unlocked = all.filter(a => a.unlocked);
    return {
      unlocked: unlocked.length,
      total: all.length,
      points: unlocked.reduce((sum, a) => sum + a.points, 0),
      maximumPoints: all.reduce((sum, a) => sum + a.points, 0),
      percentage: all.length ? Math.round(unlocked.length * 100 / all.length) : 0,
    };
  }
}
