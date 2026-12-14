import EndlessScene from "./EndlessScene.js";

import AudioManager from "../systems/AudioManager.js";
import GameModeProgressManager from "../systems/GameModeProgressManager.js";

import SoundEffects from "../audio/SoundEffects.js";

import { GAME_MODES } from "../config/gameModes.js";
import { GAME_CONSTANTS } from "../config/gameConstants.js";

const STATES = GAME_CONSTANTS.GAME_STATE;

const TIME_LIMIT_MS = 120000;

export default class TimeAttackScene extends EndlessScene {
  constructor() {
    super("TimeAttackScene");
  }

  // ==========================================
  // INITIALIZATION
  // ==========================================

  init() {
    super.init();

    this.mode = GAME_MODES.TIME_ATTACK;

    this.remainingTimeMs = TIME_LIMIT_MS;

    this.timerStarted = false;
    this.timerFinished = false;

    this.lastDisplayedSecond = null;

    this.timerText = null;
    this.timerBackground = null;
  }

  // ==========================================
  // CREATE
  // ==========================================

  create() {
    super.create();

    this.gameState.lives = 3;

    this.levelData.lives = "∞";

    this.levelIntro.livesValue.setText("∞");

    this.createCountdown();

    this.updateHUD();
  }

  // ==========================================
  // COUNTDOWN UI
  // ==========================================

  createCountdown() {
    this.timerBackground = this.add.graphics().setDepth(19);

    this.timerText = this.add
      .text(0, 0, "02:00", {
        fontFamily: "Arial",
        fontSize: "18px",
        fontStyle: "bold",
        color: "#fbbf24",
        align: "center",
      })
      .setOrigin(0.5)
      .setDepth(20);

    this.layoutCountdown();

    this.refreshCountdown(true);
  }

  layoutCountdown() {
    if (!this.timerText || !this.timerBackground) {
      return;
    }

    const centerX = this.scale.width / 2;

    const y = this.playTop + 17;

    const width = 88;
    const height = 26;

    this.timerBackground.clear();

    this.timerBackground.fillStyle(0x020617, 0.9);

    this.timerBackground.fillRoundedRect(
      centerX - width / 2,
      y - height / 2,
      width,
      height,
      8,
    );

    this.timerBackground.lineStyle(1, 0xfbbf24, 0.7);

    this.timerBackground.strokeRoundedRect(
      centerX - width / 2,
      y - height / 2,
      width,
      height,
      8,
    );

    this.timerText.setPosition(centerX, y);
  }

  // ==========================================
  // TIMER FORMATTING
  // ==========================================

