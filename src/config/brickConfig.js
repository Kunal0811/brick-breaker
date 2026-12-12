export const BRICK_TYPES = Object.freeze({
  NORMAL: 1,
  STRONG: 2,
  HEAVY: 3,
  UNBREAKABLE: 4,
  EXPLOSIVE: 5,
  REWARD: 6,
  MOVING: 7,
  REGENERATING: 8,
});

export const BRICK_CONFIG = {
  [BRICK_TYPES.NORMAL]: {
    name: "Normal",
    health: 1,
    points: 10,
    color: 0x38bdf8,
    breakable: true,
    symbol: "",
  },

  [BRICK_TYPES.STRONG]: {
    name: "Strong",
    health: 2,
    points: 20,
    color: 0xf59e0b,
    breakable: true,
    symbol: "",
  },

  [BRICK_TYPES.HEAVY]: {
    name: "Heavy",
    health: 3,
    points: 30,
    color: 0xef4444,
    breakable: true,
    symbol: "",
  },

  [BRICK_TYPES.UNBREAKABLE]: {
    name: "Unbreakable",
    health: Infinity,
    points: 0,
    color: 0x64748b,
    breakable: false,
    symbol: "■",
  },

  [BRICK_TYPES.EXPLOSIVE]: {
    name: "Explosive",
    health: 1,
    points: 40,
    color: 0xdc2626,
    breakable: true,
    symbol: "!",
  },

  [BRICK_TYPES.REWARD]: {
    name: "Reward",
    health: 1,
    points: 30,
    color: 0xca8a04,
    breakable: true,
    symbol: "★",
  },

  [BRICK_TYPES.MOVING]: {
    name: "Moving",
    health: 2,
    points: 40,
    color: 0x9333ea,
    breakable: true,
    symbol: "↔",
  },

  [BRICK_TYPES.REGENERATING]: {
    name: "Regenerating",
    health: 3,
    points: 50,
    color: 0x059669,
    breakable: true,
    symbol: "+",
  },
};

export const EXPLOSION_CONFIG = Object.freeze({
  RADIUS: 1,
  DAMAGE: 1,
  ANIMATION_DURATION: 350,
  PARTICLE_COUNT: 12,
  COLOR: 0xf97316,
  FLASH_COLOR: 0xfef08a,
  CAMERA_SHAKE_DURATION: 100,
  CAMERA_SHAKE_INTENSITY: 0.003,
});

export const MOVING_BRICK_CONFIG = Object.freeze({
  SPEED: 1.8,
  WIDTH_RATIO: 0.65,
  MOVEMENT_RATIO: 0.9,
});

export const REGENERATING_BRICK_CONFIG = Object.freeze({
  REGENERATION_DELAY: 5000,
  HEAL_AMOUNT: 1,
  HEAL_FLASH_DURATION: 250,
  HEAL_COLOR: 0x86efac,
});
