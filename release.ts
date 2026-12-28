// Publishes our JackPacks, each as its next version there, and the stages and lenses package.json's `release` brings, as the
// Jacklings release, under its author, with the packer, as `jacklings publish --release <author>` does; then says to the
// platform what of them the app installs at its first start: `npm run release`, which runs only where a release token
// can be asked for, as in the release workflow of jacklings/library. It adds versions and
// unpublishes none: scenes recorded earlier link to theirs.

import { publish, releaseBringing, releaseOf } from '../jacklings/pack/src/index.ts';
import { JACKPACKS, partNamed, RELEASE, RELEASE_NAMES, releasedId } from './parts.ts';

try {
  for (const folder of [...JACKPACKS, ...RELEASE_NAMES.map(name => partNamed(name).folder)])
    await publish(folder, { publisher: async () => releaseOf(RELEASE.author), say: line => console.log(line) });
  await releaseBringing(RELEASE_NAMES.map(name => partNamed(name)).map(part => ({ shelf: part.kind, id: releasedId(part) })));
  console.log(`The app installs at its first start: ${RELEASE_NAMES.join(', ')}.`);
} catch (error) {
  console.error((error as Error).message);
  process.exit(1);
}
