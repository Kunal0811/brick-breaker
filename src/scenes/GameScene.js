import Phaser from "phaser";

import AudioManager from "../systems/AudioManager.js";
import SoundEffects from "../audio/SoundEffects.js";

import Paddle from "../objects/Paddle.js";

import BrickManager from "../systems/BrickManager.js";
import GameStateManager from "../systems/GameStateManager.js";
import LevelManager from "../systems/LevelManager.js";
import ProgressManager from "../systems/ProgressManager.js";
import PowerUpManager from "../systems/PowerUpManager.js";
import BallManager from "../systems/BallManager.js";

import VisualEffectsManager from "../systems/VisualEffectsManager.js";
import PauseController from "../systems/PauseController.js";
import SettingsManager from "../systems/SettingsManager.js";
import TransitionFactory from "../systems/TransitionFactory.js";

import PowerUpIndicator from "../ui/PowerUpIndicator.js";
import GameplayHUD from "../ui/GameplayHUD.js";
import ResultPanel from "../ui/ResultPanel.js";
import LevelIntroPanel from "../ui/LevelIntroPanel.js";

import ConfettiEffect from "../effects/ConfettiEffect.js";

import { GAME_CONSTANTS } from "../config/gameConstants.js";
import { TRANSITION_CONFIG } from "../config/transitionConfig.js";

const STATES = GAME_CONSTANTS.GAME_STATE;

export default class GameScene extends Phaser.Scene {
  constructor(sceneKey = "GameScene") {
    super(sceneKey);
  }

  // ==========================================
  // INITIALIZATION
  // ==========================================

  init(data) {
    const requestedLevel = data?.level ?? 1;

    this.startingLevel = ProgressManager.isUnlocked(requestedLevel)
      ? requestedLevel
      : 1;
  }

  create() {
    this.isLeaving = false;
    this.isPaused = false;
    this.completedRun = false;

    AudioManager.getInstance().refreshSettings();

    this.levelIntroActive = false;

    this.visualEffects = null;
    this.confettiEffect = null;
    this.resultPanel = null;
    this.levelIntro = null;

    this.gameState = new GameStateManager();

    this.levelManager = new LevelManager(this.startingLevel);

    this.levelData = this.levelManager.getLevelData();

    this.gameState.lives = this.levelData.lives;

    this.createPlayArea();

    this.createPaddle();

    this.ballManager = new BallManager(this, this.levelData.ballSpeed);

    this.brickManager = new BrickManager(this, this.levelData);

    this.powerUpManager = new PowerUpManager(this);

    this.visualEffects = new VisualEffectsManager(this);

    this.createControls();

    this.createCollisions();

    this.createUI();

    this.pauseController = new PauseController(this);

    this.transitions = TransitionFactory.create(this);

    this.visualEffects.update(0);

    this.scale.on("resize", this.handleResize, this);

    this.events.once("shutdown", this.handleShutdown, this);

    // Prevent the ball and power-ups from
    // moving behind the introduction panel.
    this.physics.pause();

    this.showLevelIntroduction();

    this.time.delayedCall(0, () => {
      if (!this.isLeaving) {
        this.transitions.fadeIn(TRANSITION_CONFIG.DURATIONS.DEFAULT_FADE_IN);
      }
    });
  }

  // ==========================================
  // PLAY AREA
  // ==========================================

