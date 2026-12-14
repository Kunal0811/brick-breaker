import AudioManager from "./AudioManager.js";
import MusicManager from "./MusicManager.js";
import MusicTransitionManager from "./MusicTransitionManager.js";

export default class AudioLifecycleManager {
  constructor() {
    this.audio = AudioManager.getInstance();
    this.music = MusicManager.getInstance();
    this.transitions = MusicTransitionManager.getInstance();

    this.suspendReasons = new Set();

    this.audioContext = null;

    this.isDestroyed = false;
    this.isStarted = false;
    this.isSuspended = false;
    this.isRecovering = false;
    this.requiresUserGesture = false;

    this.recoveryAttempts = 0;
    this.successfulRecoveries = 0;
    this.failedRecoveries = 0;

    this.lastSuspendReason = null;
    this.lastRecoveryTime = null;

    this.operationQueue = Promise.resolve();

    this.handleVisibilityChange = this.handleVisibilityChange.bind(this);

    this.handleWindowBlur = this.handleWindowBlur.bind(this);

    this.handleWindowFocus = this.handleWindowFocus.bind(this);

    this.handlePageHide = this.handlePageHide.bind(this);

    this.handlePageShow = this.handlePageShow.bind(this);

    this.handleUserGesture = this.handleUserGesture.bind(this);

    this.handleContextStateChange = this.handleContextStateChange.bind(this);

    this.start();
  }

  // ==========================================
  // INITIALIZATION
  // ==========================================

  start() {
    if (this.isStarted || this.isDestroyed) {
      return;
    }

    this.isStarted = true;

    this.registerListeners();

    this.attachAudioContext();

    if (document.hidden) {
      this.suspend("visibility");
    }
  }

  // ==========================================
  // BROWSER EVENT LISTENERS
  // ==========================================

  registerListeners() {
    document.addEventListener("visibilitychange", this.handleVisibilityChange);

    window.addEventListener("blur", this.handleWindowBlur);

    window.addEventListener("focus", this.handleWindowFocus);

    window.addEventListener("pagehide", this.handlePageHide);

    window.addEventListener("pageshow", this.handlePageShow);

    window.addEventListener("pointerdown", this.handleUserGesture, true);

    window.addEventListener("touchend", this.handleUserGesture, true);

    window.addEventListener("keydown", this.handleUserGesture, true);
  }

  removeListeners() {
    document.removeEventListener(
      "visibilitychange",
      this.handleVisibilityChange,
    );

    window.removeEventListener("blur", this.handleWindowBlur);

    window.removeEventListener("focus", this.handleWindowFocus);

    window.removeEventListener("pagehide", this.handlePageHide);

    window.removeEventListener("pageshow", this.handlePageShow);

    window.removeEventListener("pointerdown", this.handleUserGesture, true);

    window.removeEventListener("touchend", this.handleUserGesture, true);

    window.removeEventListener("keydown", this.handleUserGesture, true);
  }

  // ==========================================
  // AUDIO CONTEXT LISTENER
  // ==========================================

  attachAudioContext() {
    const context = this.audio.context;

    if (!context || context === this.audioContext) {
      return;
    }

    this.detachAudioContext();

    this.audioContext = context;

    context.addEventListener("statechange", this.handleContextStateChange);
  }

  detachAudioContext() {
    this.audioContext?.removeEventListener(
      "statechange",
      this.handleContextStateChange,
    );

    this.audioContext = null;
  }

  // ==========================================
  // OPERATION QUEUE
  // ==========================================

  enqueue(operation) {
    this.operationQueue = this.operationQueue
      .catch(() => {})
      .then(async () => {
        if (this.isDestroyed) {
          return false;
        }

        return operation();
      })
      .catch((error) => {
        console.warn("[AudioLifecycle] Operation failed.", error);

        return false;
      });

    return this.operationQueue;
  }

  // ==========================================
  // SUSPENSION STATE
  // ==========================================

  shouldSuspend() {
    return document.hidden || this.suspendReasons.size > 0;
  }

  suspend(reason = "manual") {
    if (this.isDestroyed) {
      return Promise.resolve(false);
    }

    this.suspendReasons.add(reason);

    this.lastSuspendReason = reason;

    return this.enqueue(() => {
      return this.applySuspension();
    });
  }

  resume(reason = "manual") {
    if (this.isDestroyed) {
      return Promise.resolve(false);
    }

    this.suspendReasons.delete(reason);

    return this.enqueue(() => {
      return this.recoverAudio();
    });
  }

  // ==========================================
  // SUSPEND AUDIO
  // ==========================================

  async applySuspension() {
    if (this.isDestroyed || !this.shouldSuspend()) {
      return false;
    }

    this.attachAudioContext();

    this.isSuspended = true;

    this.requiresUserGesture = false;

    // Stop short gameplay sounds so they
    // do not continue after returning.

    this.audio.stopChannel("sound");

    const context = this.audio.context;

    if (!context || context.state === "closed") {
      return true;
    }

    if (context.state === "running") {
      await context.suspend();
    }

    return true;
  }

  // ==========================================
  // RECOVER AUDIO
  // ==========================================