  formatTime(milliseconds) {
    const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000));

    const minutes = Math.floor(totalSeconds / 60);

    const seconds = totalSeconds % 60;

    return (
      String(minutes).padStart(2, "0") + ":" + String(seconds).padStart(2, "0")
    );
  }

  refreshCountdown(force = false) {
    if (!this.timerText) {
      return;
    }

    const seconds = Math.ceil(this.remainingTimeMs / 1000);

    if (!force && seconds === this.lastDisplayedSecond) {
      return;
    }

    this.lastDisplayedSecond = seconds;

    this.timerText.setText(this.formatTime(this.remainingTimeMs));

    if (seconds <= 10) {
      this.timerText.setColor("#fb7185");
    } else if (seconds <= 30) {
      this.timerText.setColor("#fb923c");
    } else {
      this.timerText.setColor("#fbbf24");
    }
  }

  // ==========================================
  // GAMEPLAY HUD
  // ==========================================

  updateHUD() {
    super.updateHUD();

    this.refreshCountdown();
  }

  // ==========================================
  // FIRST BALL LAUNCH
  // ==========================================

  handleAction() {
    if (this.waveTransitioning) {
      return;
    }

    super.handleAction();

    if (!this.timerStarted && this.gameState?.isPlaying()) {
      this.timerStarted = true;
    }
  }

  // ==========================================
  // COUNTDOWN MANAGEMENT
  // ==========================================

  shouldCountdown() {
    return (
      this.timerStarted &&
      !this.timerFinished &&
      !this.isLeaving &&
      !this.isPaused &&
      !this.transitions?.isBusy() &&
      !this.gameState?.isGameOver()
    );
  }

  updateCountdown(delta) {
    if (!this.shouldCountdown()) {
      return;
    }

    this.remainingTimeMs = Math.max(
      0,
      this.remainingTimeMs - Math.max(0, delta),
    );

    this.refreshCountdown();

    if (this.remainingTimeMs <= 0) {
      this.finishTimeAttack();
    }
  }

  // ==========================================
  // UNLIMITED LIVES
  // ==========================================

  loseLife() {
    if (this.timerFinished || !this.gameState.isPlaying()) {
      return;
    }

    this.gameState.setState(STATES.LIFE_LOST);

    this.ballManager.clearBalls();

    this.visualEffects?.clearTrails();

    this.paddle.stop();

    this.powerUpManager.clearAll();

    SoundEffects.lifeLost();

    this.instructionText
      .setText("BALL LOST!")
      .setColor("#fb7185")
      .setVisible(true);

    this.time.delayedCall(500, () => {
      if (
        !this.isLeaving &&
        !this.timerFinished &&
        this.gameState.state === STATES.LIFE_LOST
      ) {
        this.resetRound();
      }
    });
  }

  // ==========================================
  // WAVE GENERATION
  // ==========================================

  generateWave(wave) {
    const data = super.generateWave(wave);

    return {
      ...data,

      lives: "∞",
    };
  }

  startWave(wave) {
    if (this.timerFinished || this.isLeaving) {
      return;
    }

    super.startWave(wave);

    this.levelIntro.levelTitle.setText(`WAVE ${wave}`);

    this.levelIntro.livesValue.setText("∞");

    this.levelIntro.startButton.setText("START WAVE");
  }

  // ==========================================
  // SAVE STATISTICS
  // ==========================================

  saveRun() {
    if (this.runRecorded || !this.gameState) {
      return this.savedRun;
    }

    // Do not record runs that never started.
    if (!this.timerStarted) {
      return null;
    }

    this.runRecorded = true;

    this.savedRun = GameModeProgressManager.recordRun(GAME_MODES.TIME_ATTACK, {
      score: this.gameState.score,

      wave: this.wave,

      bricksDestroyed: this.gameState.destroyedBricks,

      playTime: Math.floor((TIME_LIMIT_MS - this.remainingTimeMs) / 1000),
    });

    return this.savedRun;
  }

  // ==========================================
  // TIME UP
  // ==========================================

  finishTimeAttack() {
    if (this.timerFinished || this.isLeaving) {
      return;
    }

    this.timerFinished = true;

    this.remainingTimeMs = 0;

    this.refreshCountdown(true);

    this.gameState.setState(STATES.GAME_OVER);

    this.physics.pause();

    this.paddle.stop();

    this.levelIntroActive = false;

    this.levelIntro?.setVisible(false);

    this.timerText?.setVisible(false);

    this.timerBackground?.setVisible(false);

    AudioManager.getInstance().stopChannel("sound");

    SoundEffects.gameOver();

    const result = this.saveRun();

    this.showResult({
      won: false,

      saved: result?.saved === true,

      bestScore: result?.highScore ?? this.gameState.score,

      newRecord: result?.newRecord ?? false,
    });

    const panel = this.resultPanel;

    panel.title.setText("TIME'S UP!");

    panel.subtitle.setText(`TIME ATTACK • WAVE ${this.wave}`);

    panel.recordText.setVisible(Boolean(result?.newRecord));

    panel.bricksLabel.setText("TOTAL BRICKS");

    panel.bricksValue.setText(String(this.gameState.destroyedBricks));

    panel.progressLabel.setText("TIME COMPLETED");

    panel.progressBar.setProgress(1, false);

    panel.progressValue.setText("120 / 120 SEC");

    panel.primaryButton.setText("PLAY AGAIN");

    panel.levelsButton.setText("GAME MODES");

    panel.footer.setText(
      result?.saved ? "Challenge completed!" : "Progress could not be saved",
    );

    panel.layout();
  }

  gameOver() {
    this.finishTimeAttack();
  }

  // ==========================================
  // RESPONSIVE LAYOUT
  // ==========================================

  handleResize() {
    super.handleResize();

    this.layoutCountdown();
  }

  // ==========================================
  // GAME LOOP
  // ==========================================

  update(time, delta) {
    if (!this.timerFinished) {
      this.updateCountdown(delta);
    }

    super.update(time, delta);
  }
}
