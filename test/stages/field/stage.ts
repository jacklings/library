// A field of wheat with two stones and a coin beside it, for the tests of what growth covers.

import { BLOCK, ITEM, defineStage, trait, wait } from '@jacklings/stage';
import { walk } from '@jacklings/body';
import { put, take } from '@jacklings/jacktions';
import { wheat } from '@jacklings/nature';
import { look, map } from '@jacklings/orientation';

export default defineStage({
  title: 'Field', about: 'A field of wheat.', teaser: 'What is in the wheat?', rules: [], ends: 'It ends when its time is up.',
  things: [
    trait.thing('ground', 'The ground.', () => ({ what: BLOCK, fixed: true, falls: false, fertile: true }))(), wheat(),
    trait.thing('stone', 'A stone.', () => ({ what: BLOCK, called: 'stone', sign: 'X' }))(),
    trait.thing('coin', 'A coin.', () => ({ what: ITEM, called: 'coin' }))(),
  ],
  sight: map(), abilities: { sees: 4 },
  minutes: { usual: 10, least: 1 }, settings: {},
  roles: { one: { title: 'One', least: 2, most: 2 } },
  phases: () => [{ kind: 'play', verbs: [look(), walk(), take(), put(), wait()] }],
  on: {
    appears(stage) {
      for (const cell of stage.square(21)) {
        stage.place('ground', [...cell, -1]);
        if (Math.abs(cell[0]) <= 4 && Math.abs(cell[1]) <= 1) stage.place('wheat', [...cell, 0]);
      }
      stage.place('stone', [1, -3, 0]);
      stage.place('stone', [2, -4, 0]);
      stage.place('coin', [-1, -3, 0]);
      stage.jacklings.forEach((one, at) => one.enter(at ? [0, -5] : [0, -3]));
    },
  },
});