  createPlayArea() {
    const width = this.scale.width;
    const height = this.scale.height;

    this.playWidth = Math.min(width, height * 1.5);

    this.playHeight = height;

    this.left = (width - this.playWidth) / 2;

    this.right = this.left + this.playWidth;

    this.playTop = GAME_CONSTANTS.LAYOUT.HUD_HEIGHT;

    this.physics.world.setBounds(
      this.left,
      this.playTop,
      this.playWidth,
      Math.max(1, this.playHeight - this.playTop),
      true,
      true,
      true,
      false,
    );

    if (!this.border || !this.border.scene) {
      this.border = this.add.graphics().setDepth(-100);
    }

    this.border.clear();

    this.border.fillStyle(0x080b16, 1);

    this.border.fillRect(0, 0, width, height);

    this.border.fillGradientStyle(0x101827, 0x101827, 0x080f1c, 0x080f1c, 1);

    this.border.fillRect(
      this.left,
      this.playTop,
      this.playWidth,
      Math.max(0, height - this.playTop),
    );

    this.border.fillStyle(0x1e293b, 1);

    this.border.fillRect(this.left, 0, this.playWidth, this.playTop);

    const gridSize = 40;

    this.border.lineStyle(1, 0x38bdf8, 0.035);

    for (let x = this.left; x <= this.right; x += gridSize) {
      this.border.lineBetween(x, this.playTop, x, this.playHeight);
    }

    for (let y = this.playTop; y <= this.playHeight; y += gridSize) {
      this.border.lineBetween(this.left, y, this.right, y);
    }

    this.border.lineStyle(2, 0x38bdf8, 0.35);

    this.border.strokeRect(
      this.left,
      this.playTop,
      this.playWidth,
      Math.max(0, this.playHeight - this.playTop),
    );
  }

  // ==========================================
  // PADDLE
  // ==========================================

  getPaddleWidth() {
    return Phaser.Math.Clamp(
      this.playWidth * 0.18,
      GAME_CONSTANTS.PADDLE.MIN_WIDTH,
      GAME_CONSTANTS.PADDLE.MAX_WIDTH,
    );
  }

  getPaddleY() {
    const isMobile =
      this.sys.game.device.input.touch && !this.sys.game.device.os.desktop;

    return this.playHeight - (isMobile ? 75 : 55);
  }

  createPaddle() {
    this.paddle = new Paddle(
      this,
      this.scale.width / 2,
      this.getPaddleY(),
      this.getPaddleWidth(),
      GAME_CONSTANTS.PADDLE.HEIGHT,
    );

    this.paddle.speed = GAME_CONSTANTS.PADDLE.SPEED;
  }

  // ==========================================
  // INPUT
  // ==========================================

  createControls() {
    const keyboard = this.input.keyboard;

    this.cursors = keyboard.createCursorKeys();

    this.keys = keyboard.addKeys({
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D,
      space: Phaser.Input.Keyboard.KeyCodes.SPACE,
      escape: Phaser.Input.Keyboard.KeyCodes.ESC,
    });

    keyboard.addCapture([
      Phaser.Input.Keyboard.KeyCodes.SPACE,
      Phaser.Input.Keyboard.KeyCodes.LEFT,
      Phaser.Input.Keyboard.KeyCodes.RIGHT,
    ]);

    this.input.on("pointermove", this.handlePointerMove, this);

    this.input.on("pointerdown", this.handlePointerDown, this);
  }

  canMovePaddle() {
    return (
      !this.isLeaving &&
      !this.isPaused &&
      !this.levelIntroActive &&
      !this.transitions?.isBusy() &&
      (this.gameState.isReady() || this.gameState.isPlaying())
    );
  }

  handlePointerMove(pointer) {
    if (!this.canMovePaddle()) {
      return;
    }

    if (pointer.y < this.playTop) {
      return;
    }

    this.paddle.stop();

    this.paddle.moveTo(pointer.x);

    this.paddle.constrain(this.left, this.right);

    this.ballManager.followPaddle();
  }

  handlePointerDown(pointer) {
    if (
      this.isLeaving ||
      this.isPaused ||
      this.levelIntroActive ||
      this.transitions?.isBusy()
    ) {
      return;
    }

    if (this.gameState.isFinished()) {
      return;
    }

    if (pointer.y < this.playTop) {
      return;
    }

    if (this.canMovePaddle()) {
      this.handlePointerMove(pointer);

      this.ballManager.followPaddle();
    }

    this.handleAction();
  }

  // ==========================================
  // LEVEL INTRODUCTION
  // ==========================================

