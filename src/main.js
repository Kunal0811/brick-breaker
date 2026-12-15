import Phaser from 'phaser';
import './style.css';
import gameConfig from './config/gameConfig.js';

// Existing gameplay/statistics/branding are kept intact.
import { installPhase9 } from './systems/Phase9Integration.js';
import { installBranding } from './systems/BrandingIntegration.js';
import { installPhase10 } from './systems/Phase10Integration.js';

// Phase 12: portal SDK setup completes BEFORE the game reads LocalStorage.
// Poki and CrazyGames can then restore cloud-backed progress for signed-in users.
import PortalSDK from './platform/PortalSDK.js';
import { installPortalIntegration } from './systems/PortalIntegration.js';

import AudioManager from './systems/AudioManager.js';
import MusicManager from './systems/MusicManager.js';
import MusicTransitionManager from './systems/MusicTransitionManager.js';
import MusicSceneController from './systems/MusicSceneController.js';
import AudioLifecycleManager from './systems/AudioLifecycleManager.js';
import { MUSIC_TRACKS, registerMusicTracks } from './audio/MusicTracks.js';
import { createGameplayTrack } from './audio/GameplayMusic.js';

await PortalSDK.initialize();

installPhase9(gameConfig);
installPhase10(gameConfig);
installBranding();
installPortalIntegration();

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
    musicSceneController, audioLifecycleManager, portalSDK: PortalSDK,
  };
  import('./debug/AudioDiagnostics.js')
    .then(({ default: AudioDiagnostics }) => {
      if (destroyed) return;
      audioDiagnostics = new AudioDiagnostics({
        audioManager, musicManager, musicTransitionManager, musicSceneController,
      });
      window.brickBreaker.audioDiagnostics = audioDiagnostics;
    })
    .catch(error => console.warn('[AudioDiagnostics] Initialization failed.', error));
}

function cleanup() {
  if (destroyed) return;
  destroyed = true;
  PortalSDK.gameplayStop();
  audioDiagnostics?.destroy();
  audioLifecycleManager.destroy();
  musicSceneController.destroy();
  musicTransitionManager.destroy();
  musicManager.destroy();
  audioManager.destroy();
  audioDiagnostics = null;
  if (import.meta.env.DEV && window.brickBreaker?.game === game) delete window.brickBreaker;
}

game.events.once(Phaser.Core.Events.DESTROY, cleanup);
if (import.meta.hot) import.meta.hot.dispose(() => { cleanup(); game.destroy(true); });
