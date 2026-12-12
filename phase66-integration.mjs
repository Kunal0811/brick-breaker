/**
 * BRICK BREAKER — PHASE 6.6 INTEGRATION
 *
 * Integrates:
 * - Scene transitions
 * - Level introduction
 * - Input protection
 * - Pause restrictions
 * - Responsive introduction panel
 *
 * Run:
 * node phase66-integration.mjs
 *
 * Existing files are backed up before modification.
 */

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const root = process.cwd();

const staged = new Map();

const marker = "// PHASE_66_INTEGRATED";

// ==================================================
// FILE MANAGEMENT
// ==================================================

function stage(file, transform) {
  const target = path.join(root, file);

  if (!fs.existsSync(target)) {
    throw new Error(`Missing file: ${file}`);
  }

  const original = fs.readFileSync(target, "utf8").replace(/\r\n/g, "\n");

  if (original.includes(marker)) {
    console.log(`Already integrated: ${file}`);
    return;
  }

  const edited = transform(original);

  if (original === edited) {
    throw new Error(`No changes produced: ${file}`);
  }

  staged.set(file, {
    original,
    edited: `${marker}\n${edited}`,
  });
}

// ==================================================
// SAFE REPLACEMENT
// ==================================================

function swap(source, search, replacement, label) {
  if (!source.includes(search)) {
    throw new Error(`Cannot find ${label ?? search.slice(0, 65)}`);
  }

  const first = source.indexOf(search);

  if (source.indexOf(search, first + search.length) !== -1) {
    throw new Error(`Expected unique marker: ${label ?? search.slice(0, 65)}`);
  }

  return source.replace(search, replacement);
}

// ==================================================
// METHOD REPLACEMENT
// ==================================================

function method(source, name, content) {
  const re = new RegExp(`^  ${name}\\([^\\n]*\\) \\{[\\s\\S]*?^  \\}`, "m");

  const matches = source.match(re);

  if (!matches) {
    throw new Error(`Cannot find method ${name}`);
  }

  return source.replace(re, `  ${name}${content}`);
}

// ==================================================
// IMPORT HELPER
// ==================================================

function injectImport(source, after, additions) {
  return swap(source, after, `${after}\n${additions}`, "import anchor");
}

// ==================================================
// 1. MAIN MENU SCENE
// ==================================================

stage("src/scenes/MainMenuScene.js", (original) => {
  let s = injectImport(
    original,

    'import ProgressManager from "../systems/ProgressManager.js";',

    `import TransitionFactory from "../systems/TransitionFactory.js";
import SettingsManager from "../systems/SettingsManager.js";
import { TRANSITION_CONFIG } from "../config/transitionConfig.js";`,
  );

  s = swap(
    s,

    "    this.isNavigating = false;\n",

    `    this.isNavigating = false;
    this.transitions = TransitionFactory.create(this);
`,

    "main menu nav initialization",
  );

  s = method(
    s,

    "createEntranceAnimation",

    `() {
    this.transitions.fadeIn();

    const animate = SettingsManager.get(
      "visualEffectsEnabled"
    );

    if (!animate) {
      this.title.setAlpha(1);
      this.subtitle.setAlpha(1);

      this.menuButtons.forEach((button) => {
        button.setAlpha(1);
      });

      return;
    }

    this.title.setAlpha(0);
    this.subtitle.setAlpha(0);

    this.tweens.add({
      targets: [this.title, this.subtitle],

      alpha: 1,

      duration: 450,

      ease: "Quad.easeOut",
    });

    this.menuButtons.forEach((button, index) => {
      button.setAlpha(0);

      this.tweens.add({
        targets: button,

        alpha: 1,

        delay: 100 + index * 70,

        duration: 250,

        ease: "Quad.easeOut",
      });
    });
  }`,
  );

  s = method(
    s,

    "navigateTo",

    `(sceneName, data = {}) {
    if (
      this.isNavigating ||
      this.transitions.isBusy()
    ) {
      return;
    }

    this.isNavigating = true;

    this.menuButtons.forEach((button) => {
      button.setEnabled(false);
    });

    const duration =
      sceneName === "SettingsScene"
        ? TRANSITION_CONFIG.DURATIONS.SETTINGS
        : sceneName === "LevelSelectScene"
          ? TRANSITION_CONFIG.DURATIONS.MENU_TO_LEVELS
          : TRANSITION_CONFIG.DURATIONS.LEVELS_TO_GAME;

    const accepted = this.transitions.start(
      sceneName,
      data,
      { duration }
    );

    if (!accepted) {
      this.isNavigating = false;

      this.menuButtons.forEach((button) => {
        button.setEnabled(true);
      });
    }
  }`,
  );

  return s;
});

