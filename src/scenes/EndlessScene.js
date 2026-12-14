import GameScene from "./GameScene.js";

import AudioManager from "../systems/AudioManager.js";

import GameModeProgressManager from "../systems/GameModeProgressManager.js";

import LevelGenerator from "../levels/LevelGenerator.js";

import SoundEffects from "../audio/SoundEffects.js";

import SettingsManager from "../systems/SettingsManager.js";

import { GAME_MODES } from "../config/gameModes.js";

import { GAME_CONSTANTS } from "../config/gameConstants.js";

import { TRANSITION_CONFIG } from "../config/transitionConfig.js";

const STATES = GAME_CONSTANTS.GAME_STATE;

export default class EndlessScene extends GameScene {
  constructor(sceneKey = "EndlessScene") {
    super(sceneKey);
  }

  // ==========================================
  // INITIALIZATION
  // ==========================================

  init() {
    this.mode = GAME_MODES.ENDLESS;

    this.wave = 1;

    this.waveTransitioning = false;

    this.runElapsedMs = 0;

    this.runRecorded = false;

    this.savedRun = null;

    super.init({
      level: 1,
    });
  }

  // ==========================================
  // CREATE GAME
  // ==========================================

  create() {
    super.create();

    this.gameState.lives = GAME_CONSTANTS.INITIAL_LIVES;

    this.levelData.lives = this.gameState.lives;

    this.updateHUD();
  }

  // ==========================================
  // UI
  // ==========================================

  createUI() {
    super.createUI();

    this.hud.levelLabel.setText("WAVE");

    this.hud.backButton.setText("‹ MODES");

    this.hud.backButton.label.setFontSize(10);
  }

  // ==========================================
  // WAVE DIFFICULTY
  // ==========================================

  getGeneratorLevel(wave) {
    const validWave = Math.max(1, Math.floor(wave));

    // Unlock more difficult brick layouts
    // faster than Classic mode.

    if (validWave <= 50) {
      return 1 + (validWave - 1) * 4;
    }

    // Continue generating new layouts
    // indefinitely after wave 50.

    return 200 + (validWave - 50);
  }

  generateWave(wave) {
    const generatorLevel = this.getGeneratorLevel(wave);

    const data = LevelGenerator.generate(generatorLevel);

    const startingSpeed = Math.min(380 + (wave - 1) * 7, 690);

    return {
      ...data,

      id: wave,

      name: `Wave ${wave}`,

      ballSpeed: startingSpeed,

      lives: this.gameState.lives,
    };
  }

  // ==========================================
  // WAVE COMPLETE
  // ==========================================

  completeLevel() {
    if (
      this.waveTransitioning ||
      this.isLeaving ||
      !this.gameState.isPlaying()
    ) {
      return;
    }

    this.waveTransitioning = true;

    this.gameState.setState(STATES.LEVEL_COMPLETE);

    this.physics.pause();

    this.paddle.stop();

    AudioManager.getInstance().stopChannel("sound");

    SoundEffects.levelComplete();

    this.ballManager.clearBalls();

    this.visualEffects?.clearTrails();

    this.powerUpManager.clearAll();

    this.instructionText
      .setText(`WAVE ${this.wave} COMPLETE!`)
      .setColor("#4ade80")
      .setVisible(true);

    this.hud.backButton.setEnabled(false);

    this.hud.pauseButton.setEnabled(false);

    const nextWave = this.wave + 1;

    this.time.delayedCall(850, () => {
      if (this.isLeaving) {
        return;
      }

      this.startWave(nextWave);
    });
  }

  // ==========================================
  // START NEXT WAVE
  // ==========================================

