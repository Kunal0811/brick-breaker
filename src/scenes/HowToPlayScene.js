import Phaser from 'phaser';
import Button from '../ui/Button.js';
import AnimatedBackground from '../ui/AnimatedBackground.js';
import TransitionFactory from '../systems/TransitionFactory.js';
import { TRANSITION_CONFIG } from '../config/transitionConfig.js';

const PAGES = [
  {
    title: 'THE BASICS', accent: 0x38bdf8,
    caption: 'Bounce the ball, break bricks, and keep your paddle ready.',
    cards: [
      ['MOVE THE PADDLE', 'Desktop: Left/Right arrows or A/D. Mouse: move the pointer. Mobile: drag or tap across the play area.'],
      ['LAUNCH OR RELEASE', 'Press SPACE or tap the play area to launch. Magnetic Paddle catches balls: press SPACE or tap to release.'],
      ['SAVE YOUR LIVES', 'Keep the ball above your paddle. Losing every active ball costs one life (except in Time Attack).'],
      ['PAUSE ANYTIME', 'Press P or ESC, or tap the PAUSE button. Adjust sound, music and visual effects in Settings.'],
    ],
  },
  {
    title: 'GAME MODES', accent: 0xa5b4fc,
    caption: 'Choose how you want to challenge yourself.',
    cards: [
      ['CLASSIC', 'Complete 200 levels, earn up to 3 stars per level, and unlock increasingly difficult brick patterns.'],
      ['ENDLESS', 'Random bricks keep coming. When only two occupied rows remain, five new rows appear. Reach your personal best.'],
      ['TIME ATTACK', 'Choose 1, 2, 3, or 5 minutes. Score as much as possible; ball losses do not end your run.'],
      ['SURVIVAL', 'The infinite field is faster and you have only one life. Survive as long as possible.'],
      ['DAILY CHALLENGE', 'Play the daily layout. Your date-specific records and streak are saved locally.'],
    ],
  },
  {
    title: 'POWER-UPS', accent: 0x4ade80,
    caption: 'Catch falling bonuses with your paddle.',
    cards: [
      ['EXPAND PADDLE', 'A wider paddle helps with tricky returns. The effect lasts 15 seconds.'],
      ['SLOW BALL', 'Reduce ball speed for 10 seconds.'],
      ['DOUBLE SCORE', 'Earn twice the normal points from bricks for 15 seconds.'],
    ],
  },
  {
    title: 'POWER-UPS (MORE)', accent: 0x4ade80,
    caption: 'Every power-up changes the way you play.',
    cards: [
      ['FIREBALL', 'Break through bricks for 8 seconds.'],
      ['MULTIBALL', 'Add up to two extra balls (five active balls maximum).'],
      ['MAGNETIC PADDLE', 'Attract and catch descending balls for 15 seconds. Tap or press SPACE to release.'],
      ['EXTRA LIFE', 'Gain one life, up to the mode limit. Not available in Survival or Time Attack.'],
    ],
  },
  {
    title: 'YOUR PROGRESS', accent: 0xfbbf24,
    caption: 'Aim for better runs, collect achievements, and improve.',
    cards: [
      ['HIGH SCORES', 'Endless, Survival, and each Time Attack duration keep personal records.'],
      ['STATISTICS', 'Track games played, total bricks broken, playtime, power-ups and more.'],
      ['ACHIEVEMENTS', 'Unlock Bronze, Silver, Gold and Platinum milestones as you play.'],
      ['SAVING', 'Progress is stored in this browser using LocalStorage. Avoid clearing site data if you want to keep it.'],
    ],
  },
];

export default class HowToPlayScene extends Phaser.Scene {
  constructor() {
    super('HowToPlayScene');
  }

  create() {
    this.page = 0;
    this.navigating = false;
    this.backgroundEffect = new AnimatedBackground(this);
    this.transitions = TransitionFactory.create(this);
    this.board = this.add.graphics();
    this.title = this.add.text(0, 0, '', {
      fontFamily: 'Arial', fontSize: '30px', fontStyle: 'bold', color: '#ffffff', align: 'center',
    }).setOrigin(.5);
    this.caption = this.add.text(0, 0, '', {
      fontFamily: 'Arial', fontSize: '13px', color: '#94a3b8', align: 'center',
    }).setOrigin(.5);
    this.pageInfo = this.add.text(0, 0, '', {
      fontFamily: 'Arial', fontSize: '12px', color: '#cbd5e1', align: 'center',
    }).setOrigin(.5);
    this.hint = this.add.text(0, 0, 'Desktop: ← / → pages   •   ESC: menu', {
      fontFamily: 'Arial', fontSize: '10px', color: '#64748b', align: 'center',
    }).setOrigin(.5);
    this.rows = Array.from({ length: 7 }, () => ({
      heading: this.add.text(0, 0, '', {
        fontFamily: 'Arial', fontSize: '14px', fontStyle: 'bold', color: '#ffffff',
      }).setOrigin(0, .5),
      detail: this.add.text(0, 0, '', {
        fontFamily: 'Arial', fontSize: '11px', color: '#cbd5e1',
      }).setOrigin(0, .5),
    }));
    const button = (text, cb) => new Button(this, 0, 0, {
      text, width: 120, height: 38, fontSize: 12, color: 0x334155,
      hoverColor: 0x475569, onClick: cb,
    });
    this.prevButton = button('‹ PREVIOUS', () => this.changePage(-1));
    this.nextButton = button('NEXT ›', () => this.changePage(1));
    this.menuButton = button('‹ MAIN MENU', () => this.returnToMenu());
    for (const b of [this.prevButton, this.nextButton, this.menuButton]) {
      b.on('pointerdown', (_, __, ___, ev) => ev?.stopPropagation());
    }
    this.input.keyboard?.on('keydown-LEFT', this.previous, this);
    this.input.keyboard?.on('keydown-RIGHT', this.next, this);
    this.input.keyboard?.on('keydown-ESC', this.returnToMenu, this);
    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', this.cleanup, this);
    this.layout();
    this.time.delayedCall(0, () => {
      if (!this.navigating) this.transitions.fadeIn(TRANSITION_CONFIG.DURATIONS.DEFAULT_FADE_IN);
    });
  }

