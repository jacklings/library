// The stages and lenses here, found as the packer finds a project's, the app release (package.json's `release`: the
// author it publishes as, and the names of the stages and lenses the app installs at its first start, its starter set), and our JackPacks. The
// packer that builds and publishes them is the sibling checkout's.

import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { KINDS, type Kind } from '../jacklings/host/src/built.ts';
import { foldersIn, idOfFolder } from '../jacklings/pack/src/index.ts';

export const HERE = import.meta.dirname;
/** The app release, package.json's `release`: the author it publishes as, and the names of the stages and lenses the app installs at its first start, its starter set. */
export const RELEASE = (JSON.parse(readFileSync(join(HERE, 'package.json'), 'utf8')) as { jacklings: { release: { author: string; brings: string[] } } }).jacklings.release;
export const RELEASE_NAMES = RELEASE.brings;

const { found, refused } = foldersIn(HERE);
if (refused.length) throw new Error(refused.map(one => one.error).join('\n'));

/** The folders of our JackPacks, each a package of its own. */
export const JACKPACKS: string[] = found.filter(one => one.kind === 'jackpack').map(one => one.folder);

export interface Part { kind: Kind; name: string; folder: string }

export const PARTS: Part[] = found.flatMap(({ kind, folder }) => (kind === 'jackpack' ? [] : [{ kind, name: basename(folder), folder }]));

export function partNamed(name: string): Part {
  const found = PARTS.find(part => part.name === name);
  if (!found) throw new Error(`package.json releases ${name}, but there is no stage or lens of that name.`);
  return found;
}

/** The id a stage or a lens of the release is published under: the release's author's. */
export const releasedId = ({ folder }: Part): string => idOfFolder(folder, RELEASE.author);

/** The name of the file a stage or a lens is built into. */
export const fileOf = ({ kind, name }: Part): string => `${name}${KINDS[kind].extension}`;
