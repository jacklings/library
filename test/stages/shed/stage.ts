// A yard with one shed, its doorway to the south, and a stone before it, for the tests of what a shed hides.

import { BLOCK, defineStage, trait, wait } from '@jacklings/stage';
import { walk } from '@jacklings/body';
import { shed, shedRoof, shedWall } from '@jacklings/home';
import { put, take } from '@jacklings/jacktions';
import { look, map } from '@jacklings/orientation';

export default defineStage({
  title: 'Yard', about: 'A yard with a shed.', teaser: 'What is in the shed?', rules: [], ends: 'It ends when its time is up.',
  things: [
    trait.thing('ground', 'The ground.', () => ({ what: BLOCK, fixed: true, falls: false }))(), shedWall(), shedRoof(),
    trait.thing('stone', 'A stone.', () => ({ what: BLOCK, called: 'stone', sign: 'X' }))(),
  ],
  sight: map(), abilities: { sees: 4 },
  minutes: { usual: 10, least: 1 }, settings: {},
  roles: { one: { title: 'One', least: 2, most: 2 } },
  phases: () => [{ kind: 'play', verbs: [look(), walk(), take(), put(), wait()] }],
  on: {
    appears(stage) {
      for (const cell of stage.square(21)) stage.place('ground', [...cell, -1]);
      shed(stage, [0, 0], 'south');
      stage.place('stone', [1, -2, 0]);
      stage.jacklings.forEach((one, at) => one.enter([at * 3, -2]));
    },
  },
});
