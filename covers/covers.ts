// Makes the cover.jpg of our JackPacks: `npm run covers`, of all, or `npm run covers -- camping`, of those named. What
// each shows is in page.ts. Run on a Mac, and commit the results: needs Google Chrome (draws them) and sips (part of
// macOS; makes the JPEG).

import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { HERE, JACKPACKS } from '../parts.ts';

const SDK = join(HERE, '..', 'jacklings'), SIDE = 512, QUALITY = 88;
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const { build } = createRequire(join(SDK, 'package.json'))('esbuild') as typeof import('esbuild');
const only = process.argv.slice(2), work = mkdtempSync(join(tmpdir(), 'jacklings-covers-'));

try {
  await build({
    entryPoints: [join(import.meta.dirname, 'page.ts')], outfile: join(work, 'page.js'), bundle: true, format: 'iife', logLevel: 'error',
    tsconfig: join(HERE, 'tsconfig.json'), nodePaths: [join(SDK, 'node_modules')],
  });
  writeFileSync(join(work, 'page.html'), `<!doctype html><meta charset="utf-8"><meta name="color-scheme" content="light"><link rel="stylesheet" href="file://${join(SDK, 'player', 'player.css')}">
    <style>body.tk-player { margin: 0; width: ${SIDE}px; height: ${SIDE}px; display: grid; place-items: center; overflow: hidden } .bubble { animation: none !important; box-shadow: none !important; white-space: nowrap }</style>
    <body class="tk-player"><script src="page.js"></script>`);
  for (const folder of JACKPACKS) {
    const name = basename(folder), png = join(work, `${name}.png`);
    if (only.length && !only.includes(name)) continue;
    execFileSync(CHROME, ['--headless=new', `--user-data-dir=${join(work, 'profile')}`, '--hide-scrollbars', '--force-device-scale-factor=1',
      '--allow-file-access-from-files', '--blink-settings=preferredColorScheme=1', '--virtual-time-budget=2000', `--window-size=${SIDE},${SIDE}`, `--screenshot=${png}`, `file://${join(work, 'page.html')}?pack=${name}`], { stdio: 'ignore' });
    execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', String(QUALITY), png, '--out', join(folder, 'cover.jpg')], { stdio: 'ignore' });
    console.log(`${name}: cover.jpg`);
  }
} finally {
  rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
