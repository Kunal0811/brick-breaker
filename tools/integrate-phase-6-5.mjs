import fs from "node:fs";
import path from "node:path";

const projectRoot = process.cwd();

const gameScenePath = path.join(projectRoot, "src", "scenes", "GameScene.js");

if (!fs.existsSync(gameScenePath)) {
  throw new Error(
    "GameScene.js not found. Run this script from the brick-breaker root folder.",
  );
}

let source = fs.readFileSync(gameScenePath, "utf8").replace(/\r\n/g, "\n");

if (source.includes('import ResultPanel from "../ui/ResultPanel.js"')) {
  console.log("Phase 6.5 is already integrated.");
  process.exit(0);
}

function replaceOnce(oldText, newText, label) {
  if (!source.includes(oldText)) {
    throw new Error(`Integration failed: ${label} was not found.`);
  }

  source = source.replace(oldText, newText);
}

function replaceSection(startMarker, endMarker, replacement, label) {
  const start = source.indexOf(startMarker);
  const end = source.indexOf(endMarker, start + startMarker.length);

  if (start === -1 || end === -1) {
    throw new Error(`Integration failed: ${label} section not found.`);
  }

  source = source.slice(0, start) + replacement + source.slice(end);
}

// --------------------------------------------------
// 1. IMPORT RESULT COMPONENTS
// --------------------------------------------------

replaceOnce(
  'import PauseController from "../systems/PauseController.js";',
  `import PauseController from "../systems/PauseController.js";
import SettingsManager from "../systems/SettingsManager.js";
import ResultPanel from "../ui/ResultPanel.js";
import ConfettiEffect from "../effects/ConfettiEffect.js";`,
  "Imports",
);

// --------------------------------------------------
// 2. INITIALIZE RESULT STATE
// --------------------------------------------------

replaceOnce(
  "    this.isLeaving = false;",
  `    this.isLeaving = false;
    this.resultVisible = false;`,
  "Result state",
);

// --------------------------------------------------
// 3. DISABLE OLD GAME-OVER INPUT HANDLING
// --------------------------------------------------

replaceSection(
  "    // Continue to the next level.",
  "    // Launch the initial ball.",
  `    // Result navigation is controlled by ResultPanel.

`,
  "Old result input",
);

replaceOnce(
  `  handleAction() {
    if (this.isLeaving) return;`,
  `  handleAction() {
    if (this.isLeaving || this.gameState.isFinished()) return;`,
  "Gameplay action guard",
);

// --------------------------------------------------
// 4. REPLACE OLD RESULT OVERLAY
// --------------------------------------------------

replaceSection(
  "    // Result screen background.",
  "    // Active power-up countdown indicators.",
  `    // Professional victory and defeat screens.
    this.resultPanel = new ResultPanel(this);
    this.confettiEffect = new ConfettiEffect(this);

`,
  "Result overlay",
);

// --------------------------------------------------
// 5. INTEGRATE VICTORY AND GAME-OVER LOGIC
// --------------------------------------------------

