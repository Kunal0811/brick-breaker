import SettingsManager from "./SettingsManager.js";

export default class AudioManager {
  static instance = null;

  static getInstance() {
    if (!AudioManager.instance) {
      AudioManager.instance = new AudioManager();
    }

    return AudioManager.instance;
  }

  constructor() {
    if (AudioManager.instance) {
      return AudioManager.instance;
    }

    this.context = null;

    this.masterGain = null;
    this.soundGain = null;
    this.musicGain = null;

    this.initialized = false;
    this.isUnlocking = false;
    this.isDestroyed = false;

    this.activeSounds = new Set();

    this.maxActiveSounds = 24;

    this.lastPlayed = new Map();

    this.settings = SettingsManager.load();

    this.handleUnlock = this.handleUnlock.bind(this);

    this.registerUnlockEvents();

    AudioManager.instance = this;
  }

  // ==========================================
  // AUDIO CONTEXT
  // ==========================================

  initialize() {
    if (this.isDestroyed) {
      return false;
    }

    if (this.initialized && this.context) {
      return true;
    }

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;

    if (!AudioContextClass) {
      console.warn("[AudioManager] Web Audio API is not supported.");

      return false;
    }

    try {
      this.context = new AudioContextClass();

      this.masterGain = this.context.createGain();

      this.soundGain = this.context.createGain();

      this.musicGain = this.context.createGain();

      this.soundGain.connect(this.masterGain);

      this.musicGain.connect(this.masterGain);

      this.masterGain.connect(this.context.destination);

      this.masterGain.gain.value = 0.7;

      this.initialized = true;

      this.applySettings();

      console.log("[AudioManager] Audio initialized.");

      return true;
    } catch (error) {
      console.warn("[AudioManager] Initialization failed:", error);

      this.initialized = false;

      return false;
    }
  }

  // ==========================================
  // BROWSER AUDIO UNLOCK
  // ==========================================

  registerUnlockEvents() {
    window.addEventListener("pointerdown", this.handleUnlock, true);

    window.addEventListener("keydown", this.handleUnlock, true);

    window.addEventListener("touchend", this.handleUnlock, true);
  }

  removeUnlockEvents() {
    window.removeEventListener("pointerdown", this.handleUnlock, true);

    window.removeEventListener("keydown", this.handleUnlock, true);

    window.removeEventListener("touchend", this.handleUnlock, true);
  }

  async handleUnlock() {
    await this.unlock();
  }

  async unlock() {
    if (this.isDestroyed || this.isUnlocking) {
      return false;
    }

    this.isUnlocking = true;

    try {
      if (!this.initialize()) {
        return false;
      }

      if (this.context.state !== "running") {
        await this.context.resume();
      }

      const unlocked = this.context.state === "running";

      if (unlocked) {
        this.removeUnlockEvents();

        console.log("[AudioManager] Audio unlocked.");
      }

      return unlocked;
    } catch (error) {
      console.warn("[AudioManager] Audio unlock failed:", error);

      return false;
    } finally {
      this.isUnlocking = false;
    }
  }

  isReady() {
    return (
      this.initialized && !this.isDestroyed && this.context?.state === "running"
    );
  }

  // ==========================================
  // SETTINGS
  // ==========================================

  refreshSettings() {
    this.settings = SettingsManager.load();

    this.applySettings();

    return this.settings;
  }

  applySettings() {
    if (!this.initialized || !this.context) {
      return;
    }

    const soundVolume = this.settings.soundEnabled
      ? this.normalizeVolume(this.settings.soundVolume, 0.8)
      : 0;

    const musicVolume = this.settings.musicEnabled
      ? this.normalizeVolume(this.settings.musicVolume, 0.5)
      : 0;

    this.updateGain(this.soundGain, soundVolume);

    this.updateGain(this.musicGain, musicVolume);
  }

  normalizeVolume(value, fallback = 1) {
    if (!Number.isFinite(value)) {
      return fallback;
    }

    return Math.max(0, Math.min(1, value));
  }

  updateGain(gainNode, value) {
    if (!gainNode || !this.context) {
      return;
    }

    const now = this.context.currentTime;

    gainNode.gain.cancelScheduledValues(now);

    gainNode.gain.setTargetAtTime(value, now, 0.015);
  }

  // ==========================================
  // SOUND CONTROLS
  // ==========================================

  setSoundEnabled(enabled) {
    SettingsManager.set("soundEnabled", Boolean(enabled));

    this.refreshSettings();
  }

  setMusicEnabled(enabled) {
    SettingsManager.set("musicEnabled", Boolean(enabled));

    this.refreshSettings();
  }

