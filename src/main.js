import Phaser from 'phaser';
import './style.css';
import gameConfig from './config/gameConfig.js';

// Phase 9: personal statistics and achievements, with no backend.
import { installPhase9 } from './systems/Phase9Integration.js';
import { installBranding } from './systems/BrandingIntegration.js';
import { installPhase10 } from './systems/Phase10Integration.js';

// Existing audio systems remain unchanged.
import AudioManager from './systems/AudioManager.js';
import MusicManager from './systems/MusicManager.js';
import MusicTransitionManager from './systems/MusicTransitionManager.js';
import MusicSceneController from './systems/MusicSceneController.js';
import AudioLifecycleManager from './systems/AudioLifecycleManager.js';
import { MUSIC_TRACKS, registerMusicTracks } from './audio/MusicTracks.js';
import { createGameplayTrack } from './audio/GameplayMusic.js';

installPhase9(gameConfig);
installPhase10(gameConfig);
installBranding();

const audioManager = AudioManager.getInstance();
const musicManager = MusicManager.getInstance();
const musicTransitionManager = MusicTransitionManager.getInstance();

registerMusicTracks(musicManager);
const gameplayRegistered = musicManager.registerTrack(
  MUSIC_TRACKS.GAMEPLAY,
  createGameplayTrack(),
);
if (gameplayRegistered) console.log('[MusicTracks] Gameplay soundtrack registered.');

const game = new Phaser.Game(gameConfig);
const musicSceneController = new MusicSceneController(game);
const audioLifecycleManager = new AudioLifecycleManager();
console.log('[AudioLifecycle] Manager initialized.');

let destroyed = false;
let audioDiagnostics = null;

if (import.meta.env.DEV) {
  window.brickBreaker = {
    game, audioManager, musicManager, musicTransitionManager,
    musicSceneController, audioLifecycleManager,
  };
  import('./debug/AudioDiagnostics.js')
    .then(({ default: AudioDiagnostics }) => {
      if (destroyed) return;
      audioDiagnostics = new AudioDiagnostics({
        audioManager, musicManager, musicTransitionManager, musicSceneController,
      });
      window.brickBreaker.audioDiagnostics = audioDiagnostics;
    })
    .catch(error => console.warn('[AudioDiagnostics] Initialization failed.',error));
}

function cleanup() {
  if (destroyed) return;
  destroyed = true;
  audioDiagnostics?.destroy();
  audioLifecycleManager.destroy();
  musicSceneController.destroy();
  musicTransitionManager.destroy();
  musicManager.destroy();
  audioManager.destroy();
  audioDiagnostics = null;
  if (import.meta.env.DEV && window.brickBreaker?.game === game) delete window.brickBreaker;
}

game.events.once(Phaser.Core.Events.DESTROY,cleanup);
if (import.meta.hot) import.meta.hot.dispose(() => { cleanup(); game.destroy(true); });
