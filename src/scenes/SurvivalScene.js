import InfiniteGameScene from "./InfiniteGameScene.js";
import { GAME_MODES } from "../config/gameModes.js";

const formatTime = (ms) => {
  const seconds = Math.floor(ms / 1000);
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
};

export default class SurvivalScene extends InfiniteGameScene {
  constructor() {
    super("SurvivalScene");
  }

  init(data = {}) {
    this.mode = GAME_MODES.SURVIVAL;
    super.init(data);
    this.survivalTimer = null;
  }

  create() {
    super.create();
    this.survivalTimer = this.add.text(0, 0, "SURVIVED 00:00", {
      fontFamily: "Arial", fontSize: "13px", fontStyle: "bold",
      color: "#fb7185", backgroundColor: "#020617",
      padding: { x: 9, y: 5 },
    }).setOrigin(0.5).setDepth(18);
    this.layoutTimer();
  }

  getStartingSpeed() {
    return 430;
  }

  updateHUD() {
    super.updateHUD();
    if (this.hud) {
      this.hud.levelValue.setText("1 LIFE");
      this.hud.levelValue.setFontSize(14);
    }
  }

  layoutTimer() {
    this.survivalTimer?.setPosition(this.scale.width / 2, this.playTop + 18);
  }

  handleResize() {
    super.handleResize();
    this.layoutTimer();
  }

  gameOver() {
    super.gameOver();
    this.survivalTimer?.setVisible(false);
    this.resultPanel?.footer.setText(`Survived ${formatTime(this.runElapsedMs)}`);
  }

  update(time, delta) {
    super.update(time, delta);
    this.survivalTimer?.setText(`SURVIVED ${formatTime(this.runElapsedMs)}`);
  }
}