// ==================================================
// 2. LEVEL SELECTION SCENE
// ==================================================

stage("src/scenes/LevelSelectScene.js", (original) => {
  let s = injectImport(
    original,

    'import Button from "../ui/Button.js";',

    `import TransitionFactory from "../systems/TransitionFactory.js";
import { TRANSITION_CONFIG } from "../config/transitionConfig.js";`,
  );

  s = swap(
    s,

    "    this.isNavigating = false;\n",

    `    this.isNavigating = false;
    this.transitions = TransitionFactory.create(this);
`,

    "level selection initialization",
  );

  s = swap(
    s,

    "    this.cameras.main.fadeIn(200, 8, 11, 22);",

    "    this.transitions.fadeIn();",

    "level selection fade in",
  );

  s = method(
    s,

    "navigateTo",

    `(sceneName, data = {}) {
    if (
      this.isNavigating ||
      this.transitions.isBusy()
    ) {
      return;
    }

    this.isNavigating = true;

    this.mainMenuButton.setEnabled(false);

    this.previousButton?.setEnabled(false);
    this.nextButton?.setEnabled(false);

    const duration =
      sceneName === "GameScene"
        ? TRANSITION_CONFIG.DURATIONS.LEVELS_TO_GAME
        : TRANSITION_CONFIG.DURATIONS.DEFAULT_FADE_OUT;

    const accepted = this.transitions.start(
      sceneName,
      data,
      { duration }
    );

    if (!accepted) {
      this.isNavigating = false;

      this.mainMenuButton.setEnabled(true);

      this.previousButton?.setEnabled(
        this.page > 0
      );

      this.nextButton?.setEnabled(
        this.page < this.totalPages - 1
      );
    }
  }`,
  );

  return s;
});

// ==================================================
// 3. SETTINGS SCENE
// ==================================================

stage("src/scenes/SettingsScene.js", (original) => {
  let s = injectImport(
    original,

    'import SettingsManager from "../systems/SettingsManager.js";',

    `import TransitionFactory from "../systems/TransitionFactory.js";
import { TRANSITION_CONFIG } from "../config/transitionConfig.js";`,
  );

  s = swap(
    s,

    "    this.isLeaving = false;\n",

    `    this.isLeaving = false;
    this.transitions = TransitionFactory.create(this);
`,

    "settings initialization",
  );

  s = swap(
    s,

    `    this.layout();

    this.scale.on("resize", this.handleResize, this);`,

    `    this.layout();

    this.transitions.fadeIn(
      this.overlayMode ? 0 : undefined
    );

    this.scale.on("resize", this.handleResize, this);`,

    "settings layout",
  );

  s = method(
    s,

    "goBack",

    `() {
    if (
      this.isLeaving ||
      this.transitions.isBusy()
    ) {
      return;
    }

    this.isLeaving = true;

    // Settings opened from PauseScene:
    // resume the underlying overlay immediately.
    if (this.overlayMode) {
      this.scene.resume(this.returnScene);
      this.scene.stop();

      return;
    }

    const accepted = this.transitions.start(
      this.returnScene,
      {},
      {
        duration:
          TRANSITION_CONFIG.DURATIONS.SETTINGS,
      }
    );

    if (!accepted) {
      this.isLeaving = false;
    }
  }`,
  );

  return s;
});

// ==================================================
// 4. PAUSE SCENE
// ==================================================

