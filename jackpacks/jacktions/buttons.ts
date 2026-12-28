// Buttons: pressing something next to one. What a press does, the thing pressed says by its `press` event.

import { box, shape } from '@jacklings/looks';
import { trait } from '@jacklings/stage';

export const press = trait.verb('press', 'Press something next to you.', () => ({ look: { icon: 'pointer' }, to: 'thing' }));

export const button = trait.shape('button', 'A button on a grey base.', () => ({
  shape: shape([
    box([12, 3, 12], [0, -6.5, 0], { colour: '#5f646c' }),
    box([8, 2.5, 8], [0, -3.75, 0]),
    box([6, 0.4, 6], [0, -2.4, 0], { light: 0.15 }),
  ]),
}));