  showLevelIntroduction() {
    if (this.isLeaving) {
      return;
    }

    this.levelIntroActive = true;

    this.physics.pause();

    this.paddle.stop();

    this.hud.backButton.setEnabled(false);
    this.hud.pauseButton.setEnabled(false);

    this.instructionText.setVisible(false);

    const shown = this.levelIntro.show(this.levelData, () => {
      this.finishLevelIntroduction();
    });

    if (!shown) {
      this.finishLevelIntroduction();
    }
  }

  finishLevelIntroduction() {
    if (this.isLeaving || !this.levelIntroActive) {
      return;
    }

    this.levelIntroActive = false;

    SoundEffects.levelStart();

    this.physics.resume();

    this.gameState.setState(STATES.READY);

    this.paddle.stop();

    this.ballManager.followPaddle();

    this.instructionText
      .setText("Press SPACE or Tap to Launch")
      .setColor("#94a3b8")
      .setVisible(true);

    this.hud.backButton.setEnabled(true);
    this.hud.pauseButton.setEnabled(true);

    this.updateHUD();

    this.input.keyboard?.resetKeys();
  }

  // ==========================================
  // GAME ACTIONS
  // ==========================================

  handleAction() {
    if (this.isLeaving || this.isPaused || this.transitions?.isBusy()) {
      return;
    }

    if (this.levelIntroActive) {
      this.levelIntro?.close();
      return;
    }

    if (this.gameState.isFinished()) {
      this.resultPanel?.executePrimaryAction();
      return;
    }

    if (this.gameState.isReady()) {
      const launched = this.ballManager.launchAttachedBalls();

      if (launched) {
        this.gameState.setState(STATES.PLAYING);

        this.instructionText.setVisible(false);
      }

      return;
    }

    if (this.gameState.isPlaying()) {
      this.ballManager.launchAttachedBalls();

      this.instructionText.setVisible(false);
    }
  }

  // ==========================================
  // NAVIGATION
  // ==========================================

  restartCurrentLevel() {
    if (this.isLeaving || this.transitions?.isBusy()) {
      return;
    }

    this.isLeaving = true;

    this.paddle.stop();

    this.physics.pause();

    const data = {
      level: this.levelManager.getCurrentLevel(),
    };

    const started = this.transitions.restart(data, {
      duration: TRANSITION_CONFIG.DURATIONS.LEVEL_RESTART,
    });

    if (!started) {
      this.scene.restart(data);
    }
  }

  goToNextLevel() {
    if (this.isLeaving || this.transitions?.isBusy()) {
      return;
    }

    const nextLevel = this.levelManager.getCurrentLevel() + 1;

    if (
      this.levelManager.hasNextLevel() &&
      ProgressManager.isUnlocked(nextLevel)
    ) {
      this.isLeaving = true;

      this.paddle.stop();

      this.physics.pause();

      const data = {
        level: nextLevel,
      };

      const started = this.transitions.restart(data, {
        duration: TRANSITION_CONFIG.DURATIONS.NEXT_LEVEL,
      });

      if (!started) {
        this.scene.restart(data);
      }

      return;
    }

    this.returnToLevels();
  }

  returnToLevels() {
    if (this.isLeaving || this.transitions?.isBusy()) {
      return;
    }

    this.isLeaving = true;

    this.paddle.stop();

    this.physics.pause();

    const data = {
      level: this.levelManager.getCurrentLevel(),
    };

    const started = this.transitions.start("LevelSelectScene", data, {
      duration: TRANSITION_CONFIG.DURATIONS.GAME_TO_LEVELS,
    });

    if (!started) {
      this.scene.start("LevelSelectScene", data);
    }
  }

  returnToMainMenu() {
    if (this.isLeaving || this.transitions?.isBusy()) {
      return;
    }

    this.isLeaving = true;

    this.paddle.stop();

    this.physics.pause();

    const started = this.transitions.start(
      "MainMenuScene",
      {},
      {
        duration: TRANSITION_CONFIG.DURATIONS.GAME_TO_MENU,
      },
    );

    if (!started) {
      this.scene.start("MainMenuScene");
    }
  }

