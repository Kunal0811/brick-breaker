import Phaser from "phaser";

import Paddle from "../objects/Paddle.js";

import BrickManager from "../systems/BrickManager.js";
import GameStateManager from "../systems/GameStateManager.js";
import LevelManager from "../systems/LevelManager.js";
import ProgressManager from "../systems/ProgressManager.js";
import PowerUpManager from "../systems/PowerUpManager.js";
import BallManager from "../systems/BallManager.js";
import VisualEffectsManager from "../systems/VisualEffectsManager.js";

import { GAME_CONSTANTS } from "../config/gameConstants.js";

import PowerUpIndicator from "../ui/PowerUpIndicator.js";
import GameplayHUD from "../ui/GameplayHUD.js";
import PauseController from "../systems/PauseController.js";

const STATES = GAME_CONSTANTS.GAME_STATE;

export default class GameScene extends Phaser.Scene {
  constructor() {
    super("GameScene");
  }

  // ==========================================
  // SCENE INITIALIZATION
  // ==========================================

  init(data) {
    const requestedLevel = data?.level ?? 1;

    this.startingLevel = ProgressManager.isUnlocked(requestedLevel)
      ? requestedLevel
      : 1;
  }

  create() {
    this.visualEffects = null;
    this.isLeaving = false;

    this.gameState = new GameStateManager();

    this.levelManager = new LevelManager(this.startingLevel);

    this.levelData = this.levelManager.getLevelData();

    this.gameState.lives = this.levelData.lives;

    // Create gameplay objects.
    this.createPlayArea();

    this.createPaddle();

    this.ballManager = new BallManager(this, this.levelData.ballSpeed);

    this.brickManager = new BrickManager(this, this.levelData);

    this.powerUpManager = new PowerUpManager(this);

    // Initialize professional visual effects.
    this.visualEffects = new VisualEffectsManager(this);

    // Controls, collisions and interface.
    this.createControls();

    this.createCollisions();

    this.createUI();

    this.pauseController = new PauseController(this);

    // Draw initial visual effects.
    this.visualEffects.update(0);

    // Responsive layout.
    this.scale.on("resize", this.handleResize, this);

    // Scene cleanup.
    this.events.once("shutdown", this.handleShutdown, this);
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

    // Physics boundaries.
    this.physics.world.setBounds(
      this.left,
      this.playTop,
      this.playWidth,
      this.playHeight - this.playTop,
      true,
      true,
      true,
      false,
    );

    if (!this.border || !this.border.scene) {
      this.border = this.add.graphics().setDepth(-100);
    }

    this.border.clear();

    // Outer background.
    this.border.fillStyle(0x080b16, 1);

    this.border.fillRect(0, 0, width, height);

    // Gameplay background gradient.
    this.border.fillGradientStyle(0x101827, 0x101827, 0x080f1c, 0x080f1c, 1);

    this.border.fillRect(
      this.left,
      this.playTop,
      this.playWidth,
      height - this.playTop,
    );

    // HUD background.
    this.border.fillStyle(0x1e293b, 1);

    this.border.fillRect(this.left, 0, this.playWidth, this.playTop);

    // Subtle decorative grid.
    const gridSize = 40;

    this.border.lineStyle(1, 0x38bdf8, 0.035);

    for (let x = this.left; x <= this.right; x += gridSize) {
      this.border.lineBetween(x, this.playTop, x, this.playHeight);
    }

    for (let y = this.playTop; y <= this.playHeight; y += gridSize) {
      this.border.lineBetween(this.left, y, this.right, y);
    }

    // Outer gameplay border.
    this.border.lineStyle(2, 0x38bdf8, 0.35);

    this.border.strokeRect(
      this.left,
      this.playTop,
      this.playWidth,
      this.playHeight - this.playTop,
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

  createPaddle() {
    this.paddle = new Paddle(
      this,
      this.scale.width / 2,
      this.playHeight - 55,
      this.getPaddleWidth(),
      GAME_CONSTANTS.PADDLE.HEIGHT,
    );

    this.paddle.speed = GAME_CONSTANTS.PADDLE.SPEED;
  }

  // ==========================================
  // INPUT CONTROLS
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
      (this.gameState.isReady() || this.gameState.isPlaying())
    );
  }

  handlePointerMove(pointer) {
    if (!this.canMovePaddle()) {
      return;
    }

    // Ignore HUD interactions.
    if (pointer.y < this.playTop) {
      return;
    }

    this.paddle.stop();

    this.paddle.moveTo(pointer.x);

    this.paddle.constrain(this.left, this.right);

    this.ballManager.followPaddle();
  }

