import Brick from "../objects/Brick.js";

import ExplosionEffect from "../effects/ExplosionEffect.js";

import SoundEffects from "../audio/SoundEffects.js";

import { GAME_CONSTANTS } from "../config/gameConstants.js";

import { EXPLOSION_CONFIG } from "../config/brickConfig.js";

export default class BrickManager {
  constructor(scene, levelData) {
    this.scene = scene;

    this.group = scene.physics.add.staticGroup();

    this.bricks = [];

    this.remainingBricks = 0;
    this.totalBricks = 0;
    this.unbreakableBricks = 0;

    this.levelData = levelData;

    this.layout = levelData.layout;

    this.createBricks();
  }

  // ==========================================
  // DIMENSIONS
  // ==========================================

  getDimensions() {
    const columns = this.layout[0].length;

    const rows = this.layout.length;

    const padding = Math.min(16, this.scene.playWidth * 0.035);

    const gap = Math.max(2, Math.min(5, this.scene.playWidth * 0.008));

    const top = this.scene.playTop + GAME_CONSTANTS.LAYOUT.BRICK_TOP_GAP;

    const availableWidth = this.scene.playWidth - padding * 2;

    const availableHeight = this.scene.playHeight - top - 100;

    const brickAreaHeight = Math.max(
      rows * 4 + gap * (rows - 1),
      availableHeight * 0.48,
    );

    const brickWidth = (availableWidth - gap * (columns - 1)) / columns;

    const brickHeight = Math.min(
      30,
      (brickAreaHeight - gap * (rows - 1)) / rows,
    );

    return {
      padding,
      gap,
      top,
      brickWidth,
      brickHeight,
    };
  }

  // ==========================================
  // CREATE BRICKS
  // ==========================================

  createBricks() {
    const dimensions = this.getDimensions();

    this.layout.forEach((row, rowIndex) => {
      row.forEach((brickType, columnIndex) => {
        if (brickType === 0) {
          return;
        }

        const position = this.getPosition(rowIndex, columnIndex, dimensions);

        const brick = new Brick(
          this.scene,
          position.x,
          position.y,
          dimensions.brickWidth,
          dimensions.brickHeight,
          brickType,
        );

        brick.row = rowIndex;

        brick.column = columnIndex;

        if (brick.isMovingBrick()) {
          brick.setMovementPhase(
            (rowIndex * 0.8 + columnIndex * 1.2) % (Math.PI * 2),
          );
        }

        this.group.add(brick);

        this.bricks.push(brick);

        this.totalBricks++;

        if (brick.isBreakable()) {
          this.remainingBricks++;
        } else {
          this.unbreakableBricks++;
        }
      });
    });
  }

  getPosition(row, column, dimensions) {
    const { padding, gap, top, brickWidth, brickHeight } = dimensions;

    return {
      x:
        this.scene.left +
        padding +
        brickWidth / 2 +
        column * (brickWidth + gap),

      y: top + brickHeight / 2 + row * (brickHeight + gap),
    };
  }

  // ==========================================
  // DESTRUCTION RESULT
  // ==========================================

  createDestructionResult() {
    return {
      points: 0,

      destroyedCount: 0,

      explosionCount: 0,

      destroyedBricks: [],
    };
  }

  isValidBrick(brick) {
    return Boolean(brick && brick.active && !brick.isDestroyed);
  }

  // ==========================================
  // BRICK COLLISION
  // ==========================================

