import { ACHIEVEMENT_TIERS } from '../config/achievementDefinitions.js';

// A noninteractive overlay, so keyboard and mobile paddle controls stay active.
export default class AchievementToast {
  constructor(scene) {
    this.scene = scene;
    this.queue = [];
    this.showing = false;
    this.background = scene.add.graphics().setDepth(210).setVisible(false);
    this.title = scene.add.text(0, 0, '', {
      fontFamily: 'Arial', fontSize: '12px', fontStyle: 'bold', color: '#94a3b8', align: 'center',
    }).setOrigin(0.5).setDepth(211).setVisible(false);
    this.name = scene.add.text(0, 0, '', {
      fontFamily: 'Arial', fontSize: '16px', fontStyle: 'bold', color: '#ffffff', align: 'center',
    }).setOrigin(0.5).setDepth(211).setVisible(false);
    this.scene.scale.on('resize', this.layout, this);
    this.scene.events.once('shutdown', () => this.destroy());
  }

  enqueue(achievement) {
    this.queue.push(achievement);
    if (!this.showing) this.showNext();
  }

  layout() {
    if (!this.showing) return;
    const width = Math.max(170, Math.min(this.scene.scale.width - 20, 340));
    const x = this.scene.scale.width / 2;
    const y = Math.min(this.scene.scale.height - 45, 55);
    this.background.clear();
    this.background.fillStyle(0x0f172a, 0.97).fillRoundedRect(x - width / 2, y - 32, width, 64, 12);
    this.background.lineStyle(2, this.accent ?? 0xfbbf24, 1).strokeRoundedRect(x - width / 2, y - 32, width, 64, 12);
    this.title.setPosition(x, y - 13).setWordWrapWidth(width - 18);
    this.name.setPosition(x, y + 11).setWordWrapWidth(width - 18);
  }

  showNext() {
    if (this.showing || this.queue.length === 0 || !this.scene.sys.isActive()) return;
    const item = this.queue.shift();
    this.showing = true;
    this.accent = ACHIEVEMENT_TIERS[item.tier]?.color ?? 0xfbbf24;
    this.title.setText(`ACHIEVEMENT UNLOCKED • ${item.tier.toUpperCase()}`);
    this.name.setText(item.title);
    for (const object of [this.background, this.title, this.name]) object.setVisible(true).setAlpha(0);
    this.layout();
    this.scene.tweens.add({
      targets: [this.background, this.title, this.name], alpha: 1, duration: 180,
      onComplete: () => {
        this.timer = this.scene.time.delayedCall(2350, () => {
          this.scene.tweens.add({
            targets: [this.background, this.title, this.name], alpha: 0, duration: 220,
            onComplete: () => {
              for (const object of [this.background, this.title, this.name]) object.setVisible(false);
              this.showing = false;
              this.showNext();
            },
          });
        });
      },
    });
  }

  destroy() {
    this.scene.scale.off('resize', this.layout, this);
    this.timer?.remove(false);
    this.queue = [];
    for (const object of [this.background, this.title, this.name]) {
      this.scene.tweens.killTweensOf(object);
      object?.destroy();
    }
  }
}
