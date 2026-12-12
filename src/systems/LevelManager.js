import LevelGenerator from '../levels/LevelGenerator.js';
import { GAME_CONSTANTS } from '../config/gameConstants.js';

export default class LevelManager {

    constructor(startingLevel = 1) {
        this.totalLevels =
            GAME_CONSTANTS.LEVELS.TOTAL_LEVELS;

        this.setLevel(startingLevel);
    }

    setLevel(level) {
        const validLevel = Number.isInteger(level)
            ? level
            : 1;

        this.currentLevel = Math.max(
            1,
            Math.min(validLevel, this.totalLevels)
        );

        this.levelData = LevelGenerator.generate(
            this.currentLevel
        );

        return this.levelData;
    }

    getCurrentLevel() {
        return this.currentLevel;
    }

    getLevelData() {
        return this.levelData;
    }

    hasNextLevel() {
        return this.currentLevel < this.totalLevels;
    }

    nextLevel() {
        if (!this.hasNextLevel()) {
            return null;
        }

        return this.setLevel(this.currentLevel + 1);
    }

    restartLevel() {
        return this.setLevel(this.currentLevel);
    }

    isFinalLevel() {
        return this.currentLevel === this.totalLevels;
    }
}