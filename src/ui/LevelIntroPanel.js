import Phaser from "phaser";

import Button from "./Button.js";

import DifficultyManager from "../systems/DifficultyManager.js";
import SettingsManager from "../systems/SettingsManager.js";

import { LEVEL_INTRO_CONFIG } from "../config/levelIntroConfig.js";

export default class LevelIntroPanel extends Phaser.GameObjects.Container {
  constructor(scene) {
    super(scene, 0, 0);

    this.gameScene = scene;

    this.levelData = null;

    this.onStart = null;

    this.isOpen = false;
    this.isClosing = false;

    this.specialBrickTexts = [];

    this.difficulty = null;

    scene.add.existing(this);

    this.setDepth(LEVEL_INTRO_CONFIG.PANEL.DEPTH);

    this.createBackground();
    this.createHeader();
    this.createDifficultyIndicator();
    this.createStatistics();
    this.createSpecialBricks();
    this.createStartButton();
    this.createFooter();

    this.setVisible(false);
  }

  // ==========================================
  // BACKGROUND
  // ==========================================

  createBackground() {
    this.overlay = this.gameScene.add.graphics();

    this.panel = this.gameScene.add.graphics();

    this.add([this.overlay, this.panel]);
  }

  // ==========================================
  // TEXT HELPER
  // ==========================================

  createText(text, fontSize, color = "#ffffff", bold = false) {
    const object = this.gameScene.add
      .text(0, 0, text, {
        fontFamily: "Arial",
        fontSize: `${fontSize}px`,
        fontStyle: bold ? "bold" : "normal",
        color,
      })
      .setOrigin(0.5);

    this.add(object);

    return object;
  }

  // ==========================================
  // HEADER
  // ==========================================

  createHeader() {
    this.readyLabel = this.createText("GET READY", 12, "#38bdf8", true);

    this.levelTitle = this.createText("LEVEL 1", 38, "#ffffff", true);

    this.patternText = this.createText("Classic Pattern", 14, "#94a3b8");
  }

  // ==========================================
  // DIFFICULTY
  // ==========================================

  createDifficultyIndicator() {
    this.difficultyText = this.createText("BEGINNER", 17, "#4ade80", true);

    this.difficultyGraphics = this.gameScene.add.graphics();

    this.add(this.difficultyGraphics);

    this.difficultyDescription = this.createText(
      "Learn the basics",
      12,
      "#94a3b8",
    );
  }

  drawDifficulty(x, y, width) {
    this.difficultyGraphics.clear();

    if (!this.difficulty) return;

    const segments = 6;

    const gap = 5;

    const segmentWidth = (width - gap * (segments - 1)) / segments;

    const segmentHeight = 7;

    const startX = x - width / 2;

    for (let i = 0; i < segments; i++) {
      const active = i < this.difficulty.rating;

      this.difficultyGraphics.fillStyle(
        active ? this.difficulty.hexColor : 0x334155,

        1,
      );

      this.difficultyGraphics.fillRoundedRect(
        startX + i * (segmentWidth + gap),

        y,

        segmentWidth,

        segmentHeight,

        3,
      );
    }
  }

  // ==========================================
  // STATISTICS
  // ==========================================

  createStatistics() {
    this.statsBackground = this.gameScene.add.graphics();

    this.add(this.statsBackground);

    this.bricksLabel = this.createText("BRICKS", 11, "#94a3b8", true);

    this.bricksValue = this.createText("0", 25, "#38bdf8", true);

    this.livesLabel = this.createText("LIVES", 11, "#94a3b8", true);

    this.livesValue = this.createText("3", 25, "#f87171", true);

    this.speedLabel = this.createText("SPEED", 11, "#94a3b8", true);

    this.speedValue = this.createText("380", 25, "#facc15", true);
  }

  // ==========================================
  // SPECIAL BRICKS
  // ==========================================

  createSpecialBricks() {
    this.specialBricksLabel = this.createText(
      "SPECIAL BRICKS",
      11,
      "#94a3b8",
      true,
    );

    this.noSpecialBricksText = this.createText(
      "Standard bricks only",
      13,
      "#64748b",
    );
  }

