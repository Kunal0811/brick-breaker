import Phaser from "phaser";

export default class BootScene extends Phaser.Scene {
  constructor() {
    super("BootScene");
  }

  preload() {
    // Shared assets required by the loading screen
    // can be loaded here in future.

    this.load.on("loaderror", (file) => {
      console.warn(`Failed to load boot asset: ${file.key}`);
    });
  }

  create() {
    this.scene.start("LoadingScene");
  }
}
