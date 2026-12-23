import test from 'node:test';
import { rewardsPlay } from '../sim/fair.js';

test('waiting: rewards playing the people, not waiting for cards', () => rewardsPlay('waiting'));
