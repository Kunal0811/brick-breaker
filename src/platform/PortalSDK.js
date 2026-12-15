/**
 * Official CrazyGames v3 / Poki v2 adapter.
 * Each build loads ONLY its own platform SDK. Standalone builds load none.
 * Browser saves stay in the game's existing localStorage keys; CrazyGames APS
 * and Poki Accounts can sync them for signed-in users without a backend.
 */
const SDK_URLS = Object.freeze({
  crazygames: 'https://sdk.crazygames.com/crazygames-sdk-v3.js',
  poki: 'https://game-cdn.poki.com/scripts/v2/poki-sdk.js',
});

const buildTarget = String(import.meta.env?.VITE_GAME_PORTAL ?? 'standalone').toLowerCase();

function loadScript(url, globalAvailable) {
  if (globalAvailable()) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = url;
    script.async = true;
    script.onload = () => { clearTimeout(timeout); resolve(); };
    script.onerror = () => { clearTimeout(timeout); reject(new Error(`Cannot load platform SDK: ${url}`)); };
    const timeout = setTimeout(() => {
      script.remove();
      reject(new Error('Platform SDK script load timed out'));
    }, 15000);
    document.head.appendChild(script);
  });
}

class PortalSDK {
  constructor() {
    this.target = Object.prototype.hasOwnProperty.call(SDK_URLS, buildTarget) ? buildTarget : 'standalone';
    this.available = false;
    this.initialized = false;
    this.gameplayActive = false;
    this.adPending = false;
    this.adPromise = null;
    this.loadingSignaled = false;
  }

  get sdk() {
    if (typeof window === 'undefined') return null;
    return this.target === 'crazygames'
      ? window.CrazyGames?.SDK ?? null
      : this.target === 'poki' ? window.PokiSDK ?? null : null;
  }

  async initialize() {
    if (this.initialized) return this.available;
    this.initialized = true;
    if (this.target === 'standalone') {
      console.info('[Portal] Standalone build: platform SDKs disabled.');
      return false;
    }
    try {
      await loadScript(SDK_URLS[this.target], () => Boolean(this.sdk));
      const sdk = this.sdk;
      if (typeof sdk?.init !== 'function') throw new Error('SDK init() not found');
      await sdk.init();
      if (this.target === 'crazygames' && sdk.environment === 'disabled') {
        console.info('[Portal] CrazyGames SDK disabled on this domain; standalone fallback.');
        return false;
      }
      this.available = true;
      if (this.target === 'crazygames') {
        // SDK v3 loading events; called after SDK initialization.
        this.call('game.loadingStart');
      }
      console.info(`[Portal] ${this.target} SDK initialized.`);
      return true;
    } catch (error) {
      console.warn(`[Portal] ${this.target} SDK not available; game will run normally.`, error);
      return false;
    }
  }

  call(method) {
    if (!this.available) return;
    try {
      const [module, fn] = method.split('.');
      const sdk = this.sdk;
      if (fn && typeof sdk?.[module]?.[fn] === 'function') {
        sdk[module][fn]();
      } else if (!fn && typeof sdk?.[method] === 'function') {
        sdk[method]();
      }
    } catch (error) {
      console.warn(`[Portal] ${method} failed:`, error);
    }
  }

  loadingFinished() {
    if (!this.available || this.loadingSignaled) return;
    this.loadingSignaled = true;
    if (this.target === 'crazygames') this.call('game.loadingStop');
    if (this.target === 'poki') this.call('gameLoadingFinished');
  }

  gameplayStart() {
    if (!this.available || this.gameplayActive || this.adPending) return;
    this.gameplayActive = true;
    if (this.target === 'crazygames') this.call('game.gameplayStart');
    if (this.target === 'poki') this.call('gameplayStart');
  }

  gameplayStop() {
    if (!this.gameplayActive) return;
    this.gameplayActive = false;
    if (this.target === 'crazygames') this.call('game.gameplayStop');
    if (this.target === 'poki') this.call('gameplayStop');
  }

  specialAchievement() {
    if (this.target === 'crazygames') this.call('game.happytime');
  }

  /**
   * An interstitial may be requested only when gameplay is already paused
   * (results screen, before next/retry, or from the PauseScene).
   * onAdStart/onAdFinish mute/resume game audio only when an ad actually plays.
   */
  async commercialBreak({ onAdStart = () => {}, onAdFinish = () => {} } = {}) {
    if (!this.available) return false;
    if (this.adPromise) return this.adPromise;
    this.gameplayStop();
    this.adPending = true;
    let adStarted = false;
    let settled = false;
    const started = () => {
      if (adStarted || settled) return;
      adStarted = true;
      try { onAdStart(); } catch (error) { console.warn('[Portal] Ad mute failed:', error); }
    };
    const finished = () => {
      if (settled) return;
      settled = true;
      if (adStarted) {
        try { onAdFinish(); } catch (error) { console.warn('[Portal] Ad audio restoration failed:', error); }
      }
    };

    this.adPromise = (async () => {
      try {
        if (this.target === 'poki') {
          await this.sdk.commercialBreak(started);
          finished();
          return true;
        }
        if (this.target === 'crazygames') {
          await new Promise(resolve => {
            // The CrazyGames SDK uses callbacks, NOT a Promise, for video ads.
            let watchdog;
            const done = () => { clearTimeout(watchdog); finished(); resolve(); };
            watchdog = setTimeout(() => {
              // An unanswered ad request must not trap the player forever.
              // Do not time out an advertisement that has actually started.
              if (!adStarted) { console.warn('[Portal] Ad request timed out.'); done(); }
            }, 20000);
            this.sdk.ad.requestAd('midgame', {
              adStarted: started,
              adFinished: done,
              adError: done,
            });
          });
          return true;
        }
      } catch (error) {
        console.warn('[Portal] Commercial break unavailable, continuing game.', error);
        finished();
      }
      return false;
    })();

    try {
      return await this.adPromise;
    } finally {
      this.adPending = false;
      this.adPromise = null;
    }
  }
}

export default new PortalSDK();
export { PortalSDK };
