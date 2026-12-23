import test from 'node:test';
import { stillPoker } from '../sim/fair.js';

test('a tournament still rewards playing the people', () => stillPoker('tournament', 'fuses'));
