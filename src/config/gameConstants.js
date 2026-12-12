export const GAME_CONSTANTS = {
    INITIAL_LIVES: 3,

    LAYOUT: {
        HUD_HEIGHT: 85,
        BRICK_TOP_GAP: 15
    },

    BALL: {
        RADIUS: 8,
        INITIAL_SPEED: 380,
        MAX_SPEED: 850,
        SPEED_MULTIPLIER: 1.03,
        SPEED_INCREASE_INTERVAL: 1,
        MIN_HORIZONTAL_RATIO: 0.15,
        MIN_VERTICAL_RATIO: 0.35
    },

    PADDLE: {
        SPEED: 650,
        HEIGHT: 16,
        MIN_WIDTH: 65,
        MAX_WIDTH: 150
    },

    GAME_STATE: {
        READY: 'READY',
        PLAYING: 'PLAYING',
        LIFE_LOST: 'LIFE_LOST',
        GAME_OVER: 'GAME_OVER',
        LEVEL_COMPLETE: 'LEVEL_COMPLETE'
    },

    LEVELS: {
        TOTAL_LEVELS: 200,
        STARTING_LEVEL: 1,
        MIN_BALL_SPEED: 380,
        MAX_STARTING_SPEED: 550,
        SPEED_INCREMENT: 0.85
    },

    POWER_UPS: {
        DROP_CHANCE: 0.20,
        FALL_SPEED: 150,
        WIDTH: 38,
        HEIGHT: 22,
        MAX_LIVES: 5,
        MAX_BALLS: 5,

        TYPES: {
            EXPAND_PADDLE: {
                label: 'Expand Paddle',
                symbol: '<>',
                color: 0x22c55e,
                duration: 15000,
                multiplier: 1.5,
                weight: 20
            },

            SLOW_BALL: {
                label: 'Slow Ball',
                symbol: '<<',
                color: 0x38bdf8,
                duration: 10000,
                multiplier: 0.7,
                weight: 15
            },

            EXTRA_LIFE: {
                label: 'Extra Life',
                symbol: '+1',
                color: 0xec4899,
                duration: 0,
                weight: 5
            },

            DOUBLE_SCORE: {
                label: 'Double Score',
                symbol: 'x2',
                color: 0xeab308,
                duration: 15000,
                multiplier: 2,
                weight: 15
            },

            MULTIBALL: {
                label: 'Multiball',
                symbol: 'x3',
                color: 0xa855f7,
                duration: 0,
                weight: 20
            },

            FIREBALL: {
                label: 'Fireball',
                symbol: 'F',
                color: 0xf97316,
                duration: 8000,
                weight: 15
            },

            MAGNETIC_PADDLE: {
                label: 'Magnetic Paddle',
                symbol: 'M',
                color: 0x14b8a6,
                duration: 15000,
                weight: 10
            }
        }
    },
};