stage("src/scenes/PauseScene.js", (original) => {
  let s = injectImport(
    original,

    'import SettingsManager from "../systems/SettingsManager.js";',

    `import TransitionFactory from "../systems/TransitionFactory.js";
import { TRANSITION_CONFIG } from "../config/transitionConfig.js";`,
  );

  s = swap(
    s,

    `    this.isLeaving = false;

    this.buttons = [];`,

    `    this.isLeaving = false;

    this.transitions = TransitionFactory.create(this);

    this.buttons = [];`,

    "pause initialization",
  );

  s = method(
    s,

    "restartGame",

    `() {
    this.transitionAway(
      "GameScene",
      { level: this.currentLevel },
      TRANSITION_CONFIG.DURATIONS.LEVEL_RESTART
    );
  }`,
  );

  s = method(
    s,

    "openLevels",

    `() {
    this.transitionAway(
      "LevelSelectScene",
      { level: this.currentLevel },
      TRANSITION_CONFIG.DURATIONS.GAME_TO_LEVELS
    );
  }`,
  );

  s = method(
    s,

    "openMainMenu",

    `() {
    this.transitionAway(
      "MainMenuScene",
      {},
      TRANSITION_CONFIG.DURATIONS.GAME_TO_MENU
    );
  }`,
  );

  s = swap(
    s,

    "  restartGame() {",

    `  transitionAway(destination, data, duration) {
    if (!this.lockNavigation()) {
      return;
    }

    const accepted = this.transitions.fadeOut(
      () => {
        // Stop paused gameplay only after the
        // outgoing transition has finished.
        this.scene.stop(this.gameSceneKey);

        this.scene.start(destination, data);
      },

      duration
    );

    if (!accepted) {
      this.isLeaving = false;

      this.buttons.forEach((button) => {
        button.setEnabled(true);
      });
    }
  }

  restartGame() {`,

    "pause transition helper",
  );

  return s;
});

// ==================================================
// 5. LOADING SCENE
// ==================================================

stage("src/scenes/LoadingScene.js", (original) => {
  let s = injectImport(
    original,

    'import SettingsManager from "../systems/SettingsManager.js";',

    `import TransitionFactory from "../systems/TransitionFactory.js";
import { TRANSITION_CONFIG } from "../config/transitionConfig.js";`,
  );

  s = swap(
    s,

    `    this.statusText.setText("Ready to play!");

    this.scale.on("resize", this.handleResize, this);`,

    `    this.statusText.setText("Ready to play!");

    this.transitions = TransitionFactory.create(this);

    this.scale.on("resize", this.handleResize, this);`,

    "loading scene initialization",
  );

  s = method(
    s,

    "finishLoading",

    `() {
    if (this.isLeaving) {
      return;
    }

    this.isLeaving = true;

    const accepted = this.transitions.start(
      "MainMenuScene",
      {},
      {
        duration:
          TRANSITION_CONFIG.DURATIONS.LOADING_TO_MENU,
      }
    );

    if (!accepted) {
      this.isLeaving = false;
    }
  }`,
  );

  return s;
});

// ==================================================
// 6. GAME SCENE
// ==================================================

