import Phaser from "phaser";
import GameScene from "./GameScene.js";
import InfiniteBrickManager from "../systems/InfiniteBrickManager.js";
import GameModeProgressManager from "../systems/GameModeProgressManager.js";
import AudioManager from "../systems/AudioManager.js";
import SoundEffects from "../audio/SoundEffects.js";
import { GAME_MODES, GAME_MODE_CONFIG } from "../config/gameModes.js";
import { GAME_CONSTANTS } from "../config/gameConstants.js";
import { TRANSITION_CONFIG } from "../config/transitionConfig.js";

const STATES = GAME_CONSTANTS.GAME_STATE;

// Shared gameplay for Endless, Time Attack and Survival. Classic and
// Daily Challenge keep their existing level-based logic unchanged.
export default class InfiniteGameScene extends GameScene {
  constructor(key = "InfiniteGameScene") {
    super(key);
  }

  init(data = {}) {
    super.init({ level: 1 });
    this.runStarted = false;
    this.runRecorded = false;
    this.savedRun = null;
    this.runElapsedMs = 0;
  }

  getStartingSpeed() {
    return this.mode === GAME_MODES.SURVIVAL ? 430 : 380;
  }

  createCollisions() {
    // GameScene creates a Classic BrickManager. Replace it before any
    // colliders are registered, then reuse its battle-tested hit logic.
    const old = this.brickManager;
    old.group.clear(true, true);
    old.group.destroy();
    this.brickManager = new InfiniteBrickManager(this);
    this.levelData = {
      ...this.levelData,
      id: 1,
      name: "Infinite Bricks",
      breakableBricks: this.brickManager.totalBricks,
      lives: GAME_MODE_CONFIG[this.mode]?.startingLives ?? 3,
    };
    this.gameState.lives = this.levelData.lives;
    this.ballManager.baseSpeed = this.getStartingSpeed();
    for (const ball of this.ballManager.getBalls())
      ball.speed = this.ballManager.baseSpeed;
    super.createCollisions();
  }

  createUI() {
    super.createUI();
    this.hud.backButton.setText("‹ MODES");
    this.hud.backButton.label.setFontSize(9);
    this.hud.progressBar.setVisible(false);
    this.hud.progressText.setVisible(false);
    this.updateHUD();
  }

  updateHUD() {
    super.updateHUD();
    if (!this.hud) return;
    this.hud.levelLabel.setText("MODE");
    this.hud.levelValue.setText("∞");
    this.hud.bricksLabel.setText("BRICKS");
    this.hud.progressBar.setVisible(false);
    this.hud.progressText.setVisible(false);
  }

  showLevelIntroduction() {
    // No wave or level intros in infinite modes.
    this.levelIntroActive = false;
    this.physics.resume();
    this.gameState.setState(STATES.READY);
    this.instructionText
      .setText("Press SPACE or Tap to Launch")
      .setVisible(true);
    this.hud.backButton.setEnabled(true);
    this.hud.pauseButton.setEnabled(true);
  }

  handleAction() {
    super.handleAction();
    if (this.gameState?.isPlaying()) this.runStarted = true;
  }

  processBrickDestruction(result) {
    super.processBrickDestruction(result);
    if (result?.destroyedCount) this.brickManager.maybeRefill();
  }

  completeLevel() {
    // The field always refills; there is no level-complete screen.
  }

  handleBrickOverflow() {
    if (this.isLeaving || !this.gameState.isPlaying()) return;
    this.brickManager.resetField();
    // A stack reaching the danger zone costs one life and starts a new
    // five-row field. Score and overall run are retained.
    this.loseLife();
  }

  saveRun() {
    if (this.runRecorded || !this.gameState) return this.savedRun;
    if (!this.runStarted) return null;
    this.runRecorded = true;
    this.savedRun = GameModeProgressManager.recordRun(this.mode, {
      score: this.gameState.score,
      wave: this.brickManager.batchCount,
      bricksDestroyed: this.gameState.destroyedBricks,
      playTime: Math.floor(this.runElapsedMs / 1000),
    });
    return this.savedRun;
  }