  // ==========================================
  // COLLISION OBJECTS
  // ==========================================

  resolveCollisionObjects(first, second) {
    if (this.ballManager.isBall(first)) {
      return {
        ball: first,
        other: second,
      };
    }

    if (this.ballManager.isBall(second)) {
      return {
        ball: second,
        other: first,
      };
    }

    return {
      ball: null,
      other: null,
    };
  }

  // ==========================================
  // COLLISIONS
  // ==========================================

  createCollisions() {
    this.physics.add.collider(
      this.paddle,
      this.ballManager.group,

      (first, second) => {
        const { ball, other } = this.resolveCollisionObjects(first, second);

        if (ball && other === this.paddle) {
          this.handlePaddleCollision(ball, other);
        }
      },

      (first, second) => {
        const { ball, other } = this.resolveCollisionObjects(first, second);

        return Boolean(
          ball &&
          other === this.paddle &&
          ball.active &&
          ball.body?.enable &&
          this.gameState.isPlaying() &&
          !this.levelIntroActive &&
          ball.isLaunched &&
          ball.body.velocity.y > 0,
        );
      },

      this,
    );

    this.physics.add.collider(
      this.ballManager.group,
      this.brickManager.group,

      (first, second) => {
        const { ball, other } = this.resolveCollisionObjects(first, second);

        if (ball && other) {
          this.handleBrickCollision(ball, other);
        }
      },

      (first, second) => {
        const { ball, other } = this.resolveCollisionObjects(first, second);

        return Boolean(
          ball &&
          other &&
          ball.active &&
          ball.body?.enable &&
          other.active &&
          other.body?.enable &&
          !other.isDestroyed &&
          this.gameState.isPlaying() &&
          !this.levelIntroActive &&
          ball.isLaunched &&
          (!ball.isFireball || !other.isBreakable()),
        );
      },

      this,
    );

    this.physics.add.overlap(
      this.ballManager.group,
      this.brickManager.group,

      (first, second) => {
        const { ball, other } = this.resolveCollisionObjects(first, second);

        if (ball && other) {
          this.handleFireballCollision(ball, other);
        }
      },

      (first, second) => {
        const { ball, other } = this.resolveCollisionObjects(first, second);

        return Boolean(
          ball &&
          other &&
          ball.active &&
          ball.body?.enable &&
          other.active &&
          other.body?.enable &&
          !other.isDestroyed &&
          this.gameState.isPlaying() &&
          !this.levelIntroActive &&
          ball.isLaunched &&
          ball.isFireball &&
          other.isBreakable(),
        );
      },

      this,
    );
  }

  // ==========================================
  // PADDLE COLLISION
  // ==========================================

  handlePaddleCollision(ball, paddle) {
    if (
      !this.gameState.isPlaying() ||
      !this.ballManager.isBall(ball) ||
      !ball.active ||
      !ball.body
    ) {
      return;
    }

    if (this.ballManager.magneticEnabled) {
      this.ballManager.catchBall(ball);
      return;
    }

    SoundEffects.paddleHit();

    const hitPosition = Phaser.Math.Clamp(
      (ball.x - paddle.x) / (paddle.width / 2),
      -1,
      1,
    );

    const angle = -90 + hitPosition * 60;

    const radians = Phaser.Math.DegToRad(angle);

    const speed = this.ballManager.getEffectiveSpeed();

    ball.body.setVelocity(Math.cos(radians) * speed, Math.sin(radians) * speed);

    ball.normalizeVelocity();
  }

  // ==========================================
  // BRICK COLLISION
  // ==========================================

  handleBrickCollision(ball, brick) {
    if (!this.gameState.isPlaying() || !brick.active || brick.isDestroyed) {
      return;
    }

    const result = this.brickManager.handleHit(brick);

    this.processBrickDestruction(result);
  }

