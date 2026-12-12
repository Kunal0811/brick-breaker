import { GAME_CONSTANTS } from "../config/gameConstants.js";

import { BRICK_TYPES, BRICK_CONFIG } from "../config/brickConfig.js";

export default class LevelGenerator {
  static PATTERNS = [
    "classic",
    "checkerboard",
    "pyramid",
    "diamond",
    "cross",
    "hollow",
    "wave",
    "random",
  ];

  static createRandom(seed) {
    let state = seed >>> 0;

    return () => {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0;

      return state / 4294967296;
    };
  }

  static getDifficulty(level) {
    if (level <= 10) {
      return {
        rows: 3,
        columns: 6,
        maxHealth: 1,
      };
    }

    if (level <= 20) {
      return {
        rows: 4,
        columns: 7,
        maxHealth: 2,
      };
    }

    if (level <= 50) {
      return {
        rows: 5,
        columns: 8,
        maxHealth: 2,
      };
    }

    if (level <= 80) {
      return {
        rows: 6,
        columns: 8,
        maxHealth: 3,
      };
    }

    if (level <= 120) {
      return {
        rows: 6,
        columns: 9,
        maxHealth: 3,
      };
    }

    if (level <= 160) {
      return {
        rows: 7,
        columns: 9,
        maxHealth: 3,
      };
    }

    return {
      rows: 8,
      columns: 10,
      maxHealth: 3,
    };
  }

  static shouldPlaceBrick(pattern, row, column, rows, columns, random) {
    const centerX = (columns - 1) / 2;
    const centerY = (rows - 1) / 2;

    const x = Math.abs(column - centerX) / Math.max(centerX, 1);

    const y = Math.abs(row - centerY) / Math.max(centerY, 1);

    switch (pattern) {
      case "classic":
        return true;

      case "checkerboard":
        return (row + column) % 2 === 0;

      case "pyramid":
        return x <= (row + 1) / rows;

      case "diamond":
        return x + y <= 1.25;

      case "cross":
        return x <= 0.35 || y <= 0.35;

      case "hollow":
        return (
          row === 0 ||
          row === rows - 1 ||
          column === 0 ||
          column === columns - 1
        );

      case "wave": {
        const waveY = centerY + Math.sin(column * 0.9) * centerY * 0.65;

        return Math.abs(row - waveY) <= Math.max(1, rows * 0.25);
      }

      case "random":
        return random() > 0.25;

      default:
        return true;
    }
  }

  static getBrickHealth(level, maxHealth, random) {
    if (maxHealth === 1) return 1;

    const difficulty = Math.min(level / 200, 1);

    const chance = random();

    if (maxHealth >= 3 && chance < 0.1 + difficulty * 0.25) {
      return 3;
    }

    if (chance < 0.35 + difficulty * 0.3) {
      return 2;
    }

    return 1;
  }

  static applySpecialBricks(layout, level, random) {
    const rows = layout.length;
    const columns = layout[0].length;

    const candidates = [];

    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        if (layout[row][column] !== 0) {
          candidates.push({
            row,
            column,
          });
        }
      }
    }

    // Deterministic shuffle.
    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));

      [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
    }

    const total = candidates.length;

    const isStandardBrick = (type) => {
      return (
        type === BRICK_TYPES.NORMAL ||
        type === BRICK_TYPES.STRONG ||
        type === BRICK_TYPES.HEAVY
      );
    };

    const getStandardCandidates = () => {
      return candidates.filter(({ row, column }) =>
        isStandardBrick(layout[row][column]),
      );
    };

    const placeSpecialBricks = (brickType, chance, minimum = 1) => {
      const available = getStandardCandidates();

      const count = Math.min(
        available.length,
        Math.max(minimum, Math.floor(total * chance)),
      );

      for (let i = 0; i < count; i++) {
        const { row, column } = available[i];

        layout[row][column] = brickType;
      }
    };

    // Unbreakable bricks — Level 21 onwards.
    if (level >= 21) {
      const chance = Math.min(0.05 + (level - 21) * 0.0004, 0.12);

      const count = Math.min(
        Math.max(1, Math.floor(total * chance)),
        Math.max(0, total - 1),
      );

      let placed = 0;

      for (const position of candidates) {
        if (placed >= count) break;

        const { row, column } = position;

        if (row === rows - 1) continue;

        const neighbors = [
          [row - 1, column],
          [row + 1, column],
          [row, column - 1],
          [row, column + 1],
        ];

        const adjacent = neighbors.some(
          ([r, c]) => layout[r]?.[c] === BRICK_TYPES.UNBREAKABLE,
        );

        if (adjacent) continue;

        layout[row][column] = BRICK_TYPES.UNBREAKABLE;

        placed++;
      }
    }

    // Reward bricks — Level 41 onwards.
    if (level >= 41) {
      placeSpecialBricks(BRICK_TYPES.REWARD, 0.06);
    }

    // Explosive bricks — Level 61 onwards.
    if (level >= 61) {
      const chance = Math.min(0.05 + (level - 61) * 0.0005, 0.12);

      placeSpecialBricks(BRICK_TYPES.EXPLOSIVE, chance);
    }

    // Moving bricks — Level 81 onwards.
    if (level >= 81) {
      const chance = Math.min(0.05 + (level - 81) * 0.0004, 0.1);

      placeSpecialBricks(BRICK_TYPES.MOVING, chance);
    }

    // Regenerating bricks — Level 121 onwards.
    if (level >= 121) {
      const chance = Math.min(0.04 + (level - 121) * 0.0005, 0.08);

      placeSpecialBricks(BRICK_TYPES.REGENERATING, chance);
    }
  }

  static generate(level) {
    const random = this.createRandom(level * 7919);

    const { rows, columns, maxHealth } = this.getDifficulty(level);

    const pattern =
      level === 1
        ? "classic"
        : this.PATTERNS[(level - 1) % this.PATTERNS.length];

    const layout = [];

    for (let row = 0; row < rows; row++) {
      const brickRow = [];

      for (let column = 0; column < columns; column++) {
        const shouldPlace = this.shouldPlaceBrick(
          pattern,
          row,
          column,
          rows,
          columns,
          random,
        );

        const brickType = shouldPlace
          ? this.getBrickHealth(level, maxHealth, random)
          : 0;

        brickRow.push(brickType);
      }

      layout.push(brickRow);
    }

    if (!layout.some((row) => row.some((type) => type !== 0))) {
      layout[0][0] = BRICK_TYPES.NORMAL;
    }

    this.applySpecialBricks(layout, level, random);

    let totalBricks = 0;
    let breakableBricks = 0;
    let unbreakableBricks = 0;
    let totalHealth = 0;

    for (const row of layout) {
      for (const brickType of row) {
        if (brickType === 0) continue;

        const config = BRICK_CONFIG[brickType];

        totalBricks++;

        if (config.breakable) {
          breakableBricks++;

          totalHealth += config.health;
        } else {
          unbreakableBricks++;
        }
      }
    }

    const settings = GAME_CONSTANTS.LEVELS;

    const ballSpeed = Math.min(
      settings.MIN_BALL_SPEED + (level - 1) * settings.SPEED_INCREMENT,
      settings.MAX_STARTING_SPEED,
    );

    return {
      id: level,
      name: `Level ${level}`,
      pattern,
      rows,
      columns,
      layout,
      totalBricks,
      breakableBricks,
      unbreakableBricks,
      totalHealth,
      ballSpeed,
      lives: GAME_CONSTANTS.INITIAL_LIVES,
    };
  }
}
