import { box, shape } from '@jacklings/looks';

const BLADES = [[-4, -3, 9], [-1, -5, 12], [3, -4, 8], [5, 0, 11], [1, 1, 13], [-3, 2, 10], [-5, 5, 7], [2, 5, 9], [5, 5, 6]] as const;

export const tallGrass = shape(BLADES.map(([x, z, high], at) =>
  box([1, high, 1], [x, -8 + high / 2, z], { light: -0.15 + (at % 3) * 0.1 })));
