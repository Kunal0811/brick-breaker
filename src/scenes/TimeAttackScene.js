import Phaser from "phaser";
import InfiniteGameScene from "./InfiniteGameScene.js";
import Button from "../ui/Button.js";
import GameModeProgressManager from "../systems/GameModeProgressManager.js";
import AudioManager from "../systems/AudioManager.js";
import SoundEffects from "../audio/SoundEffects.js";
import { GAME_MODES } from "../config/gameModes.js";
import { GAME_CONSTANTS } from "../config/gameConstants.js";
import { TRANSITION_CONFIG } from "../config/transitionConfig.js";

const STATES = GAME_CONSTANTS.GAME_STATE;
const DURATIONS = [60, 120, 180, 300];
const formatTime = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

export default class TimeAttackScene extends InfiniteGameScene {
  constructor() {
    super("TimeAttackScene");
  }

  init(data = {}) {
    this.mode = GAME_MODES.TIME_ATTACK;
    super.init(data);
    this.selectedDuration = DURATIONS.includes(Number(data.durationSeconds))
      ? Number(data.durationSeconds) : 120;
    this.skipSetup = DURATIONS.includes(Number(data.durationSeconds));
    this.remainingTimeMs = this.selectedDuration * 1000;
    this.timerFinished = false;
    this.setupOpen = false;
    this.countdownStarted = false;
    this.timerText = null;
    this.timerBackdrop = null;
    this.setupButtons = [];
  }

  create() {
    super.create();
    this.createTimer();
    if (!this.skipSetup) this.createSetup();
    this.updateHUD();
  }

  createTimer() {
    this.timerBackdrop = this.add.graphics().setDepth(18);
    this.timerText = this.add.text(0, 0, formatTime(this.remainingTimeMs), {
      fontFamily: "Arial", fontSize: "18px", fontStyle: "bold", color: "#fbbf24",
    }).setOrigin(0.5).setDepth(19);
    this.layoutTimer();
  }

  layoutTimer() {
    if (!this.timerBackdrop || !this.timerText) return;
    const x = this.scale.width / 2;
    const y = this.playTop + 18;
    this.timerBackdrop.clear().fillStyle(0x020617, 0.88)
      .fillRoundedRect(x - 47, y - 15, 94, 30, 8)
      .lineStyle(1, 0xfbbf24, 0.7).strokeRoundedRect(x - 47, y - 15, 94, 30, 8);
    this.timerText.setPosition(x, y);
  }

  createSetup() {
    this.setupOpen = true;
    this.levelIntroActive = true;
    this.physics.pause();
    this.hud.backButton.setEnabled(false);
    this.hud.pauseButton.setEnabled(false);
    this.instructionText.setVisible(false);
    this.setupOverlay = this.add.graphics().setDepth(45);
    this.setupPanel = this.add.graphics().setDepth(46);
    this.setupTitle = this.add.text(0, 0, "TIME ATTACK", {
      fontFamily: "Arial", fontSize: "29px", fontStyle: "bold", color: "#fbbf24",
    }).setOrigin(0.5).setDepth(47);
    this.setupSubtitle = this.add.text(0, 0, "Choose your duration", {
      fontFamily: "Arial", fontSize: "14px", color: "#cbd5e1",
    }).setOrigin(0.5).setDepth(47);
    this.setupRecord = this.add.text(0, 0, "", {
      fontFamily: "Arial", fontSize: "14px", color: "#4ade80",
    }).setOrigin(0.5).setDepth(47);
    for (const seconds of DURATIONS) {
      const button = new Button(this, 0, 0, {
        text: `${seconds / 60} MIN`, width: 130, height: 42,
        color: 0x334155, hoverColor: 0x475569, fontSize: 15,
        onClick: () => this.selectDuration(seconds),
      }).setDepth(48);
      button.on("pointerdown", (_, __, ___, event) => event?.stopPropagation());
      this.setupButtons.push(button);
    }
    this.startButton = new Button(this, 0, 0, {
      text: "START GAME", width: 250, height: 44,
      color: 0xfbbf24, hoverColor: 0xfde68a, textColor: "#080b16",
      fontSize: 15, onClick: () => this.startGame(),
    }).setDepth(48);
    this.startButton.on("pointerdown", (_, __, ___, event) => event?.stopPropagation());
    this.backButton = new Button(this, 0, 0, {
      text: "‹ GAME MODES", width: 250, height: 40,
      color: 0x334155, hoverColor: 0x475569, fontSize: 13,
      onClick: () => this.returnToLevels(),
    }).setDepth(48);
    this.backButton.on("pointerdown", (_, __, ___, event) => event?.stopPropagation());
    this.selectDuration(this.selectedDuration);
    this.layoutSetup();
  }