  startWave(wave) {
    if (this.isLeaving) {
      return;
    }

    this.wave = wave;

    this.levelData = this.generateWave(wave);

    // Keep the same LevelManager instance.
    // Classic level limits do not apply here.

    this.levelManager.currentLevel = wave;

    this.levelManager.levelData = this.levelData;

    // Remove previous wave bricks while
    // preserving the existing physics group
    // and collision relationships.

    this.brickManager.group.clear(true, true);

    this.brickManager.bricks = [];

    this.brickManager.remainingBricks = 0;

    this.brickManager.totalBricks = 0;

    this.brickManager.unbreakableBricks = 0;

    this.brickManager.levelData = this.levelData;

    this.brickManager.layout = this.levelData.layout;

    this.brickManager.createBricks();

    // Reset temporary power-ups.
    // Preserve lives and cumulative score.

    this.powerUpManager.clearAll();

    this.visualEffects?.clearTrails();

    this.ballManager.baseSpeed = this.levelData.ballSpeed;

    this.ballManager.speedMultiplier = 1;

    this.ballManager.resetRound();

    this.paddle.body.reset(this.scale.width / 2, this.playHeight - 55);

    this.gameState.setState(STATES.READY);

    this.completedRun = false;

    this.waveTransitioning = false;

    this.hud.levelLabel.setText("WAVE");

    this.updateHUD();

    this.showLevelIntroduction();
  }

  // ==========================================
  // SAVE RUN
  // ==========================================

  saveRun() {
    if (this.runRecorded || !this.gameState) {
      return this.savedRun;
    }

    this.runRecorded = true;

    this.savedRun = GameModeProgressManager.recordRun(GAME_MODES.ENDLESS, {
      score: this.gameState.score,

      wave: this.wave,

      bricksDestroyed: this.gameState.destroyedBricks,

      playTime: Math.floor(this.runElapsedMs / 1000),
    });

    return this.savedRun;
  }

  // ==========================================
  // GAME OVER
  // ==========================================

  gameOver() {
    if (this.runRecorded || this.isLeaving) {
      return;
    }

    this.gameState.setState(STATES.GAME_OVER);

    AudioManager.getInstance().stopChannel("sound");

    SoundEffects.gameOver();

    const result = this.saveRun();

    const currentWaveDestroyed =
      this.levelData.breakableBricks - this.brickManager.remainingBricks;

    super.showResult({
      won: false,

      saved: result?.saved === true,

      bestScore: result?.highScore ?? this.gameState.score,

      newRecord: result?.newRecord ?? false,
    });

    // Customize the shared result panel
    // for Endless mode.

    this.resultPanel.title.setText("ENDLESS RUN OVER");

    this.resultPanel.subtitle.setText(`WAVE ${this.wave}`);

    this.resultPanel.recordText.setVisible(Boolean(result?.newRecord));

    this.resultPanel.bricksLabel.setText("TOTAL BRICKS");

    this.resultPanel.bricksValue.setText(
      String(this.gameState.destroyedBricks),
    );

    this.resultPanel.progressLabel.setText("CURRENT WAVE");

    const progress =
      this.levelData.breakableBricks > 0
        ? currentWaveDestroyed / this.levelData.breakableBricks
        : 0;

    this.resultPanel.progressBar.setProgress(progress, false);

    this.resultPanel.progressValue.setText(`${Math.round(progress * 100)}%`);

    if (result?.saved === true) {
      this.resultPanel.footer.setText(
        `Reached Wave ${this.wave} • ` +
          `${Math.floor(this.runElapsedMs / 1000)}s played`,
      );
    }

    this.resultPanel.layout();
  }

  // ==========================================
  // RETURN TO GAME MODES
  // ==========================================

  returnToLevels() {
    if (this.isLeaving || this.transitions?.isBusy()) {
      return;
    }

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

    if (!started) {
      this.scene.start("GameModeSelectScene");
    }
  }

  // ==========================================
  // RETURN TO MAIN MENU
  // ==========================================

  returnToMainMenu() {
    this.saveRun();

    super.returnToMainMenu();
  }

  // ==========================================
  // GAME LOOP
  // ==========================================

  update(time, delta) {
    const wasPlaying =
      !this.isLeaving &&
      !this.isPaused &&
      !this.levelIntroActive &&
      this.gameState?.isPlaying();

    super.update(time, delta);

    if (wasPlaying) {
      this.runElapsedMs += Math.min(Math.max(delta, 0), 100);
    }
  }

  // ==========================================
  // CLEANUP
  // ==========================================

  handleShutdown() {
    this.saveRun();

    super.handleShutdown();
  }
}
