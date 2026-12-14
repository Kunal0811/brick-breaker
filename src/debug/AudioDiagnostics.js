export default class AudioDiagnostics {
  constructor({
    audioManager,
    musicManager,
    musicTransitionManager,
    musicSceneController,
  }) {
    this.audio = audioManager;

    this.music = musicManager;

    this.transitions = musicTransitionManager;

    this.controller = musicSceneController;

    this.monitorTimer = null;

    this.monitorTimeout = null;

    this.samples = [];

    this.monitorStartedAt = 0;

    this.isMonitoring = false;

    this.isDestroyed = false;

    console.log("[AudioDiagnostics] Initialized.");
  }

  // ==========================================
  // TRACK VALIDATION
  // ==========================================

  validateTracks() {
    const results = [];

    for (const [id, track] of this.music.tracks) {
      const errors = [];

      let totalNotes = 0;

      let maxNotesPerStep = 0;

      let emptySteps = 0;

      if (!this.music.validateTrack(id, track)) {
        errors.push("Invalid track configuration");
      }

      if (!Array.isArray(track.steps)) {
        results.push({
          id,
          valid: false,
          errors,
        });

        continue;
      }

      track.steps.forEach((step, stepIndex) => {
        const notes = Array.isArray(step) ? step : step ? [step] : [];

        if (notes.length === 0) {
          emptySteps++;
        }

        totalNotes += notes.length;

        maxNotesPerStep = Math.max(maxNotesPerStep, notes.length);

        notes.forEach((note, noteIndex) => {
          const prefix = `Step ${stepIndex}, note ${noteIndex}`;

          if (!note || typeof note !== "object") {
            errors.push(`${prefix}: Invalid note`);

            return;
          }

          if (note.instrument !== "noise") {
            const validFrequency =
              Number.isFinite(note.frequency) && note.frequency > 0;

            const validMidi =
              Number.isFinite(note.midi) && note.midi >= 0 && note.midi <= 127;

            if (!validFrequency && !validMidi) {
              errors.push(`${prefix}: Invalid pitch`);
            }
          }

          if (
            note.volume !== undefined &&
            (!Number.isFinite(note.volume) ||
              note.volume < 0 ||
              note.volume > 1)
          ) {
            errors.push(`${prefix}: Invalid volume`);
          }

          if (
            note.length !== undefined &&
            (!Number.isFinite(note.length) || note.length <= 0)
          ) {
            errors.push(`${prefix}: Invalid note length`);
          }

          if (
            note.waveform &&
            !["sine", "triangle", "square", "sawtooth"].includes(note.waveform)
          ) {
            errors.push(`${prefix}: Invalid waveform`);
          }
        });
      });

      results.push({
        id,

        name: track.name,

        bpm: track.bpm,

        steps: track.steps.length,

        duration: Number(this.music.getTrackDuration(id).toFixed(2)),

        totalNotes,

        emptySteps,

        maxNotesPerStep,

        valid: errors.length === 0,

        errors,
      });
    }

    console.table(
      results.map(({ errors, ...result }) => ({
        ...result,

        errorCount: errors.length,
      })),
    );

    for (const result of results) {
      if (result.errors.length > 0) {
        console.warn(`[AudioDiagnostics] ${result.id}`, result.errors);
      }
    }

    return results;
  }

  // ==========================================
  // SYSTEM SNAPSHOT
  // ==========================================

  getSnapshot() {
    const audio = this.audio.getStatus();

    const music = this.music.getStatus();

    const transition = this.transitions.getStatus();

    const scene = this.controller.getStatus();

    return {
      timestamp: new Date().toISOString(),

      elapsed: this.isMonitoring
        ? Number(
            ((performance.now() - this.monitorStartedAt) / 1000).toFixed(2),
          )
        : 0,

      audioReady: this.audio.isReady(),

      contextState: this.audio.context?.state ?? "uninitialized",

      activeSounds: this.audio.activeSounds?.size ?? 0,

      musicVoices: music.scheduledSounds ?? 0,

      maxMusicVoices: music.maxMusicVoices ?? 0,

      track: music.currentTrack,

      profile: scene.currentProfile,

      desiredTrack: scene.desiredTrack,

      currentStep: music.currentStep,

      completedLoops: music.completedLoops,

      scheduledNotes: music.totalScheduledNotes,

      skippedNotes: music.skippedNotes,

      clockRecoveries: music.clockRecoveries,

      intensity: transition.currentIntensity,

      desiredIntensity: scene.desiredIntensity,

      isPlaying: music.isPlaying,

      isPaused: music.isPaused,

      isTransitioning: transition.isTransitioning,

      schedulerActive: music.schedulerActive,

      controllerActive: scene.controllerActive,

      musicEnabled: audio.musicEnabled,

      soundEnabled: audio.soundEnabled,

      musicVolume: audio.musicVolume,

      soundVolume: audio.soundVolume,
    };
  }

  // ==========================================
  // DISPLAY SYSTEM STATUS
  // ==========================================

  printStatus() {
    const snapshot = this.getSnapshot();

    console.table(snapshot);

    return snapshot;
  }

  // ==========================================
  // HEALTH CHECK
  // ==========================================

  healthCheck() {
    const snapshot = this.getSnapshot();

    const warnings = [];

    if (!snapshot.audioReady) {
      warnings.push("Audio is not ready. User interaction may be required.");
    }

    if (snapshot.activeSounds > (this.audio.maxConcurrentSounds ?? 24)) {
      warnings.push("Active audio sources exceed the expected limit.");
    }

    if (snapshot.musicVoices > snapshot.maxMusicVoices) {
      warnings.push("Music voices exceed the configured limit.");
    }

    if (
      snapshot.musicEnabled &&
      snapshot.desiredTrack &&
      snapshot.track !== snapshot.desiredTrack &&
      !snapshot.isTransitioning
    ) {
      warnings.push("Playing soundtrack does not match the active scene.");
    }

    if (
      snapshot.musicEnabled &&
      snapshot.desiredTrack &&
      !snapshot.isPlaying &&
      !snapshot.isTransitioning
    ) {
      warnings.push("Expected soundtrack is not playing.");
    }

    if (snapshot.isPlaying && !snapshot.isPaused && !snapshot.schedulerActive) {
      warnings.push("Music is playing without an active scheduler.");
    }

    if (!snapshot.isPlaying && snapshot.schedulerActive) {
      warnings.push("Scheduler remains active without playback.");
    }

    if (!snapshot.controllerActive) {
      warnings.push("Automatic music controller is inactive.");
    }

    if (snapshot.skippedNotes > 0) {
      warnings.push(
        `${snapshot.skippedNotes} music notes skipped during current playback.`,
      );
    }

    if (snapshot.clockRecoveries > 0) {
      warnings.push(
        `${snapshot.clockRecoveries} scheduling clock recoveries recorded.`,
      );
    }

    if (
      snapshot.musicEnabled &&
      snapshot.desiredTrack &&
      !snapshot.isTransitioning &&
      Math.abs(snapshot.intensity - snapshot.desiredIntensity) > 0.05 &&
      !this.transitions.isDucked &&
      this.transitions.animationTimer === null
    ) {
      warnings.push("Music intensity does not match the active profile.");
    }

    const result = {
      healthy: warnings.length === 0,

      warnings,

      snapshot,
    };

    if (result.healthy) {
      console.log("[AudioDiagnostics] Health check passed.");
    } else {
      console.warn("[AudioDiagnostics] Health check warnings:", warnings);
    }

    return result;
  }

  // ==========================================
  // PERFORMANCE MONITORING
  // ==========================================

  startMonitoring(duration = 60, interval = 250) {
    if (this.isDestroyed) {
      return false;
    }

    this.stopMonitoring(false);

    const durationSeconds = Number.isFinite(duration)
      ? Math.max(1, Math.min(600, duration))
      : 60;

    const sampleInterval = Number.isFinite(interval)
      ? Math.max(100, Math.min(5000, interval))
      : 250;

    this.samples = [];

    this.monitorStartedAt = performance.now();

    this.isMonitoring = true;

    this.captureSample();

    this.monitorTimer = setInterval(() => {
      this.captureSample();
    }, sampleInterval);

    this.monitorTimeout = setTimeout(() => {
      this.stopMonitoring(true);
    }, durationSeconds * 1000);

    console.log(
      `[AudioDiagnostics] Monitoring for ${durationSeconds} seconds.`,
    );

    return true;
  }

  captureSample() {
    if (!this.isMonitoring) {
      return;
    }

    this.samples.push(this.getSnapshot());
  }

  stopMonitoring(printReport = true) {
    if (this.monitorTimer !== null) {
      clearInterval(this.monitorTimer);

      this.monitorTimer = null;
    }

    if (this.monitorTimeout !== null) {
      clearTimeout(this.monitorTimeout);

      this.monitorTimeout = null;
    }

    this.isMonitoring = false;

    if (printReport && this.samples.length > 0) {
      return this.getReport();
    }

    return null;
  }

  // ==========================================
  // PERFORMANCE REPORT
  // ==========================================

  getReport() {
    if (this.samples.length === 0) {
      console.warn("[AudioDiagnostics] No samples available.");

      return null;
    }

    const samples = this.samples;

    const first = samples[0];

    const last = samples[samples.length - 1];

    const average = (key) => {
      const total = samples.reduce(
        (sum, sample) => sum + (Number(sample[key]) || 0),
        0,
      );

      return Number((total / samples.length).toFixed(2));
    };

    const maximum = (key) => {
      return samples.reduce(
        (max, sample) => Math.max(max, Number(sample[key]) || 0),
        0,
      );
    };

    const count = (predicate) => {
      return samples.filter(predicate).length;
    };

    const report = {
      totalSamples: samples.length,

      monitoredSeconds: last.elapsed,

      averageActiveSounds: average("activeSounds"),

      peakActiveSounds: maximum("activeSounds"),

      averageMusicVoices: average("musicVoices"),

      peakMusicVoices: maximum("musicVoices"),

      maxObservedSkippedNotes: maximum("skippedNotes"),

      maxObservedClockRecoveries: maximum("clockRecoveries"),

      maxObservedCompletedLoops: maximum("completedLoops"),

      unavailableAudioSamples: count((sample) => !sample.audioReady),

      soundtrackMismatchSamples: count(
        (sample) =>
          sample.musicEnabled &&
          sample.desiredTrack &&
          sample.track !== sample.desiredTrack &&
          !sample.isTransitioning,
      ),

      schedulerWarningSamples: count(
        (sample) =>
          sample.isPlaying && !sample.isPaused && !sample.schedulerActive,
      ),

      observedTracks: [
        ...new Set(samples.map((sample) => sample.track).filter(Boolean)),
      ].join(", "),

      observedProfiles: [
        ...new Set(samples.map((sample) => sample.profile).filter(Boolean)),
      ].join(", "),

      initialActiveSounds: first.activeSounds,

      finalActiveSounds: last.activeSounds,
    };

    console.log("[AudioDiagnostics] Performance report");

    console.table(report);

    return report;
  }

  // ==========================================
  // EXPORT DIAGNOSTICS
  // ==========================================

  exportReport() {
    const report = this.getReport();

    return JSON.stringify(
      {
        generatedAt: new Date().toISOString(),

        tracks: this.validateTracks(),

        report,

        samples: this.samples,
      },
      null,
      2,
    );
  }

  // ==========================================
  // RESET
  // ==========================================

  reset() {
    this.stopMonitoring(false);

    this.samples = [];

    this.monitorStartedAt = 0;

    console.log("[AudioDiagnostics] Reset.");
  }

  // ==========================================
  // DESTROY
  // ==========================================

  destroy() {
    if (this.isDestroyed) {
      return;
    }

    this.reset();

    this.isDestroyed = true;

    console.log("[AudioDiagnostics] Destroyed.");
  }
}