  getSpecialBricks() {
    const counts = new Map();

    const layout = this.levelData?.layout ?? [];

    for (const row of layout) {
      if (!Array.isArray(row)) continue;

      for (const cell of row) {
        const type =
          typeof cell === "object" && cell !== null ? cell.type : cell;

        const numericType = Number(type);

        if (numericType >= 4) {
          counts.set(numericType, (counts.get(numericType) ?? 0) + 1);
        }
      }
    }

    return LEVEL_INTRO_CONFIG.SPECIAL_BRICKS.filter((brick) =>
      counts.has(brick.type),
    ).map((brick) => ({
      ...brick,
      count: counts.get(brick.type),
    }));
  }

  clearSpecialBrickTexts() {
    for (const text of this.specialBrickTexts) {
      text.destroy();
    }

    this.specialBrickTexts = [];
  }

  refreshSpecialBricks() {
    this.clearSpecialBrickTexts();

    const specialBricks = this.getSpecialBricks();

    this.noSpecialBricksText.setVisible(specialBricks.length === 0);

    for (const brick of specialBricks) {
      const text = this.createText(
        `${brick.symbol} ${brick.name} ×${brick.count}`,

        12,

        brick.color,

        true,
      );

      this.specialBrickTexts.push(text);
    }
  }

  // ==========================================
  // START BUTTON
  // ==========================================

  createStartButton() {
    this.startButton = new Button(
      this.gameScene,

      0,

      0,

      {
        text: "START LEVEL",

        soundType: "confirm",

        width: 280,

        height: 46,

        color: 0x22c55e,

        hoverColor: 0x4ade80,

        fontSize: 16,

        onClick: () => {
          this.close();
        },
      },
    );

    this.startButton.on(
      "pointerdown",

      (pointer, localX, localY, event) => {
        event?.stopPropagation();
      },
    );

    this.add(this.startButton);
  }

  // ==========================================
  // FOOTER
  // ==========================================

  createFooter() {
    this.footerText = this.createText(
      "Tap START LEVEL or press SPACE",

      11,

      "#64748b",
    );
  }

  // ==========================================
  // PATTERN FORMATTING
  // ==========================================

  formatPattern(pattern) {
    if (!pattern) {
      return "Classic Pattern";
    }

    const formatted = String(pattern)
      .replace(/[_-]/g, " ")
      .replace(/\b\w/g, (character) => character.toUpperCase());

    return `${formatted} Pattern`;
  }

  // ==========================================
  // SHOW PANEL
  // ==========================================

  show(levelData, onStart) {
    if (this.isOpen || this.isClosing) {
      return false;
    }

    if (!levelData) {
      return false;
    }

    this.levelData = levelData;

    this.onStart = onStart;

    if (!LEVEL_INTRO_CONFIG.ENABLED) {
      this.onStart?.();

      this.onStart = null;

      return true;
    }

    const level = levelData.id ?? 1;

    this.difficulty = DifficultyManager.getDifficulty(level);

    this.levelTitle.setText(`LEVEL ${level}`);

    this.patternText.setText(this.formatPattern(levelData.pattern));

    this.difficultyText
      .setText(this.difficulty.name)
      .setColor(this.difficulty.color);

    this.difficultyDescription.setText(this.difficulty.description);

    this.bricksValue.setText(String(levelData.breakableBricks ?? 0));

    this.livesValue.setText(String(levelData.lives ?? 3));

    this.speedValue.setText(String(Math.round(levelData.ballSpeed ?? 380)));

    this.refreshSpecialBricks();

    this.isOpen = true;
    this.isClosing = false;

    this.startButton.setEnabled(true);

    this.setVisible(true);

    this.layout();

    this.gameScene.tweens.killTweensOf(this);

    const animate = SettingsManager.get("visualEffectsEnabled");

    if (animate) {
      this.setAlpha(0);

      this.gameScene.tweens.add({
        targets: this,

        alpha: 1,

        duration: LEVEL_INTRO_CONFIG.ANIMATION.ENTER_DURATION,

        ease: "Sine.easeOut",
      });
    } else {
      this.setAlpha(1);
    }

    return true;
  }

  // ==========================================
  // RESPONSIVE LAYOUT
  // ==========================================

  layout() {
    if (!this.levelData) return;

    const width = this.gameScene.scale.width;

    const height = this.gameScene.scale.height;

    const landscape = width >= 600 && width / height > 1.3;

    this.overlay.clear();

    this.overlay.fillStyle(
      LEVEL_INTRO_CONFIG.COLORS.OVERLAY,

      0.88,
    );

    this.overlay.fillRect(0, 0, width, height);

    if (landscape) {
      this.layoutLandscape(width, height);
    } else {
      this.layoutPortrait(width, height);
    }
  }

