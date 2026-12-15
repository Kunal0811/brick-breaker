// Additional personal statistics introduced in Phase 9.
// Existing Classic and mode records remain stored in their original keys.
export default class PlayerStatisticsManager {
  static STORAGE_KEY = 'brick-breaker-player-statistics-v1';

  static defaults() {
    return {
      version: 1,
      gamesPlayed: 0,
      totalPlayTime: 0, // seconds; only active play time
      totalScoreEarned: 0,
      bricksDestroyed: 0,
      ballsLost: 0,
      powerUpsCollected: 0,
      powerUpTypes: {},
      modeGames: { classic: 0, endless: 0, time_attack: 0, survival: 0, daily_challenge: 0 },
      lastPlayed: null,
    };
  }

  static nonnegative(value) {
    return Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
  }

  static validate(raw) {
    const result = this.defaults();
    if (!raw || typeof raw !== 'object' || raw.version !== 1) return result;
    for (const key of ['gamesPlayed', 'totalPlayTime', 'totalScoreEarned', 'bricksDestroyed', 'ballsLost', 'powerUpsCollected']) {
      result[key] = this.nonnegative(raw[key]);
    }
    if (raw.powerUpTypes && typeof raw.powerUpTypes === 'object') {
      for (const [type, value] of Object.entries(raw.powerUpTypes)) {
        if (/^[A-Z_]{2,40}$/.test(type)) result.powerUpTypes[type] = this.nonnegative(value);
      }
    }
    for (const mode of Object.keys(result.modeGames)) {
      result.modeGames[mode] = this.nonnegative(raw.modeGames?.[mode]);
    }
    result.lastPlayed = typeof raw.lastPlayed === 'string' ? raw.lastPlayed : null;
    return result;
  }

  static load() {
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      return raw ? this.validate(JSON.parse(raw)) : this.defaults();
    } catch (error) {
      console.warn('[PlayerStatistics] Failed to load:', error);
      return this.defaults();
    }
  }

  static save(data) {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.validate(data)));
      return true;
    } catch (error) {
      console.warn('[PlayerStatistics] Failed to save:', error);
      return false;
    }
  }

  static recordStart(mode = 'classic') {
    const data = this.load();
    data.gamesPlayed++;
    if (Object.hasOwn(data.modeGames, mode)) data.modeGames[mode]++;
    data.lastPlayed = new Date().toISOString();
    this.save(data);
    return data;
  }

  static recordBricks(count, scoreGain) {
    const bricks = this.nonnegative(count);
    const score = this.nonnegative(scoreGain);
    if (!bricks && !score) return;
    const data = this.load();
    data.bricksDestroyed += bricks;
    data.totalScoreEarned += score;
    this.save(data);
  }

  static recordBallLost() {
    const data = this.load();
    data.ballsLost++;
    this.save(data);
  }

  static recordPowerUp(type) {
    if (typeof type !== 'string' || !/^[A-Z_]{2,40}$/.test(type)) return;
    const data = this.load();
    data.powerUpsCollected++;
    data.powerUpTypes[type] = (data.powerUpTypes[type] ?? 0) + 1;
    this.save(data);
  }

  static recordPlayTime(milliseconds) {
    const seconds = this.nonnegative(milliseconds / 1000);
    if (!seconds) return;
    const data = this.load();
    data.totalPlayTime += seconds;
    this.save(data);
  }

  static reset() { return this.save(this.defaults()); }
}
