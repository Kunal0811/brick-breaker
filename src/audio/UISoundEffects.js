import AudioManager from "../systems/AudioManager.js";

export default class UISoundEffects {
  static get audio() {
    return AudioManager.getInstance();
  }

  // ==========================================
  // BUTTON CLICK
  // ==========================================

  static click() {
    const audio = this.audio;

    if (!audio.canPlaySound("uiClick", 60)) {
      return;
    }

    audio.playTone({
      frequency: 480,
      endFrequency: 650,
      duration: 0.065,
      type: "triangle",
      volume: 0.18,
    });
  }

  // ==========================================
  // BUTTON HOVER
  // ==========================================

  static hover() {
    const audio = this.audio;

    if (!audio.canPlaySound("uiHover", 100)) {
      return;
    }

    audio.playTone({
      frequency: 680,
      duration: 0.035,
      type: "sine",
      volume: 0.055,
    });
  }

  // ==========================================
  // CONFIRM ACTION
  // ==========================================

  static confirm() {
    const audio = this.audio;

    if (!audio.canPlaySound("uiConfirm", 120)) {
      return;
    }

    audio.playMelody([523.25, 783.99], {
      type: "triangle",
      noteDuration: 0.075,
      gap: 0.015,
      volume: 0.18,
    });
  }

  // ==========================================
  // BACK / CANCEL
  // ==========================================

  static back() {
    const audio = this.audio;

    if (!audio.canPlaySound("uiBack", 100)) {
      return;
    }

    audio.playTone({
      frequency: 550,
      endFrequency: 300,
      duration: 0.1,
      type: "triangle",
      volume: 0.16,
    });
  }

  // ==========================================
  // TOGGLE ON
  // ==========================================

  static toggleOn() {
    const audio = this.audio;

    if (!audio.canPlaySound("uiToggle", 80)) {
      return;
    }

    audio.playTone({
      frequency: 440,
      endFrequency: 880,
      duration: 0.11,
      type: "sine",
      volume: 0.22,
    });
  }

  // ==========================================
  // TOGGLE OFF
  // ==========================================

  static toggleOff() {
    const audio = this.audio;

    if (!audio.canPlaySound("uiToggle", 80)) {
      return;
    }

    audio.playTone({
      frequency: 880,
      endFrequency: 440,
      duration: 0.11,
      type: "sine",
      volume: 0.22,
    });
  }

  // ==========================================
  // LEVEL SELECTION
  // ==========================================

  static levelSelect() {
    const audio = this.audio;

    if (!audio.canPlaySound("uiLevelSelect", 150)) {
      return;
    }

    audio.playMelody([440, 659.25, 880], {
      type: "triangle",
      noteDuration: 0.065,
      gap: 0.01,
      volume: 0.2,
    });
  }

  // ==========================================
  // PAGE CHANGE
  // ==========================================

  static pageChange() {
    const audio = this.audio;

    if (!audio.canPlaySound("uiPageChange", 100)) {
      return;
    }

    audio.playTone({
      frequency: 420,
      endFrequency: 600,
      duration: 0.08,
      type: "sine",
      volume: 0.14,
    });
  }

  // ==========================================
  // PAUSE
  // ==========================================

  static pause() {
    const audio = this.audio;

    if (!audio.canPlaySound("uiPause", 150)) {
      return;
    }

    audio.playMelody([659.25, 440], {
      type: "triangle",
      noteDuration: 0.09,
      gap: 0.02,
      volume: 0.18,
    });
  }

  // ==========================================
  // RESUME
  // ==========================================

  static resume() {
    const audio = this.audio;

    if (!audio.canPlaySound("uiResume", 150)) {
      return;
    }

    audio.playMelody([440, 659.25], {
      type: "triangle",
      noteDuration: 0.09,
      gap: 0.02,
      volume: 0.18,
    });
  }

  // ==========================================
  // SUCCESS
  // ==========================================

  static success() {
    const audio = this.audio;

    if (!audio.canPlaySound("uiSuccess", 200)) {
      return;
    }

    audio.playMelody([523.25, 659.25, 783.99], {
      type: "sine",
      noteDuration: 0.08,
      gap: 0.015,
      volume: 0.2,
    });
  }

  // ==========================================
  // ERROR / UNAVAILABLE
  // ==========================================

  static error() {
    const audio = this.audio;

    if (!audio.canPlaySound("uiError", 200)) {
      return;
    }

    audio.playTone({
      frequency: 220,
      endFrequency: 140,
      duration: 0.15,
      type: "triangle",
      volume: 0.18,
    });
  }

  // ==========================================
  // SOUND SELECTOR
  // ==========================================

  static play(type = "click") {
    switch (type) {
      case "none":
        break;

      case "hover":
        this.hover();
        break;

      case "confirm":
        this.confirm();
        break;

      case "back":
        this.back();
        break;

      case "toggleOn":
        this.toggleOn();
        break;

      case "toggleOff":
        this.toggleOff();
        break;

      case "levelSelect":
        this.levelSelect();
        break;

      case "pageChange":
        this.pageChange();
        break;

      case "pause":
        this.pause();
        break;

      case "resume":
        this.resume();
        break;

      case "success":
        this.success();
        break;

      case "error":
        this.error();
        break;

      default:
        this.click();
        break;
    }
  }
}
