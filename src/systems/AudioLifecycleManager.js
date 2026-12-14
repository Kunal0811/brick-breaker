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

    this.maxRecoveryWait = 2500;

    this.recoveryRetryDelay = 800;
    this.recoveryTimer = null;

    this.operationQueue = Promise.resolve();

    this.recoveryGeneration = 0;

    this.handleVisibilityChange = this.handleVisibilityChange.bind(this);

    this.handleWindowBlur = this.handleWindowBlur.bind(this);

    this.handleWindowFocus = this.handleWindowFocus.bind(this);

    this.handlePageHide = this.handlePageHide.bind(this);

    this.handlePageShow = this.handlePageShow.bind(this);

    this.handleUserGesture = this.handleUserGesture.bind(this);

    this.handleContextStateChange = this.handleContextStateChange.bind(this);

    this.handlePageFreeze = this.handlePageFreeze.bind(this);

    this.handlePageResume = this.handlePageResume.bind(this);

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

    if (!document.hasFocus()) {
      this.suspend("window-blur");
    }
  }

  // ==========================================
  // EVENT REGISTRATION
  // ==========================================

  registerListeners() {
    document.addEventListener("visibilitychange", this.handleVisibilityChange);

    document.addEventListener("freeze", this.handlePageFreeze);

    document.addEventListener("resume", this.handlePageResume);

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

    document.removeEventListener("freeze", this.handlePageFreeze);

    document.removeEventListener("resume", this.handlePageResume);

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
      .catch(() => false)
      .then(async () => {
        if (this.isDestroyed) {
          return false;
        }

        return operation();
      })
      .catch((error) => {
        console.warn("[AudioLifecycle] Operation failed:", error);

        return false;
      });

    return this.operationQueue;
  }

  // ==========================================
  // RECOVERY TIMER
  // ==========================================

  clearRecoveryTimer() {
    if (this.recoveryTimer !== null) {
      clearTimeout(this.recoveryTimer);

      this.recoveryTimer = null;
    }
  }

  scheduleRecovery(delay = this.recoveryRetryDelay) {
    if (
      this.isDestroyed ||
      this.shouldSuspend() ||
      this.recoveryTimer !== null
    ) {
      return;
    }

    this.recoveryTimer = setTimeout(() => {
      this.recoveryTimer = null;

      if (!this.isDestroyed && !this.shouldSuspend() && !this.isRecovering) {
        this.enqueue(() => this.recoverAudio());
      }
    }, delay);
  }

  // ==========================================
  // STATE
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

    this.recoveryGeneration++;

    this.clearRecoveryTimer();

    return this.enqueue(() => this.applySuspension());
  }

  resume(reason = "manual") {
    if (this.isDestroyed) {
      return Promise.resolve(false);
    }

    this.suspendReasons.delete(reason);

    if (this.shouldSuspend()) {
      return Promise.resolve(false);
    }

    return this.enqueue(() => this.recoverAudio());
  }

  // ==========================================
  // SUSPEND
  // ==========================================

  async applySuspension() {
    if (this.isDestroyed || !this.shouldSuspend()) {
      return false;
    }

    this.attachAudioContext();

    this.isSuspended = true;

    this.clearRecoveryTimer();

    this.audio.stopChannel("sound");

    // Prevent previously scheduled notes
    // from playing unexpectedly after recovery.
    if (this.music.isPlaying) {
      this.music.handleAudioUnavailable();
    }

    const context = this.audio.context;

    if (!context || context.state === "closed") {
      return true;
    }

    if (context.state === "running") {
      try {
        // Suspend is generally prompt, but do
        // not allow an unresolved browser call
        // to block the lifecycle queue.
        const operation = context.suspend();

        const outcome = await this.waitForOperation(
          operation,
          this.maxRecoveryWait,
        );

        if (outcome === "timeout") {
          console.warn("[AudioLifecycle] Suspension timed out.");
        }
      } catch (error) {
        console.warn("[AudioLifecycle] Suspension failed:", error);

        return false;
      }
    }

    return true;
  }

  // ==========================================
  // BOUNDED PROMISE WAIT
  // ==========================================

  waitForOperation(promise, timeout = 2500) {
    return new Promise((resolve, reject) => {
      let settled = false;

      const timer = setTimeout(() => {
        if (settled) {
          return;
        }

        settled = true;

        resolve("timeout");
      }, timeout);

      Promise.resolve(promise).then(
        () => {
          if (settled) {
            return;
          }

          settled = true;

          clearTimeout(timer);

          resolve("completed");
        },
        (error) => {
          if (settled) {
            return;
          }

          settled = true;

          clearTimeout(timer);

          reject(error);
        },
      );
    });
  }

  // ==========================================
  // AUDIO RECOVERY
  // ==========================================

  async recoverAudio() {
    if (this.isDestroyed || this.shouldSuspend() || this.isRecovering) {
      return false;
    }

    this.attachAudioContext();

    const context = this.audio.context;

    if (!context || context.state === "closed") {
      this.requiresUserGesture = true;

      return false;
    }

    this.isRecovering = true;

    const generation = ++this.recoveryGeneration;

    this.recoveryAttempts++;

    try {
      if (context.state !== "running") {
        const outcome = await this.waitForOperation(
          context.resume(),
          this.maxRecoveryWait,
        );

        if (outcome === "timeout") {
          this.requiresUserGesture = true;

          this.failedRecoveries++;

          console.warn("[AudioLifecycle] Recovery timed out.");

          return false;
        }
      }

      if (this.isDestroyed || generation !== this.recoveryGeneration) {
        return false;
      }

      if (this.shouldSuspend()) {
        this.enqueue(() => this.applySuspension());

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

      this.clearRecoveryTimer();

      this.transitions.refreshSettings();

      // The music scheduler will continue
      // from its next available step.
      if (this.music.isPlaying) {
        this.music.schedule();
      }

      console.log("[AudioLifecycle] Audio recovered.");

      return true;
    } catch (error) {
      this.requiresUserGesture = true;

      this.failedRecoveries++;

      console.warn("[AudioLifecycle] Recovery failed:", error);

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

    this.enqueue(() => this.recoverAudio());
  }

  handlePageFreeze() {
    this.suspend("page-frozen");
  }

  handlePageResume() {
    this.resume("page-frozen");
  }

  // ==========================================
  // USER GESTURE
  // ==========================================

  handleUserGesture() {
    if (this.isDestroyed || document.hidden) {
      return;
    }

    this.suspendReasons.delete("window-blur");

    if (this.shouldSuspend()) {
      return;
    }

    // Call AudioManager.unlock() directly
    // from the trusted user gesture rather
    // than after an asynchronous queue.
    const unlockPromise = this.audio.unlock();

    this.attachAudioContext();

    // Do not block the event handler.
    Promise.resolve(unlockPromise)
      .then(() => {
        if (this.isDestroyed) {
          return;
        }

        this.attachAudioContext();

        const context = this.audio.context;

        if (!this.shouldSuspend() && context && context.state !== "running") {
          this.enqueue(() => this.recoverAudio());
        }

        if (context?.state === "running") {
          this.isSuspended = false;
          this.requiresUserGesture = false;
        }
      })
      .catch((error) => {
        if (!this.isDestroyed) {
          this.requiresUserGesture = true;

          console.warn("[AudioLifecycle] Gesture recovery failed:", error);
        }
      });
  }

  // ==========================================
  // CONTEXT STATE CHANGE
  // ==========================================

  handleContextStateChange() {
    if (this.isDestroyed) {
      return;
    }

    const state = this.audioContext?.state;

    switch (state) {
      case "running":
        if (this.shouldSuspend()) {
          this.enqueue(() => this.applySuspension());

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

          this.scheduleRecovery();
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

      recoveryTimerActive: this.recoveryTimer !== null,

      recoveryAttempts: this.recoveryAttempts,

      successfulRecoveries: this.successfulRecoveries,

      failedRecoveries: this.failedRecoveries,

      lastSuspendReason: this.lastSuspendReason,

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

    this.recoveryGeneration++;

    this.clearRecoveryTimer();

    this.removeListeners();
    this.detachAudioContext();

    this.suspendReasons.clear();

    this.requiresUserGesture = false;
    this.isRecovering = false;
  }
}
