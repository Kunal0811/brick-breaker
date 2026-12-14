import Phaser from "phaser";

import GameScene from "./GameScene.js";

import AudioManager from "../systems/AudioManager.js";
import GameModeManager from "../systems/GameModeManager.js";
import GameModeProgressManager from "../systems/GameModeProgressManager.js";

import LevelGenerator from "../levels/LevelGenerator.js";

import SoundEffects from "../audio/SoundEffects.js";

import { GAME_MODES } from "../config/gameModes.js";
import { GAME_CONSTANTS } from "../config/gameConstants.js";

const STATES = GAME_CONSTANTS.GAME_STATE;

export default class DailyChallengeScene extends GameScene {
  constructor() {
    super("DailyChallengeScene");
  }

  // ==========================================
  // INITIALIZATION
  // ==========================================

  init(data = {}) {
    super.init({
      level: 1,
    });

    this.mode = GAME_MODES.DAILY_CHALLENGE;

    this.dailyChallengeId =
      data.dailyChallengeId ?? GameModeManager.getDailyChallengeId();

    const challengeDate = new Date(`${this.dailyChallengeId}T00:00:00Z`);

    this.dailySeed = GameModeManager.getDailySeed(challengeDate);

    this.challengeLevel = this.getChallengeLevel(this.dailySeed);

    this.challengeStarted = false;

    this.challengeFinished = false;

    this.challengeCompleted = false;

    this.runRecorded = false;

    this.savedRun = null;

    this.challengeElapsedMs = 0;

    this.challengeDateText = null;
  }

  // ==========================================
  // DAILY CHALLENGE GENERATION
  // ==========================================

  getChallengeLevel(seed) {
    const minimumLevel = 41;

    const maximumLevel = GAME_CONSTANTS.LEVELS.TOTAL_LEVELS;

    const range = maximumLevel - minimumLevel + 1;

    return minimumLevel + (seed % range);
  }

  generateChallenge() {
    const generated = LevelGenerator.generate(this.challengeLevel);

    return {
      ...generated,

      id: this.challengeLevel,

      name: "Daily Challenge",

      lives: 3,

      ballSpeed: 450 + (this.dailySeed % 100),
    };
  }

  // ==========================================
  // CREATE
  // ==========================================

  create() {
    super.create();

    this.createChallengeDate();

    this.updateHUD();
  }

  // ==========================================
  // CHALLENGE SETUP
  // ==========================================

  createPlayArea() {
    // During initial creation, replace the
    // Classic level with today's challenge.

    if (!this.challengeInitialized) {
      this.levelData = this.generateChallenge();

      this.levelManager.currentLevel = this.challengeLevel;

      this.levelManager.levelData = this.levelData;

      this.gameState.lives = this.levelData.lives;

      this.challengeInitialized = true;
    }

    super.createPlayArea();
  }

  // ==========================================
  // GAMEPLAY UI
  // ==========================================

  createUI() {
    super.createUI();

    this.hud.levelLabel.setText("DAILY");

    this.hud.backButton.setText("‹ MODES");

    this.hud.backButton.label.setFontSize(10);
  }

  createChallengeDate() {
    this.challengeDateText = this.add
      .text(0, 0, this.dailyChallengeId, {
        fontFamily: "Arial",

        fontSize: "12px",

        fontStyle: "bold",

        color: "#4ade80",

        backgroundColor: "#020617",

        padding: {
          x: 7,
          y: 4,
        },
      })
      .setOrigin(0.5)
      .setDepth(20);

    this.layoutChallengeDate();
  }

  layoutChallengeDate() {
    if (!this.challengeDateText) {
      return;
    }

    this.challengeDateText.setPosition(this.scale.width / 2, this.playTop + 12);
  }

  // ==========================================
  // CHALLENGE INTRODUCTION
  // ==========================================

  showLevelIntroduction() {
    super.showLevelIntroduction();

    this.levelIntro.levelTitle?.setText("DAILY CHALLENGE");

    this.levelIntro.startButton?.setText("START CHALLENGE");
  }

  // ==========================================
  // GAME ACTIONS
  // ==========================================

  handleAction() {
    super.handleAction();

    if (!this.challengeStarted && this.gameState?.isPlaying()) {
      this.challengeStarted = true;
    }
  }

  // ==========================================
  // TIME FORMATTING
  // ==========================================

  formatTime(milliseconds) {
    const totalSeconds = Math.floor(milliseconds / 1000);

    const minutes = Math.floor(totalSeconds / 60);

    const seconds = totalSeconds % 60;

    return (
      String(minutes).padStart(2, "0") + ":" + String(seconds).padStart(2, "0")
    );
  }

  // ==========================================
  // SAVE DAILY STATISTICS
  // ==========================================

  saveRun(completed = false) {
    if (this.runRecorded || !this.gameState) {
      return this.savedRun;
    }

    if (!this.challengeStarted) {
      return null;
    }

    this.runRecorded = true;

    this.savedRun = GameModeProgressManager.recordRun(
      GAME_MODES.DAILY_CHALLENGE,
      {
        dailyChallengeId: this.dailyChallengeId,

        score: this.gameState.score,

        wave: 1,

        bricksDestroyed: this.gameState.destroyedBricks,

        playTime: Math.floor(this.challengeElapsedMs / 1000),

        completed,
      },
    );

    return this.savedRun;
  }

