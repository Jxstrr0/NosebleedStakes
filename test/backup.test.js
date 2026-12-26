// Careers in a file (backup.js): what goes out comes back the same, and a file that's wrong in any way changes nothing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Career, ROOMS } from '../career.js';
import { NIGHTS } from '../nights.js';
import { STARTERS } from '../starters.js';
import { choices } from '../rules.js';
import { pack, unpack } from '../backup.js';
import { openChrome, skip } from './chrome.js';

console.warn = () => {}; // unpack says why it turned a file down
const played = (nights = 6, who, twist) => { const c = new Career(5 + nights, null, who, twist); Object.assign(c, { taught: true, nights, bank: 2340, best: 9000 }); c.rounds.last = nights; return c; };
const sat = (c, room, moves) => { c.sit(room); const n = c.night; n.startHand(); for (let i = 0; i < moves && !n.g.over; i++) { if (n.g.turn) n.theirs(); else { const can = choices(n.g); n.yours({ type: can.check ? 'check' : 'call' }); } } return c; };
const file = (career, more = {}) => pack({ career: career.save(), waiting: null, top: null, ...more });
const same = (a, b) => assert.deepEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b)));

test('every kind of career comes back just as it was', () => {
  for (const who of Object.keys(STARTERS)) for (const twist of ['', 'bus']) { const c = played(3, who, twist).save(); same(unpack(pack({ career: c, waiting: null, top: null })).career, c); }
  for (const room of ROOMS) { const c = played(); c.bank = 9000; sat(c, room.id, 5); const s = c.save(), got = unpack(file(c)); same(got.career, s); assert.ok(new Career(s.seed, got.career).night, `${room.id}: the night can be picked up`); }
  for (const kind of Object.keys(NIGHTS)) { const c = played(); c.book(kind); if (!c.event) continue; c.bank = 9000; sat(c, c.event.room, 3); same(unpack(file(c)).career, c.save()); }
  const waiting = played(20).save(), top = { pins: { bus: ['clean'] } }, got = unpack(file(played(4, 'priest', 'bus'), { waiting, top })); same(got.waiting, waiting); same(got.top, top);
});

test('a file that’s wrong changes nothing and says so', () => {
  const good = JSON.parse(file(sat(played(), 'staff', 4))), bad = {
    'no text': '', 'not a file of ours': '{"a":1}', 'a list': '[]', 'nothing': 'null', 'cut short': JSON.stringify(good).slice(0, -40), 'a photo': '\u0089PNG\r\n',
    ...Object.fromEntries(Object.entries({
      'no career': f => { delete f.career; }, 'bank in words': f => { f.career.bank = 'lots'; }, 'below zero': f => { f.career.bank = -5; }, 'no bank': f => { delete f.career.bank; }, 'unknown edge': f => { f.career.edges = ['wings']; },
      'edges not a list': f => { f.career.edges = {}; }, 'nobody': f => { f.career.who = 'nobody'; }, 'a word every list has': f => { f.career.who = 'constructor'; }, 'an unknown twist': f => { f.career.twist = 'x'; }, 'a room that isn’t there': f => { f.career.sitting.room = 'x'; }, 'chips in words': f => { f.career.sitting.chips = 'x'; },
      'a script': f => { f.career.last = '<img src=x onerror=alert(1)>'; }, 'a script for a name': f => { f.career.notes['<script>'] = {}; }, 'breaking out of a button': f => { f.career.last = '" onclick="x'; }, 'a card that isn’t one': f => { f.career.hands = [{ cards: [1, 2, 3, 4, 99] }]; },
      'a bad one waiting': f => { f.waiting = { v: 1 }; }, 'pins': f => { f.top = { pins: [] }; },
    }).map(([what, spoil]) => { const f = structuredClone(good); spoil(f); return [what, JSON.stringify(f)]; })),
  };
  assert.ok(!unpack(JSON.stringify(good)).problem);
  for (const [what, text] of Object.entries(bad)) { const got = unpack(text); assert.ok(got.problem, what); assert.ok(!got.career, what); }
  assert.match(unpack(JSON.stringify({ ...good, v: 99 })).problem, /newer version/);
});

