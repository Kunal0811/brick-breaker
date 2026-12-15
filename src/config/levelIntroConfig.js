export const LEVEL_INTRO_CONFIG = Object.freeze({
  ENABLED: true,

  ANIMATION: Object.freeze({
    ENTER_DURATION: 250,
    EXIT_DURATION: 180,
  }),

  PANEL: Object.freeze({
    MAX_WIDTH: 420,
    MAX_HEIGHT: 440,
    RADIUS: 20,
    DEPTH: 25,
  }),

  COLORS: Object.freeze({
    OVERLAY: 0x020617,
    PANEL: 0x151d30,
    BORDER: 0x334155,
    PRIMARY: 0x38bdf8,
    WHITE: 0xffffff,
    MUTED: 0x64748b,
  }),

  SPECIAL_BRICKS: Object.freeze([
    {
      type: 4,
      name: "Unbreakable",
      symbol: "■",
      color: "#94a3b8",
    },
    {
      type: 5,
      name: "Explosive",
      symbol: "!",
      color: "#f87171",
    },
    {
      type: 6,
      name: "Reward",
      symbol: "★",
      color: "#facc15",
    },
    {
      type: 7,
      name: "Moving",
      symbol: "↔",
      color: "#c084fc",
    },
    {
      type: 8,
      name: "Regenerating",
      symbol: "+",
      color: "#4ade80",
    },
  ]),
});
