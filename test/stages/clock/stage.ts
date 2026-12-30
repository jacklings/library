// A place with a clock on a post and an hourglass beside whoever stands there, for the test of what they show.

import { BLOCK, defineStage, trait, wait } from '@jacklings/stage';
import { clock, hourglass, look, sight, standingClock } from '@jacklings/orientation';

export default defineStage({
  title: 'Clock', about: 'A place with a clock.', teaser: 'What does the clock say?', rules: [], ends: 'It ends when its time is up.',
  things: [trait.thing('ground', 'The ground.', () => ({ what: BLOCK, fixed: true, falls: false }))(), standingClock(), hourglass()],
  sight: sight(),
  minutes: { usual: 10, least: 1 }, settings: {},
  phases: () => [{ kind: 'play', most: 300, begins: stage => void stage.phase('play').after(200, () => stage.begin('break')), verbs: [look(), clock(), wait()], phases: [{ kind: 'break', most: 60, verbs: [wait()] }] }],
  on: {
    appears(stage) {
      for (const cell of stage.square(5)) stage.place('ground', [...cell, -1]);
      stage.place('clock', [1, 0, 0]);
      stage.place('hourglass', [-1, 0, 0]);
      for (const one of stage.jacklings) one.enter([0, 0]);
    },
  },
});
