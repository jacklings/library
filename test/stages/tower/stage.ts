// A tower of bricks on stone, a pillar beside it to stand on and, if wanted, the sea behind it, which washes ashore what falls in: for the tests of what falls.

import { defineStage, trait, wait, type Cell, type Event } from '@jacklings/stage';
import { jump, walk } from '@jacklings/body';
import { push, put, take } from '@jacklings/jacktions';
import { stone } from '@jacklings/nature';
import { sight } from '@jacklings/orientation';
import { epilogue } from '@jacklings/social';

const SHORE: Cell = [3, -2];

const washed: Event = (stage, { thing, entering }) => {
  if (!entering) return;
  stage.drop(entering, [...SHORE, stage.height(SHORE)]);
  if (thing.gone) stage.place('sea', thing.at!);
};
const brick = trait.thing('brick', 'A brick.', () => ({ what: 'block', called: 'brick', on: { push: true } }));
const sea = trait.thing('sea', 'The sea.', () => ({ what: 'block', called: 'water', liquid: true, on: { entered: washed } }));

export default defineStage({
  title: 'Tower',
  about: 'A tower of bricks.', rules: [], ends: 'It ends when its time is up.',
  teaser: 'A tower of bricks. What falls?',
  things: [stone(), brick(), sea()],
  sight: sight(),
  minutes: { usual: 10, least: 1 },
  settings: {
    high: { type: 'number', title: 'How high the tower is', usual: 2, min: 1, max: 6 },
    up: { type: 'number', title: 'How high the first stands beside it', usual: 0, min: 0, max: 5 },
    others: { type: 'text', title: 'Where the others stand', usual: '[]' },
    sea: { type: 'switch', title: 'The sea is behind it', usual: false },
  },
  roles: { jackling: { title: 'Jackling', least: 1, usual: 1, most: 6 } },
  phases: () => [{ kind: 'play', verbs: [walk(), jump(), take(), put(), push(), wait()] }, epilogue({ verbs: [walk(), wait()] })],
  on: {
    appears(stage) {
      const { high, up, others, sea } = stage.chosen;
      for (let x = -4; x <= 14; x++) for (let y = -4; y <= 4; y++) stage.place('stone', [x, y, sea && y === 1 ? -2 : -1]);
      if (sea) for (let x = -4; x <= 14; x++) stage.place('sea', [x, 1, -1]);
      for (let z = 0; z < high; z++) stage.place('brick', [0, 0, z]);
      for (let z = 0; z < up; z++) stage.place('stone', [0, -1, z]);
      stage.jacklings.forEach((one, at) => one.enter(at ? (JSON.parse(others) as Cell[])[at - 1]! : [0, -1]));
    },
  },
});