  // ==========================================
  // CHALLENGE COMPLETE
  // ==========================================

  completeLevel() {
    if (this.challengeFinished || this.isLeaving) {
      return;
    }

    this.challengeFinished = true;

    this.challengeCompleted = true;

    this.completedRun = true;

    this.gameState.setState(STATES.LEVEL_COMPLETE);

    this.physics.pause();

    this.paddle.stop();

    AudioManager.getInstance().stopChannel("sound");

    SoundEffects.levelComplete();

    const previous = GameModeProgressManager.getDailyChallengeStats(
      this.dailyChallengeId,
    );

    const result = this.saveRun(true);

    const stars = Phaser.Math.Clamp(this.gameState.lives, 1, 3);

    const bestScore = Math.max(previous.highScore ?? 0, this.gameState.score);

    this.showResult({
      won: true,

      stars,

      saved: result?.saved === true,

      bestScore,

      newRecord: this.gameState.score > (previous.highScore ?? 0),
    });

    this.customizeResultPanel(true);
  }

  // ==========================================
  // GAME OVER
  // ==========================================

  gameOver() {
    if (this.challengeFinished || this.isLeaving) {
      return;
    }

    this.challengeFinished = true;

    this.challengeCompleted = false;

    this.gameState.setState(STATES.GAME_OVER);

    this.physics.pause();

    this.paddle.stop();

    AudioManager.getInstance().stopChannel("sound");

    SoundEffects.gameOver();

    const previous = GameModeProgressManager.getDailyChallengeStats(
      this.dailyChallengeId,
    );

    const result = this.saveRun(false);

    this.showResult({
      won: false,

      saved: result?.saved === true,

      bestScore: Math.max(previous.highScore ?? 0, this.gameState.score),

      newRecord: this.gameState.score > (previous.highScore ?? 0),
    });

    this.customizeResultPanel(false);
  }

  // ==========================================
  // RESULT PANEL
  // ==========================================

  customizeResultPanel(won) {
    const panel = this.resultPanel;

    this.challengeDateText?.setVisible(false);

    panel.title.setText(won ? "CHALLENGE COMPLETE!" : "CHALLENGE FAILED");

    panel.subtitle.setText(this.dailyChallengeId);

    panel.bestLabel.setText("DAILY BEST");

    panel.primaryButton.setText(won ? "PLAY AGAIN" : "TRY AGAIN");

    panel.retryButton.setText("RETRY");

    panel.levelsButton.setText("GAME MODES");

    panel.progressLabel.setText("CHALLENGE PROGRESS");

    const stats = GameModeProgressManager.getDailyChallengeStats(
      this.dailyChallengeId,
    );

    if (this.savedRun?.saved === true) {
      panel.footer.setText(
        `Attempt ${stats.attempts} • ` +
          this.formatTime(this.challengeElapsedMs),
      );
    } else {
      panel.footer.setText("Progress could not be saved");
    }

    panel.layout();
  }

  // ==========================================
  // RESTART CHALLENGE
  // ==========================================

  restartCurrentLevel() {
    if (this.isLeaving || this.transitions?.isBusy()) {
      return;
    }

    this.saveRun(this.challengeCompleted);

    this.isLeaving = true;

    this.paddle.stop();

    this.physics.pause();

    const data = {
      dailyChallengeId: this.dailyChallengeId,
    };

    const started = this.transitions.restart(data);

    if (!started) {
      this.scene.restart(data);
    }
  }

  goToNextLevel() {
    // Daily Challenge has no next level.
    // Replay today's challenge instead.

    this.restartCurrentLevel();
  }

  // ==========================================
  // RETURN TO GAME MODES
  // ==========================================

  returnToLevels() {
    if (this.isLeaving || this.transitions?.isBusy()) {
      return;
    }

    this.saveRun(this.challengeCompleted);

    this.isLeaving = true;

    this.paddle.stop();

    this.physics.pause();

    const started = this.transitions.start("GameModeSelectScene", {});

    if (!started) {
      this.scene.start("GameModeSelectScene");
    }
  }

  // ==========================================
  // RETURN TO MAIN MENU
  // ==========================================

  returnToMainMenu() {
    this.saveRun(this.challengeCompleted);

    super.returnToMainMenu();
  }

  // ==========================================
  // RESPONSIVE LAYOUT
  // ==========================================

  handleResize() {
    super.handleResize();

    this.layoutChallengeDate();
  }

  // ==========================================
  // GAME LOOP
  // ==========================================

  update(time, delta) {
    if (
      this.challengeStarted &&
      !this.challengeFinished &&
      !this.isLeaving &&
      !this.isPaused &&
      !this.levelIntroActive &&
      !this.transitions?.isBusy() &&
      this.gameState?.isPlaying()
    ) {
      this.challengeElapsedMs += Math.max(0, delta);
    }

    super.update(time, delta);
  }

  // ==========================================
  // CLEANUP
  // ==========================================

  handleShutdown() {
    this.saveRun(this.challengeCompleted);

    this.challengeInitialized = false;

    super.handleShutdown();
  }
}
