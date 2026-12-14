const fs = require("node:fs");
const path = require("node:path");

const root = process.cwd();

const changes = new Map();

function read(relativePath) {
  const filename = path.join(root, relativePath);

  if (!fs.existsSync(filename)) {
    throw new Error(`File not found: ${relativePath}`);
  }

  if (!changes.has(relativePath)) {
    changes.set(relativePath, fs.readFileSync(filename, "utf8"));
  }

  return changes.get(relativePath);
}

function replaceOnce(relativePath, oldText, newText) {
  const content = read(relativePath);

  const occurrences = content.split(oldText).length - 1;

  if (occurrences !== 1) {
    throw new Error(
      `${relativePath}: expected exactly one matching block, found ${occurrences}.\n` +
        `Search text:\n${oldText}`,
    );
  }

  changes.set(relativePath, content.replace(oldText, newText));
}

function addImport(relativePath, importLine) {
  const content = read(relativePath);

  if (content.includes(importLine)) {
    return;
  }

  const marker = 'import Phaser from "phaser";';

  replaceOnce(relativePath, marker, `${marker}\n\n${importLine}`);
}

const uiImport = 'import UISoundEffects from "../audio/UISoundEffects.js";';

// ==================================================
// MAIN MENU
// ==================================================

{
  const file = "src/scenes/MainMenuScene.js";

  replaceOnce(
    file,
    `this.playButton = new Button(this, 0, 0, {
      text: "PLAY",`,
    `this.playButton = new Button(this, 0, 0, {
      text: "PLAY",
      soundType: "confirm",`,
  );

  replaceOnce(
    file,
    `this.continueButton = new Button(this, 0, 0, {
      text: \`CONTINUE — LEVEL \` + this.stats.highestUnlockedLevel,`,
    `this.continueButton = new Button(this, 0, 0, {
      text: \`CONTINUE — LEVEL \` + this.stats.highestUnlockedLevel,
      soundType: "confirm",`,
  );
}

// ==================================================
// LEVEL SELECTION
// ==================================================

{
  const file = "src/scenes/LevelSelectScene.js";

  addImport(file, uiImport);

  // The level cards are custom Phaser containers,
  // not reusable Button objects.
  // Play audio only after navigation is accepted.

  replaceOnce(
    file,
    `    this.navigateTo("GameScene", { level });
  }

  returnToMenu()`,
    `    UISoundEffects.levelSelect();

    this.navigateTo("GameScene", { level });
  }

  returnToMenu()`,
  );

  // A single implementation covers both button
  // pagination and LEFT / RIGHT keyboard shortcuts.

  replaceOnce(
    file,
    `    this.page = newPage;

    this.render();`,
    `    this.page = newPage;

    UISoundEffects.pageChange();

    this.render();`,
  );

  // Prevent the reusable buttons from also
  // playing a generic click sound.

  replaceOnce(
    file,
    `        text: "‹ PREV",
        fontSize: 13,`,
    `        text: "‹ PREV",
        soundType: "none",
        fontSize: 13,`,
  );

  replaceOnce(
    file,
    `        text: "NEXT ›",
        fontSize: 13,`,
    `        text: "NEXT ›",
        soundType: "none",
        fontSize: 13,`,
  );

  replaceOnce(
    file,
    `      text: "‹ MENU",
      fontSize: 12,`,
    `      text: "‹ MENU",
      soundType: "none",
      fontSize: 12,`,
  );

  replaceOnce(
    file,
    `  returnToMenu() {
    this.navigateTo("MainMenuScene");
  }`,
    `  returnToMenu() {
    if (this.isNavigating || this.transitions?.isBusy()) {
      return;
    }

    UISoundEffects.back();

    this.navigateTo("MainMenuScene");
  }`,
  );
}

// ==================================================
// GAMEPLAY HUD
// ==================================================

{
  const file = "src/ui/GameplayHUD.js";

  replaceOnce(
    file,
    `      text: "‹ LEVELS",

      fontSize: 11,`,
    `      text: "‹ LEVELS",

      soundType: "back",

      fontSize: 11,`,
  );

  // Pause sound is emitted centrally by PauseController
  // so keyboard P / ESC also receive audio feedback.

  replaceOnce(
    file,
    `      text: "Ⅱ PAUSE",

      fontSize: 11,`,
    `      text: "Ⅱ PAUSE",

      soundType: "none",

      fontSize: 11,`,
  );
}

// ==================================================
// PAUSE CONTROLLER
// ==================================================

{
  const file = "src/systems/PauseController.js";

  // PauseController does not currently import Phaser
  // as its first import, so add the UI import separately.

  replaceOnce(
    file,
    `import SettingsManager from "./SettingsManager.js";`,
    `import SettingsManager from "./SettingsManager.js";

${uiImport}`,
  );

  replaceOnce(
    file,
    `    scene.isPaused = true;

    scene.paddle.stop();`,
    `    scene.isPaused = true;

    UISoundEffects.pause();

    scene.paddle.stop();`,
  );
}

