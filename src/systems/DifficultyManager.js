export default class DifficultyManager {
  static getDifficulty(level) {
    const value = Math.max(1, Math.floor(Number(level) || 1));

    if (value <= 20) {
      return {
        name: "BEGINNER",
        color: "#4ade80",
        hexColor: 0x4ade80,
        rating: 1,
        description: "Learn the basics",
      };
    }

    if (value <= 50) {
      return {
        name: "EASY",
        color: "#38bdf8",
        hexColor: 0x38bdf8,
        rating: 2,
        description: "Build your skills",
      };
    }

    if (value <= 80) {
      return {
        name: "MEDIUM",
        color: "#facc15",
        hexColor: 0xfacc15,
        rating: 3,
        description: "Stay focused",
      };
    }

    if (value <= 120) {
      return {
        name: "HARD",
        color: "#fb923c",
        hexColor: 0xfb923c,
        rating: 4,
        description: "Test your reflexes",
      };
    }

    if (value <= 160) {
      return {
        name: "EXPERT",
        color: "#f87171",
        hexColor: 0xf87171,
        rating: 5,
        description: "Precision is everything",
      };
    }

    return {
      name: "MASTER",
      color: "#c084fc",
      hexColor: 0xc084fc,
      rating: 6,
      description: "The ultimate challenge",
    };
  }
}
