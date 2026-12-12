const STORAGE_KEY = "brick-breaker-settings-v1";

const DEFAULT_SETTINGS = Object.freeze({
  version: 1,

  soundEnabled: true,

  musicEnabled: true,

  visualEffectsEnabled: true,

  autoPauseEnabled: true,

  soundVolume: 0.8,

  musicVolume: 0.5,
});

export default class SettingsManager {
  static getDefaults() {
    return { ...DEFAULT_SETTINGS };
  }

  static normalizeVolume(value, fallback) {
    if (typeof value !== "number" || !Number.isFinite(value)) {
      return fallback;
    }

    return Math.max(0, Math.min(1, value));
  }

  static normalizeBoolean(value, fallback) {
    return typeof value === "boolean" ? value : fallback;
  }

  static validate(settings) {
    const source = settings && typeof settings === "object" ? settings : {};

    return {
      version: DEFAULT_SETTINGS.version,

      soundEnabled: this.normalizeBoolean(
        source.soundEnabled,
        DEFAULT_SETTINGS.soundEnabled,
      ),

      musicEnabled: this.normalizeBoolean(
        source.musicEnabled,
        DEFAULT_SETTINGS.musicEnabled,
      ),

      visualEffectsEnabled: this.normalizeBoolean(
        source.visualEffectsEnabled,
        DEFAULT_SETTINGS.visualEffectsEnabled,
      ),

      autoPauseEnabled: this.normalizeBoolean(
        source.autoPauseEnabled,
        DEFAULT_SETTINGS.autoPauseEnabled,
      ),

      soundVolume: this.normalizeVolume(
        source.soundVolume,
        DEFAULT_SETTINGS.soundVolume,
      ),

      musicVolume: this.normalizeVolume(
        source.musicVolume,
        DEFAULT_SETTINGS.musicVolume,
      ),
    };
  }

  static load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);

      if (!raw) {
        return this.getDefaults();
      }

      return this.validate(JSON.parse(raw));
    } catch (error) {
      console.warn("Could not load game settings:", error);

      return this.getDefaults();
    }
  }

  static save(settings) {
    const validated = this.validate(settings);

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(validated));

      return {
        saved: true,
        settings: validated,
      };
    } catch (error) {
      console.warn("Could not save game settings:", error);

      return {
        saved: false,
        settings: validated,
      };
    }
  }

  static get(key) {
    const settings = this.load();

    return settings[key];
  }

  static set(key, value) {
    if (
      key === "version" ||
      !Object.prototype.hasOwnProperty.call(DEFAULT_SETTINGS, key)
    ) {
      return {
        saved: false,
        settings: this.load(),
      };
    }

    const settings = this.load();

    settings[key] = value;

    return this.save(settings);
  }

  static update(changes) {
    const settings = this.load();

    return this.save({
      ...settings,
      ...changes,
    });
  }

  static toggle(key) {
    const currentValue = this.get(key);

    if (typeof currentValue !== "boolean") {
      return {
        saved: false,
        settings: this.load(),
      };
    }

    return this.set(key, !currentValue);
  }

  static reset() {
    return this.save(this.getDefaults());
  }
}
