import AudioManager from "../systems/AudioManager.js";

export default class SoundEffects {
  static get audio() {
    return AudioManager.getInstance();
  }

  // ==========================================
  // BALL LAUNCH
  // ==========================================

  static ballLaunch() {
    const audio = this.audio;

    if (!audio.canPlaySound("ballLaunch", 100)) {
      return;
    }

    audio.playTone({
      frequency: 320,
      endFrequency: 850,
      duration: 0.16,
      type: "triangle",
      volume: 0.28,
    });
  }

  // ==========================================
  // PADDLE HIT
  // ==========================================

  static paddleHit() {
    const audio = this.audio;

    if (!audio.canPlaySound("paddleHit", 45)) {
      return;
    }

    audio.playTone({
      frequency: 240,
      endFrequency: 420,
      duration: 0.065,
      type: "triangle",
      volume: 0.3,
    });
  }

  // ==========================================
  // WALL HIT
  // ==========================================

  static wallHit() {
    const audio = this.audio;

    if (!audio.canPlaySound("wallHit", 50)) {
      return;
    }

    audio.playTone({
      frequency: 190,
      endFrequency: 130,
      duration: 0.045,
      type: "sine",
      volume: 0.16,
    });
  }

  // ==========================================
  // NORMAL BRICK HIT
  // ==========================================

  static brickHit() {
    const audio = this.audio;

    if (!audio.canPlaySound("brickHit", 40)) {
      return;
    }

    audio.playTone({
      frequency: 520,
      endFrequency: 360,
      duration: 0.075,
      type: "triangle",
      volume: 0.24,
    });
  }

  // ==========================================
  // BRICK DESTROYED
  // ==========================================

  static brickDestroy() {
    const audio = this.audio;

    if (!audio.canPlaySound("brickDestroy", 35)) {
      return;
    }

    audio.playTone({
      frequency: 650,
      endFrequency: 1050,
      duration: 0.09,
      type: "triangle",
      volume: 0.25,
    });

    audio.playNoise({
      duration: 0.045,
      frequency: 2200,
      filterType: "highpass",
      volume: 0.07,
    });
  }

  // ==========================================
  // UNBREAKABLE BRICK
  // ==========================================

  static unbreakableHit() {
    const audio = this.audio;

    if (!audio.canPlaySound("unbreakableHit", 70)) {
      return;
    }

    audio.playTone({
      frequency: 150,
      endFrequency: 85,
      duration: 0.1,
      type: "square",
      volume: 0.12,
    });

    audio.playTone({
      frequency: 620,
      duration: 0.045,
      type: "sine",
      volume: 0.08,
    });
  }

  // ==========================================
  // EXPLOSIVE BRICK
  // ==========================================

  static explosion() {
    const audio = this.audio;

    if (!audio.canPlaySound("explosion", 120)) {
      return;
    }

    audio.playNoise({
      duration: 0.35,
      frequency: 550,
      filterType: "lowpass",
      volume: 0.4,
    });

    audio.playTone({
      frequency: 110,
      endFrequency: 35,
      duration: 0.3,
      type: "sine",
      volume: 0.35,
    });
  }

  // ==========================================
  // REWARD BRICK
  // ==========================================

  static rewardBrick() {
    const audio = this.audio;

    if (!audio.canPlaySound("rewardBrick", 100)) {
      return;
    }

    audio.playMelody([659.25, 880, 1174.66], {
      type: "triangle",
      noteDuration: 0.075,
      gap: 0.01,
      volume: 0.23,
    });
  }

  // ==========================================
  // REGENERATING BRICK
  // ==========================================

  static brickRegenerate() {
    const audio = this.audio;

    if (!audio.canPlaySound("brickRegenerate", 180)) {
      return;
    }

    audio.playTone({
      frequency: 280,
      endFrequency: 560,
      duration: 0.18,
      type: "sine",
      volume: 0.15,
    });
  }

  // ==========================================
  // POWER-UP DROP
  // ==========================================