  drawPanel(x, y, width, height) {
    this.panel.clear();

    this.panel.fillStyle(0x000000, 0.3);

    this.panel.fillRoundedRect(x, y + 5, width, height, 20);

    this.panel.fillStyle(
      LEVEL_INTRO_CONFIG.COLORS.PANEL,

      1,
    );

    this.panel.fillRoundedRect(x, y, width, height, 20);

    this.panel.lineStyle(1, LEVEL_INTRO_CONFIG.COLORS.BORDER, 1);

    this.panel.strokeRoundedRect(x, y, width, height, 20);
  }

  // ==========================================
  // PORTRAIT LAYOUT
  // ==========================================

  layoutPortrait(width, height) {
    const panelWidth = Math.min(
      width - 20,

      LEVEL_INTRO_CONFIG.PANEL.MAX_WIDTH,
    );

    const panelHeight = Math.min(
      height - 20,

      LEVEL_INTRO_CONFIG.PANEL.MAX_HEIGHT,
    );

    const centerX = width / 2;

    const panelX = centerX - panelWidth / 2;

    const panelY = (height - panelHeight) / 2;

    const scale = Math.min(1, panelHeight / 440);

    this.drawPanel(panelX, panelY, panelWidth, panelHeight);

    this.readyLabel
      .setFontSize(12 * scale)
      .setPosition(centerX, panelY + 23 * scale);

    this.levelTitle
      .setFontSize(38 * scale)
      .setPosition(centerX, panelY + 54 * scale);

    this.patternText
      .setFontSize(14 * scale)
      .setPosition(centerX, panelY + 85 * scale);

    this.difficultyText
      .setFontSize(17 * scale)
      .setPosition(centerX, panelY + 115 * scale);

    this.drawDifficulty(
      centerX,
      panelY + 132 * scale,
      Math.min(180, panelWidth - 40),
    );

    this.difficultyDescription
      .setFontSize(12 * scale)
      .setPosition(centerX, panelY + 151 * scale);

    this.layoutStatistics(
      panelX + 15,

      panelY + 171 * scale,

      panelWidth - 30,

      68 * scale,
    );

    this.specialBricksLabel
      .setFontSize(11 * scale)
      .setPosition(centerX, panelY + 257 * scale);

    this.noSpecialBricksText
      .setFontSize(13 * scale)
      .setPosition(centerX, panelY + 282 * scale);

    this.layoutSpecialBrickTexts(
      centerX,

      panelY + 279 * scale,

      panelWidth - 30,

      20 * scale,

      scale,
    );

    this.startButton.resize(
      Math.min(280, panelWidth - 30),

      46 * scale,
    );

    this.startButton.setPosition(
      centerX,

      panelY + panelHeight - 62 * scale,
    );

    this.footerText.setFontSize(11 * scale).setPosition(
      centerX,

      panelY + panelHeight - 21 * scale,
    );
  }

  // ==========================================
  // LANDSCAPE LAYOUT
  // ==========================================

  layoutLandscape(width, height) {
    const panelWidth = Math.min(width - 24, 720);

    const panelHeight = Math.min(height - 20, 320);

    const panelX = (width - panelWidth) / 2;

    const panelY = (height - panelHeight) / 2;

    const columnWidth = panelWidth / 2;

    const leftX = panelX + columnWidth / 2;

    const rightX = panelX + columnWidth * 1.5;

    const scale = Math.min(1, panelHeight / 320);

    this.drawPanel(panelX, panelY, panelWidth, panelHeight);

    this.readyLabel
      .setFontSize(12 * scale)
      .setPosition(leftX, panelY + 25 * scale);

    this.levelTitle
      .setFontSize(38 * scale)
      .setPosition(leftX, panelY + 60 * scale);

    this.patternText
      .setFontSize(14 * scale)
      .setPosition(leftX, panelY + 93 * scale);

    this.difficultyText
      .setFontSize(17 * scale)
      .setPosition(leftX, panelY + 130 * scale);

    this.drawDifficulty(
      leftX,
      panelY + 148 * scale,
      Math.min(180, columnWidth - 40),
    );

    this.difficultyDescription
      .setFontSize(12 * scale)
      .setPosition(leftX, panelY + 168 * scale);

    this.layoutStatistics(
      panelX + 15,

      panelY + 195 * scale,

      columnWidth - 30,

      75 * scale,
    );

    this.specialBricksLabel
      .setFontSize(12 * scale)
      .setPosition(rightX, panelY + 30 * scale);

    this.noSpecialBricksText
      .setFontSize(13 * scale)
      .setPosition(rightX, panelY + 75 * scale);

    this.layoutSpecialBrickTexts(
      rightX,

      panelY + 65 * scale,

      columnWidth - 30,

      25 * scale,

      scale,
    );

    this.startButton.resize(
      Math.min(280, columnWidth - 30),

      46 * scale,
    );

    this.startButton.setPosition(
      rightX,

      panelY + panelHeight - 70 * scale,
    );

    this.footerText.setFontSize(11 * scale).setPosition(
      rightX,

      panelY + panelHeight - 27 * scale,
    );
  }