// Runs inside the page. Opens the saves page from the title screen, chooses a file the way a phone would, and answers.
async function loadFile({ text, answer }) {
  const $ = s => document.querySelector(s), nap = ms => new Promise(ok => setTimeout(ok, ms)), until = async (what, fn) => { for (let i = 0; i < 1600; i++) { const got = fn(); if (got) return got; await nap(15); } throw new Error(`waited too long for ${what}`); };
  await until('the title', () => window.nosebleeds && $('dialog.title[open]')); nosebleeds.room.draw = () => {}; $('dialog.title [data-saves]').click(); const out = { canSave: !$('#file-save').disabled };
  if (out.canSave) { let made; const { createObjectURL } = URL; URL.createObjectURL = b => { made = b; return createObjectURL(b); }; HTMLAnchorElement.prototype.click = function () { out.name = this.download; }; $('#file-save').click(); await until('the file', () => made); out.saved = await made.text(); }
  const t = new DataTransfer(); t.items.add(new File([text], 'career.json')); $('#file-pick').files = t.files; $('#file-pick').dispatchEvent(new Event('change'));
  await until('an answer', () => !$('#file-ask').hidden || !$('#file-said').hidden && !$('#file-said').innerText.startsWith('Saved'));
  out.ask = $('#file-ask').innerText; out.said = $('#file-said').innerText; if (answer === 'no') $('#file-ask [data-no]').click();
  out.nights = JSON.parse(localStorage.getItem('nosebleeds-career') || '{}').nights; return out;
}
test('loading a file on the saves page', { skip, timeout: 120000 }, async t => {
  const visit = await openChrome(t), mine = played(9), theirs = file(sat(played(6), 'staff', 3));
  const [kept, broken, fresh] = await Promise.all([visit('keeping mine', mine.save(), '', loadFile, { text: theirs, answer: 'no' }), visit('a broken file', mine.save(), '', loadFile, { text: 'x' }), visit('a new phone', null, '', loadFresh, { text: theirs })]);
  assert.ok(kept.canSave); same(unpack(kept.saved).career, mine.save()); assert.match(kept.name, /night-10\.json$/); assert.match(kept.ask, /bringing in: Night 7\. The staff game/); assert.match(kept.ask, /On here now: Night 10 with/); assert.equal(kept.nights, 9);
  assert.match(broken.said, /Nothing has changed/); assert.equal(broken.nights, 9);
  assert.equal(fresh.canSave, false); assert.match(fresh.title, /Continue\s+Night 7\. The staff game, hand/);
});
// A phone with nothing on it: no question, and the career is there when the page opens again. Watched from an outer page, which stays.
async function loadFresh({ text }) {
  const nap = ms => new Promise(ok => setTimeout(ok, ms)), until = async (what, fn) => { for (let i = 0; i < 1600; i++) { let got; try { got = fn(); } catch { /* between pages */ } if (got) return got; await nap(15); } throw new Error(`waited too long for ${what}`); };
  await until('the title', () => window.nosebleeds && document.querySelector('dialog.title[open]')); nosebleeds.room.draw = () => {};
  const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;inset:0;width:390px;height:844px'; f.src = location.href; document.body.append(f); const $ = s => f.contentDocument.querySelector(s);
  await until('the inner title', () => f.contentWindow.nosebleeds && $('dialog.title[open]')); f.contentWindow.nosebleeds.room.draw = () => {}; $('dialog.title [data-saves]').click(); const canSave = !$('#file-save').disabled;
  const T = f.contentWindow, t = new T.DataTransfer(); t.items.add(new T.File([text], 'career.json')); $('#file-pick').files = t.files; $('#file-pick').dispatchEvent(new T.Event('change'));
  const first = T.nosebleeds; await until('the page to open again', () => f.contentWindow.nosebleeds && f.contentWindow.nosebleeds !== first && $('dialog.title[open]')); return { canSave, title: $('dialog.title').innerText };
}