  handlePointerDown(pointer) {
    if (this.isLeaving || this.isPaused) return;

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
  // GAME ACTIONS
  // ==========================================

  handleAction() {
    if (this.isLeaving) return;

    // Continue to the next level.
    if (this.gameState.isLevelComplete()) {
      const nextLevel = this.levelManager.getCurrentLevel() + 1;

      if (
        this.levelManager.hasNextLevel() &&
        ProgressManager.isUnlocked(nextLevel)
      ) {
        this.isLeaving = true;

        this.scene.restart({
          level: nextLevel,
        });
      } else {
        this.returnToLevels();
      }

      return;
    }

    // Restart the current level.
    if (this.gameState.isGameOver()) {
      this.isLeaving = true;

      this.scene.restart({
        level: this.levelManager.getCurrentLevel(),
      });

      return;
    }

    // Launch the initial ball.
    if (this.gameState.isReady()) {
      const launched = this.ballManager.launchAttachedBalls();

      if (launched) {
        this.gameState.setState(STATES.PLAYING);

        this.instructionText.setVisible(false);
      }

      return;
    }

    // Release magnetic paddle balls.
    if (this.gameState.isPlaying()) {
      this.ballManager.launchAttachedBalls();

      this.instructionText.setVisible(false);
    }
  }

  // ==========================================
  // COLLISION OBJECT RESOLUTION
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
    // Ball and paddle.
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
          ball.isLaunched &&
          ball.body.velocity.y > 0,
        );
      },

      this,
    );

    // Normal balls bounce off every brick.
    // Fireballs bounce off unbreakable bricks.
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
          ball.isLaunched &&
          (!ball.isFireball || !other.isBreakable()),
        );
      },

      this,
    );

    // Fireballs penetrate breakable bricks.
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

    // Magnetic paddle catches the ball.
    if (this.ballManager.magneticEnabled) {
      this.ballManager.catchBall(ball);

      return;
    }

    // Determine bounce angle from hit position.
    const hitPosition = Phaser.Math.Clamp(
      (ball.x - paddle.x) / (paddle.width / 2),

      -1,

      1,
    );

    const angle = -90 + hitPosition * 60;

    const radians = Phaser.Math.DegToRad(angle);

    const speed = this.ballManager.getEffectiveSpeed();

    ball.body.setVelocity(
      Math.cos(radians) * speed,

      Math.sin(radians) * speed,
    );

    ball.normalizeVelocity();
  }

  // ==========================================
  // BRICK COLLISIONS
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
  // BRICK DESTRUCTION AND SCORING
  // ==========================================

  processBrickDestruction(result) {
    if (!this.gameState.isPlaying() || !result) {
      return;
    }

    if (result.destroyedCount > 0) {
      const multiplier = this.powerUpManager.getScoreMultiplier();

      // Update the actual score.
      this.gameState.addScore(result.points * multiplier);

      // Increase ball speed.
      for (let i = 0; i < result.destroyedCount; i++) {
        const shouldIncreaseSpeed = this.gameState.registerBrickDestroyed();

        if (shouldIncreaseSpeed) {
          this.ballManager.increaseSpeed();
        }
      }

      // Generate particles and floating scores.
      for (const brick of result.destroyedBricks) {
        this.visualEffects?.onBrickDestroyed(brick, multiplier);
      }

      // Spawn power-ups only if gameplay continues.
      if (!this.brickManager.isLevelComplete()) {
        for (const brick of result.destroyedBricks) {
          this.powerUpManager.trySpawn(
            brick.x,

            brick.y,

            brick.guaranteedDrop,
          );
        }
      }
    }

    this.updateHUD();

    // Check whether all breakable bricks are gone.
    if (this.brickManager.isLevelComplete()) {
      this.completeLevel();
    }
  }

  // ==========================================
  // USER INTERFACE
  // ==========================================

  createUI() {
    const centerX = this.scale.width / 2;

    // Professional gameplay HUD.
    this.hud = new GameplayHUD(this);

    // Launch and life-loss instructions.
    this.instructionText = this.add
      .text(
        centerX,

        this.playHeight * 0.7,

        "Press SPACE or Tap to Launch",

        {
          fontFamily: "Arial",

          fontSize: "16px",

          color: "#94a3b8",

          align: "center",

          wordWrap: {
            width: this.playWidth - 30,
          },
        },
      )
      .setOrigin(0.5)
      .setDepth(10);

    // Result screen background.
    this.resultBackground = this.add
      .rectangle(
        centerX,

        this.playHeight / 2,

        this.playWidth,

        this.playHeight,

        0x080b12,

        0.88,
      )
      .setDepth(20)
      .setVisible(false);

    // Result screen text.
    this.resultText = this.add
      .text(
        centerX,

        this.playHeight / 2,

        "",

        {
          fontFamily: "Arial",

          fontSize: "22px",

          fontStyle: "bold",

          color: "#ffffff",

          align: "center",

          wordWrap: {
            width: this.playWidth - 40,
          },
        },
      )
      .setOrigin(0.5)
      .setDepth(21)
      .setVisible(false);

    // Active power-up countdown indicators.
    this.powerUpIndicator = new PowerUpIndicator(this);

    this.updateHUD();
  }

  updateHUD() {
    if (!this.hud?.scene) {
      return;
    }

    this.hud.refresh();
  }

  // ==========================================
  // NAVIGATION
  // ==========================================

  returnToLevels() {
    if (this.isLeaving) return;

    this.isLeaving = true;

    this.paddle.stop();

    this.scene.start(
      "LevelSelectScene",

      {
        level: this.levelManager.getCurrentLevel(),
      },
    );
  }

  // ==========================================
  // LIFE MANAGEMENT
  // ==========================================

  loseLife() {
    if (!this.gameState.isPlaying()) {
      return;
    }

    this.gameState.loseLife();

    // Remove all balls.
    this.ballManager.clearBalls();

    // Remove previous ball trails.
    this.visualEffects?.clearTrails();

    this.paddle.stop();

    // Remove all active power-ups.
    this.powerUpManager.clearAll();

    this.updateHUD();

    // Red flash effect.
    this.cameras.main.flash(180, 150, 20, 20);

    // No remaining lives.
    if (this.gameState.isGameOver()) {
      this.gameOver();

      return;
    }

    // Display life-loss notification.
    this.instructionText.setText(
      `LIFE LOST!\n${this.gameState.lives} lives remaining`,
    );

    this.instructionText.setColor("#fb7185");

    this.instructionText.setVisible(true);

    // Prepare another ball.
    this.time.delayedCall(
      900,

      () => {
        if (!this.isLeaving && this.gameState.state === STATES.LIFE_LOST) {
          this.resetRound();
        }
      },
    );
  }

  resetRound() {
    // Clear trails before repositioning balls.
    this.visualEffects?.clearTrails();

    this.paddle.body.reset(
      this.scale.width / 2,

      this.playHeight - 55,
    );

    this.ballManager.resetRound();

    this.gameState.setState(STATES.READY);

    this.instructionText.setText("Press SPACE or Tap to Launch");

    this.instructionText.setColor("#94a3b8");

    this.instructionText.setVisible(true);
  }

  // ==========================================
  // RESULT SCREEN
  // ==========================================

  showResult(title, color, actionText) {
    // Disable balls immediately.
    for (const ball of this.ballManager.getBalls()) {
      ball.stop();

      ball.body.enable = false;

      ball.setVisible(false);
    }

    // Clear ball trails immediately.
    this.visualEffects?.clearTrails();

    // Destroy balls outside the current
    // physics collision pass.
    this.time.delayedCall(
      0,

      () => {
        this.ballManager.clearBalls();
      },
    );

    this.paddle.stop();

    this.powerUpManager.clearAll();

    this.instructionText.setVisible(false);

    this.resultBackground.setVisible(true);

    this.resultText.setText(
      `${title}\n\n` +
        `Level: ${this.levelManager.getCurrentLevel()}\n` +
        `Score: ${this.gameState.score}\n` +
        `Bricks destroyed: ${this.gameState.destroyedBricks}\n\n` +
        actionText,
    );

    this.resultText.setColor(color);

    this.resultText.setVisible(true);

    this.updateHUD();
  }

  // ==========================================
  // GAME OVER
  // ==========================================

  gameOver() {
    this.gameState.setState(STATES.GAME_OVER);

    this.showResult(
      "GAME OVER",

      "#fb7185",

      "Tap or press SPACE to retry",
    );
  }

  // ==========================================
  // LEVEL COMPLETION
  // ==========================================

  completeLevel() {
    if (this.gameState.isLevelComplete()) {
      return;
    }

    this.gameState.setState(STATES.LEVEL_COMPLETE);

    const level = this.levelManager.getCurrentLevel();

    // Save progress.
    const result = ProgressManager.completeLevel(
      level,

      this.gameState.score,

      this.gameState.lives,
    );

    const stars = Math.max(
      1,

      Math.min(3, this.gameState.lives),
    );

    const starText = "★".repeat(stars) + "☆".repeat(3 - stars);

    const saveMessage = result?.saved ? "" : "\nProgress could not be saved";

    const title = this.levelManager.isFinalLevel()
      ? "ALL LEVELS COMPLETED!"
      : "LEVEL COMPLETE!";

    const action = this.levelManager.isFinalLevel()
      ? "Tap or press SPACE for levels"
      : "Tap or press SPACE for next level";

    this.showResult(
      `${title}\n${starText}${saveMessage}`,

      "#22c55e",

      action,
    );
  }

  // ==========================================
  // RESPONSIVE RESIZE
  // ==========================================

  handleResize() {
    if (this.isLeaving || !this.paddle?.body || !this.hud?.scene) {
      return;
    }

    // Remove effects from previous coordinates.
    this.visualEffects?.clear();

    this.createPlayArea();

    const paddleWidth = this.getPaddleWidth();

    const paddleHeight = GAME_CONSTANTS.PADDLE.HEIGHT;

    this.paddle.setSize(
      paddleWidth,

      paddleHeight,
    );

    this.paddle.body.setSize(
      paddleWidth,

      paddleHeight,

      true,
    );

    this.paddle.body.reset(
      this.scale.width / 2,

      this.playHeight - 55,
    );

    // Resize all remaining bricks.
    this.brickManager.resize();

    // Preserve existing resize behaviour.
    if (this.gameState.isPlaying() || this.gameState.isReady()) {
      this.resetRound();
    }

    const centerX = this.scale.width / 2;

    // Resize gameplay HUD.
    this.hud.layout();

    // Resize instruction text.
    this.instructionText.setPosition(
      centerX,

      this.playHeight * 0.7,
    );

    this.instructionText.setWordWrapWidth(this.playWidth - 30);

    // Resize result screen.
    this.resultBackground.setPosition(
      centerX,

      this.playHeight / 2,
    );

    this.resultBackground.setSize(
      this.playWidth,

      this.playHeight,
    );

    this.resultText.setPosition(
      centerX,

      this.playHeight / 2,
    );

    this.resultText.setWordWrapWidth(this.playWidth - 40);

    // Remove falling power-ups.
    this.powerUpManager.clearDrops();

    // Restore expanded paddle width.
    if (this.powerUpManager.activeEffects.has("EXPAND_PADDLE")) {
      this.powerUpManager.resizePaddle(
        GAME_CONSTANTS.POWER_UPS.TYPES.EXPAND_PADDLE.multiplier,
      );
    }

    // Resize power-up indicators.
    this.powerUpIndicator.refresh(this.powerUpManager.activeEffects);

    // Reposition attached balls.
    this.ballManager.followPaddle();

    // Redraw visual effects at new positions.
    this.visualEffects?.update(0);

    this.updateHUD();
  }

  // ==========================================
  // SCENE CLEANUP
  // ==========================================

  handleShutdown() {
    this.isLeaving = true;

    this.scale.off(
      "resize",

      this.handleResize,

      this,
    );

    this.input.off(
      "pointermove",

      this.handlePointerMove,

      this,
    );

    this.input.off(
      "pointerdown",

      this.handlePointerDown,

      this,
    );

    // Destroy visual effect resources.
    if (this.visualEffects) {
      this.visualEffects.destroy();

      this.visualEffects = null;
    }
  }

  // ==========================================
  // MAIN GAME LOOP
  // ==========================================

  update(time, delta) {
    if (this.isLeaving || this.isPaused) {
      return;
    }

    // P keyboard shortcut.
    if (this.pauseController?.update()) {
      return;
    }

    // ESC pauses gameplay.
    if (Phaser.Input.Keyboard.JustDown(this.keys.escape)) {
      if (this.gameState.isGameOver() || this.gameState.isLevelComplete()) {
        this.returnToLevels();
      } else {
        this.pauseController.pause();
      }

      return;
    }

    // Launch or continue.
    if (Phaser.Input.Keyboard.JustDown(this.keys.space)) {
      const wasFinished =
        this.gameState.isGameOver() || this.gameState.isLevelComplete();

      this.handleAction();

      if (wasFinished || this.isLeaving) {
        return;
      }
    }

    // Continue visual effects during
    // life-loss and result screens.
    if (!this.canMovePaddle()) {
      this.visualEffects?.update(delta);

      return;
    }

    // Keyboard movement.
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
