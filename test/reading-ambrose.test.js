import test from 'node:test';
import { readingWins } from '../sim/reading.js';

// One file each, so they run side by side.
test('reading Ambrose beats just playing good cards', () => readingWins('ambrose'));