  static powerUpDrop() {
    const audio = this.audio;

    if (!audio.canPlaySound("powerUpDrop", 100)) {
      return;
    }

    audio.playTone({
      frequency: 880,
      endFrequency: 440,
      duration: 0.15,
      type: "triangle",
      volume: 0.15,
    });
  }

  // ==========================================
  // GENERIC POWER-UP COLLECTION
  // ==========================================

  static powerUpCollect() {
    const audio = this.audio;

    if (!audio.canPlaySound("powerUpCollect", 100)) {
      return;
    }

    audio.playMelody([523.25, 659.25, 783.99], {
      type: "triangle",
      noteDuration: 0.09,
      gap: 0.015,
      volume: 0.25,
    });
  }

  // ==========================================
  // EXPAND PADDLE
  // ==========================================

  static expandPaddle() {
    const audio = this.audio;

    if (!audio.canPlaySound("expandPaddle", 150)) {
      return;
    }

    audio.playTone({
      frequency: 180,
      endFrequency: 650,
      duration: 0.3,
      type: "triangle",
      volume: 0.28,
    });
  }

  // ==========================================
  // SLOW BALL
  // ==========================================

  static slowBall() {
    const audio = this.audio;

    if (!audio.canPlaySound("slowBall", 150)) {
      return;
    }

    audio.playTone({
      frequency: 780,
      endFrequency: 220,
      duration: 0.35,
      type: "sine",
      volume: 0.3,
    });
  }

  // ==========================================
  // EXTRA LIFE
  // ==========================================

  static extraLife() {
    const audio = this.audio;

    if (!audio.canPlaySound("extraLife", 200)) {
      return;
    }

    audio.playMelody([523.25, 659.25, 783.99, 1046.5], {
      type: "triangle",
      noteDuration: 0.12,
      gap: 0.02,
      volume: 0.3,
    });
  }

  // ==========================================
  // DOUBLE SCORE
  // ==========================================

  static doubleScore() {
    const audio = this.audio;

    if (!audio.canPlaySound("doubleScore", 150)) {
      return;
    }

    audio.playMelody([659.25, 987.77, 1318.51], {
      type: "sine",
      noteDuration: 0.1,
      gap: 0.015,
      volume: 0.3,
    });
  }

  // ==========================================
  // MULTIBALL
  // ==========================================

  static multiball() {
    const audio = this.audio;

    if (!audio.canPlaySound("multiball", 150)) {
      return;
    }

    audio.playTone({
      frequency: 350,
      endFrequency: 800,
      duration: 0.2,
      type: "triangle",
      volume: 0.2,
    });

    audio.playTone({
      frequency: 500,
      endFrequency: 1100,
      duration: 0.2,
      type: "triangle",
      volume: 0.2,
      delay: 0.07,
    });

    audio.playTone({
      frequency: 650,
      endFrequency: 1400,
      duration: 0.2,
      type: "triangle",
      volume: 0.2,
      delay: 0.14,
    });
  }

  // ==========================================
  // FIREBALL
  // ==========================================

  static fireball() {
    const audio = this.audio;

    if (!audio.canPlaySound("fireball", 150)) {
      return;
    }

    audio.playNoise({
      duration: 0.3,
      frequency: 850,
      filterType: "lowpass",
      volume: 0.22,
    });

    audio.playTone({
      frequency: 150,
      endFrequency: 700,
      duration: 0.28,
      type: "sawtooth",
      volume: 0.12,
    });
  }

  // ==========================================
  // MAGNETIC PADDLE
  // ==========================================

  static magneticPaddle() {
    const audio = this.audio;

    if (!audio.canPlaySound("magneticPaddle", 150)) {
      return;
    }

    audio.playTone({
      frequency: 440,
      endFrequency: 660,
      duration: 0.18,
      type: "sine",
      volume: 0.2,
    });

    audio.playTone({
      frequency: 660,
      endFrequency: 440,
      duration: 0.18,
      type: "sine",
      volume: 0.2,
      delay: 0.18,
    });
  }

  // ==========================================
  // MAGNETIC BALL CATCH
  // ==========================================

