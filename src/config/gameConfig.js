import Phaser from "phaser";

import MainMenuScene from "../scenes/MainMenuScene.js";
import LevelSelectScene from "../scenes/LevelSelectScene.js";
import GameScene from "../scenes/GameScene.js";
import PauseScene from "../scenes/PauseScene.js";
import SettingsScene from "../scenes/SettingsScene.js";

const gameConfig = {
  type: Phaser.AUTO,

  parent: "game-container",

  backgroundColor: "#080b16",

  scale: {
    mode: Phaser.Scale.RESIZE,

    width: window.innerWidth,

    height: window.innerHeight,
  },

  physics: {
    default: "arcade",

    arcade: {
      gravity: {
        x: 0,
        y: 0,
      },

      debug: false,
    },
  },

  input: {
    keyboard: true,

    mouse: true,

    touch: true,
  },

  scene: [
    MainMenuScene,
    LevelSelectScene,
    GameScene,
    PauseScene,
    SettingsScene,
  ],
};

export default gameConfig;
