import GameScene from '../scenes/GameScene.js';
import MainMenuScene from '../scenes/MainMenuScene.js';
import PowerUpManager from './PowerUpManager.js';
import GameplayPolishController from '../ui/GameplayPolishController.js';
import GameBalanceManager from './GameBalanceManager.js';
import HowToPlayScene from '../scenes/HowToPlayScene.js';
import Button from '../ui/Button.js';

// Install AFTER Phase 9. Existing statistics/achievements hooks remain active.
let installed = false;

function installGameFeel() {
  const originalCreate = GameScene.prototype.create;
  GameScene.prototype.create = function (...args) {
    const result = originalCreate.apply(this, args);
    this.__phase10Polish = new GameplayPolishController(this);
    GameBalanceManager.clampInfiniteSpeed(this);
    return result;
  };

  const originalPaddleHit = GameScene.prototype.handlePaddleCollision;
  GameScene.prototype.handlePaddleCollision = function (ball, paddle, ...args) {
    const eligible = Boolean(this.gameState?.isPlaying() && ball?.active && ball?.isLaunched);
    const result = originalPaddleHit.call(this, ball, paddle, ...args);
    if (eligible) this.__phase10Polish?.onPaddleCollision(ball, paddle);
    return result;
  };

  const originalProcess = GameScene.prototype.processBrickDestruction;
  GameScene.prototype.processBrickDestruction = function (destruction, ...args) {
    const wasPlaying = this.gameState?.isPlaying();
    const result = originalProcess.call(this, destruction, ...args);
    if (wasPlaying && destruction?.destroyedCount > 0) {
      this.__phase10Polish?.onBricksDestroyed(destruction);
    }
    return result;
  };

  const originalLoseLife = GameScene.prototype.loseLife;
  GameScene.prototype.loseLife = function (...args) {
    const losing = this.gameState?.isPlaying();
    const result = originalLoseLife.apply(this, args);
    if (losing) this.__phase10Polish?.onLifeLost();
    return result;
  };

  const originalUpdate = GameScene.prototype.update;
  GameScene.prototype.update = function (time, delta, ...args) {
    const result = originalUpdate.call(this, time, delta, ...args);
    if (!this.isPaused && !this.isLeaving && !this.levelIntroActive) {
      this.__phase10Polish?.update();
    }
    return result;
  };

  const originalShutdown = GameScene.prototype.handleShutdown;
  GameScene.prototype.handleShutdown = function (...args) {
    this.__phase10Polish?.destroy();
    this.__phase10Polish = null;
    return originalShutdown.apply(this, args);
  };

  const originalActivate = PowerUpManager.prototype.activate;
  PowerUpManager.prototype.activate = function (type, ...args) {
    const shouldNotify = this.scene.gameState?.isPlaying() && this.isPowerUpAllowed(type);
    const result = originalActivate.call(this, type, ...args);
    if (shouldNotify) this.scene.__phase10Polish?.onPowerUp(type);
    return result;
  };
}

function installHelpMenu() {
  const originalCreateButtons = MainMenuScene.prototype.createButtons;
  MainMenuScene.prototype.createButtons = function (...args) {
    originalCreateButtons.apply(this, args);
    this.helpButton = new Button(this, 0, 0, {
      text: 'HOW TO PLAY',
      fontSize: 16,
      color: 0x4338ca,
      hoverColor: 0x6366f1,
      onClick: () => this.navigateTo('HowToPlayScene'),
    });
    const index = this.menuButtons.indexOf(this.settingsButton);
    this.menuButtons.splice(index < 0 ? this.menuButtons.length : index, 0, this.helpButton);
  };

  // Phase 9 already lays out six buttons in portrait. Its portrait algorithm
  // adapts to this seventh button. Landscape is adjusted for the new count.
  const phase9Landscape = MainMenuScene.prototype.layoutLandscape;
  MainMenuScene.prototype.layoutLandscape = function (width, height) {
    phase9Landscape.call(this, width, height);
    const buttons = this.menuButtons;
    const content = Math.min(width - 30, 1000);
    const left = (width - content) / 2;
    const rightX = left + content * .75;
    const gap = height < 430 ? 4 : 8;
    const buttonH = Math.max(24, Math.min(46,
      (height - 36 - gap * (buttons.length - 1)) / buttons.length));
    const buttonW = Math.min(content * .42, 335);
    const groupHeight = buttonH * buttons.length + gap * (buttons.length - 1);
    const startY = (height - groupHeight) / 2 + buttonH / 2;
    buttons.forEach((button, i) => {
      button.resize(buttonW, buttonH);
      button.setPosition(rightX, startY + i * (buttonH + gap));
      button.label.setFontSize(height < 440 ? 11 : 15);
    });
  };

  // On very short portrait screens the original game correctly hides the
  // progress card but the seven controls must remain onscreen.
  const phase9Portrait = MainMenuScene.prototype.layoutPortrait;
  MainMenuScene.prototype.layoutPortrait = function (width, height, centerX) {
    phase9Portrait.call(this, width, height, centerX);
    const buttons = this.menuButtons;
    const firstY = buttons[0].y;
    const gap = height < 620 ? 4 : 7;
    const maxButtonHeight = height < 620 ? 35 : 45;
    const available = Math.max(140, height - firstY - 34);
    const buttonH = Math.max(23,
      Math.min(maxButtonHeight, (available - gap * (buttons.length - 1)) / buttons.length));
    const buttonW = Math.min(Math.max(130, width - 30), 340);
    buttons.forEach((button, i) => {
      button.resize(buttonW, buttonH);
      button.setPosition(centerX, firstY + i * (buttonH + gap));
      button.label.setFontSize(height < 620 ? 11 : 15);
    });
    const last = buttons[buttons.length - 1];
    const statsY = last.y + buttonH / 2 + 10;
    const statsH = height >= 800 ? 100 : 85;
    this.layoutStatistics(centerX, statsY, buttonW, statsH);
    this.setStatisticsVisible(statsY + statsH < height - 18);
  };
}

export function installPhase10(gameConfig) {
  if (installed) return;
  if (!Array.isArray(gameConfig.scene)) {
    throw new Error('[Phase10] gameConfig.scene must be an array');
  }
  installed = true;
  gameConfig.scene.push(HowToPlayScene);
  installGameFeel();
  installHelpMenu();
  console.info('[Phase10] Visual feedback, mode balancing and How To Play enabled.');
}
