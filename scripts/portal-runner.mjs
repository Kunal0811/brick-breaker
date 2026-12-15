import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const portal = process.argv[2];
const action = process.argv[3] ?? 'build';
if (!['poki', 'crazygames'].includes(portal) || !['dev', 'build'].includes(action)) {
  console.error('Usage: node scripts/portal-runner.mjs <poki|crazygames> <dev|build>');
  process.exit(1);
}

const vite = fileURLToPath(new URL('../node_modules/vite/bin/vite.js', import.meta.url));
const options = action === 'build'
  ? ['build', '--outDir', `dist/${portal}`]
  : ['--host', '0.0.0.0'];
const result = spawnSync(process.execPath, [vite, ...options], {
  stdio: 'inherit',
  env: { ...process.env, VITE_GAME_PORTAL: portal },
});
process.exit(result.status ?? 1);