replaceSection(
  "  showResult(",
  "  // ==========================================\n  // RESPONSIVE RESIZE",
  `  showResult(data) {
    if (this.resultVisible) return;

    this.resultVisible = true;

    // Stop all active balls.
    for (const ball of this.ballManager.getBalls()) {
      ball.stop();

      if (ball.body) {
        ball.body.enable = false;
      }

      ball.setVisible(false);
    }

    this.visualEffects?.clearTrails();

    // Clear balls after the active physics callback.
    this.time.delayedCall(0, () => {
      if (!this.isLeaving) {
        this.ballManager.clearBalls();
      }
    });

    this.paddle.stop();

    this.powerUpManager.clearAll();

    this.instructionText.setVisible(false);
    this.powerUpIndicator.setVisible(false);

    // Disable gameplay navigation behind the result.
    this.hud.backButton.setEnabled(false);
    this.hud.pauseButton.setEnabled(false);

    const visualEffectsEnabled = SettingsManager.get(
      "visualEffectsEnabled",
    );

    this.resultPanel.show({
      ...data,
      animate: visualEffectsEnabled,
    });

    this.updateHUD();

    this.hud.backButton.setEnabled(false);
    this.hud.pauseButton.setEnabled(false);

    if (data.won && visualEffectsEnabled) {
      this.confettiEffect.celebrate();
    }
  }

  // ------------------------------------------
  // GAME OVER
  // ------------------------------------------

  gameOver() {
    if (this.resultVisible) return;

    this.gameState.setState(STATES.GAME_OVER);

    const level = this.levelManager.getCurrentLevel();

    const previous = ProgressManager.getLevelProgress(level);

    const totalBricks = this.levelData.breakableBricks;

    this.showResult({
      won: false,

      level,

      title: "GAME OVER",

      primaryText: "RETRY LEVEL",

      score: this.gameState.score,

      bestScore: previous.bestScore,

      destroyedBricks: Math.min(
        this.gameState.destroyedBricks,
        totalBricks,
      ),

      totalBricks,

      onPrimary: () => this.restartCurrentLevel(),

      onRetry: () => this.restartCurrentLevel(),

      onLevels: () => this.returnToLevels(),

      onMenu: () => this.returnToMainMenu(),
    });
  }

  // ------------------------------------------
  // LEVEL COMPLETE
  // ------------------------------------------

  completeLevel() {
    if (
      this.resultVisible ||
      this.gameState.isLevelComplete()
    ) {
      return;
    }

    this.gameState.setState(STATES.LEVEL_COMPLETE);

    const level = this.levelManager.getCurrentLevel();

    const score = this.gameState.score;

    const lives = this.gameState.lives;

    const previous = ProgressManager.getLevelProgress(level);

    // Save progress before showing the result.
    const progress = ProgressManager.completeLevel(
      level,
      score,
      lives,
    );

    const finalLevel = this.levelManager.isFinalLevel();

    const totalBricks = this.levelData.breakableBricks;

    this.showResult({
      won: true,

      level,

      title: finalLevel
        ? "ALL LEVELS COMPLETE!"
        : "LEVEL COMPLETE!",

      primaryText: finalLevel
        ? "LEVEL SELECTION"
        : "NEXT LEVEL",

      score,

      bestScore: Math.max(
        previous.bestScore,
        score,
      ),

      newRecord:
        progress?.saved === true &&
        score > previous.bestScore,

      stars: Math.max(
        1,
        Math.min(3, lives),
      ),

      lives,

      destroyedBricks: totalBricks,

      totalBricks,

      saved: progress?.saved === true,

      onPrimary: () => {
        if (finalLevel) {
          this.returnToLevels();
          return;
        }

        const nextLevel = level + 1;

        if (ProgressManager.isUnlocked(nextLevel)) {
          this.navigateToLevel(nextLevel);
        } else {
          // Do not enter a locked level if saving failed.
          this.returnToLevels();
        }
      },

      onRetry: () => this.restartCurrentLevel(),

      onLevels: () => this.returnToLevels(),

      onMenu: () => this.returnToMainMenu(),
    });
  }

  // ------------------------------------------
  // RESULT NAVIGATION
  // ------------------------------------------

  navigateToLevel(level) {
    if (this.isLeaving) return;

    this.isLeaving = true;

    this.scene.restart({ level });
  }

  restartCurrentLevel() {
    this.navigateToLevel(
      this.levelManager.getCurrentLevel(),
    );
  }

  returnToMainMenu() {
    if (this.isLeaving) return;

    this.isLeaving = true;

    this.scene.start("MainMenuScene");
  }

  // ==========================================
`,
  "Result logic",
);

// --------------------------------------------------
// 6. RESPONSIVE RESULT SCREEN
// --------------------------------------------------

replaceSection(
  "    // Resize result screen.",
  "    // Remove falling power-ups.",
  `    // Adapt result panel to the new screen dimensions.
    this.resultPanel?.layout();

`,
  "Responsive result layout",
);

// Keep HUD buttons disabled after resizing a result screen.
replaceOnce(
  `    this.updateHUD();
  }

  // ==========================================
  // SCENE CLEANUP`,
  `    this.updateHUD();

    if (this.resultVisible) {
      this.hud.backButton.setEnabled(false);
      this.hud.pauseButton.setEnabled(false);
    }
  }

  // ==========================================
  // SCENE CLEANUP`,
  "Result HUD resize protection",
);

// --------------------------------------------------
// 7. CLEAN UP CONFETTI
// --------------------------------------------------

replaceOnce(
  "    // Destroy visual effect resources.",
  `    this.confettiEffect?.destroy();
    this.confettiEffect = null;

    // Destroy visual effect resources.`,
  "Confetti cleanup",
);

// --------------------------------------------------
// 8. RESULT SCREEN KEYBOARD INPUT
// --------------------------------------------------

replaceOnce(
  `  update(time, delta) {
    if (this.isLeaving || this.isPaused) {
      return;
    }`,
  `  update(time, delta) {
    if (this.isLeaving || this.isPaused) {
      return;
    }

    if (this.resultVisible) {
      this.confettiEffect?.update(delta);

      // SPACE activates the main result button.
      if (
        Phaser.Input.Keyboard.JustDown(
          this.keys.space,
        )
      ) {
        this.resultPanel.executePrimaryAction();
      }

      // ESC returns to level selection.
      else if (
        Phaser.Input.Keyboard.JustDown(
          this.keys.escape,
        )
      ) {
        this.returnToLevels();
      }

      return;
    }`,
  "Result keyboard controls",
);

// --------------------------------------------------
// 9. SAVE THE UPDATED FILE
// --------------------------------------------------

fs.writeFileSync(gameScenePath, source, "utf8");

console.log("");
console.log("==========================================");
console.log("PHASE 6.5 INTEGRATION COMPLETE");
console.log("==========================================");
console.log("");
console.log("Updated: src/scenes/GameScene.js");
console.log("");
console.log("Features:");
console.log("- Animated victory screen");
console.log("- Game-over screen");
console.log("- Personal best scores");
console.log("- Three-star ratings");
console.log("- Confetti celebrations");
console.log("- Next level navigation");
console.log("- Retry level navigation");
console.log("- Main menu navigation");
console.log("- Responsive result layout");
console.log("- Visual effects settings support");
console.log("");
