import test from 'node:test';
import { stillPoker } from '../sim/fair.js';

test('a raid still rewards playing the people', () => stillPoker('raid', 'loud'));
