import test from 'node:test';
import { stillPoker } from '../sim/fair.js';

test('roller: it still rewards playing the people', () => stillPoker('roller', 'quiet'));
