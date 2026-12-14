export const GAME_MODES = Object.freeze({
  CLASSIC: "classic",

  ENDLESS: "endless",

  TIME_ATTACK: "time_attack",

  SURVIVAL: "survival",

  DAILY_CHALLENGE: "daily_challenge",
});

export const GAME_MODE_CONFIG = Object.freeze({
  [GAME_MODES.CLASSIC]: Object.freeze({
    id: GAME_MODES.CLASSIC,

    name: "Classic",

    icon: "C",

    description: "Complete levels, earn stars and unlock new challenges.",

    color: 0x22d3ee,

    startingLives: 3,

    maxLives: 5,

    timeLimit: null,

    unlimitedLives: false,

    continuousWaves: false,

    progressionEnabled: true,

    powerUpsEnabled: true,

    available: true,
  }),

  [GAME_MODES.ENDLESS]: Object.freeze({
    id: GAME_MODES.ENDLESS,

    name: "Endless",

    icon: "E",

    description: "Clear endless waves of bricks and beat your highest score.",

    color: 0x818cf8,

    startingLives: 3,

    maxLives: 5,

    timeLimit: null,

    unlimitedLives: false,

    continuousWaves: true,

    progressionEnabled: false,

    powerUpsEnabled: true,

    available: true,
  }),

  [GAME_MODES.TIME_ATTACK]: Object.freeze({
    id: GAME_MODES.TIME_ATTACK,

    name: "Time Attack",

    icon: "T",

    description: "Score as many points as possible within 120 seconds.",

    color: 0xfbbf24,

    startingLives: 3,

    maxLives: 5,

    timeLimit: 120,

    unlimitedLives: true,

    continuousWaves: true,

    progressionEnabled: false,

    powerUpsEnabled: true,

    available: true,
  }),

  [GAME_MODES.SURVIVAL]: Object.freeze({
    id: GAME_MODES.SURVIVAL,

    name: "Survival",

    icon: "S",

    description: "Survive increasingly difficult waves with only one life.",

    color: 0xfb7185,

    startingLives: 1,

    maxLives: 1,

    timeLimit: null,

    unlimitedLives: false,

    continuousWaves: true,

    progressionEnabled: false,

    powerUpsEnabled: true,

    available: true,
  }),

  [GAME_MODES.DAILY_CHALLENGE]: Object.freeze({
    id: GAME_MODES.DAILY_CHALLENGE,

    name: "Daily Challenge",

    icon: "D",

    description: "Play a unique challenge that changes every day.",

    color: 0x4ade80,

    startingLives: 3,

    maxLives: 5,

    timeLimit: null,

    unlimitedLives: false,

    continuousWaves: false,

    progressionEnabled: false,

    powerUpsEnabled: true,

    available: true,
  }),
});

export const GAME_MODE_ORDER = Object.freeze([
  GAME_MODES.CLASSIC,

  GAME_MODES.ENDLESS,

  GAME_MODES.TIME_ATTACK,

  GAME_MODES.SURVIVAL,

  GAME_MODES.DAILY_CHALLENGE,
]);
