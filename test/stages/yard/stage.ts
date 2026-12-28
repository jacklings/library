// A strip of stone with a block on it, for the tests of hands: taking and putting down.

import { BLOCK, defineStage, trait, wait } from '@jacklings/stage';
import { take, put } from '@jacklings/jacktions';

const floor = trait.thing('floor', 'The floor.', () => ({ what: BLOCK, fixed: true, falls: false }));
const brick = trait.thing('brick', 'A brick.', () => ({ what: BLOCK }));

export default defineStage({
  title: 'Yard',
  about: 'A strip of stone with a brick.', rules: [], ends: 'It ends when its time is up.',
  teaser: 'A strip of stone and a brick. What now?',
  things: [floor(), brick()],
  minutes: { usual: 60, least: 1 },
  settings: {},
  roles: { jackling: { title: 'Jackling', least: 1, most: 1, brief: 'Build!' } },
  phases: () => [{ kind: 'play', most: 3600, verbs: [take(), put(), wait()] }],
  on: {
    appears(stage) {
      for (let x = -2; x <= 2; x++) stage.place('floor', [x, 0, -1]);
      stage.place('brick', [1, 0, 0]);
      for (const one of stage.jacklings) one.enter([0, 0]);
    },
  },
});
