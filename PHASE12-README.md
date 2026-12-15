# Brick Breaker — Phase 12: Platform SDK integration

Based on GitHub `Kunal0811/brick-breaker` commit `9f3dbbce4fb177ab657a73f0ddd74ee106ff62c4`.

## Installation

Unzip into the project root, preserving relative paths and overwriting `src/main.js` and `package.json`. Other four files are new.

The game is **not uploaded to any platform** by this update.

## Scripts (Windows PowerShell)

```powershell
npm run dev                  # Existing standalone game; no platform SDK loaded
npm run dev:crazygames       # Local CrazyGames SDK test on localhost
npm run dev:poki             # Local Poki SDK test
npm run build                # Existing standalone build to dist/
npm run build:crazygames     # CrazyGames build to dist/crazygames/
npm run build:poki           # Poki build to dist/poki/
```

Run build commands one at a time. Each portal's output includes bundled game code but loads only its own official portal SDK at runtime. Use CrazyGames' developer preview and Poki Inspector to confirm SDK events/ads; a regular localhost session cannot establish production behavior.

## What happens

- SDK initializes before gameplay scene construction and existing LocalStorage reads.
- Reports loading complete, gameplay start/stop and pause/resume events.
- Requests a commercial break only at natural continuation actions (next level, retry, resume). Buttons/input remain disabled while an ad is requested or running. Native SDK handles pacing and unfilled/error responses.
- Mutes game audio only when the ad actually starts and restores it after the SDK returns.
- All existing game progress keys stay unchanged. The CrazyGames Automatic Progress Save (APS) and Poki logged-in cloud saves can sync localStorage without a database.
- Standalone mode requires no internet or platform SDK.
- No rewarded ads and no extra-life-for-ad mechanic (these require a separate opt-in design).

## Critical publication setup

- For CrazyGames, select **Automatic Progress Save (APS) / LocalStorage** in the developer submission, **not the SDK Data Module**. This code intentionally leaves existing LocalStorage saves unchanged.
- For Poki, signed-in account saves are automatic on SDK initialization; do not exceed their 1MB compressed gamesave limit.
- CrazyGames cloud data and Poki cloud data are platform-specific. They do **not** create shared cross-platform accounts or one leaderboard.
- For Poki, use Inspector, check the request/network console and follow their policies. The Poki SDK URL is an approved platform SDK; game assets are bundled/local.
- For CrazyGames, use SDK v3 developer preview and check loading/gameplay/ad events. In Basic Launch, ads may be disabled and should not block play.
- For both, review branding thumbnails and portal-specific submission policies before upload.

## Smoke test

1. Play a Classic level, pause, resume. Check gameplayStop -> commercialBreak -> gameplayStart on the portal's testing tools.
2. Finish/retry a level and verify UI doesn't freeze on unfilled ads.
3. Play Time Attack, Endless, Survival and Daily Challenge to confirm unchanged gameplay.
4. Close/reopen the game and verify high scores, achievements, options, and Classic progress persist.
5. Use different browsers/mobile sizes to check loading, ad mute, and audio recovery.
6. Run the production builds and test the exact generated `dist/crazygames` or `dist/poki` directories in each platform's own tool.

## Files in update

- `src/main.js` — complete replacement
- `package.json` — complete replacement
- `src/platform/PortalSDK.js` — new
- `src/systems/PortalIntegration.js` — new
- `scripts/portal-runner.mjs` — new
- `PHASE12-README.md` — new

No existing gameplay, stats, save-manager, or achievement code is replaced.