  handleFireballCollision(ball, brick) {
    if (
      !this.gameState.isPlaying() ||
      !brick.active ||
      brick.isDestroyed ||
      !brick.isBreakable()
    ) {
      return;
    }

    const result = this.brickManager.destroyInstantly(brick);

    this.processBrickDestruction(result);
  }

  // ==========================================
  // BRICK DESTRUCTION
  // ==========================================

  processBrickDestruction(result) {
    if (!this.gameState.isPlaying() || !result) {
      return;
    }

    if (result.destroyedCount > 0) {
      const multiplier = this.powerUpManager.getScoreMultiplier();

      this.gameState.addScore(result.points * multiplier);

      for (let i = 0; i < result.destroyedCount; i++) {
        const increaseSpeed = this.gameState.registerBrickDestroyed();

        if (increaseSpeed) {
          this.ballManager.increaseSpeed();
        }
      }

      for (const brick of result.destroyedBricks) {
        this.visualEffects?.onBrickDestroyed(brick, multiplier);
      }

      if (!this.brickManager.isLevelComplete()) {
        for (const brick of result.destroyedBricks) {
          this.powerUpManager.trySpawn(brick.x, brick.y, brick.guaranteedDrop);
        }
      }
    }

    this.updateHUD();

    if (this.brickManager.isLevelComplete()) {
      this.completeLevel();
    }
  }

  // ==========================================
  // UI
  // ==========================================

  createUI() {
    const centerX = this.scale.width / 2;

    this.hud = new GameplayHUD(this);

    this.instructionText = this.add
      .text(centerX, this.playHeight * 0.7, "Press SPACE or Tap to Launch", {
        fontFamily: "Arial",
        fontSize: "16px",
        color: "#94a3b8",
        align: "center",

        wordWrap: {
          width: Math.max(100, this.playWidth - 30),
        },
      })
      .setOrigin(0.5)
      .setDepth(10);

    this.powerUpIndicator = new PowerUpIndicator(this);

    this.resultPanel = new ResultPanel(this);

    this.resultPanel.hide();

    this.confettiEffect = new ConfettiEffect(this);

    this.levelIntro = new LevelIntroPanel(this);

    this.updateHUD();
  }

  updateHUD() {
    if (!this.hud?.scene) {
      return;
    }

    this.hud.refresh();

    if (this.levelIntroActive) {
      this.hud.backButton.setEnabled(false);
      this.hud.pauseButton.setEnabled(false);
    }
  }

  // ==========================================
  // LIFE MANAGEMENT
  // ==========================================

  loseLife() {
    if (!this.gameState.isPlaying()) {
      return;
    }

    this.gameState.loseLife();

    this.ballManager.clearBalls();

    this.visualEffects?.clearTrails();

    this.paddle.stop();

    this.powerUpManager.clearAll();

    this.updateHUD();

    if (SettingsManager.get("visualEffectsEnabled")) {
      this.cameras.main.flash(180, 150, 20, 20);
    }

    if (this.gameState.isGameOver()) {
      this.gameOver();
      return;
    }

    SoundEffects.lifeLost();

    this.instructionText.setText(
      `LIFE LOST!\n${this.gameState.lives} lives remaining`,
    );

    this.instructionText.setColor("#fb7185");

    this.instructionText.setVisible(true);

    this.time.delayedCall(900, () => {
      if (!this.isLeaving && this.gameState.state === STATES.LIFE_LOST) {
        this.resetRound();
      }
    });
  }

  resetRound() {
    this.visualEffects?.clearTrails();

    this.paddle.body.reset(this.scale.width / 2, this.getPaddleY());

    this.ballManager.resetRound();

    this.gameState.setState(STATES.READY);

    this.instructionText.setText("Press SPACE or Tap to Launch");

    this.instructionText.setColor("#94a3b8");

    this.instructionText.setVisible(!this.levelIntroActive);
  }

  // ==========================================
  // RESULT PANEL
  // ==========================================

