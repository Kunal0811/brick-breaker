import GameScene from '../scenes/GameScene.js';
import TimeAttackScene from '../scenes/TimeAttackScene.js';
import DailyChallengeScene from '../scenes/DailyChallengeScene.js';
import PauseScene from '../scenes/PauseScene.js';
import PauseController from './PauseController.js';
import LoadingScene from '../scenes/LoadingScene.js';
import AudioManager from './AudioManager.js';
import MusicManager from './MusicManager.js';
import PortalSDK from '../platform/PortalSDK.js';

let installed = false;

function audioCallbacks() {
  let musicWasPlaying = false;
  let muted = false;
  return {
    onAdStart: () => {
      muted = true;
      const music = MusicManager.getInstance();
      musicWasPlaying = Boolean(music.isPlaying && !music.isPaused);
      if (musicWasPlaying) music.pause();
      const audio = AudioManager.getInstance();
      audio.stopAllSounds();
      void audio.suspend();
    },
    onAdFinish: () => {
      if (!muted) return;
      muted = false;
      const audio = AudioManager.getInstance();
      // Audio unlock may need a user gesture on some mobile browsers.
      void Promise.resolve(audio.resume()).catch(error => console.warn('[Portal] Audio resume:', error));
      if (musicWasPlaying) MusicManager.getInstance().resume();
    },
  };
}

function updateGameplay(scene) {
  if (!PortalSDK.available || PortalSDK.adPending) return;
  if (scene?.sys?.isActive?.() && !scene.isLeaving && !scene.isPaused &&
      scene.gameState?.isPlaying?.()) PortalSDK.gameplayStart();
  else PortalSDK.gameplayStop();
}

function installGameplayEvents() {
  const originalAction = GameScene.prototype.handleAction;
  GameScene.prototype.handleAction = function (...args) {
    const result = originalAction.apply(this, args);
    updateGameplay(this);
    return result;
  };

  const originalUpdate = GameScene.prototype.update;
  GameScene.prototype.update = function (...args) {
    // Block keyboard shortcuts and gameplay updates while an ad request is in flight.
    if (this.__portalTransitionAd) return;
    const result = originalUpdate.apply(this, args);
    updateGameplay(this);
    return result;
  };

  const originalResult = GameScene.prototype.showResult;
  GameScene.prototype.showResult = function (...args) {
    PortalSDK.gameplayStop();
    return originalResult.apply(this, args);
  };

  const originalShutdown = GameScene.prototype.handleShutdown;
  GameScene.prototype.handleShutdown = function (...args) {
    PortalSDK.gameplayStop();
    return originalShutdown.apply(this, args);
  };

  const originalLoseLife = GameScene.prototype.loseLife;
  GameScene.prototype.loseLife = function (...args) {
    const result = originalLoseLife.apply(this, args);
    updateGameplay(this);
    return result;
  };

  // Time Attack overrides the base loseLife method, so track its respawns too.
  const originalTimeLoss = TimeAttackScene.prototype.loseLife;
  TimeAttackScene.prototype.loseLife = function (...args) {
    const result = originalTimeLoss.apply(this, args);
    updateGameplay(this);
    return result;
  };

  const originalPause = PauseController.prototype.pause;
  PauseController.prototype.pause = function (...args) {
    const paused = originalPause.apply(this, args);
    if (paused) PortalSDK.gameplayStop();
    return paused;
  };

  const originalResume = PauseController.prototype.handleResume;
  PauseController.prototype.handleResume = function (...args) {
    const result = originalResume.apply(this, args);
    updateGameplay(this.scene);
    return result;
  };

  const originalFinishLoading = LoadingScene.prototype.finishLoading;
  LoadingScene.prototype.finishLoading = function (...args) {
    PortalSDK.loadingFinished();
    return originalFinishLoading.apply(this, args);
  };

  // Celebrate the exceptional milestone of finishing all 200 Classic levels.
  const originalCompleteLevel = GameScene.prototype.completeLevel;
  GameScene.prototype.completeLevel = function (...args) {
    const wasFinished = Boolean(this.completedRun || this.gameState?.isLevelComplete?.());
    const result = originalCompleteLevel.apply(this, args);
    if (!wasFinished && this.sys?.settings?.key === 'GameScene' &&
        this.levelManager?.isFinalLevel?.() && this.gameState?.isLevelComplete?.()) {
      PortalSDK.specialAchievement();
    }
    return result;
  };
}

function wrapContinue(klass, method) {
  const original = klass.prototype[method];
  if (typeof original !== 'function') return;
  klass.prototype[method] = function (...args) {
    if (!PortalSDK.available || !this.gameState?.isFinished?.()) {
      return original.apply(this, args);
    }
    if (this.__portalTransitionAd || this.isLeaving || this.transitions?.isBusy?.()) return;
    this.__portalTransitionAd = true;
    // Lock result panel input for the duration of the ad REQUEST and playback.
    const wasEnabled = this.input.enabled;
    this.input.enabled = false;
    void PortalSDK.commercialBreak(audioCallbacks()).finally(() => {
      this.input.enabled = wasEnabled;
      this.__portalTransitionAd = false;
      if (this.sys?.isActive?.() && !this.isLeaving) original.apply(this, args);
    });
  };
}

function installNaturalAdBreaks() {
  // The base GameScene methods are inherited by Endless and Survival.
  wrapContinue(GameScene, 'restartCurrentLevel');
  wrapContinue(GameScene, 'goToNextLevel');
  // These scenes override restartCurrentLevel, so wrap them separately.
  wrapContinue(TimeAttackScene, 'restartCurrentLevel');
  wrapContinue(DailyChallengeScene, 'restartCurrentLevel');

  function wrapPauseContinuation(method) {
    const original = PauseScene.prototype[method];
    PauseScene.prototype[method] = function (...args) {
      if (!PortalSDK.available) return original.apply(this, args);
      if (this.__portalResumeAd || this.isLeaving || this.transitions?.isBusy?.()) return;
      this.__portalResumeAd = true;
      // The gameplay scene remains paused while the SDK requests/displays an ad.
      const wasEnabled = this.input.enabled;
      this.input.enabled = false;
      void PortalSDK.commercialBreak(audioCallbacks()).finally(() => {
        this.input.enabled = wasEnabled;
        this.__portalResumeAd = false;
        if (this.sys?.isActive?.() && !this.isLeaving) original.apply(this, args);
      });
    };
  }
  wrapPauseContinuation('resumeGame');
  wrapPauseContinuation('restartGame');
}

export function installPortalIntegration() {
  if (installed) return;
  installed = true;
  if (!PortalSDK.available) return; // Everything works identically on standalone.
  installGameplayEvents();
  installNaturalAdBreaks();
  console.info(`[Portal] ${PortalSDK.target}: lifecycle events, natural-break ads and local save sync ready.`);
}
