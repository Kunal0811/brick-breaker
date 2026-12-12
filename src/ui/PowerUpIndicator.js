import Phaser from "phaser";

const SHORT_NAMES = {
  EXPAND_PADDLE: "Expand",
  SLOW_BALL: "Slow",
  DOUBLE_SCORE: "Score x2",
  FIREBALL: "Fireball",
  MAGNETIC_PADDLE: "Magnet",
};

export default class PowerUpIndicator extends Phaser.GameObjects.Container {
  constructor(scene) {
    super(scene, 0, 0);
    scene.add.existing(this);
    this.setDepth(12);
    this.cards = new Map();
  }

  createCard(type, config) {
    const panel = this.scene.add.graphics();
    const label = this.scene.add
      .text(0, 0, "", {
        fontFamily: "Arial",
        fontSize: "11px",
        fontStyle: "bold",
        color: "#ffffff",
      })
      .setOrigin(0.5);
    this.add([panel, label]);
    const card = { panel, label, config, type };
    this.cards.set(type, card);
    return card;
  }

  refresh(effects) {
    for (const [type, card] of this.cards) {
      if (!effects.has(type)) {
        card.panel.destroy();
        card.label.destroy();
        this.cards.delete(type);
      }
    }
    const count = effects.size;
    if (!count) return;
    const gap = 4;
    const available = Math.max(1, this.scene.playWidth - 12);
    const width = Math.min(120, (available - gap * (count - 1)) / count);
    const height = 27;
    const start =
      this.scene.left +
      (this.scene.playWidth - count * width - (count - 1) * gap) / 2;
    const y = this.scene.playHeight - height - 5;
    let index = 0;
    for (const [type, effect] of effects) {
      const card = this.cards.get(type) ?? this.createCard(type, effect.config);
      const remaining = Math.max(0, effect.timer.getRemaining());
      const ratio = Phaser.Math.Clamp(remaining / effect.config.duration, 0, 1);
      const x = start + index++ * (width + gap);
      const color = effect.config.color;
      card.panel.clear();
      card.panel.fillStyle(0x151d30, 0.95);
      card.panel.fillRoundedRect(x, y, width, height, 5);
      card.panel.lineStyle(1, color, 0.85);
      card.panel.strokeRoundedRect(x, y, width, height, 5);
      card.panel.fillStyle(color, 1);
      card.panel.fillRect(
        x + 3,
        y + height - 5,
        Math.max(0, width - 6) * ratio,
        3,
      );
      const name =
        width < 80
          ? effect.config.symbol
          : (SHORT_NAMES[type] ?? effect.config.symbol);
      const text = `${name} ${Math.ceil(remaining / 1000)}s`;
      if (card.label.text !== text) card.label.setText(text);
      card.label.setFontSize(width < 60 ? 9 : 11);
      card.label.setScale(1);
      if (card.label.width > width - 6)
        card.label.setScale(Math.max(0.1, (width - 6) / card.label.width));
      card.label.setPosition(x + width / 2, y + 11);
    }
  }
}
