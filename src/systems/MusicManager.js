import AudioManager from "./AudioManager.js";

export default class MusicManager {
  static instance = null;

  static getInstance() {
    if (!MusicManager.instance) {
      MusicManager.instance = new MusicManager();
    }

    return MusicManager.instance;
  }

  constructor() {
    this.audio = AudioManager.getInstance();

    this.tracks = new Map();

    this.currentTrack = null;
    this.currentTrackName = null;

    this.currentStep = 0;
    this.nextNoteTime = 0;

    this.schedulerTimer = null;

    this.scheduledSounds = new Set();
    this.pendingSteps = [];

    this.isPlaying = false;
    this.isPaused = false;
    this.isDestroyed = false;
    this.isWaitingForAudio = false;

    this.scheduleInterval = 25;
    this.scheduleAheadTime = 0.15;
    this.startDelay = 0.04;

    this.maxStepsPerCycle = 16;
    this.maxMusicVoices = 12;

    this.musicIntensity = 1;

    this.completedLoops = 0;
    this.totalScheduledSteps = 0;
    this.totalScheduledNotes = 0;
    this.skippedNotes = 0;
    this.clockRecoveries = 0;

    this.trackExhausted = false;
    this.trackEndTime = 0;

    console.log("[MusicManager] Initialized.");
  }

  // ==========================================
  // TRACK VALIDATION
  // ==========================================

  validateTrack(name, track) {
    if (typeof name !== "string" || !name.trim() || !track) {
      return false;
    }

    if (!Number.isFinite(track.bpm) || track.bpm < 30 || track.bpm > 300) {
      return false;
    }

    const subdivision = track.subdivision ?? 4;

    if (!Number.isInteger(subdivision) || subdivision < 1 || subdivision > 16) {
      return false;
    }

    if (!Array.isArray(track.steps) || track.steps.length === 0) {
      return false;
    }

    return true;
  }

  registerTrack(name, track) {
    if (!this.validateTrack(name, track)) {
      console.warn("[MusicManager] Invalid track:", name);

      return false;
    }

    this.tracks.set(name, {
      subdivision: 4,

      loop: true,

      ...track,
    });

    return true;
  }

  hasTrack(name) {
    return this.tracks.has(name);
  }

  getTrackNames() {
    return [...this.tracks.keys()];
  }

  getTrackDuration(name = this.currentTrackName) {
    const track = this.tracks.get(name);

    if (!track) {
      return 0;
    }

    return track.steps.length * (60 / track.bpm / track.subdivision);
  }

  // ==========================================
  // PLAYBACK
  // ==========================================

  play(name, options = {}) {
    if (this.isDestroyed) {
      return false;
    }

    const track = this.tracks.get(name);

    if (!track) {
      console.warn("[MusicManager] Track not found:", name);

      return false;
    }

    const restart = options.restart ?? false;

    if (this.currentTrackName === name && this.isPlaying && !restart) {
      if (this.isPaused) {
        this.resume();
      }

      return true;
    }

    this.stop();

    this.currentTrack = track;
    this.currentTrackName = name;

    this.currentStep = 0;
    this.nextNoteTime = 0;

    this.isPlaying = true;
    this.isPaused = false;

    this.trackExhausted = false;
    this.trackEndTime = 0;

    this.resetStatistics();

    this.startScheduler();

    console.log(`[MusicManager] Playing: ${name}`);

    return true;
  }

  // ==========================================
  // SCHEDULER MANAGEMENT
  // ==========================================

  startScheduler() {
    this.stopScheduler();

    this.schedulerTimer = setInterval(
      () => this.schedule(),
      this.scheduleInterval,
    );

    this.schedule();
  }

  stopScheduler() {
    if (this.schedulerTimer !== null) {
      clearInterval(this.schedulerTimer);

      this.schedulerTimer = null;
    }
  }

  // ==========================================
  // AUDIO AVAILABILITY
  // ==========================================

  canScheduleAudio() {
    return (
      this.audio.isReady() &&
      this.audio.isMusicEnabled() &&
      this.audio.context?.state === "running"
    );
  }