  // ==========================================
  // STATISTICS LAYOUT
  // ==========================================

  layoutStatistics(x, y, width, height) {
    this.statsBackground.clear();

    this.statsBackground.fillStyle(
      0x0f172a,

      1,
    );

    this.statsBackground.fillRoundedRect(x, y, width, height, 10);

    const columnWidth = width / 3;

    const scale = Math.min(1, height / 68);

    const labels = [this.bricksLabel, this.livesLabel, this.speedLabel];

    const values = [this.bricksValue, this.livesValue, this.speedValue];

    for (let i = 0; i < 3; i++) {
      const centerX = x + columnWidth * i + columnWidth / 2;

      labels[i].setFontSize(11 * scale).setPosition(centerX, y + height * 0.25);

      values[i].setFontSize(25 * scale).setPosition(centerX, y + height * 0.65);
    }

    this.statsBackground.lineStyle(1, 0x334155, 0.7);

    for (let i = 1; i < 3; i++) {
      const lineX = x + columnWidth * i;

      this.statsBackground.lineBetween(lineX, y + 12, lineX, y + height - 12);
    }
  }

  // ==========================================
  // SPECIAL BRICKS LAYOUT
  // ==========================================

  layoutSpecialBrickTexts(centerX, startY, availableWidth, rowHeight, scale) {
    const count = this.specialBrickTexts.length;

    if (count === 0) return;

    const columns = availableWidth >= 260 ? 2 : 1;

    const columnWidth = availableWidth / columns;

    for (let i = 0; i < count; i++) {
      const row = Math.floor(i / columns);

      const column = i % columns;

      const itemsInRow = Math.min(
        columns,

        count - row * columns,
      );

      const x =
        centerX -
        (itemsInRow * columnWidth) / 2 +
        columnWidth * column +
        columnWidth / 2;

      const text = this.specialBrickTexts[i];

      text.setFontSize(Math.min(12 * scale, columnWidth / 12));

      text.setPosition(
        x,

        startY + row * rowHeight,
      );
    }
  }

  // ==========================================
  // STATE
  // ==========================================

  isShowing() {
    return this.isOpen || this.isClosing;
  }

  // ==========================================
  // CLOSE PANEL
  // ==========================================

  close() {
    if (!this.isOpen || this.isClosing) {
      return false;
    }

    this.isClosing = true;

    this.startButton.setEnabled(false);

    this.gameScene.tweens.killTweensOf(this);

    const finish = () => {
      this.setVisible(false);

      this.setAlpha(1);

      this.isOpen = false;

      this.isClosing = false;

      const callback = this.onStart;

      this.onStart = null;

      callback?.();
    };

    const animate = SettingsManager.get("visualEffectsEnabled");

    if (!animate) {
      finish();

      return true;
    }

    this.gameScene.tweens.add({
      targets: this,

      alpha: 0,

      duration: LEVEL_INTRO_CONFIG.ANIMATION.EXIT_DURATION,

      ease: "Sine.easeIn",

      onComplete: finish,
    });

    return true;
  }

  // ==========================================
  // CLEANUP
  // ==========================================

  destroy(fromScene) {
    this.onStart = null;

    this.isOpen = false;
    this.isClosing = false;

    this.gameScene?.tweens?.killTweensOf(this);

    this.specialBrickTexts = [];

    super.destroy(fromScene);
  }
}
