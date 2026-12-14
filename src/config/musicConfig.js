export const MUSIC_CONFIG = Object.freeze({
  TRANSITIONS: Object.freeze({
    ENABLED: true,

    FADE_IN_DURATION: 600,

    FADE_OUT_DURATION: 400,

    SWITCH_FADE_OUT: 350,

    SWITCH_FADE_IN: 600,

    UPDATE_INTERVAL: 20,
  }),

  INTENSITY: Object.freeze({
    NORMAL: 1,

    MENU: 1,

    GAMEPLAY: 1,

    PAUSED: 0.35,

    SETTINGS: 0.45,

    LEVEL_INTRO: 0.65,

    LEVEL_COMPLETE: 0.2,

    GAME_OVER: 0.2,
  }),

  DUCKING: Object.freeze({
    FADE_DURATION: 250,

    RESTORE_DURATION: 500,
  }),
});