  handleAudioUnavailable() {
    if (!this.isWaitingForAudio) {
      this.restorePlaybackPosition();

      this.stopScheduledSounds();

      this.nextNoteTime = 0;

      this.isWaitingForAudio = true;
    }
  }

  handleAudioAvailable(now) {
    if (this.isWaitingForAudio) {
      this.nextNoteTime = now + this.startDelay;

      this.isWaitingForAudio = false;
    }
  }

  // ==========================================
  // MAIN SCHEDULER
  // ==========================================

  schedule() {
    if (
      this.isDestroyed ||
      !this.isPlaying ||
      this.isPaused ||
      !this.currentTrack
    ) {
      return;
    }

    this.cleanupScheduledSounds();

    if (!this.canScheduleAudio()) {
      this.handleAudioUnavailable();

      return;
    }

    const context = this.audio.context;

    const now = context.currentTime;

    this.handleAudioAvailable(now);

    this.cleanupPendingSteps(now);

    // Allow the final notes of non-looping tracks
    // to finish before stopping the scheduler.

    if (this.trackExhausted) {
      if (now >= this.trackEndTime && this.scheduledSounds.size === 0) {
        this.isPlaying = false;

        this.stopScheduler();
      }

      return;
    }

    // Initialize the scheduling clock.

    if (this.nextNoteTime === 0) {
      this.nextNoteTime = now + this.startDelay;
    }

    // Recover after browser throttling,
    // system delays or audio interruptions.

    if (this.nextNoteTime < now - 0.08) {
      this.recoverClock(now);
    }

    let scheduledSteps = 0;

    const scheduleUntil = now + this.scheduleAheadTime;

    while (
      this.nextNoteTime < scheduleUntil &&
      scheduledSteps < this.maxStepsPerCycle &&
      !this.trackExhausted
    ) {
      const stepIndex = this.currentStep;

      const startTime = this.nextNoteTime;

      this.pendingSteps.push({
        index: stepIndex,

        time: startTime,

        loop: this.completedLoops,
      });

      this.scheduleStep(stepIndex, startTime);

      this.totalScheduledSteps++;

      scheduledSteps++;

      this.advanceStep();
    }
  }

  // ==========================================
  // CLOCK RECOVERY
  // ==========================================

  recoverClock(now) {
    this.restorePlaybackPosition();

    this.stopScheduledSounds();

    this.nextNoteTime = now + this.startDelay;

    this.clockRecoveries++;
  }

  // ==========================================
  // PLAYBACK POSITION
  // ==========================================

  cleanupPendingSteps(now) {
    this.pendingSteps = this.pendingSteps.filter((step) => step.time > now);
  }

  restorePlaybackPosition() {
    const now = this.audio.context?.currentTime ?? 0;

    const nextUnplayedStep = this.pendingSteps.find((step) => step.time > now);

    if (nextUnplayedStep) {
      this.currentStep = nextUnplayedStep.index;

      this.completedLoops = nextUnplayedStep.loop;

      this.trackExhausted = false;
    }

    this.pendingSteps = [];
  }

  // ==========================================
  // STEP DURATION
  // ==========================================

  getStepDuration() {
    if (!this.currentTrack) {
      return 0.125;
    }

    return 60 / this.currentTrack.bpm / this.currentTrack.subdivision;
  }

  // ==========================================
  // STEP SCHEDULING
  // ==========================================

  scheduleStep(stepIndex, startTime) {
    const step = this.currentTrack?.steps[stepIndex];

    if (!step) {
      return;
    }

    const notes = Array.isArray(step) ? step : [step];

    for (const note of notes) {
      this.scheduleNote(note, startTime);
    }
  }

  // ==========================================
  // VOICE MANAGEMENT
  // ==========================================

  canAllocateVoice() {
    this.cleanupScheduledSounds();

    return this.scheduledSounds.size < this.maxMusicVoices;
  }

  // ==========================================
  // NOTE SCHEDULING
  // ==========================================

