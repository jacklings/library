import { box, shape } from '@jacklings/looks';

const STALK = '#5f7a35';

export const pumpkin = shape([
  box([10.4, 7.6, 10.4], [0, -4, 0], { light: -0.2, round: 2 }),
  ...[-3.6, 0, 3.6].flatMap(side => {
    const high = 8.6 - Math.abs(side) * 0.15, long = 12.6 - Math.abs(side) * 0.35;
    return [
      box([2.8, high, long], [side, -8 + high / 2, 0], { round: 1.3 }),
      box([long, high, 2.8], [0, -8 + high / 2, side], { round: 1.3 }),
    ];
  }),
  box([1.6, 2.4, 1.6], [0, 1.4, 0], { colour: STALK }),
  box([2.2, 1, 1.2], [0.7, 2.6, 0], { colour: STALK }),
]);
