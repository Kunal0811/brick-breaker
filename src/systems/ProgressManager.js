
import { GAME_CONSTANTS } from '../config/gameConstants.js';

export default class ProgressManager {

    static STORAGE_KEY = 'brick-breaker-progress-v1';

    static createDefaultProgress() {
        return {
            version: 1,
            highestUnlockedLevel: 1,
            levels: {}
        };
    }

    static load() {
        try {
            const saved = localStorage.getItem(
                this.STORAGE_KEY
            );

            if (!saved) {
                return this.createDefaultProgress();
            }

            const data = JSON.parse(saved);

            if (
                data?.version !== 1 ||
                !Number.isInteger(data.highestUnlockedLevel) ||
                !data.levels ||
                typeof data.levels !== 'object'
            ) {
                return this.createDefaultProgress();
            }

            data.highestUnlockedLevel = Math.max(
                1,
                Math.min(
                    data.highestUnlockedLevel,
                    GAME_CONSTANTS.LEVELS.TOTAL_LEVELS
                )
            );

            return data;

        } catch (error) {
            console.warn('Unable to load progress:', error);

            return this.createDefaultProgress();
        }
    }

    static save(progress) {
        try {
            localStorage.setItem(
                this.STORAGE_KEY,
                JSON.stringify(progress)
            );

            return true;

        } catch (error) {
            console.warn('Unable to save progress:', error);

            return false;
        }
    }

    static isUnlocked(level) {
        const progress = this.load();

        return (
            Number.isInteger(level) &&
            level >= 1 &&
            level <= progress.highestUnlockedLevel
        );
    }

    static getLevelProgress(level) {
        const progress = this.load();

        return progress.levels[level] || {
            completed: false,
            stars: 0,
            bestScore: 0
        };
    }

    static completeLevel(level, score, lives) {
        if (!this.isUnlocked(level)) return null;

        const progress = this.load();

        const previous = progress.levels[level] || {
            completed: false,
            stars: 0,
            bestScore: 0
        };

        const stars = Math.max(
            1,
            Math.min(3, lives)
        );

        progress.levels[level] = {
            completed: true,
            stars: Math.max(previous.stars, stars),
            bestScore: Math.max(previous.bestScore, score)
        };

        progress.highestUnlockedLevel = Math.max(
            progress.highestUnlockedLevel,
            Math.min(
                level + 1,
                GAME_CONSTANTS.LEVELS.TOTAL_LEVELS
            )
        );

        const saved = this.save(progress);

        return {
            ...progress.levels[level],
            saved
        };
    }

    static getStats() {
        const progress = this.load();

        const completed = Object.values(
            progress.levels
        ).filter(level => level.completed);

        return {
            completedLevels: completed.length,

            totalStars: completed.reduce(
                (total, level) => total + level.stars,
                0
            ),

            totalScore: completed.reduce(
                (total, level) => total + level.bestScore,
                0
            ),

            highestUnlockedLevel:
                progress.highestUnlockedLevel
        };
    }

    static resetProgress() {
        return this.save(
            this.createDefaultProgress()
        );
    }
}
