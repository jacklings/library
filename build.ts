// Builds every stage and lens here into its file, with the packer, as `jacklings pack` does: `npm run build`. Into dist/
// go those as built here (local/…). The traits of our JackPacks are listed in their package.json first, as they are now. All is built beside dist/ and takes its place only when all is built: the old
// dist/ is moved aside first and removed last, so there is always a whole one.

import { chmodSync, existsSync, mkdtempSync, renameSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { sandboxReady } from '../jacklings/engine/src/index.ts';
import { described, pack } from '../jacklings/pack/src/index.ts';
import { fileOf, HERE, JACKPACKS, PARTS } from './parts.ts';

const OUT = join(HERE, 'dist'), BUILDING = mkdtempSync(join(HERE, '.dist-')), ASIDE = `${BUILDING}-old`;

try {
  await sandboxReady();
  for (const folder of JACKPACKS) await described(folder);
  for (const part of PARTS) console.log(await pack(part.folder, { out: join(BUILDING, fileOf(part)) }));
  chmodSync(BUILDING, 0o755);
  if (existsSync(OUT)) renameSync(OUT, ASIDE);
  renameSync(BUILDING, OUT);
} finally {
  if (!existsSync(OUT) && existsSync(ASIDE)) renameSync(ASIDE, OUT);
  rmSync(ASIDE, { recursive: true, force: true });
  rmSync(BUILDING, { recursive: true, force: true });
}
