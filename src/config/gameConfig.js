import Phaser from "phaser";

import BootScene from "../scenes/BootScene.js";
import LoadingScene from "../scenes/LoadingScene.js";

import MainMenuScene from "../scenes/MainMenuScene.js";
import GameModeSelectScene from "../scenes/GameModeSelectScene.js";
import LevelSelectScene from "../scenes/LevelSelectScene.js";

import GameScene from "../scenes/GameScene.js";
import EndlessScene from "../scenes/EndlessScene.js";
import TimeAttackScene from "../scenes/TimeAttackScene.js";
import SurvivalScene from "../scenes/SurvivalScene.js";
import DailyChallengeScene from "../scenes/DailyChallengeScene.js";

import PauseScene from "../scenes/PauseScene.js";
import SettingsScene from "../scenes/SettingsScene.js";

const gameConfig = {
  type: Phaser.AUTO,

  parent: "game-container",

  backgroundColor: "#080b16",

  scale: {
    mode: Phaser.Scale.RESIZE,

    autoCenter: Phaser.Scale.CENTER_BOTH,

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
    BootScene,
    LoadingScene,
    MainMenuScene,
    GameModeSelectScene,
    LevelSelectScene,
    GameScene,
    EndlessScene,
    TimeAttackScene,
    SurvivalScene,
    DailyChallengeScene,
    PauseScene,
    SettingsScene,
  ],
};

export default gameConfig;
