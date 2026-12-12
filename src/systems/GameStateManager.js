import { GAME_CONSTANTS } from '../config/gameConstants.js';

const STATES = GAME_CONSTANTS.GAME_STATE;

export default class GameStateManager {

    constructor() {
        this.reset();
    }

    reset() {
        this.score = 0;
        this.lives = GAME_CONSTANTS.INITIAL_LIVES;
        this.destroyedBricks = 0;
        this.state = STATES.READY;
    }

    addScore(points) {
        this.score += points;
    }

    registerBrickDestroyed() {
        this.destroyedBricks++;

        return (
            this.destroyedBricks %
            GAME_CONSTANTS.BALL.SPEED_INCREASE_INTERVAL
            === 0
        );
    }

    loseLife() {
        this.lives = Math.max(0, this.lives - 1);

        if (this.lives === 0) {
            this.state = STATES.GAME_OVER;
        } else {
            this.state = STATES.LIFE_LOST;
        }

        return this.lives;
    }

    setState(state) {
        this.state = state;
    }

    isReady() {
        return this.state === STATES.READY;
    }

    isPlaying() {
        return this.state === STATES.PLAYING;
    }

    isGameOver() {
        return this.state === STATES.GAME_OVER;
    }

    isLevelComplete() {
        return this.state === STATES.LEVEL_COMPLETE;
    }

    isFinished() {
        return this.isGameOver() || this.isLevelComplete();
    }
}