  showResult({
    won,
    stars = 0,
    saved = true,
    bestScore = 0,
    newRecord = false,
  }) {
    for (const ball of this.ballManager.getBalls()) {
      ball.stop();

      if (ball.body) {
        ball.body.enable = false;
      }

      ball.setVisible(false);
    }

    this.visualEffects?.clearTrails();

    this.time.delayedCall(0, () => {
      if (!this.isLeaving) {
        this.ballManager.clearBalls();
      }
    });

    this.paddle.stop();

    this.powerUpManager.clearAll();

    this.instructionText.setVisible(false);

    this.updateHUD();

    this.hud.backButton.setEnabled(false);

    this.hud.pauseButton.setEnabled(false);

    const level = this.levelManager.getCurrentLevel();

    const settings = SettingsManager.load();

    const animate = settings.visualEffectsEnabled;

    const title = won
      ? this.levelManager.isFinalLevel()
        ? `ALL ${GAME_CONSTANTS.LEVELS.TOTAL_LEVELS} LEVELS COMPLETE!`
        : "LEVEL COMPLETE!"
      : "GAME OVER";

    const primaryText = won
      ? this.levelManager.isFinalLevel()
        ? "LEVEL SELECTION"
        : "NEXT LEVEL"
      : "TRY AGAIN";

    this.resultPanel.show({
      won,
      level,
      title,
      stars,

      score: this.gameState.score,

      bestScore,
      newRecord,

      destroyedBricks: this.gameState.destroyedBricks,

      totalBricks: this.levelData.breakableBricks,

      lives: this.gameState.lives,

      saved,
      animate,
      primaryText,

      onPrimary: () => {
        if (won) {
          this.goToNextLevel();
        } else {
          this.restartCurrentLevel();
        }
      },

      onRetry: () => {
        this.restartCurrentLevel();
      },

      onLevels: () => {
        this.returnToLevels();
      },

      onMenu: () => {
        this.returnToMainMenu();
      },
    });

    if (won && animate) {
      this.confettiEffect.celebrate();
    }

    if (won && newRecord && saved) {
      this.time.delayedCall(1700, () => {
        if (!this.isLeaving && this.gameState.isLevelComplete()) {
          SoundEffects.newHighScore();
        }
      });
    }
  }

  // ==========================================
  // GAME OVER
  // ==========================================

  gameOver() {
    this.gameState.setState(STATES.GAME_OVER);

    AudioManager.getInstance().stopChannel("sound");

    SoundEffects.gameOver();

    const level = this.levelManager.getCurrentLevel();

    const previous = ProgressManager.getLevelProgress(level);

    this.showResult({
      won: false,
      bestScore: previous.bestScore ?? 0,
    });
  }

  // ==========================================
  // LEVEL COMPLETE
  // ==========================================

  completeLevel() {
    if (this.completedRun || this.gameState.isLevelComplete()) {
      return;
    }

    this.completedRun = true;

    this.gameState.setState(STATES.LEVEL_COMPLETE);

    AudioManager.getInstance().stopChannel("sound");

    SoundEffects.levelComplete();

    const level = this.levelManager.getCurrentLevel();

    const score = this.gameState.score;

    const previous = ProgressManager.getLevelProgress(level);

    const previousBest = previous.bestScore ?? 0;

    const stars = Phaser.Math.Clamp(this.gameState.lives, 1, 3);

    const result = ProgressManager.completeLevel(
      level,
      score,
      this.gameState.lives,
    );

    this.showResult({
      won: true,
      stars,

      saved: result?.saved === true,

      bestScore: Math.max(previousBest, score),

      newRecord: score > previousBest,
    });
  }

  // ==========================================
  // RESIZING
  // ==========================================