  handleHit(brick, damage = 1) {
    const result = this.createDestructionResult();

    if (!this.isValidBrick(brick)) {
      return result;
    }

    const queue = [
      {
        brick,
        damage,
      },
    ];

    let queueIndex = 0;

    let damagedBrick = false;

    let hitUnbreakable = false;

    while (queueIndex < queue.length) {
      const current = queue[queueIndex++];

      const target = current.brick;

      if (!this.isValidBrick(target)) {
        continue;
      }

      // Unbreakable brick.
      if (!target.isBreakable()) {
        target.flashHit();

        hitUnbreakable = true;

        continue;
      }

      const previousHealth = target.health;

      const destroyed = target.hit(current.damage);

      if (!destroyed) {
        if (target.health < previousHealth) {
          damagedBrick = true;
        }

        continue;
      }

      // The brick has been destroyed.
      this.remainingBricks = Math.max(0, this.remainingBricks - 1);

      result.points += target.points;

      result.destroyedCount++;

      result.destroyedBricks.push({
        x: target.x,
        y: target.y,

        row: target.row,
        column: target.column,

        points: target.points,

        brickType: target.brickType,

        guaranteedDrop: target.isRewardBrick(),
      });

      // Reward brick.
      if (target.isRewardBrick()) {
        SoundEffects.rewardBrick();
      }

      // Explosive brick.
      if (target.isExplosiveBrick()) {
        result.explosionCount++;

        ExplosionEffect.play(
          this.scene,
          target.x,
          target.y,
          target.width,
          target.height,
        );

        const neighbors = this.getExplosionTargets(target);

        for (const neighbor of neighbors) {
          queue.push({
            brick: neighbor,

            damage: EXPLOSION_CONFIG.DAMAGE,
          });
        }
      }
    }

    // ======================================
    // AUDIO FEEDBACK
    // ======================================

    if (result.destroyedCount > 0) {
      SoundEffects.brickDestroy();
    } else if (damagedBrick) {
      SoundEffects.brickHit();
    } else if (hitUnbreakable) {
      SoundEffects.unbreakableHit();
    }

    if (result.explosionCount > 0) {
      SoundEffects.explosion();

      this.scene.cameras.main.shake(
        EXPLOSION_CONFIG.CAMERA_SHAKE_DURATION,
        EXPLOSION_CONFIG.CAMERA_SHAKE_INTENSITY,
      );
    }

    return result;
  }

  // ==========================================
  // EXPLOSION TARGETS
  // ==========================================

  getExplosionTargets(sourceBrick) {
    const radius = EXPLOSION_CONFIG.RADIUS;

    return this.getActiveBricks().filter((brick) => {
      if (brick === sourceBrick) {
        return false;
      }

      if (!brick.isBreakable()) {
        return false;
      }

      const rowDistance = Math.abs(brick.row - sourceBrick.row);

      const columnDistance = Math.abs(brick.column - sourceBrick.column);

      return rowDistance <= radius && columnDistance <= radius;
    });
  }

  // ==========================================
  // FIREBALL DESTRUCTION
  // ==========================================

  destroyInstantly(brick) {
    if (!this.isValidBrick(brick) || !brick.isBreakable()) {
      return this.createDestructionResult();
    }

    return this.handleHit(brick, brick.health);
  }

  // ==========================================
  // BRICK QUERIES
  // ==========================================

  getActiveBricks() {
    return this.bricks.filter((brick) => this.isValidBrick(brick));
  }

  getBrickAt(row, column) {
    return this.bricks.find(
      (brick) =>
        this.isValidBrick(brick) &&
        brick.row === row &&
        brick.column === column,
    );
  }

  // ==========================================
  // RESIZE
  // ==========================================

  resize() {
    const dimensions = this.getDimensions();

    for (const brick of this.getActiveBricks()) {
      const position = this.getPosition(brick.row, brick.column, dimensions);

      brick.resizeBrick(
        position.x,
        position.y,
        dimensions.brickWidth,
        dimensions.brickHeight,
      );
    }
  }

  // ==========================================
  // UPDATE
  // ==========================================

  update(delta) {
    for (const brick of this.bricks) {
      if (!this.isValidBrick(brick)) {
        continue;
      }

      if (!brick.isMovingBrick() && !brick.isRegeneratingBrick()) {
        continue;
      }

      const previousHealth = brick.health;

      brick.update(delta);

      // Play regeneration audio only when
      // the brick has actually recovered health.
      if (
        brick.active &&
        brick.isRegeneratingBrick() &&
        brick.health > previousHealth
      ) {
        SoundEffects.brickRegenerate();
      }
    }
  }

  // ==========================================
  // LEVEL COMPLETE
  // ==========================================

  isLevelComplete() {
    return this.remainingBricks === 0;
  }
}