stage("src/scenes/GameScene.js", (original) => {
  let s = injectImport(
    original,

    'import ResultPanel from "../ui/ResultPanel.js";',

    `import LevelIntroPanel from "../ui/LevelIntroPanel.js";
import TransitionFactory from "../systems/TransitionFactory.js";
import { TRANSITION_CONFIG } from "../config/transitionConfig.js";`,
  );

  // ------------------------------------------
  // Create level introduction after game UI
  // ------------------------------------------

  s = swap(
    s,

    `    this.createControls();
    this.createCollisions();
    this.createUI();

    this.pauseController = new PauseController(this);

    this.visualEffects.update(0);`,

    `    this.createControls();
    this.createCollisions();
    this.createUI();

    this.transitions = TransitionFactory.create(this);

    // Prepare the introduction before gameplay.
    this.introActive = true;

    this.levelIntroPanel = new LevelIntroPanel(this);

    // Bricks and balls cannot move during intro.
    this.physics.pause();

    // Prevent HUD navigation through the intro.
    this.hud.backButton.setEnabled(false);
    this.hud.pauseButton.setEnabled(false);

    this.levelIntroPanel.show(
      this.levelData,

      () => {
        if (this.isLeaving) {
          return;
        }

        this.introActive = false;

        this.physics.resume();

        this.updateHUD();
      }
    );

    this.pauseController = new PauseController(this);

    this.transitions.fadeIn();

    this.visualEffects.update(0);`,

    "game scene introduction initialization",
  );

  // ------------------------------------------
  // Block paddle movement during introduction
  // ------------------------------------------

  s = swap(
    s,

    `      !this.isLeaving &&
      !this.isPaused &&`,

    `      !this.isLeaving &&
      !this.isPaused &&
      !this.introActive &&`,

    "paddle movement guard",
  );

  // ------------------------------------------
  // Block background clicks
  // ------------------------------------------

  s = swap(
    s,

    `    if (this.isLeaving || this.isPaused) return;

    // ResultPanel buttons`,

    `    if (
      this.isLeaving ||
      this.isPaused ||
      this.introActive
    ) {
      return;
    }

    // ResultPanel buttons`,

    "pointer interaction guard",
  );

  // ------------------------------------------
  // Block launching while intro is visible
  // ------------------------------------------

  s = swap(
    s,

    `  handleAction() {
    if (this.isLeaving || this.isPaused) return;`,

    `  handleAction() {
    if (
      this.isLeaving ||
      this.isPaused ||
      this.introActive
    ) {
      return;
    }`,

    "game action guard",
  );

  // ------------------------------------------
  // Restart current level
  // ------------------------------------------

  s = method(
    s,

    "restartCurrentLevel",

    `() {
    if (
      this.isLeaving ||
      this.transitions.isBusy()
    ) {
      return;
    }

    this.isLeaving = true;

    const accepted = this.transitions.restart(
      {
        level: this.levelManager.getCurrentLevel(),
      },

      {
        duration:
          TRANSITION_CONFIG.DURATIONS.LEVEL_RESTART,
      }
    );

    if (!accepted) {
      this.isLeaving = false;
    }
  }`,
  );

  // ------------------------------------------
  // Next level
  // ------------------------------------------

  s = method(
    s,

    "goToNextLevel",

    `() {
    if (
      this.isLeaving ||
      this.transitions.isBusy()
    ) {
      return;
    }

    const nextLevel =
      this.levelManager.getCurrentLevel() + 1;

    if (
      this.levelManager.hasNextLevel() &&
      ProgressManager.isUnlocked(nextLevel)
    ) {
      this.isLeaving = true;

      const accepted = this.transitions.restart(
        {
          level: nextLevel,
        },

        {
          duration:
            TRANSITION_CONFIG.DURATIONS.NEXT_LEVEL,
        }
      );

      if (!accepted) {
        this.isLeaving = false;
      }
    } else {
      this.returnToLevels();
    }
  }`,
  );

  // ------------------------------------------
  // Return to level selection
  // ------------------------------------------

  s = method(
    s,

    "returnToLevels",

    `() {
    if (
      this.isLeaving ||
      this.transitions.isBusy()
    ) {
      return;
    }

    this.isLeaving = true;

    this.paddle.stop();

    const accepted = this.transitions.start(
      "LevelSelectScene",

      {
        level: this.levelManager.getCurrentLevel(),
      },

      {
        duration:
          TRANSITION_CONFIG.DURATIONS.GAME_TO_LEVELS,
      }
    );

    if (!accepted) {
      this.isLeaving = false;
    }
  }`,
  );

  // ------------------------------------------
  // Return to main menu
  // ------------------------------------------

  s = method(
    s,

    "returnToMainMenu",

    `() {
    if (
      this.isLeaving ||
      this.transitions.isBusy()
    ) {
      return;
    }

    this.isLeaving = true;

    this.paddle.stop();

    const accepted = this.transitions.start(
      "MainMenuScene",

      {},

      {
        duration:
          TRANSITION_CONFIG.DURATIONS.GAME_TO_MENU,
      }
    );

    if (!accepted) {
      this.isLeaving = false;
    }
  }`,
  );

  // ------------------------------------------
  // Resize level intro
  // ------------------------------------------

  s = swap(
    s,

    "    this.resultPanel?.layout();",

    `    this.resultPanel?.layout();
    this.levelIntroPanel?.layout();`,

    "level intro resize",
  );

  // ------------------------------------------
  // Keep HUD locked during intro
  // ------------------------------------------

  s = swap(
    s,

    `    if (this.gameState.isFinished()) {
      this.hud.backButton.setEnabled(false);`,

    `    if (
      this.introActive ||
      this.gameState.isFinished()
    ) {
      this.hud.backButton.setEnabled(false);`,

    "HUD navigation guard",
  );

  // ------------------------------------------
  // Clean up introduction
  // ------------------------------------------

  s = swap(
    s,

    `  handleShutdown() {
    this.isLeaving = true;`,

    `  handleShutdown() {
    this.isLeaving = true;

    this.levelIntroPanel?.destroy();

    this.levelIntroPanel = null;`,

    "level intro cleanup",
  );

  // ------------------------------------------
  // Keyboard handling during introduction
  // ------------------------------------------

  s = swap(
    s,

    `  update(time, delta) {
    if (this.isLeaving || this.isPaused) {
      return;
    }

    if (this.pauseController?.update()) {`,

    `  update(time, delta) {
    if (this.isLeaving || this.isPaused) {
      return;
    }

    // Keep the ball and pause controls inactive
    // until the level introduction is dismissed.
    if (this.introActive) {
      if (
        Phaser.Input.Keyboard.JustDown(
          this.keys.escape
        )
      ) {
        this.returnToLevels();
      } else if (
        Phaser.Input.Keyboard.JustDown(
          this.keys.space
        )
      ) {
        this.levelIntroPanel?.close();
      }

      return;
    }

    if (this.pauseController?.update()) {`,

    "game update introduction handling",
  );

  return s;
});

