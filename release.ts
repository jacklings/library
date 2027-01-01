// Publishes our JackPacks, each as its next version there, and the stages and lenses package.json's `release` brings, as the
// Jacklings release, under its author, with the packer: what the platform does not have already, once the tests here pass;
// then says to the platform what of them the app installs at its first start: `npm run release`, which runs only where a
// release token can be asked for, as in the release workflow of jacklings/library. It adds versions and
// unpublishes none: scenes recorded earlier link to theirs.

import { readied, releaseBringing, releaseOf, tested, type Ready } from '../jacklings/pack/src/index.ts';
import { HERE, JACKPACKS, partNamed, RELEASE, RELEASE_NAMES, releasedId } from './parts.ts';

const say = (line: string) => console.log(line);

try {
  const parts = RELEASE_NAMES.map(name => partNamed(name)), ready: Ready[] = [];
  for (const folder of [...JACKPACKS, ...parts.map(part => part.folder)]) {
    const one = await readied(folder, { publisher: async () => releaseOf(RELEASE.author), say });
    if (one) ready.push(one);
  }
  if (ready.length) await tested(HERE, say);
  for (const one of ready) await one.upload();
  await releaseBringing(parts.map(part => ({ shelf: part.kind, id: releasedId(part) })));
  say(`The app installs at its first start: ${RELEASE_NAMES.join(', ')}.`);
} catch (error) {
  console.error((error as Error).message);
  process.exit(1);
}