  gameOver() {
    if (this.gameState.isGameOver() && this.runRecorded) return;
    this.gameState.setState(STATES.GAME_OVER);
    this.physics.pause();
    this.paddle.stop();
    AudioManager.getInstance().stopChannel("sound");
    SoundEffects.gameOver();
    const result = this.saveRun();
    this.showResult({
      won: false,
      saved: result?.saved !== false,
      bestScore: result?.highScore ?? this.gameState.score,
      newRecord: result?.newRecord ?? false,
    });
    const panel = this.resultPanel;
    panel.title.setText(
      this.mode === GAME_MODES.SURVIVAL ? "SURVIVAL OVER" : "ENDLESS RUN OVER",
    );
    panel.subtitle.setText("INFINITE BRICKS");
    panel.recordText.setVisible(false);
    panel.bricksLabel.setText("BRICKS BROKEN");
    panel.bricksValue.setText(String(this.gameState.destroyedBricks));
    panel.progressLabel.setText("BRICK REFILLS");
    panel.progressBar.setProgress(1, false);
    panel.progressValue.setText(
      String(Math.max(0, this.brickManager.batchCount - 1)),
    );
    panel.primaryButton.setText("PLAY AGAIN");
    panel.levelsButton.setText("GAME MODES");
    panel.footer.setText(`${Math.floor(this.runElapsedMs / 1000)}s played`);
    panel.layout();
  }

  returnToLevels() {
    if (this.isLeaving || this.transitions?.isBusy()) return;
    this.saveRun();
    this.isLeaving = true;
    this.paddle.stop();
    this.physics.pause();
    const started = this.transitions.start(
      "GameModeSelectScene",
      {},
      {
        duration: TRANSITION_CONFIG.DURATIONS.GAME_TO_LEVELS,
      },
    );
    if (!started) this.scene.start("GameModeSelectScene");
  }

  returnToMainMenu() {
    this.saveRun();
    super.returnToMainMenu();
  }

  handleResize() {
    if (this.isLeaving || !this.paddle?.body || !this.hud?.scene) return;
    const before = {
      left: this.left,
      width: this.playWidth,
      top: this.playTop,
      height: this.playHeight,
    };
    const positions = this.ballManager.getBalls().map((ball) => ({
      ball,
      x: ball.x,
      y: ball.y,
      vx: ball.body?.velocity.x ?? 0,
      vy: ball.body?.velocity.y ?? 0,
    }));
    this.visualEffects?.clear();
    this.createPlayArea();
    const paddleWidth = this.getPaddleWidth();
    this.paddle.setSize(paddleWidth, GAME_CONSTANTS.PADDLE.HEIGHT);
    this.paddle.body.setSize(paddleWidth, GAME_CONSTANTS.PADDLE.HEIGHT, true);
    this.paddle.body.reset(this.scale.width / 2, this.getPaddleY());
    this.brickManager.resize();
    for (const entry of positions) {
      const { ball } = entry;
      if (!ball?.active || !ball.body) continue;
      if (!ball.isLaunched) {
        ball.followPaddle(this.paddle);
      } else {
        const xFactor = (entry.x - before.left) / Math.max(1, before.width);
        const yFactor =
          (entry.y - before.top) / Math.max(1, before.height - before.top);
        const x = Phaser.Math.Clamp(
          this.left + xFactor * this.playWidth,
          this.left + ball.ballRadius,
          this.right - ball.ballRadius,
        );
        const y = Phaser.Math.Clamp(
          this.playTop + yFactor * (this.playHeight - this.playTop),
          this.playTop + ball.ballRadius,
          this.playHeight - ball.ballRadius,
        );
        ball.body.reset(x, y);
        ball.body.setVelocity(entry.vx, entry.vy);
      }
    }
    this.hud.layout();
    this.instructionText.setPosition(
      this.scale.width / 2,
      this.playHeight * 0.7,
    );
    this.instructionText.setWordWrapWidth(Math.max(100, this.playWidth - 30));
    this.resultPanel?.layout();
    this.powerUpManager.clearDrops();
    if (this.powerUpManager.activeEffects.has("EXPAND_PADDLE")) {
      this.powerUpManager.resizePaddle(
        GAME_CONSTANTS.POWER_UPS.TYPES.EXPAND_PADDLE.multiplier,
      );
    }
    this.powerUpIndicator.refresh(this.powerUpManager.activeEffects);
    this.visualEffects?.update(0);
    this.updateHUD();
    if (this.gameState.isFinished()) {
      this.hud.backButton.setEnabled(false);
      this.hud.pauseButton.setEnabled(false);
    }
  }

  update(time, delta) {
    const count =
      this.runStarted &&
      !this.isLeaving &&
      !this.isPaused &&
      !this.transitions?.isBusy() &&
      this.gameState?.isPlaying();
    super.update(time, delta);
    if (count) this.runElapsedMs += Math.max(0, delta);
  }

  handleShutdown() {
    this.saveRun();
    super.handleShutdown();
  }
}
