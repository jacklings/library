import { box, shape } from '@jacklings/looks';
import { WHITE } from './parts.ts';

const FLOWERS = ['#e5484d', '#f5c542', WHITE, '#9b6dd6'];
const STEMS = [[-4, -4, 5], [3, -5, 4], [5, 2, 6], [-2, 4, 4.5], [0, 0, 5.5], [-5, 3, 4], [4, 5.5, 3.5], [-5.5, -0.5, 6]] as const;

export const flowers = shape([
  box([14, 1.5, 14], [0, -7.25, 0], { light: -0.1 }),
  ...STEMS.flatMap(([x, z, high], at) => {
    return [
      box([0.6, high, 0.6], [x, -6.5 + high / 2, z], { light: -0.25 }),
      box([2, 1.5, 2], [x, -6.5 + high + 0.75, z], { colour: FLOWERS[at % FLOWERS.length] }),
    ];
  }),
], { gives: [{ gives: 'swarm', from: [0, -1, 0], many: 2 }] });