  previous() { this.changePage(-1); }
  next() { this.changePage(1); }
  changePage(direction) {
    if (this.navigating) return;
    this.page = (this.page + direction + PAGES.length) % PAGES.length;
    this.layout();
  }

  layout() {
    if (!this.board || this.navigating) return;
    const w = this.scale.width;
    const h = this.scale.height;
    const cx = w / 2;
    const page = PAGES[this.page];
    const compact = h < 590;
    const landscape = w > h * 1.18 && w >= 650;
    this.backgroundEffect?.resize();
    const pad = 14;
    const headingY = compact ? 26 : 38;
    this.title.setText(page.title).setColor(`#${page.accent.toString(16).padStart(6, '0')}`)
      .setFontSize(w < 380 ? 23 : 29).setPosition(cx, headingY);
    this.caption.setText(page.caption)
      .setFontSize(w < 400 ? 10 : 13)
      .setWordWrapWidth(Math.max(160, w - 25))
      .setPosition(cx, compact ? 54 : 74);

    const columns = landscape ? 2 : 1;
    const count = page.cards.length;
    const rowCount = Math.ceil(count / columns);
    const boardTop = compact ? 79 : 109;
    const boardBottom = h - (compact ? 70 : 92);
    const availableHeight = Math.max(50, boardBottom - boardTop);
    const gap = compact ? 5 : 9;
    const boardWidth = Math.min(w - pad * 2, landscape ? 950 : 570);
    const cardWidth = (boardWidth - (columns - 1) * gap) / columns;
    const cardHeight = Math.max(27, Math.min(compact ? 87 : 110,
      (availableHeight - gap * (rowCount - 1)) / rowCount));
    const gridHeight = rowCount * cardHeight + (rowCount - 1) * gap;
    const startX = cx - boardWidth / 2;
    const startY = boardTop + Math.max(0, (availableHeight - gridHeight) / 2);
    this.board.clear();

    this.rows.forEach((row, index) => {
      const item = page.cards[index];
      const visible = Boolean(item);
      row.heading.setVisible(visible);
      row.detail.setVisible(visible);
      if (!item) return;
      const col = index % columns;
      const r = Math.floor(index / columns);
      const x = startX + col * (cardWidth + gap);
      const y = startY + r * (cardHeight + gap);
      this.board.fillStyle(0x111d30, .95)
        .fillRoundedRect(x, y, cardWidth, cardHeight, 10);
      this.board.lineStyle(1, page.accent, .42)
        .strokeRoundedRect(x, y, cardWidth, cardHeight, 10);
      this.board.fillStyle(page.accent, .8)
        .fillRoundedRect(x + 4, y + 7, 3, Math.max(2, cardHeight - 14), 2);
      const xText = x + 17;
      const widthText = Math.max(70, cardWidth - 29);
      const shortCard = cardHeight < 55;
      row.heading.setText(item[0]).setFontSize(shortCard ? 10 : compact ? 12 : 14)
        .setWordWrapWidth(widthText)
        .setPosition(xText, y + (shortCard ? cardHeight*.27 : cardHeight*.3));
      row.detail.setText(item[1]).setFontSize(shortCard ? 9 : compact ? 10 : 12)
        .setWordWrapWidth(widthText)
        .setPosition(xText, y + (shortCard ? cardHeight*.66 : cardHeight*.67));
    });
    const buttonsY = h - (compact ? 43 : 52);
    const bw = Math.min(140, Math.max(67, (w - 36) / 3 - 7));
    const bh = compact ? 30 : 38;
    const space = Math.min(bw + 10, w*.34);
    this.prevButton.resize(bw, bh).setPosition(cx - space, buttonsY);
    this.menuButton.resize(bw, bh).setPosition(cx, buttonsY);
    this.nextButton.resize(bw, bh).setPosition(cx + space, buttonsY);
    this.pageInfo.setText(`${this.page + 1} / ${PAGES.length}`)
      .setPosition(cx, h - (compact ? 17 : 22));
    this.hint.setPosition(cx, h - 10).setVisible(h >= 540);
    for (const button of [this.prevButton, this.menuButton, this.nextButton]) {
      button.label.setFontSize(w < 390 ? 9 : 12);
    }
  }

  returnToMenu() {
    if (this.navigating || this.transitions?.isBusy()) return;
    this.navigating = true;
    for (const b of [this.prevButton, this.nextButton, this.menuButton]) b.setEnabled(false);
    const done = this.transitions.start('MainMenuScene', {}, {
      duration: TRANSITION_CONFIG.DURATIONS.DEFAULT_FADE_OUT,
    });
    if (!done) this.scene.start('MainMenuScene');
  }

  cleanup() {
    this.scale.off('resize', this.layout, this);
    this.input.keyboard?.off('keydown-LEFT', this.previous, this);
    this.input.keyboard?.off('keydown-RIGHT', this.next, this);
    this.input.keyboard?.off('keydown-ESC', this.returnToMenu, this);
    this.backgroundEffect?.destroy();
    this.backgroundEffect = null;
  }
  update(time, delta) { this.backgroundEffect?.update(delta); }
}
