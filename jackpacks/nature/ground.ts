// What living things need: fertile ground right under them, and water near.

import { BELOW, type Need, type Without } from '@jacklings/stage';

/** Steps within which water is near enough. */
export const WET = 5;
/** Seconds, more or less, until what lacks water is a step drier, or with water again a step greener. */
const DRIES = 100;

export const GROUND: Need = { is: 'fertile', at: BELOW };
export const watered = (without: Omit<Without, 'every'>): Need => ({ is: 'liquid', within: WET, without: { every: DRIES, ...without } });
