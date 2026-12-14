import Phaser from "phaser";

import "./style.css";

import gameConfig from "./config/gameConfig.js";

// Audio systems
import AudioManager from "./systems/AudioManager.js";
import MusicManager from "./systems/MusicManager.js";
import MusicTransitionManager from "./systems/MusicTransitionManager.js";
import MusicSceneController from "./systems/MusicSceneController.js";
import AudioLifecycleManager from "./systems/AudioLifecycleManager.js";

// Music tracks
import { MUSIC_TRACKS, registerMusicTracks } from "./audio/MusicTracks.js";

import { createGameplayTrack } from "./audio/GameplayMusic.js";

// ==========================================
// INITIALIZE AUDIO SYSTEMS
// ==========================================

const audioManager = AudioManager.getInstance();

const musicManager = MusicManager.getInstance();

const musicTransitionManager = MusicTransitionManager.getInstance();

// ==========================================
// REGISTER MUSIC TRACKS
// ==========================================

registerMusicTracks(musicManager);

const gameplayRegistered = musicManager.registerTrack(
  MUSIC_TRACKS.GAMEPLAY,
  createGameplayTrack(),
);

if (gameplayRegistered) {
  console.log("[MusicTracks] Gameplay soundtrack registered.");
}

// ==========================================
// INITIALIZE PHASER GAME
// ==========================================

const game = new Phaser.Game(gameConfig);

// ==========================================
// INITIALIZE AUDIO CONTROLLERS
// ==========================================

const musicSceneController = new MusicSceneController(game);

const audioLifecycleManager = new AudioLifecycleManager();

console.log("[AudioLifecycle] Manager initialized.");

// ==========================================
// APPLICATION STATE
// ==========================================

let destroyed = false;

let audioDiagnostics = null;

// ==========================================
// DEVELOPMENT DIAGNOSTICS
// ==========================================

if (import.meta.env.DEV) {
  window.brickBreaker = {
    game,
    audioManager,
    musicManager,
    musicTransitionManager,
    musicSceneController,
    audioLifecycleManager,
  };

  import("./debug/AudioDiagnostics.js")
    .then(({ default: AudioDiagnostics }) => {
      if (destroyed) {
        return;
      }

      audioDiagnostics = new AudioDiagnostics({
        audioManager,
        musicManager,
        musicTransitionManager,
        musicSceneController,
      });

      window.brickBreaker.audioDiagnostics = audioDiagnostics;
    })
    .catch((error) => {
      console.warn("[AudioDiagnostics] Initialization failed.", error);
    });
}

// ==========================================
// APPLICATION CLEANUP
// ==========================================

function cleanup() {
  if (destroyed) {
    return;
  }

  destroyed = true;

  // Stop diagnostic monitoring.
  audioDiagnostics?.destroy();

  // Remove browser lifecycle listeners.
  audioLifecycleManager.destroy();

  // Stop automatic scene-based music updates.
  musicSceneController.destroy();

  // Cancel music transitions.
  musicTransitionManager.destroy();

  // Stop music scheduling and active music.
  musicManager.destroy();

  // Release Web Audio resources.
  audioManager.destroy();

  audioDiagnostics = null;

  if (import.meta.env.DEV && window.brickBreaker?.game === game) {
    delete window.brickBreaker;
  }
}

// ==========================================
// PHASER DESTROY EVENT
// ==========================================

game.events.once(Phaser.Core.Events.DESTROY, cleanup);

// ==========================================
// VITE HOT MODULE REPLACEMENT
// ==========================================

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    cleanup();

    game.destroy(true);
  });
}
