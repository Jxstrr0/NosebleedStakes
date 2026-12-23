// The game's icon: every picture the page and the manifest ask for is there, and is the size it says.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = p => readFileSync(new URL(`../${p}`, import.meta.url));
const width = p => { const b = read(p); assert.equal(b.toString('latin1', 1, 4), 'PNG', p); assert.equal(b.readUInt32BE(16), b.readUInt32BE(20), `${p} is square`); return b.readUInt32BE(16); };

test('the icons are there and the right size', () => {
  const page = read('index.html').toString(), link = rel => page.match(new RegExp(`<link rel="${rel}"[^>]*href="([^"]+)"`))[1];
  assert.equal(width(link('icon')), 48); assert.equal(width(link('apple-touch-icon')), 180);
  const { icons } = JSON.parse(read(link('manifest')));
  for (const { src, sizes } of icons) assert.equal(`${width(src)}x${width(src)}`, sizes, src);
  assert.ok(icons.some(i => i.purpose === 'maskable'));
});