  async recoverAudio() {
    if (this.isDestroyed || this.shouldSuspend() || this.isRecovering) {
      return false;
    }

    this.attachAudioContext();

    const context = this.audio.context;

    if (!context) {
      this.requiresUserGesture = true;

      return false;
    }

    if (context.state === "closed") {
      this.requiresUserGesture = true;

      return false;
    }

    this.isRecovering = true;

    this.recoveryAttempts++;

    try {
      if (context.state !== "running") {
        await context.resume();
      }

      if (this.isDestroyed) {
        return false;
      }

      if (this.shouldSuspend()) {
        await this.applySuspension();

        return false;
      }

      if (context.state !== "running") {
        this.requiresUserGesture = true;

        this.failedRecoveries++;

        return false;
      }

      this.isSuspended = false;

      this.requiresUserGesture = false;

      this.successfulRecoveries++;

      this.lastRecoveryTime = Date.now();

      // Restore saved audio settings while
      // preserving current music intensity.

      this.transitions.refreshSettings();

      return true;
    } catch (error) {
      this.requiresUserGesture = true;

      this.failedRecoveries++;

      console.warn(
        "[AudioLifecycle] Audio recovery requires interaction.",
        error,
      );

      return false;
    } finally {
      this.isRecovering = false;
    }
  }

  // ==========================================
  // VISIBILITY CHANGE
  // ==========================================

  handleVisibilityChange() {
    if (document.hidden) {
      this.suspend("visibility");
    } else {
      this.resume("visibility");
    }
  }

  // ==========================================
  // WINDOW FOCUS
  // ==========================================

  handleWindowBlur() {
    this.suspend("window-blur");
  }

  handleWindowFocus() {
    this.resume("window-blur");
  }

  // ==========================================
  // PAGE LIFECYCLE
  // ==========================================

  handlePageHide() {
    this.suspend("page-hidden");
  }

  handlePageShow() {
    this.suspendReasons.delete("page-hidden");

    if (!document.hidden) {
      this.suspendReasons.delete("visibility");
    }

    if (document.hasFocus()) {
      this.suspendReasons.delete("window-blur");
    }

    this.enqueue(() => {
      return this.recoverAudio();
    });
  }

  // ==========================================
  // USER INTERACTION RECOVERY
  // ==========================================

  async handleUserGesture() {
    if (this.isDestroyed || document.hidden) {
      return;
    }

    if (document.hasFocus()) {
      this.suspendReasons.delete("window-blur");
    }

    this.suspendReasons.delete("visibility");

    if (this.shouldSuspend()) {
      return;
    }

    try {
      // AudioManager already provides
      // initial browser audio unlocking.

      if (!this.audio.isReady()) {
        await this.audio.unlock();
      }

      if (this.isDestroyed) {
        return;
      }

      this.attachAudioContext();

      if (
        this.requiresUserGesture ||
        this.isSuspended ||
        this.audio.context?.state !== "running"
      ) {
        this.enqueue(() => {
          return this.recoverAudio();
        });
      }
    } catch (error) {
      this.requiresUserGesture = true;

      console.warn("[AudioLifecycle] Audio unlock failed.", error);
    }
  }

  // ==========================================
  // AUDIO CONTEXT STATE CHANGE
  // ==========================================

  handleContextStateChange() {
    if (this.isDestroyed) {
      return;
    }

    const state = this.audioContext?.state;

    switch (state) {
      case "running":
        if (this.shouldSuspend()) {
          this.enqueue(() => {
            return this.applySuspension();
          });

          return;
        }

        this.isSuspended = false;

        this.requiresUserGesture = false;

        break;

      case "suspended":
      case "interrupted":
        this.isSuspended = true;

        if (!this.shouldSuspend()) {
          this.requiresUserGesture = true;
        }

        break;

      case "closed":
        this.isSuspended = true;

        this.requiresUserGesture = true;

        break;
    }
  }

  // ==========================================
  // DIAGNOSTICS
  // ==========================================

  getStatus() {
    return {
      lifecycleActive: this.isStarted && !this.isDestroyed,

      audioReady: this.audio.isReady(),

      contextState: this.audio.context?.state ?? "uninitialized",

      documentHidden: document.hidden,

      windowFocused: document.hasFocus(),

      isSuspended: this.isSuspended,

      isRecovering: this.isRecovering,

      requiresUserGesture: this.requiresUserGesture,

      suspendReasons: [...this.suspendReasons],

      lastSuspendReason: this.lastSuspendReason,

      recoveryAttempts: this.recoveryAttempts,

      successfulRecoveries: this.successfulRecoveries,

      failedRecoveries: this.failedRecoveries,

      lastRecoveryTime: this.lastRecoveryTime,

      musicEnabled: this.audio.isMusicEnabled(),

      soundEnabled: this.audio.isSoundEnabled(),

      musicPlaying: this.music.isPlaying,
    };
  }

  // ==========================================
  // RESET DIAGNOSTICS
  // ==========================================

  resetStatistics() {
    this.recoveryAttempts = 0;

    this.successfulRecoveries = 0;

    this.failedRecoveries = 0;

    this.lastRecoveryTime = null;

    this.lastSuspendReason = null;
  }

  // ==========================================
  // CLEANUP
  // ==========================================

  destroy() {
    if (this.isDestroyed) {
      return;
    }

    this.isDestroyed = true;

    this.isStarted = false;

    this.removeListeners();

    this.detachAudioContext();

    this.suspendReasons.clear();

    this.requiresUserGesture = false;

    this.isRecovering = false;
  }
}
