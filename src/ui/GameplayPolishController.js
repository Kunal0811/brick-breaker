import Phaser from 'phaser';
import SettingsManager from '../systems/SettingsManager.js';
import GameBalanceManager from '../systems/GameBalanceManager.js';
import GameModeProgressManager from '../systems/GameModeProgressManager.js';
import { GAME_MODES } from '../config/gameModes.js';

// Cosmetic feedback only: no changes to score, lives, collisions or saving.
export default class GameplayPolishController {
  constructor(scene) {
    this.scene = scene;
    this.streak = 0;
    this.lastBrickTime = -Infinity;
    this.lastPaddlePulse = -Infinity;
    this.lastBatch = scene.brickManager?.batchCount ?? 0;
    this.personalBestNotified = false;
    this.timers = new Set();
    this.objects = new Set();
    this.destroyed = false;
    this.recordToBeat = this.readPreviousBest();
  }

  readPreviousBest() {
    const { mode } = this.scene;
    if (mode === GAME_MODES.TIME_ATTACK) {
      return GameModeProgressManager.getTimeAttackStats(
        this.scene.selectedDuration ?? 120,
      ).highScore;
    }
    if (GameBalanceManager.isInfinite(mode)) {
      return GameModeProgressManager.getHighScore(mode);
    }
    return Infinity; // Classic uses a level-specific record instead.
  }

  get enabled() {
    return !this.destroyed &&
      SettingsManager.get('visualEffectsEnabled') !== false;
  }

  track(object) {
    this.objects.add(object);
    object.once('destroy', () => this.objects.delete(object));
    return object;
  }

  floatText(message, x, y, color = '#ffffff', options = {}) {
    if (!this.enabled || this.scene.isLeaving) return;
    const scene = this.scene;
    const minX = scene.left + 24;
    const maxX = Math.max(minX, scene.right - 24);
    const text = this.track(scene.add.text(
      Phaser.Math.Clamp(x, minX, maxX),
      Phaser.Math.Clamp(y, scene.playTop + 22, scene.playHeight - 34),
      message,
      {
        fontFamily: 'Arial', fontSize: `${options.size ?? 16}px`,
        fontStyle: 'bold', color, align: 'center',
        stroke: '#020617', strokeThickness: 4,
      },
    ).setOrigin(0.5).setDepth(25));

    scene.tweens.add({
      targets: text,
      y: text.y - (options.rise ?? 34),
      alpha: 0,
      scaleX: 1.08,
      scaleY: 1.08,
      ease: 'Sine.easeOut',
      duration: options.duration ?? 850,
      onComplete: () => text.destroy(),
    });
  }

  showBanner(title, subtitle = '', color = '#67e8f9') {
    if (!this.enabled || this.scene.isLeaving) return;
    const scene = this.scene;
    const x = scene.scale.width / 2;
    const y = scene.playTop + Math.min(112, Math.max(54, (scene.playHeight - scene.playTop) * .15));
    const banner = this.track(scene.add.container(x, y).setDepth(32));
    const maxWidth = Math.min(Math.max(140, scene.playWidth - 20), 310);
    const bg = scene.add.graphics();
    bg.fillStyle(0x020617, .86).fillRoundedRect(-maxWidth/2, -26, maxWidth, subtitle ? 65 : 51, 11);
    bg.lineStyle(1, Phaser.Display.Color.HexStringToColor(color).color, .7)
      .strokeRoundedRect(-maxWidth/2, -26, maxWidth, subtitle ? 65 : 51, 11);
    const heading = scene.add.text(0, subtitle ? -8 : 0, title, {
      fontFamily: 'Arial', fontSize: `${scene.playWidth < 360 ? 14 : 17}px`,
      fontStyle: 'bold', color, align: 'center',
    }).setOrigin(.5);
    banner.add([bg, heading]);
    if (subtitle) {
      const caption = scene.add.text(0, 14, subtitle, {
        fontFamily: 'Arial', fontSize: '11px', color: '#cbd5e1', align: 'center',
      }).setOrigin(.5);
      banner.add(caption);
    }
    banner.setAlpha(0).setScale(.94);
    scene.tweens.add({
      targets: banner, alpha: 1, scaleX: 1, scaleY: 1,
      duration: 180, ease: 'Back.easeOut',
      onComplete: () => {
        const timer = scene.time.delayedCall(650, () => {
          this.timers.delete(timer);
          if (!banner.active || this.destroyed) return;
          scene.tweens.add({
            targets: banner, alpha: 0, y: y - 18,
            duration: 260, onComplete: () => banner.destroy(),
          });
        });
        this.timers.add(timer);
      },
    });
  }

