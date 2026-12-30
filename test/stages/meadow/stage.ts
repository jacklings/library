// A meadow with a fire and two logs, for the tests of animals and of jacklings seated from the start; the settings say
// which animals wander there, and whether the jacklings are far away instead.

import { BLOCK, defineStage, trait, wait, type Cell } from '@jacklings/stage';
import { seat, sit, walk } from '@jacklings/body';
import { log } from '@jacklings/camping';
import { look, sight } from '@jacklings/orientation';
import { apple, deer, grass, rabbit } from '@jacklings/nature';

const fire = trait.thing('fire', 'A fire.', () => ({ what: BLOCK, called: 'fire', soft: true, fixed: true }));
const inside = ([x, y]: Cell) => Math.abs(x) <= 3 && Math.abs(y) <= 3;

export default defineStage({
  title: 'Meadow',
  about: 'A meadow with animals.', rules: [], ends: 'It ends when its time is up.',
  teaser: 'Animals on a meadow. What now?',
  things: [grass(), log(), apple(), fire(), deer({ within: inside }), rabbit()],
  abilities: { sees: 4 },
  sight: sight(),
  minutes: { usual: 60, least: 1 },
  settings: { animals: { type: 'text', title: 'Animals', usual: '' }, far: { type: 'choice', title: 'How far the jackling is', usual: 'no', options: ['yes', 'no'] } },
  roles: { jackling: { title: 'Jackling', least: 1, most: 2, brief: 'Rest!' } },
  phases: () => [{ kind: 'play', most: 3600, verbs: [look(), walk(), sit(), wait()] }],
  on: {
    appears(stage) {
      for (const cell of stage.square(stage.chosen.far === 'yes' ? 21 : 11)) stage.place('grass', [...cell, -1]);
      stage.place('fire', [1, 1, 0]);
      const logs = [[0, -1], [-1, 0]].map(([x, y]) => stage.place('log', [x!, y!, 0]));
      for (const animal of String(stage.chosen.animals).split(' ').filter(Boolean)) stage.place(animal, [-2, 2]);
      stage.jacklings.forEach((one, at) => (stage.chosen.far === 'yes' ? one.enter([9 - at, -9]) : seat(stage, one, logs[at]!)));
    },
  },
});
