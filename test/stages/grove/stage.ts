// A tree, a bush and wheat on soil, with a pond and a slab of stone, for the tests of what lives off ground and water.

import { defineStage, trait, wait, type Place, type Stage } from '@jacklings/stage';
import { look, sight } from '@jacklings/orientation';
import { bush, grow, sand, soil, stone, tree, water, wheat } from '@jacklings/nature';

const POND: Place = [-6, 0, -1];
/** What it is told is why it could not be done, if it could not. */
const does = (name: string, act: (stage: Stage) => unknown) => trait.verb(name, `${name}.`, () => ({
  does: stage => {
    try {
      act(stage);
      return { told: 'Done.' };
    } catch (error) {
      return { told: (error as Error).message };
    }
  },
}))();

export default defineStage({
  title: 'Grove', about: 'A tree.', teaser: 'Will it live?', rules: [], ends: 'It ends when its time is up.',
  things: [water(), stone(), soil(), sand(), tree({ thirst: true }), bush(), wheat({ thirst: true })],
  sight: sight(),
  minutes: { usual: 60, least: 1 }, settings: {},
  roles: { one: { title: 'One', least: 1, most: 2, brief: 'Watch.' } },
  phases: () => [{ kind: 'play', most: 3600, verbs: [
    does('fill', stage => stage.place('water', POND)),
    does('drain', stage => stage.place('stone', POND)),
    does('undermine', stage => [[0, 0], [1, 2], [2, 2]].forEach(([x, y]) => stage.remove(stage.block([x!, y!, -1])!))),
    does('plant', stage => grow(stage, [4, 0, 0])),
    does('plantInSand', stage => grow(stage, [4, 2, 0])),
    look(), wait(),
  ] }],
  on: {
    appears(stage) {
      for (const [x, y] of stage.square(15)) {
        stage.place('stone', [x, y, -2]);
        stage.place(x === POND[0] && y === POND[1] ? 'water' : x < 4 ? 'soil' : y > 0 ? 'sand' : 'stone', [x, y, -1]);
      }
      grow(stage, [0, 0, 0]);
      grow(stage, [-3, 0, 0]);
      stage.place('bush', [1, 2, 0]);
      stage.place('wheat', [2, 2, 0]);
      stage.jacklings.forEach((one, at) => one.enter([0, at ? -2 : -5]));
    },
  },
});
