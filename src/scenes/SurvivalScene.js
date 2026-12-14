import EndlessScene from "./EndlessScene.js";

import AudioManager from "../systems/AudioManager.js";
import GameModeProgressManager from "../systems/GameModeProgressManager.js";

import SoundEffects from "../audio/SoundEffects.js";

import { GAME_MODES } from "../config/gameModes.js";
import { GAME_CONSTANTS } from "../config/gameConstants.js";

const STATES = GAME_CONSTANTS.GAME_STATE;

export default class SurvivalScene extends EndlessScene {
  constructor() {
    super("SurvivalScene");
  }

  // ==========================================
  // INITIALIZATION
  // ==========================================

  init() {
    super.init();

    this.mode = GAME_MODES.SURVIVAL;

    this.survivalStarted = false;

    this.survivalFinished = false;

    this.survivalTimeMs = 0;

    this.lastDisplayedSecond = null;

    this.survivalTimerText = null;
  }

  // ==========================================
  // CREATE
  // ==========================================

  create() {
    super.create();

    this.gameState.lives = 1;

    this.levelData.lives = 1;

    this.levelIntro.livesValue.setText("1");

    this.createSurvivalTimer();

    this.updateHUD();
  }

  // ==========================================
  // SURVIVAL TIMER
  // ==========================================

  createSurvivalTimer() {
    this.survivalTimerText = this.add
      .text(0, 0, "SURVIVED 00:00", {
        fontFamily: "Arial",

        fontSize: "13px",

        fontStyle: "bold",

        color: "#fb7185",

        backgroundColor: "#020617",

        padding: {
          x: 8,
          y: 5,
        },
      })
      .setOrigin(0.5)
      .setDepth(20);

    this.layoutSurvivalTimer();

    this.refreshSurvivalTimer(true);
  }

  layoutSurvivalTimer() {
    if (!this.survivalTimerText) {
      return;
    }

    this.survivalTimerText.setPosition(this.scale.width / 2, this.playTop + 17);
  }

  formatSurvivalTime(milliseconds) {
    const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));

    const hours = Math.floor(totalSeconds / 3600);

    const minutes = Math.floor((totalSeconds % 3600) / 60);

    const seconds = totalSeconds % 60;

    const formatted =
      String(minutes).padStart(2, "0") + ":" + String(seconds).padStart(2, "0");

    if (hours > 0) {
      return String(hours).padStart(2, "0") + ":" + formatted;
    }

    return formatted;
  }

  refreshSurvivalTimer(force = false) {
    if (!this.survivalTimerText) {
      return;
    }

    const seconds = Math.floor(this.survivalTimeMs / 1000);

    if (!force && seconds === this.lastDisplayedSecond) {
      return;
    }

    this.lastDisplayedSecond = seconds;

    this.survivalTimerText.setText(
      `SURVIVED ${this.formatSurvivalTime(this.survivalTimeMs)}`,
    );
  }

  // ==========================================
  // FIRST BALL LAUNCH
  // ==========================================

  handleAction() {
    if (this.waveTransitioning) {
      return;
    }

    super.handleAction();

    if (!this.survivalStarted && this.gameState?.isPlaying()) {
      this.survivalStarted = true;
    }
  }

  // ==========================================
  // DIFFICULTY
  // ==========================================

  getGeneratorLevel(wave) {
    const validWave = Math.max(1, Math.floor(wave));

    // Survival unlocks difficult layouts
    // faster than Endless mode.

    return 1 + (validWave - 1) * 8;
  }

  generateWave(wave) {
    const data = super.generateWave(wave);

    const startingSpeed = Math.min(430 + (wave - 1) * 12, 780);

    return {
      ...data,

      id: wave,

      name: `Wave ${wave}`,

      lives: 1,

      ballSpeed: startingSpeed,
    };
  }

  // ==========================================
  // WAVE MANAGEMENT
  // ==========================================

  startWave(wave) {
    if (this.survivalFinished || this.isLeaving) {
      return;
    }

    this.gameState.lives = 1;

    super.startWave(wave);

    this.gameState.lives = 1;

    this.levelData.lives = 1;

    this.levelIntro.livesValue.setText("1");

    this.levelIntro.startButton.setText("START WAVE");

    this.updateHUD();
  }

  // ==========================================
  // HUD
  // ==========================================

  updateHUD() {
    if (
      this.gameState &&
      !this.gameState.isGameOver() &&
      !this.survivalFinished
    ) {
      this.gameState.lives = 1;
    }

    super.updateHUD();

    this.refreshSurvivalTimer();
  }

  // ==========================================
  // LIFE MANAGEMENT
  // ==========================================

  loseLife() {
    if (this.survivalFinished || !this.gameState.isPlaying()) {
      return;
    }

    // Survival always ends on the first
    // complete loss of all active balls.

    this.gameState.lives = 1;

    super.loseLife();
  }

  // ==========================================
  // SAVE RUN
  // ==========================================

  saveRun() {
    if (this.runRecorded || !this.gameState) {
      return this.savedRun;
    }

    if (!this.survivalStarted) {
      return null;
    }

    this.runRecorded = true;

    this.savedRun = GameModeProgressManager.recordRun(GAME_MODES.SURVIVAL, {
      score: this.gameState.score,

      wave: this.wave,

      bricksDestroyed: this.gameState.destroyedBricks,

      playTime: Math.floor(this.survivalTimeMs / 1000),
    });

    return this.savedRun;
  }

  // ==========================================
  // GAME OVER
  // ==========================================

  gameOver() {
    if (this.survivalFinished || this.isLeaving) {
      return;
    }

    this.survivalFinished = true;

    this.gameState.lives = 0;

    this.gameState.setState(STATES.GAME_OVER);

    this.physics.pause();

    this.paddle.stop();

    this.survivalTimerText?.setVisible(false);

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

    panel.title.setText("SURVIVAL OVER");

    panel.subtitle.setText(`SURVIVAL • WAVE ${this.wave}`);

    panel.bricksLabel.setText("TOTAL BRICKS");

    panel.bricksValue.setText(String(this.gameState.destroyedBricks));

    const totalBricks = this.levelData.breakableBricks;

    const remainingBricks = this.brickManager.remainingBricks;

    const progress =
      totalBricks > 0
        ? Math.max(
            0,
            Math.min(1, (totalBricks - remainingBricks) / totalBricks),
          )
        : 0;

    panel.progressLabel.setText("CURRENT WAVE");

    panel.progressBar.setProgress(progress, false);

    panel.progressValue.setText(`${Math.round(progress * 100)}%`);

    panel.primaryButton.setText("PLAY AGAIN");

    panel.levelsButton.setText("GAME MODES");

    panel.footer.setText(
      result?.saved
        ? `Survived ${this.formatSurvivalTime(this.survivalTimeMs)}`
        : "Progress could not be saved",
    );

    panel.layout();
  }

  // ==========================================
  // RESIZE
  // ==========================================

  handleResize() {
    super.handleResize();

    this.layoutSurvivalTimer();
  }

  // ==========================================
  // GAME LOOP
  // ==========================================

  update(time, delta) {
    const shouldCountTime =
      this.survivalStarted &&
      !this.survivalFinished &&
      !this.isLeaving &&
      !this.isPaused &&
      !this.levelIntroActive &&
      !this.transitions?.isBusy() &&
      this.gameState?.isPlaying();

    if (shouldCountTime) {
      this.survivalTimeMs += Math.max(0, delta);

      this.refreshSurvivalTimer();
    }

    super.update(time, delta);
  }
}
