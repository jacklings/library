// What is here is under MIT, and the JackPacks reach nothing that is not; only the film is under FSL-1.1-MIT, like the engine.
// Each brings the text the packages of ../jacklings bring.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { PACKAGES, packageIn, reaching } from '../../jacklings/packages.ts';
import { sandboxReady } from '../../jacklings/engine/src/index.ts';
import { built } from '../../jacklings/pack/src/index.ts';
import { JACKPACKS, PARTS } from '../parts.ts';

const jackpacks = JACKPACKS.map(packageIn);

const textOf = (license: string) => readFileSync(join(PACKAGES.find(one => one.about.license === license)!.folder, 'LICENSE'), 'utf8');

/** The one that is not under MIT. */
const FILM = 'FSL-1.1-MIT';

test('every stage and lens is under MIT, the film under FSL-1.1-MIT, and each brings its text into its file', async () => {
  await sandboxReady();
  for (const { folder, name } of PARTS) {
    const expected = name === 'film' ? FILM : 'MIT', { license, licenseText } = (await built({ folder, id: `local/${name}` })).card;
    assert.deepEqual([license, licenseText], [expected, textOf(expected)], name);
  }
});

test('every JackPack is under MIT and brings its text', () => {
  const text = textOf('MIT');
  for (const { folder, about } of jackpacks) assert.deepEqual([about.license, readFileSync(join(folder, 'LICENSE'), 'utf8')], ['MIT', text], about.name);
});

test('no JackPack depends on or imports a package that is not under MIT', () => {
  assert.deepEqual(jackpacks.flatMap(one => reaching(one)), []);
});