  onPaddleCollision(ball, paddle) {
    if (!this.enabled || !ball?.active || !paddle?.active || !this.scene.gameState?.isPlaying()) return;
    const scene = this.scene;
    if (scene.time.now - this.lastPaddlePulse < 90) return;
    this.lastPaddlePulse = scene.time.now;

    const line = this.track(scene.add.rectangle(
      paddle.x, paddle.y - paddle.height / 2 - 3,
      Math.max(20, paddle.width * .72), 3, 0x67e8f9, .86,
    ).setDepth(12));
    scene.tweens.add({
      targets: line, alpha: 0, scaleX: 1.4, duration: 230,
      onComplete: () => line.destroy(),
    });

    // Tiny radial sparks, capped so mobile doesn't spawn lots of objects.
    for (let i = 0; i < 4; i++) {
      const angle = Phaser.Math.DegToRad(215 + i * 36);
      const spark = this.track(scene.add.circle(
        ball.x, paddle.y - paddle.height / 2, 2, 0x7dd3fc,
      ).setDepth(12));
      scene.tweens.add({
        targets: spark,
        x: spark.x + Math.cos(angle) * 24,
        y: spark.y + Math.sin(angle) * 24,
        alpha: 0, duration: 240,
        onComplete: () => spark.destroy(),
      });
    }
  }

  onBricksDestroyed(result) {
    if (!result?.destroyedCount || this.destroyed) return;
    const scene = this.scene;
    const now = scene.time.now;
    this.streak = now - this.lastBrickTime <= 2600
      ? this.streak + result.destroyedCount
      : result.destroyedCount;
    this.lastBrickTime = now;
    GameBalanceManager.clampInfiniteSpeed(scene);

    if (this.enabled) {
      const bricks = result.destroyedBricks ?? [];
      if (result.destroyedCount > 1 && bricks.length > 0) {
        const first = bricks[0];
        this.floatText(`+${result.points}  ×${result.destroyedCount}`,
          first.x, first.y, '#fbbf24', {size: 14});
      }
      if (this.streak >= 5 && (this.streak === 5 || this.streak % 5 < result.destroyedCount)) {
        const label = GameBalanceManager.getStreakLabel(this.streak);
        this.showBanner(`${label}  ×${this.streak}`, 'Keep breaking bricks!', '#fbbf24');
      }
    }
    this.checkPersonalRecord();
  }

  checkPersonalRecord() {
    if (this.personalBestNotified || !Number.isFinite(this.recordToBeat) ||
        !this.scene.gameState?.isPlaying()) return;
    if (this.scene.gameState.score > Math.max(0, this.recordToBeat)) {
      this.personalBestNotified = true;
      this.showBanner('NEW PERSONAL BEST!', 'Finish the run to save your record', '#4ade80');
    }
  }

  onPowerUp(type) {
    if (!this.enabled) return;
    if (type === 'EXTRA_LIFE') {
      this.floatText('+1 LIFE', this.scene.paddle.x,
        this.scene.paddle.y - 42, '#4ade80', {size: 17});
    }
    if (type === 'MULTIBALL') {
      this.floatText('MULTIBALL!', this.scene.paddle.x,
        this.scene.paddle.y - 48, '#c084fc', {size: 17});
    }
  }

  onLifeLost() {
    this.streak = 0;
    this.lastBrickTime = -Infinity;
  }

  update() {
    if (this.destroyed || this.scene.isLeaving) return;
    const batch = this.scene.brickManager?.batchCount ?? 0;
    if (batch > this.lastBatch) {
      this.lastBatch = batch;
      GameBalanceManager.clampInfiniteSpeed(this.scene);
      if (batch > 1) this.showBanner('NEW BRICK ROWS', `Refill ${batch - 1}`, '#a5b4fc');
    }
    // Do not persist a "combo"; it is only visual feedback.
    if (this.scene.time.now - this.lastBrickTime > 2600) this.streak = 0;
  }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    for (const timer of this.timers) timer.remove(false);
    this.timers.clear();
    for (const object of [...this.objects]) {
      if (object.active) object.destroy();
    }
    this.objects.clear();
    this.scene = null;
  }
}