// ==================================================
// PAUSE SCENE
// ==================================================

{
  const file = "src/scenes/PauseScene.js";

  addImport(file, uiImport);

  // Reusable buttons use context-specific sounds.
  // The RESUME button itself stays silent because
  // resumeGame() handles its sound for keyboard too.

  replaceOnce(
    file,
    `      () => this.resumeGame(),
    );`,
    `      () => this.resumeGame(),
    );

    this.buttons[this.buttons.length - 1].setSoundType("none");`,
  );

  replaceOnce(
    file,
    `      () => this.restartGame(),
    );`,
    `      () => this.restartGame(),
    );

    this.buttons[this.buttons.length - 1].setSoundType("confirm");`,
  );

  replaceOnce(
    file,
    `      () => this.openLevels(),
    );`,
    `      () => this.openLevels(),
    );

    this.buttons[this.buttons.length - 1].setSoundType("back");`,
  );

  replaceOnce(
    file,
    `      () => this.openMainMenu(),
    );`,
    `      () => this.openMainMenu(),
    );

    this.buttons[this.buttons.length - 1].setSoundType("back");`,
  );

  replaceOnce(
    file,
    `    const gameScene = this.scene.get(this.gameSceneKey);

    const settings = SettingsManager.load();`,
    `    const gameScene = this.scene.get(this.gameSceneKey);

    UISoundEffects.resume();

    const settings = SettingsManager.load();`,
  );
}

// ==================================================
// SETTINGS
// ==================================================

{
  const file = "src/scenes/SettingsScene.js";

  addImport(file, uiImport);

  // Apply sounds directly to reusable buttons.

  replaceOnce(
    file,
    `    this.resetButton = new Button(this, 0, 0, {
      text: "RESET DEFAULTS",`,
    `    this.resetButton = new Button(this, 0, 0, {
      text: "RESET DEFAULTS",
      soundType: "none",`,
  );

  // BACK sound is emitted in goBack(), so ESC
  // and clicking BACK behave identically.
  // The original button text contains a back-arrow
  // character, so configure the button after creation.

  replaceOnce(
    file,
    `  // ==========================================
  // NOTIFICATION
  // ==========================================`,
    `  // ==========================================
  // NOTIFICATION
  // ==========================================`,
  );

  // Locate the back button via its onClick callback.
  replaceOnce(
    file,
    `      onClick: () => {
        this.goBack();
      },
    });`,
    `      onClick: () => {
        this.goBack();
      },
    });

    this.backButton.setSoundType("none");`,
  );

  replaceOnce(
    file,
    `  resetSettings() {
    const result = SettingsManager.reset();`,
    `  resetSettings() {
    const result = SettingsManager.reset();

    if (result.saved) {
      UISoundEffects.success();
    } else {
      UISoundEffects.error();
    }`,
  );

  replaceOnce(
    file,
    `    this.isLeaving = true;

    if (this.overlayMode) {`,
    `    this.isLeaving = true;

    UISoundEffects.back();

    if (this.overlayMode) {`,
  );
}

// ==================================================
// LEVEL INTRO PANEL
// ==================================================

{
  const file = "src/ui/LevelIntroPanel.js";

  replaceOnce(
    file,
    `        text: "START LEVEL",

        width: 280,`,
    `        text: "START LEVEL",

        soundType: "confirm",

        width: 280,`,
  );
}

// ==================================================
// RESULT PANEL
// ==================================================

{
  const file = "src/ui/ResultPanel.js";

  // ResultPanel buttons are dynamically created.
  // Assign specialized sounds after construction.

  replaceOnce(
    file,
    `    this.menuButton = this.addButton(
      "MAIN MENU",
      THEME.COLORS.PANEL_LIGHT,
      THEME.COLORS.BORDER,

      () => {
        this.executeAction(this.result?.onMenu);
      },
    );`,
    `    this.menuButton = this.addButton(
      "MAIN MENU",
      THEME.COLORS.PANEL_LIGHT,
      THEME.COLORS.BORDER,

      () => {
        this.executeAction(this.result?.onMenu);
      },
    );

    this.primaryButton.setSoundType("confirm");
    this.retryButton.setSoundType("confirm");
    this.levelsButton.setSoundType("back");
    this.menuButton.setSoundType("back");`,
  );
}

// ==================================================
// VALIDATE AND WRITE
// ==================================================

console.log(`Validated ${changes.size} files successfully.`);

// Write only after all expected source blocks
// have passed validation.
for (const [relativePath, content] of changes) {
  const filename = path.join(root, relativePath);

  fs.writeFileSync(filename, content, "utf8");

  console.log(`Updated: ${relativePath}`);
}

console.log("\nPhase 7.3.3 navigation audio integration complete.");