  layoutSetup() {
    if (!this.setupOpen) return;
    const width = this.scale.width, height = this.scale.height;
    const columns = width > height * 1.3 ? 4 : 2;
    const rows = Math.ceil(DURATIONS.length / columns);
    const pw = Math.min(width - 20, columns === 4 ? 620 : 370);
    const ph = Math.min(height - 12, columns === 4 ? 275 : 405);
    const cx = width / 2, x = cx - pw / 2, y = (height - ph) / 2;
    // Allocate the entire vertical stack before positioning any controls.
    const gap = 8, pad = 12;
    const units = [30, 20, ...Array(rows).fill(42), 20, 42, 38];
    const factor = Math.min(1, (ph - 2 * pad) / (units.reduce((a,b)=>a+b,0) + gap * (units.length-1)));
    const total = (units.reduce((a,b)=>a+b,0) + gap * (units.length-1)) * factor;
    let cursor = y + (ph - total) / 2;
    const next = h => { const center = cursor + h * factor / 2; cursor += (h + gap) * factor; return center; };
    this.setupOverlay.clear().fillStyle(0x020617, 0.94).fillRect(0,0,width,height);
    this.setupPanel.clear().fillStyle(0x151d30,1).fillRoundedRect(x,y,pw,ph,16)
      .lineStyle(2,0xfbbf24,0.7).strokeRoundedRect(x,y,pw,ph,16);
    this.setupTitle.setFontSize(Math.floor(27*factor)).setPosition(cx,next(30));
    this.setupSubtitle.setFontSize(Math.floor(15*factor)).setPosition(cx,next(20));
    const bw = (pw - 36 - gap*(columns-1))/columns;
    for (let row=0; row<rows; row++) {
      const by=next(42);
      for (let col=0; col<columns; col++) {
        const button=this.setupButtons[row*columns+col];
        if (!button) continue;
        button.resize(bw,42*factor).setPosition(x+18+bw/2+col*(bw+gap),by);
        button.label.setFontSize(Math.floor(15*factor));
      }
    }
    this.setupRecord.setFontSize(Math.floor(15*factor)).setPosition(cx,next(20));
    this.startButton.resize(Math.min(pw-38,290),42*factor).setPosition(cx,next(42));
    this.startButton.label.setFontSize(Math.floor(15*factor));
    this.backButton.resize(Math.min(pw-38,290),38*factor).setPosition(cx,next(38));
    this.backButton.label.setFontSize(Math.floor(13*factor));
  }

  selectDuration(seconds) {
    if (!DURATIONS.includes(seconds)) return;
    this.selectedDuration = seconds;
    this.remainingTimeMs = seconds * 1000;
    this.setupButtons.forEach((button, index) => {
      const value = DURATIONS[index];
      const selected = value === seconds;
      button.setText(selected ? `✓ ${value / 60} MIN` : `${value / 60} MIN`);
      button.options.color = selected ? 0xfbbf24 : 0x334155;
      button.options.hoverColor = selected ? 0xfde68a : 0x475569;
      button.label.setColor(selected ? "#080b16" : "#ffffff");
      button.drawBackground();
    });
    this.setupRecord?.setText(`BEST SCORE: ${GameModeProgressManager.getTimeAttackStats(seconds).highScore}`);
    this.timerText?.setText(formatTime(this.remainingTimeMs));
  }

  startGame() {
    if (!this.setupOpen || this.isLeaving) return;
    this.setupOpen = false;
    this.levelIntroActive = false;
    this.physics.resume();
    for (const object of [
      this.setupOverlay, this.setupPanel, this.setupTitle,
      this.setupSubtitle, this.setupRecord, ...this.setupButtons,
      this.startButton, this.backButton,
    ]) object?.destroy();
    this.setupButtons = [];
    this.gameState.setState(STATES.READY);
    this.instructionText.setText("Press SPACE or Tap to Launch").setVisible(true);
    this.hud.backButton.setEnabled(true);
    this.hud.pauseButton.setEnabled(true);
    this.input.keyboard?.resetKeys();
  }

  updateHUD() {
    super.updateHUD();
    if (this.hud) {
      this.hud.livesLabel.setText("LIVES");
      for (let i = 0; i < this.hud.hearts.length; i++) {
        const heart = this.hud.hearts[i];
        heart.setVisible(i === 0);
        if (i === 0) {
          heart.setText("∞").setColor("#fbbf24");
          const game = this;
          const x = game.playWidth < 500 ? game.left + game.playWidth * 0.19 : game.left + game.playWidth * 0.17;
          heart.setPosition(x, game.playWidth < 500 ? 65 : 69);
        }
      }
    }
    this.timerText?.setText(formatTime(this.remainingTimeMs));
  }