// ==================================================
// 7. PAUSE CONTROLLER
// ==================================================

stage(
  "src/systems/PauseController.js",

  (original) => {
    return swap(
      original,

      `      !scene.isLeaving &&
      !scene.isPaused &&`,

      `      !scene.isLeaving &&
      !scene.isPaused &&
      !scene.introActive &&
      !scene.transitions?.isBusy() &&`,

      "pause restrictions",
    );
  },
);

// ==================================================
// 8. LEVEL INTRO PANEL
// ==================================================

stage("src/ui/LevelIntroPanel.js", (original) => {
  let s = original;

  const configFiles = fs.readdirSync(path.join(root, "src/config"));

  const configFile = configFiles.find(
    (file) => file.toLowerCase() === "levelintroconfig.js",
  );

  if (!configFile) {
    throw new Error("Level introduction configuration file not found");
  }

  s = s.replace(
    /\.\.\/config\/levelIntroConfig\.js/gi,
    `../config/${configFile}`,
  );

  // Prevent clicks from reaching the game beneath
  // the introduction overlay.
  s = swap(
    s,

    "    this.add([this.overlay, this.panel]);",

    `    this.add([this.overlay, this.panel]);

    this.overlay.setInteractive(
      new Phaser.Geom.Rectangle(0, 0, 1, 1),
      Phaser.Geom.Rectangle.Contains
    );

    this.overlay.on(
      "pointerdown",

      (pointer, localX, localY, event) => {
        event?.stopPropagation();
      }
    );

    // Tapping the introduction background
    // also allows the player to continue.
    this.overlay.on(
      "pointerup",

      () => {
        this.close();
      }
    );`,

    "level introduction overlay interaction",
  );

  // Update the overlay's interactive area
  // when the screen changes size.
  const re = /this\.overlay\.fillRect\(\s*0,\s*0,\s*width,\s*height,\s*\);/;

  if (!re.test(s)) {
    throw new Error("Cannot find level intro overlay rectangle");
  }

  s = s.replace(
    re,

    (match) => `${match}
    this.overlay.input?.hitArea?.setTo(
      0,
      0,
      width,
      height
    );`,
  );

  return s;
});

// ==================================================
// APPLY ALL CHANGES
// ==================================================

// We stage every change first. This prevents
// partially modifying the project if one of
// the expected source files has changed.

const written = [];

try {
  for (const [file, data] of staged) {
    const target = path.join(root, file);

    // Preserve original file.
    fs.writeFileSync(`${target}.phase66.bak`, data.original, "utf8");

    // Write integrated source.
    fs.writeFileSync(target, data.edited, "utf8");

    written.push(file);

    // Validate JavaScript syntax.
    execFileSync(
      process.execPath,

      ["--check", target],

      {
        stdio: "pipe",
      },
    );

    console.log(`Updated: ${file}`);
  }

  console.log("");
  console.log(`Success: ${written.length} files integrated.`);

  console.log("Backups were created with .phase66.bak extensions.");

  console.log("");
  console.log("Next commands:");
  console.log("npm run build");
  console.log("npm run dev");
} catch (error) {
  console.error("");
  console.error(`Integration failed: ${error.message}`);

  console.error("Restoring modified files...");

  for (const file of written) {
    const target = path.join(root, file);

    fs.writeFileSync(
      target,

      staged.get(file).original,

      "utf8",
    );
  }

  process.exitCode = 1;
}