  scheduleNote(note, startTime) {
    if (!note || typeof note !== "object" || !this.canScheduleAudio()) {
      return;
    }

    if (!this.canAllocateVoice()) {
      this.skippedNotes++;

      return;
    }

    const context = this.audio.context;

    const delay = Math.max(0, startTime - context.currentTime);

    const noteLength =
      Number.isFinite(note.length) && note.length > 0 ? note.length : 1;

    const duration = Math.max(
      0.025,

      this.getStepDuration() * noteLength,
    );

    const noteVolume = Number.isFinite(note.volume) ? note.volume : 0.1;

    const volume = Math.max(
      0,

      Math.min(1, noteVolume * this.musicIntensity),
    );

    if (volume === 0) {
      return;
    }

    let sound = null;

    if (note.instrument === "noise") {
      sound = this.audio.playNoise({
        duration,

        volume,

        frequency: note.frequency ?? 1800,

        filterType: note.filterType ?? "highpass",

        delay,

        channel: "music",
      });
    } else {
      const frequency = this.resolveFrequency(note);

      if (!frequency) {
        return;
      }

      sound = this.audio.playTone({
        frequency,

        endFrequency: note.endFrequency ?? null,

        duration,

        type: note.waveform ?? "triangle",

        volume,

        attack: note.attack ?? 0.008,

        release: note.release ?? 0.04,

        delay,

        channel: "music",
      });
    }

    if (sound) {
      this.scheduledSounds.add(sound);

      this.totalScheduledNotes++;

      this.trackEndTime = Math.max(
        this.trackEndTime,

        startTime + duration,
      );
    } else {
      this.skippedNotes++;
    }
  }

  // ==========================================
  // FREQUENCY CONVERSION
  // ==========================================

  resolveFrequency(note) {
    if (Number.isFinite(note.frequency) && note.frequency > 0) {
      return note.frequency;
    }

    if (Number.isFinite(note.midi) && note.midi >= 0 && note.midi <= 127) {
      return this.midiToFrequency(note.midi);
    }

    return null;
  }