  setSoundVolume(volume) {
    SettingsManager.set("soundVolume", this.normalizeVolume(volume, 0.8));

    this.refreshSettings();
  }

  setMusicVolume(volume) {
    SettingsManager.set("musicVolume", this.normalizeVolume(volume, 0.5));

    this.refreshSettings();
  }

  setMasterVolume(volume) {
    if (!this.masterGain) {
      return;
    }

    this.updateGain(this.masterGain, this.normalizeVolume(volume));
  }

  isSoundEnabled() {
    return Boolean(this.settings.soundEnabled);
  }

  isMusicEnabled() {
    return Boolean(this.settings.musicEnabled);
  }

  // ==========================================
  // SOUND RATE LIMITING
  // ==========================================

  canPlaySound(key, cooldown = 0) {
    if (!this.isReady()) {
      return false;
    }

    if (!this.isSoundEnabled()) {
      return false;
    }

    if (this.activeSounds.size >= this.maxActiveSounds) {
      return false;
    }

    if (!key) {
      return true;
    }

    const now = performance.now();

    const previousTime = this.lastPlayed.get(key) ?? -Infinity;

    if (now - previousTime < cooldown) {
      return false;
    }

    this.lastPlayed.set(key, now);

    return true;
  }

  // ==========================================
  // OSCILLATOR SOUND GENERATOR
  // ==========================================

  playTone(options = {}) {
    if (!this.isReady()) {
      return null;
    }

    const config = {
      frequency: 440,

      endFrequency: null,

      duration: 0.15,

      type: "sine",

      volume: 0.3,

      attack: 0.005,

      release: 0.04,

      delay: 0,

      channel: "sound",

      ...options,
    };

    const isMusic = config.channel === "music";

    if (isMusic ? !this.isMusicEnabled() : !this.isSoundEnabled()) {
      return null;
    }

    if (this.activeSounds.size >= this.maxActiveSounds) {
      return null;
    }

    const context = this.context;

    const duration = Math.max(0.02, config.duration);

    const startTime = context.currentTime + Math.max(0, config.delay);

    const endTime = startTime + duration;

    const attack = Math.min(Math.max(0.001, config.attack), duration * 0.4);

    const release = Math.min(Math.max(0.005, config.release), duration * 0.5);

    const peakVolume = this.normalizeVolume(config.volume, 0.3);

    if (peakVolume <= 0) {
      return null;
    }

    const oscillator = context.createOscillator();

    const gain = context.createGain();

    const destination = isMusic ? this.musicGain : this.soundGain;

    oscillator.type = config.type;

    oscillator.frequency.setValueAtTime(
      Math.max(20, config.frequency),
      startTime,
    );

    if (Number.isFinite(config.endFrequency) && config.endFrequency > 0) {
      oscillator.frequency.exponentialRampToValueAtTime(
        Math.max(20, config.endFrequency),
        endTime,
      );
    }

    // Smooth attack and release prevent
    // unwanted clicking or popping sounds.

    gain.gain.setValueAtTime(0, startTime);

    gain.gain.linearRampToValueAtTime(peakVolume, startTime + attack);

    gain.gain.setValueAtTime(peakVolume, endTime - release);

    gain.gain.linearRampToValueAtTime(0, endTime);

    oscillator.connect(gain);

    gain.connect(destination);

    const sound = {
      source: oscillator,
      gain,
      channel: config.channel,
    };

    this.activeSounds.add(sound);

    oscillator.onended = () => {
      this.cleanupSound(sound);
    };

    oscillator.start(startTime);

    oscillator.stop(endTime + 0.01);

    return sound;
  }

  // ==========================================
  // NOISE SOUND GENERATOR
  // ==========================================

