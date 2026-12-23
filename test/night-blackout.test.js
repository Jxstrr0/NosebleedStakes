import test from 'node:test';
import { stillPoker } from '../sim/fair.js';

test('blackout: it still rewards playing the people', () => stillPoker('blackout', 'loud'));
