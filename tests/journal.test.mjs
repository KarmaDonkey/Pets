// Invented animals only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as core from '../core.js';
import * as jou from '../journal.js';
import { content, signature } from '../sitter.js';
import { read, suggest, apply } from '../import.js';

const T = '2027-03-10';
const put = (d, id, kind, f) => core.setFields(d, id, kind, f, 'A', 1000);
function family() {
  let d = put(core.emptyDoc(), 'a1', 'animal', { name: 'Exempelkatt', group: 'cats', insRenewal: '2025-03-01' });
  d = put(d, 'a2', 'animal', { name: 'Arkivkatt', group: 'cats', archived: 'y', insRenewal: '2027-04-01' });
  d = put(d, 'plan-a1', 'plan', { animal: 'a1', revisitBy: '2027-03-15' });
  d = put(d, 'j1', 'journal', { animal: 'a1', type: 'vaccine', title: 'Kattsnuva', date: '2026-03-05', next: '2027-03-05' });
  d = put(d, 'j2', 'journal', { animal: 'a1', type: 'vaccine', title: 'Kattpest', date: '2026-04-01', next: '2029-04-01' });
  return put(d, 'j3', 'journal', { animal: 'a1', type: 'vet', date: '2027-03-20', time: '14:30', text: 'Hemlig anteckning' });
}
const keys = (d, t = T) => jou.events(d, t).map((e) => e.kind + ' ' + e.date);

test('what is coming up, with missed reminders first', () => {
  assert.deepEqual(keys(family()), ['next 2027-03-05', 'revisit 2027-03-15', 'booked 2027-03-20', 'insurance 2028-03-01', 'next 2029-04-01']);
  assert.deepEqual(jou.soon(family(), T).map((e) => e.date), ['2027-03-05', '2027-03-20']);
  assert.equal(keys(family(), '2027-03-01').includes('insurance 2027-03-01'), true);
});
test('a reminder is over when it is done, or by the same vaccine but not another', () => {
  const has = (d) => keys(d).includes('next 2027-03-05');
  assert(!has(put(family(), 'j1', 'journal', { done: 'y' })));
  assert(!has(put(family(), 'n', 'journal', { animal: 'a1', type: 'vaccine', title: ' kattsnuva', date: '2027-03-09' })));
  assert(has(put(family(), 'n', 'journal', { animal: 'a1', type: 'vaccine', title: 'Rabies', date: '2027-03-09' })));
});
test('what is written down today has happened, unless it was booked', () => {
  const has = (f, at) => keys(core.setFields(family(), 'n', 'journal', Object.assign({ animal: 'a1', type: 'symptom', date: T }, f), 'A', at)).includes('booked ' + T), noon = new Date(T + 'T12:00:00').getTime();
  assert.equal(has({}, noon), false); assert.equal(has({ time: '16:00' }, noon), true); assert.equal(has({}, noon - 86400000), true);
});
test('29 February and broken dates', () => {
  const d = put(put(core.emptyDoc(), 'a', 'animal', { name: 'X', insRenewal: '2024-02-29' }), 'j', 'journal', { animal: 'a', type: 'vet', date: 'snart', next: '2027-05-01' });
  assert.deepEqual(keys(d), ['insurance 2028-02-29']); assert.deepEqual(keys(d, '2027-01-01'), ['insurance 2027-02-28']);
});
test('the calendar file is well formed and has no notes', () => {
  const e = jou.events(family(), T); e[0].title = 'Å'.repeat(60) + ', a;b\\c\nd';
  const s = jou.ics(e, new Date('2027-03-10T10:00:00Z'));
  assert(s.split('\r\n').every((l) => new TextEncoder().encode(l).length <= 75) && !/[^\r]\n/.test(s));
  const flat = s.replace(/\r\n /g, '');
  assert(flat.includes('SUMMARY:' + 'Å'.repeat(60) + '\\, a\\;b\\\\c\\nd')); assert(!s.includes('Hemlig'));
  assert.equal(flat.match(/BEGIN:VEVENT/g).length, 5); assert.equal(new Set(flat.match(/UID:.*/g)).size, 5);
  assert(flat.includes('DTSTART;VALUE=DATE:20270315\r\nDTEND;VALUE=DATE:20270316')); assert.equal(flat.match(/RRULE:FREQ=YEARLY/g).length, 1);
  assert(flat.includes('DTSTART:' + new Date('2027-03-20T14:30:00').toISOString().replace(/[-:]|\.\d+/g, '')));
});
test('the journal is in the binder but not on the sitter sheet', () => {
  const s = (w, off = []) => JSON.stringify(content(family(), w, off, T));
  assert(s('binder').includes('Hemlig anteckning') && s('binder').includes('Kattsnuva')); assert(!s('binder', ['journal']).includes('Kattsnuva')); assert(!s('cats').includes('Kattsnuva'));
  assert.equal(signature(family(), 'cats', [], T), signature(core.remove(family(), 'j1'), 'cats', [], T));
});
test('entries from a paper are checked, and not added twice', () => {
  const j = (o) => Object.assign({ type: 'vaccine', title: '', date: '', time: '', text: '', next: '' }, o);
  const r = read({ animals: [{ name: 'Exempelkatt', journal: [j({ title: 'Kattsnuva', date: '2026-03-05' }), j({ title: 'Rabies', date: '2027-01-05', next: '2026-01-01' }), j({ type: 'vet', time: '25:00' }), j({ type: 'x' })] }] });
  const e = r.entries[0]; assert.equal(e.journal.length, 3); assert.equal(r.unclear.length, 2);
  const s = suggest(family(), e, 'a1', T).filter((x) => x.type === 'journal');
  assert.deepEqual(s.map((x) => x.state), ['same', 'new', 'new']); assert(s[2].note);
  const d = apply(family(), 'animal', 'a1', [s[1]], 'A', T); assert.equal(jou.entries(d, 'a1', 'vaccine')[0].f.title, 'Rabies');
});
