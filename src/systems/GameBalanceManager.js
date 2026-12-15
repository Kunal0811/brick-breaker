import { GAME_MODES } from '../config/gameModes.js';

// All changes are restricted to infinite modes. Classic and Daily Challenge
// retain the speed/difficulty curves from the current game.
export default class GameBalanceManager {
  static isInfinite(mode) {
    return mode === GAME_MODES.ENDLESS ||
      mode === GAME_MODES.TIME_ATTACK || mode === GAME_MODES.SURVIVAL;
  }

  static getSpeedCap(mode, batches = 1) {
    if (!this.isInfinite(mode)) return Infinity;
    const batch = Math.max(1, Number.isFinite(batches) ? Math.floor(batches) : 1);
    if (mode === GAME_MODES.SURVIVAL) {
      return Math.min(690, 510 + (batch - 1) * 15);
    }
    if (mode === GAME_MODES.TIME_ATTACK) {
      return Math.min(650, 470 + (batch - 1) * 12);
    }
    return Math.min(670, 480 + (batch - 1) * 14);
  }

  static clampInfiniteSpeed(scene) {
    if (!scene?.ballManager || !this.isInfinite(scene.mode)) return;
    const manager = scene.ballManager;
    const cap = this.getSpeedCap(scene.mode, scene.brickManager?.batchCount ?? 1);
    // Slow Ball is applied through speedMultiplier. Clamp base speed only;
    // the power-up keeps its intended speed adjustment.
    if (manager.baseSpeed <= cap) return;
    manager.baseSpeed = cap;
    for (const ball of manager.getBalls()) {
      ball.speed = cap;
      ball.normalizeVelocity();
    }
  }

  static getStreakLabel(count) {
    if (count >= 20) return 'UNSTOPPABLE';
    if (count >= 12) return 'BRICK STORM';
    if (count >= 8) return 'AMAZING';
    if (count >= 5) return 'NICE COMBO';
    return '';
  }
}
