import Phaser from "phaser";

import "./style.css";

import gameConfig from "./config/gameConfig.js";

import AudioManager from "./systems/AudioManager.js";

// Register audio unlock listeners before
// the player interacts with the game.
const audioManager = AudioManager.getInstance();

// Initialize the Phaser game.
const game = new Phaser.Game(gameConfig);

// Development debugging.
if (import.meta.env.DEV) {
  window.brickBreaker = {
    game,
    audioManager,
  };
}