  static magneticCatch() {
    const audio = this.audio;

    if (!audio.canPlaySound("magneticCatch", 100)) {
      return;
    }

    audio.playTone({
      frequency: 600,
      endFrequency: 200,
      duration: 0.12,
      type: "sine",
      volume: 0.22,
    });
  }

  // ==========================================
  // POWER-UP EXPIRED
  // ==========================================

  static powerUpExpired() {
    const audio = this.audio;

    if (!audio.canPlaySound("powerUpExpired", 200)) {
      return;
    }

    audio.playMelody([440, 329.63], {
      type: "sine",
      noteDuration: 0.1,
      gap: 0.015,
      volume: 0.15,
    });
  }

  // ==========================================
  // POWER-UP SOUND SELECTOR
  // ==========================================

  static playPowerUp(type) {
    switch (type) {
      case "EXPAND_PADDLE":
        this.expandPaddle();
        break;

      case "SLOW_BALL":
        this.slowBall();
        break;

      case "EXTRA_LIFE":
        this.extraLife();
        break;

      case "DOUBLE_SCORE":
        this.doubleScore();
        break;

      case "MULTIBALL":
        this.multiball();
        break;

      case "FIREBALL":
        this.fireball();
        break;

      case "MAGNETIC_PADDLE":
        this.magneticPaddle();
        break;

      default:
        this.powerUpCollect();
        break;
    }
  }

  // ==========================================
  // LIFE LOST
  // ==========================================

  static lifeLost() {
    const audio = this.audio;

    if (!audio.canPlaySound("lifeLost", 500)) {
      return;
    }

    audio.playMelody([440, 349.23, 261.63, 174.61], {
      type: "triangle",
      noteDuration: 0.13,
      gap: 0.025,
      volume: 0.3,
    });
  }

  // ==========================================
  // LEVEL START
  // ==========================================

  static levelStart() {
    const audio = this.audio;

    if (!audio.canPlaySound("levelStart", 300)) {
      return;
    }

    audio.playMelody([392, 523.25, 783.99], {
      type: "triangle",
      noteDuration: 0.11,
      gap: 0.025,
      volume: 0.25,
    });
  }

  // ==========================================
  // LEVEL COMPLETE
  // ==========================================

  static levelComplete() {
    const audio = this.audio;

    if (!audio.canPlaySound("levelComplete", 1000)) {
      return;
    }

    audio.playMelody(
      [
        523.25,
        659.25,
        783.99,
        1046.5,
        783.99,
        1046.5,
        {
          frequency: 1318.51,
          duration: 0.35,
        },
      ],
      {
        type: "triangle",
        noteDuration: 0.13,
        gap: 0.025,
        volume: 0.28,
      },
    );
  }

  // ==========================================
  // GAME OVER
  // ==========================================

  static gameOver() {
    const audio = this.audio;

    if (!audio.canPlaySound("gameOver", 1000)) {
      return;
    }

    audio.playMelody(
      [
        392,
        349.23,
        293.66,
        261.63,
        {
          frequency: 130.81,
          duration: 0.45,
        },
      ],
      {
        type: "triangle",
        noteDuration: 0.18,
        gap: 0.04,
        volume: 0.3,
      },
    );
  }

  // ==========================================
  // STAR EARNED
  // ==========================================

  static starEarned(starNumber = 1) {
    const audio = this.audio;

    if (!audio.canPlaySound("starEarned", 120)) {
      return;
    }

    const index = Math.max(0, Math.min(2, Math.floor(starNumber) - 1));

    const frequencies = [783.99, 987.77, 1318.51];

    const frequency = frequencies[index];

    audio.playTone({
      frequency,
      endFrequency: frequency * 1.5,
      duration: 0.18,
      type: "sine",
      volume: 0.25,
    });
  }

  // ==========================================
  // NEW HIGH SCORE
  // ==========================================

  static newHighScore() {
    const audio = this.audio;

    if (!audio.canPlaySound("newHighScore", 1000)) {
      return;
    }

    audio.playMelody([659.25, 783.99, 987.77, 1318.51, 1567.98], {
      type: "triangle",
      noteDuration: 0.1,
      gap: 0.025,
      volume: 0.24,
    });
  }
}