  midiToFrequency(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  // ==========================================
  // SEAMLESS LOOPING
  // ==========================================

  advanceStep() {
    if (!this.currentTrack) {
      return false;
    }

    // Keep the audio clock continuous.
    // Do not reset nextNoteTime at a loop boundary.

    this.nextNoteTime += this.getStepDuration();

    this.currentStep++;

    if (this.currentStep < this.currentTrack.steps.length) {
      return true;
    }

    if (this.currentTrack.loop !== false) {
      this.currentStep = 0;

      this.completedLoops++;

      return true;
    }

    this.trackExhausted = true;

    this.trackEndTime = Math.max(
      this.trackEndTime,

      this.nextNoteTime,
    );

    return false;
  }

  // ==========================================
  // AUDIO RESOURCE CLEANUP
  // ==========================================

  cleanupScheduledSounds() {
    const activeSounds = this.audio.activeSounds;

    if (!(activeSounds instanceof Set)) {
      return;
    }

    for (const sound of this.scheduledSounds) {
      if (!activeSounds.has(sound)) {
        this.scheduledSounds.delete(sound);
      }
    }
  }

  stopScheduledSounds() {
    this.audio.stopChannel("music");

    this.scheduledSounds.clear();

    this.pendingSteps = [];
  }

  // ==========================================
  // PAUSE
  // ==========================================

  pause() {
    if (!this.isPlaying || this.isPaused) {
      return false;
    }

    this.restorePlaybackPosition();

    this.isPaused = true;

    this.stopScheduler();

    this.stopScheduledSounds();

    this.nextNoteTime = 0;

    console.log("[MusicManager] Paused.");

    return true;
  }

  // ==========================================
  // RESUME
  // ==========================================

  resume() {
    if (this.isDestroyed || !this.currentTrack || !this.isPaused) {
      return false;
    }

    this.isPlaying = true;

    this.isPaused = false;

    this.nextNoteTime = 0;

    this.startScheduler();

    console.log("[MusicManager] Resumed.");

    return true;
  }

  // ==========================================
  // STOP
  // ==========================================

  stop() {
    this.stopScheduler();

    this.stopScheduledSounds();

    this.currentTrack = null;

    this.currentTrackName = null;

    this.currentStep = 0;

    this.nextNoteTime = 0;

    this.isPlaying = false;

    this.isPaused = false;

    this.isWaitingForAudio = false;

    this.trackExhausted = false;

    this.trackEndTime = 0;
  }

  // ==========================================
  // RESTART
  // ==========================================

  restart() {
    if (!this.currentTrackName) {
      return false;
    }

    return this.play(this.currentTrackName, {
      restart: true,
    });
  }

  // ==========================================
  // INTENSITY
  // ==========================================

  setIntensity(intensity) {
    const value = Number(intensity);

    if (!Number.isFinite(value)) {
      return;
    }

    this.musicIntensity = Math.max(0, Math.min(1, value));
  }

  // ==========================================
  // MUSIC SETTINGS
  // ==========================================

  setEnabled(enabled) {
    this.audio.setMusicEnabled(Boolean(enabled));

    if (!enabled) {
      this.handleAudioUnavailable();
    }
  }

  setVolume(volume) {
    this.audio.setMusicVolume(volume);
  }

  refreshSettings() {
    this.audio.refreshSettings();

    if (!this.audio.isMusicEnabled()) {
      this.handleAudioUnavailable();
    }
  }

  // ==========================================
  // SCHEDULER CONFIGURATION
  // ==========================================

  configureScheduler(options = {}) {
    if (Number.isFinite(options.scheduleInterval)) {
      this.scheduleInterval = Math.max(
        15,

        Math.min(100, options.scheduleInterval),
      );
    }

    if (Number.isFinite(options.scheduleAheadTime)) {
      this.scheduleAheadTime = Math.max(
        0.08,

        Math.min(0.5, options.scheduleAheadTime),
      );
    }

    if (Number.isFinite(options.maxMusicVoices)) {
      this.maxMusicVoices = Math.max(
        4,

        Math.min(
          16,

          Math.floor(options.maxMusicVoices),
        ),
      );
    }

    if (this.isPlaying && !this.isPaused) {
      this.startScheduler();
    }
  }

  // ==========================================
  // PLAYBACK STATISTICS
  // ==========================================

  resetStatistics() {
    this.completedLoops = 0;

    this.totalScheduledSteps = 0;

    this.totalScheduledNotes = 0;

    this.skippedNotes = 0;

    this.clockRecoveries = 0;
  }

  // ==========================================
  // STATUS
  // ==========================================

  getStatus() {
    this.cleanupScheduledSounds();

    const totalSteps = this.currentTrack?.steps.length ?? 0;

    const progress = totalSteps > 0 ? this.currentStep / totalSteps : 0;

    return {
      currentTrack: this.currentTrackName,

      trackName: this.currentTrack?.name ?? null,

      registeredTracks: this.getTrackNames(),

      bpm: this.currentTrack?.bpm ?? 0,

      currentStep: this.currentStep,

      totalSteps,

      trackDuration: Number(this.getTrackDuration().toFixed(2)),

      progress: Number((progress * 100).toFixed(2)),

      completedLoops: this.completedLoops,

      isPlaying: this.isPlaying,

      isPaused: this.isPaused,

      isWaitingForAudio: this.isWaitingForAudio,

      musicEnabled: this.audio.isMusicEnabled(),

      intensity: this.musicIntensity,

      schedulerActive: this.schedulerTimer !== null,

      scheduledSounds: this.scheduledSounds.size,

      maxMusicVoices: this.maxMusicVoices,

      totalScheduledSteps: this.totalScheduledSteps,

      totalScheduledNotes: this.totalScheduledNotes,

      skippedNotes: this.skippedNotes,

      clockRecoveries: this.clockRecoveries,

      audioReady: this.audio.isReady(),
    };
  }

  // ==========================================
  // DESTROY
  // ==========================================

  destroy() {
    if (this.isDestroyed) {
      return;
    }

    this.stop();

    this.tracks.clear();

    this.isDestroyed = true;

    if (MusicManager.instance === this) {
      MusicManager.instance = null;
    }

    console.log("[MusicManager] Destroyed.");
  }
}
