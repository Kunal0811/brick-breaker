import Phaser from "phaser";
import BrickManager from "./BrickManager.js";
import Brick from "../objects/Brick.js";
import { BRICK_TYPES } from "../config/brickConfig.js";
import { GAME_CONSTANTS } from "../config/gameConstants.js";

// A rolling grid: five new rows enter from the top whenever two
// or fewer occupied rows remain. No level-complete state is used.
export default class InfiniteBrickManager extends BrickManager {
  constructor(scene) {
    const columns = scene.playWidth < 420 ? 7 : 9;
    super(scene, { layout: [Array(columns).fill(0)] });
    this.columns = columns;
    this.batchCount = 0;
    this.refilling = false;
    this.movementTween = null;
    this.populate(false);
  }

  getDimensions() {
    const columns = this.columns ?? this.layout[0].length;
    const padding = Math.min(16, this.scene.playWidth * 0.035);
    const gap = Phaser.Math.Clamp(this.scene.playWidth * 0.008, 2, 5);
    const top = this.scene.playTop + GAME_CONSTANTS.LAYOUT.BRICK_TOP_GAP;
    const safeHeight = Math.max(75, this.scene.paddle.y - 55 - top);
    const brickHeight = Phaser.Math.Clamp(safeHeight / 12 - gap, 7, 26);
    return {
      padding, gap, top,
      brickWidth: (this.scene.playWidth - padding * 2 - gap * (columns - 1)) / columns,
      brickHeight,
    };
  }

  chooseType() {
    const depth = this.batchCount;
    const roll = Math.random();
    if (depth > 5 && roll < 0.035) return BRICK_TYPES.REGENERATING;
    if (depth > 4 && roll < 0.075) return BRICK_TYPES.MOVING;
    if (depth > 2 && roll < 0.13) return BRICK_TYPES.EXPLOSIVE;
    if (roll < 0.19) return BRICK_TYPES.REWARD;
    if (depth > 3 && roll < Math.min(0.19 + depth * 0.012, 0.36)) {
      return BRICK_TYPES.HEAVY;
    }
    if (depth > 1 && roll < 0.51) return BRICK_TYPES.STRONG;
    return BRICK_TYPES.NORMAL;
  }

  createRow(row, startingOffset = 0) {
    const dimensions = this.getDimensions();
    const density = Phaser.Math.FloatBetween(0.55, 0.86);
    const chosen = new Set();
    for (let column = 0; column < this.columns; column++) {
      if (Math.random() < density) chosen.add(column);
    }
    while (chosen.size < Math.min(3, this.columns)) {
      chosen.add(Phaser.Math.Between(0, this.columns - 1));
    }
    for (const column of chosen) {
      const target = this.getPosition(row, column, dimensions);
      const brick = new Brick(
        this.scene, target.x, target.y + startingOffset,
        dimensions.brickWidth, dimensions.brickHeight, this.chooseType(),
      );
      brick.row = row;
      brick.column = column;
      if (brick.isMovingBrick()) {
        brick.setMovementPhase((row * 0.8 + column * 1.2) % (Math.PI * 2));
      }
      this.group.add(brick);
      this.bricks.push(brick);
      this.totalBricks++;
      if (brick.isBreakable()) this.remainingBricks++;
      else this.unbreakableBricks++;
    }
  }

  occupiedRows() {
    return new Set(this.getActiveBricks().map((brick) => brick.row)).size;
  }

  populate(animated = true) {
    this.batchCount++;
    const oldBricks = this.getActiveBricks();
    const dimensions = this.getDimensions();
    const shift = 5 * (dimensions.brickHeight + dimensions.gap);
    const moves = [];
    const previous = new Set(oldBricks);

    for (const brick of oldBricks) {
      const fromY = brick.baseY;
      brick.row += 5;
      moves.push({ brick, fromY, toY: fromY + shift });
    }
    const startIndex = this.bricks.length;
    for (let row = 0; row < 5; row++) this.createRow(row, animated ? -shift : 0);
    if (animated) {
      for (const brick of this.bricks.slice(startIndex)) {
        if (!previous.has(brick)) {
          moves.push({ brick, fromY: brick.baseY, toY: brick.baseY + shift });
        }
      }
    }
    if (!animated) {
      this.refilling = false;
      return;
    }
    const progress = { value: 0 };
    this.movementTween = this.scene.tweens.add({
      targets: progress,
      value: 1,
      duration: 550,
      ease: "Cubic.easeOut",
      onUpdate: () => {
        for (const item of moves) {
          if (!item.brick.active || item.brick.isDestroyed) continue;
          const y = Phaser.Math.Linear(item.fromY, item.toY, progress.value);
          item.brick.baseY = y;
          item.brick.setPosition(item.brick.baseX, y);
          item.brick.body?.updateFromGameObject();
          item.brick.updateTextPositions();
        }
      },
      onComplete: () => {
        this.movementTween = null;
        this.refilling = false;
        this.scene.updateHUD();
      },
    });
  }

  maybeRefill() {
    if (this.refilling || this.scene.isLeaving || !this.scene.gameState.isPlaying()) return;
    if (this.occupiedRows() > 2) return;
    this.refilling = true;
    // Create physics bodies outside the collision callback.
    this.scene.time.delayedCall(0, () => {
      if (this.scene.isLeaving || this.scene.gameState.isFinished()) return;
      const dimensions = this.getDimensions();
      const pitch = dimensions.brickHeight + dimensions.gap;
      const danger = this.scene.paddle.y - this.scene.paddle.height / 2 - 36;
      const overflow = this.getActiveBricks().some(
        (brick) => dimensions.top + (brick.row + 5) * pitch + dimensions.brickHeight > danger,
      );
      if (overflow) {
        this.refilling = false;
        this.scene.handleBrickOverflow();
        return;
      }
      this.bricks = this.getActiveBricks();
      this.populate(true);
      this.scene.levelData.breakableBricks = this.totalBricks;
      this.scene.updateHUD();
    });
  }

  resetField() {
    if (this.movementTween) {
      this.movementTween.stop();
      this.movementTween = null;
    }
    this.group.clear(true, true);
    this.bricks = [];
    this.remainingBricks = 0;
    this.totalBricks = 0;
    this.unbreakableBricks = 0;
    this.refilling = false;
    this.populate(false);
    this.scene.levelData.breakableBricks = this.totalBricks;
  }

  isLevelComplete() {
    return false;
  }

  resize() {
    if (this.movementTween) {
      this.movementTween.stop();
      this.movementTween = null;
      this.refilling = false;
    }
    const oldColumns = this.columns;
    this.columns = this.scene.playWidth < 420 ? 7 : 9;
    // Keep existing column indices/spacing until next new run to avoid
    // losing active bricks on device rotation.
    this.columns = Math.max(oldColumns, this.columns);
    const dimensions = this.getDimensions();
    for (const brick of this.getActiveBricks()) {
      const position = this.getPosition(brick.row, brick.column, dimensions);
      brick.resizeBrick(position.x, position.y, dimensions.brickWidth, dimensions.brickHeight);
    }
  }

  update(delta) {
    super.update(delta);
    this.maybeRefill();
  }
}