  handleResize() {
    if (this.isLeaving || !this.paddle?.body || !this.hud?.scene) {
      return;
    }

    this.visualEffects?.clear();

    this.createPlayArea();

    const paddleWidth = this.getPaddleWidth();

    const paddleHeight = GAME_CONSTANTS.PADDLE.HEIGHT;

    this.paddle.setSize(paddleWidth, paddleHeight);

    this.paddle.body.setSize(paddleWidth, paddleHeight, true);

    this.paddle.body.reset(this.scale.width / 2, this.getPaddleY());

    this.brickManager.resize();

    if (this.gameState.isPlaying() || this.gameState.isReady()) {
      this.resetRound();
    }

    const centerX = this.scale.width / 2;

    this.hud.layout();

    this.instructionText.setPosition(centerX, this.playHeight * 0.7);

    this.instructionText.setWordWrapWidth(Math.max(100, this.playWidth - 30));

    this.resultPanel?.layout();

    this.levelIntro?.layout();

    this.powerUpManager.clearDrops();

    if (this.powerUpManager.activeEffects.has("EXPAND_PADDLE")) {
      this.powerUpManager.resizePaddle(
        GAME_CONSTANTS.POWER_UPS.TYPES.EXPAND_PADDLE.multiplier,
      );
    }

    this.powerUpIndicator.refresh(this.powerUpManager.activeEffects);

    this.ballManager.followPaddle();

    this.visualEffects?.update(0);

    this.updateHUD();

    if (this.gameState.isFinished() || this.levelIntroActive) {
      this.hud.backButton.setEnabled(false);

      this.hud.pauseButton.setEnabled(false);
    }
  }

  // ==========================================
  // CLEANUP
  // ==========================================

  handleShutdown() {
    this.isLeaving = true;

    AudioManager.getInstance().stopChannel("sound");

    this.scale.off("resize", this.handleResize, this);

    this.input.off("pointermove", this.handlePointerMove, this);

    this.input.off("pointerdown", this.handlePointerDown, this);

    if (this.confettiEffect) {
      this.confettiEffect.destroy();

      this.confettiEffect = null;
    }

    if (this.visualEffects) {
      this.visualEffects.destroy();

      this.visualEffects = null;
    }
  }

  // ==========================================
  // GAME LOOP
  // ==========================================

  update(time, delta) {
    if (this.isLeaving || this.isPaused || this.transitions?.isBusy()) {
      return;
    }

    // Intro owns keyboard controls until
    // the player starts the level.
    if (this.levelIntroActive) {
      if (Phaser.Input.Keyboard.JustDown(this.keys.space)) {
        this.levelIntro?.close();
      }

      if (Phaser.Input.Keyboard.JustDown(this.keys.escape)) {
        this.returnToLevels();
      }

      return;
    }

    if (this.pauseController?.update()) {
      return;
    }

    if (Phaser.Input.Keyboard.JustDown(this.keys.escape)) {
      if (this.gameState.isFinished()) {
        this.resultPanel?.executeAction(this.resultPanel.result?.onLevels);
      } else {
        this.pauseController.pause();
      }

      return;
    }

    if (Phaser.Input.Keyboard.JustDown(this.keys.space)) {
      const wasFinished = this.gameState.isFinished();

      this.handleAction();

      if (wasFinished || this.isLeaving) {
        return;
      }
    }

    this.confettiEffect?.update(delta);

    if (!this.canMovePaddle()) {
      this.visualEffects?.update(delta);
      return;
    }

    if (this.cursors.left.isDown || this.keys.left.isDown) {
      this.paddle.moveLeft();
    } else if (this.cursors.right.isDown || this.keys.right.isDown) {
      this.paddle.moveRight();
    } else {
      this.paddle.stop();
    }

    this.paddle.constrain(this.left, this.right);

    this.ballManager.followPaddle();

    if (this.gameState.isPlaying()) {
      this.brickManager.update(delta);

      this.ballManager.update();

      if (!this.gameState.isPlaying()) {
        this.visualEffects?.update(delta);
        return;
      }

      this.powerUpManager.update();

      if (this.ballManager.hasAttachedBalls()) {
        this.instructionText.setText("Press SPACE or Tap to Release");

        this.instructionText.setColor("#2dd4bf");

        this.instructionText.setVisible(true);
      } else {
        this.instructionText.setVisible(false);
      }
    } else {
      this.powerUpManager.updateEffectsHUD();
    }

    this.visualEffects?.update(delta);
  }
}
