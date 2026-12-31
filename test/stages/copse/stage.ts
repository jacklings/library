// Two trees on grass, seen as a map: one by a pond, the other far from water, for the tests of what a tree is called.

import { defineStage } from '@jacklings/stage';
import { look, map } from '@jacklings/orientation';
import { chop } from '@jacklings/jacktions';
import { grass, grow, stone, tree, water } from '@jacklings/nature';

export default defineStage({
  title: 'Copse', about: 'Two trees.', teaser: 'Which lives?', rules: [], ends: 'It ends when its time is up.',
  things: [water(), stone(), grass(), tree({ thirst: true })],
  sight: map(),
  minutes: { usual: 60, least: 1 }, settings: {},
  roles: { one: { title: 'One', least: 2, most: 2, brief: 'Watch.' } },
  phases: () => [{ kind: 'play', most: 3600, verbs: [chop(), look()] }],
  on: {
    appears(stage) {
      for (const [x, y] of stage.square(25)) {
        stage.place('stone', [x, y, -2]);
        stage.place(x === -10 && y === 0 ? 'water' : 'grass', [x, y, -1]);
      }
      grow(stage, [-8, 0, 0]);
      grow(stage, [8, 0, 0]);
      stage.jacklings.forEach((one, at) => one.enter([at ? 8 : -8, -1]));
    },
  },
});