  handleAction() {
    if (this.setupOpen || this.timerFinished) return;
    super.handleAction();
    if (this.runStarted) this.countdownStarted = true;
  }

  loseLife() {
    if (this.timerFinished || !this.gameState.isPlaying()) return;
    this.gameState.setState(STATES.LIFE_LOST);
    this.ballManager.clearBalls();
    this.visualEffects?.clearTrails();
    this.paddle.stop();
    this.powerUpManager.clearAll();
    SoundEffects.lifeLost();
    this.instructionText.setText("BALL LOST!").setColor("#fb7185").setVisible(true);
    this.time.delayedCall(450, () => {
      if (!this.isLeaving && !this.timerFinished && this.gameState.state === STATES.LIFE_LOST) {
        this.resetRound();
      }
    });
  }

  handleBrickOverflow() {
    if (this.isLeaving || this.timerFinished) return;
    this.brickManager.resetField();
    this.loseLife();
  }

  saveRun() {
    if (this.runRecorded || !this.gameState) return this.savedRun;
    if (!this.runStarted) return null;
    this.runRecorded = true;
    this.savedRun = GameModeProgressManager.recordRun(GAME_MODES.TIME_ATTACK, {
      score: this.gameState.score,
      wave: this.brickManager.batchCount,
      bricksDestroyed: this.gameState.destroyedBricks,
      playTime: Math.floor((this.selectedDuration * 1000 - this.remainingTimeMs) / 1000),
      durationSeconds: this.selectedDuration,
    });
    return this.savedRun;
  }

  finishTimeAttack() {
    if (this.timerFinished || this.isLeaving) return;
    this.timerFinished = true;
    this.remainingTimeMs = 0;
    this.gameState.setState(STATES.GAME_OVER);
    this.physics.pause();
    this.paddle.stop();
    this.timerText?.setVisible(false);
    this.timerBackdrop?.setVisible(false);
    AudioManager.getInstance().stopChannel("sound");
    SoundEffects.gameOver();
    const result = this.saveRun();
    this.showResult({
      won: false,
      saved: result?.saved !== false,
      bestScore: result?.durationHighScore ?? this.gameState.score,
      newRecord: result?.newRecord ?? false,
    });
    const panel = this.resultPanel;
    panel.title.setText("TIME'S UP!");
    panel.subtitle.setText(`${this.selectedDuration / 60}-MINUTE CHALLENGE`);
    panel.recordText.setVisible(false);
    panel.bestLabel.setText("TIME BEST");
    panel.bricksLabel.setText("BRICKS BROKEN");
    panel.bricksValue.setText(String(this.gameState.destroyedBricks));
    panel.progressLabel.setText("TIME USED");
    panel.progressBar.setProgress(1, false);
    panel.progressValue.setText(formatTime(this.selectedDuration * 1000));
    panel.primaryButton.setText("PLAY AGAIN");
    panel.levelsButton.setText("GAME MODES");
    panel.footer.setText(result?.newRecord ? "NEW TIME RECORD!" : "Try another duration!");
    panel.layout();
  }

  gameOver() { this.finishTimeAttack(); }

  restartCurrentLevel() {
    if (this.isLeaving || this.transitions?.isBusy()) return;
    this.isLeaving = true;
    this.paddle.stop();
    this.physics.pause();
    const data = { durationSeconds: this.selectedDuration };
    const started = this.transitions.restart(data, {
      duration: TRANSITION_CONFIG.DURATIONS.LEVEL_RESTART,
    });
    if (!started) this.scene.restart(data);
  }

  handleResize() {
    super.handleResize();
    this.layoutTimer();
    this.layoutSetup();
  }

  update(time, delta) {
    if (this.countdownStarted && !this.timerFinished && !this.isLeaving &&
      !this.isPaused && !this.transitions?.isBusy()) {
      this.remainingTimeMs = Math.max(0, this.remainingTimeMs - Math.max(0, delta));
      const seconds = Math.ceil(this.remainingTimeMs / 1000);
      if (this.timerText) {
        this.timerText.setText(formatTime(this.remainingTimeMs));
        this.timerText.setColor(seconds <= 10 ? "#fb7185" : seconds <= 30 ? "#fb923c" : "#fbbf24");
      }
      if (this.remainingTimeMs === 0) this.finishTimeAttack();
    }
    super.update(time, delta);
  }
}