  playNoise(options = {}) {
    if (!this.isReady() || !this.isSoundEnabled()) {
      return null;
    }

    if (this.activeSounds.size >= this.maxActiveSounds) {
      return null;
    }

    const config = {
      duration: 0.2,

      volume: 0.25,

      frequency: 1000,

      filterType: "lowpass",

      delay: 0,

      ...options,
    };

    const context = this.context;

    const duration = Math.max(0.02, config.duration);

    const sampleCount = Math.max(1, Math.floor(context.sampleRate * duration));

    const buffer = context.createBuffer(1, sampleCount, context.sampleRate);

    const data = buffer.getChannelData(0);

    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const source = context.createBufferSource();

    source.buffer = buffer;

    const filter = context.createBiquadFilter();

    filter.type = config.filterType;

    filter.frequency.value = Math.max(20, config.frequency);

    const gain = context.createGain();

    const startTime = context.currentTime + Math.max(0, config.delay);

    const endTime = startTime + duration;

    const volume = this.normalizeVolume(config.volume, 0.25);

    if (volume <= 0) {
      return null;
    }

    gain.gain.setValueAtTime(0, startTime);

    gain.gain.linearRampToValueAtTime(volume, startTime + 0.005);

    gain.gain.exponentialRampToValueAtTime(0.001, endTime);

    source.connect(filter);

    filter.connect(gain);

    gain.connect(this.soundGain);

    const sound = {
      source,
      gain,
      filter,
      channel: "sound",
    };

    this.activeSounds.add(sound);

    source.onended = () => {
      this.cleanupSound(sound);
    };

    source.start(startTime);

    source.stop(endTime);

    return sound;
  }

  // ==========================================
  // MELODY GENERATOR
  // ==========================================

  playMelody(notes, options = {}) {
    if (!this.isReady()) {
      return [];
    }

    if (!Array.isArray(notes) || notes.length === 0) {
      return [];
    }

    const config = {
      type: "triangle",

      volume: 0.25,

      noteDuration: 0.12,

      gap: 0.025,

      delay: 0,

      channel: "sound",

      ...options,
    };

    const sounds = [];

    let currentDelay = Math.max(0, config.delay);

    for (const note of notes) {
      const frequency =
        typeof note === "number" ? note : (note?.frequency ?? 0);

      const duration =
        typeof note === "number"
          ? config.noteDuration
          : (note?.duration ?? config.noteDuration);

      if (frequency > 0) {
        const sound = this.playTone({
          frequency,

          duration,

          type: config.type,

          volume: config.volume,

          delay: currentDelay,

          channel: config.channel,

          attack: 0.008,

          release: 0.05,
        });

        if (sound) {
          sounds.push(sound);
        }
      }

      currentDelay += duration + config.gap;
    }

    return sounds;
  }

  // ==========================================
  // FREQUENCY CONVERSION
  // ==========================================

  midiToFrequency(note) {
    return 440 * Math.pow(2, (note - 69) / 12);
  }

  // ==========================================
  // SOUND CLEANUP
  // ==========================================

  cleanupSound(sound) {
    if (!sound) {
      return;
    }

    this.activeSounds.delete(sound);

    try {
      sound.source?.disconnect();
    } catch {}

    try {
      sound.gain?.disconnect();
    } catch {}

    try {
      sound.filter?.disconnect();
    } catch {}
  }

  stopSound(sound) {
    if (!sound) {
      return;
    }

    try {
      sound.source?.stop();
    } catch {}

    this.cleanupSound(sound);
  }

  stopChannel(channel) {
    for (const sound of [...this.activeSounds]) {
      if (sound.channel === channel) {
        this.stopSound(sound);
      }
    }
  }

  stopAllSounds() {
    for (const sound of [...this.activeSounds]) {
      this.stopSound(sound);
    }

    this.activeSounds.clear();

    this.lastPlayed.clear();
  }

  // ==========================================
  // AUDIO SUSPEND AND RESUME
  // ==========================================

  async suspend() {
    if (this.context?.state === "running") {
      try {
        await this.context.suspend();
      } catch (error) {
        console.warn("[AudioManager] Suspend failed:", error);
      }
    }
  }

  async resume() {
    return this.unlock();
  }

  // ==========================================
  // DEBUG INFORMATION
  // ==========================================

  getStatus() {
    return {
      initialized: this.initialized,

      ready: this.isReady(),

      contextState: this.context?.state ?? "not initialized",

      soundEnabled: this.settings.soundEnabled,

      musicEnabled: this.settings.musicEnabled,

      soundVolume: this.settings.soundVolume,

      musicVolume: this.settings.musicVolume,

      activeSounds: this.activeSounds.size,
    };
  }

  // ==========================================
  // DESTROY
  // ==========================================

  async destroy() {
    if (this.isDestroyed) {
      return;
    }

    this.isDestroyed = true;

    this.removeUnlockEvents();

    this.stopAllSounds();

    try {
      this.soundGain?.disconnect();

      this.musicGain?.disconnect();

      this.masterGain?.disconnect();

      if (this.context && this.context.state !== "closed") {
        await this.context.close();
      }
    } catch (error) {
      console.warn("[AudioManager] Cleanup failed:", error);
    }

    this.context = null;

    this.masterGain = null;
    this.soundGain = null;
    this.musicGain = null;

    this.initialized = false;

    AudioManager.instance = null;
  }
}
