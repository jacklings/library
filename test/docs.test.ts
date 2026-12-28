// The whole example of the docs, for real: each file a page says to save (a line "Save it as `<path>`:" and the block
// under it) is taken as written into a new project, checked and tested there as checking.md says. The project has the
// SDK as npm links it in ../jacklings, and our JackPacks from their source.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { before, test } from 'node:test';
import { create } from '../../jacklings/create/create.js';
import { loaded, sandboxReady } from '../../jacklings/engine/src/index.ts';
import { problems, usualParams } from '../../jacklings/host/src/index.ts';
import { built } from '../../jacklings/pack/src/index.ts';
import { startWishOf } from '../../jacklings/recorder/src/start.ts';

const HERE = join(import.meta.dirname, '..'), JACKLINGS = join(HERE, '..', 'jacklings'), DOCS = join(JACKLINGS, 'docs');
const SAVED = /^Save it as `([^`]+)`:\n\n```\w+\n(.*?)^```$/gms;

const project = create('meadows', realpathSync(mkdtempSync(join(tmpdir(), 'docs-'))));
const example = new Map(readdirSync(DOCS).filter(file => file.endsWith('.md'))
  .flatMap(page => [...readFileSync(join(DOCS, page), 'utf8').matchAll(SAVED)].map(([, path, text]) => [path!, text!] as const)));

before(async () => {
  await sandboxReady();
  for (const [path, text] of example) {
    mkdirSync(dirname(join(project, path)), { recursive: true });
    writeFileSync(join(project, path), text);
  }
  symlinkSync(join(JACKLINGS, 'node_modules'), join(project, 'node_modules'), 'junction');
  const tsconfig = join(project, 'tsconfig.json'), config = JSON.parse(readFileSync(tsconfig, 'utf8')) as { compilerOptions: object };
  Object.assign(config.compilerOptions, { paths: { '@jacklings/*': [join(HERE, 'jackpacks', '*', 'index.ts'), join(JACKLINGS, '*', 'src', 'index.ts')] } });
  writeFileSync(tsconfig, JSON.stringify(config));
});

// Node.js runs no tests of a process it takes for one of its own test files.
const { NODE_TEST_CONTEXT, ...env } = process.env;
const npm = (...args: string[]) => execFileSync('npm', args, { cwd: project, env, encoding: 'utf8', stdio: 'pipe', shell: process.platform === 'win32' });

test('the docs hold a stage, its test and a setup, each with its place in a project', () => {
  assert.deepEqual([...example.keys()].sort(), ['setups/quick.json', 'stages/meadow/stage.ts', 'test/meadow.test.ts']);
});

test('its types are right: npm run check', () => { npm('run', 'check'); });

test('its test builds the stage, plays it and passes: npm test', () => { assert.match(npm('test'), /pass 1\n/); });

test('its setup starts a scene on its stage', async () => {
  const { stage: name, ...wish } = startWishOf(JSON.parse(example.get('setups/quick.json')!));
  const stage = loaded(await built({ folder: join(project, 'stages', name), id: `local/${name}` })).stage!;
  assert.deepEqual(problems(stage, { ...usualParams(stage, ''), ...wish }), []);
});
