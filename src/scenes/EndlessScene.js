import InfiniteGameScene from "./InfiniteGameScene.js";
import { GAME_MODES } from "../config/gameModes.js";

export default class EndlessScene extends InfiniteGameScene {
  constructor() {
    super("EndlessScene");
  }

  init(data = {}) {
    this.mode = GAME_MODES.ENDLESS;
    super.init(data);
  }
}
