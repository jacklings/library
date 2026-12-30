// A place with a clock on a post beside whoever stands there, for the test of what a clock shows.

import { BLOCK, defineStage, trait, wait } from '@jacklings/stage';
import { clock, look, sight, standingClock } from '@jacklings/orientation';

export default defineStage({
  title: 'Clock', about: 'A place with a clock.', teaser: 'What does the clock say?', rules: [], ends: 'It ends when its time is up.',
  things: [trait.thing('ground', 'The ground.', () => ({ what: BLOCK, fixed: true, falls: false }))(), standingClock()],
  sight: sight(),
  minutes: { usual: 10, least: 1 }, settings: {},
  phases: () => [{ kind: 'play', most: 300, verbs: [look(), clock(), wait()] }],
  on: {
    appears(stage) {
      for (const cell of stage.square(5)) stage.place('ground', [...cell, -1]);
      stage.place('clock', [1, 0, 0]);
      for (const one of stage.jacklings) one.enter([0, 0]);
    },
  },
});
