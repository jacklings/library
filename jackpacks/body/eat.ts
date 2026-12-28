// Eating: what one holds, or what lies where one points. What eating it does, the thing eaten says by its `eat` event.

import { trait } from '@jacklings/stage';

export const eat = trait.verb('eat', 'Eat something: what you hold, or what lies where you point.', () => ({ look: { icon: 'apple', moves: 'eat' }, to: 'thing' }));
