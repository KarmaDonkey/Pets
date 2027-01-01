import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyDoc, merge, setFields, remove, sameDoc, canon, checkDoc, lastChange, inviteLink, readInvite, telHref, webHref, age, isPhoto } from '../core.js';

const T = 1800000000000, DAY = 86400000;
const CLIENT = '00000000-1111-2222-3333-444444444444';
const rec = (d, id) => d.records.find((r) => r.id === id);
const base = () => setFields(emptyDoc(), 'a', 'animal', { name: 'Testkatt', food: 'X' }, 'Ett', T);

test('different fields changed at the same time are both kept', () => {
  const b = base();
  const one = setFields(b, 'a', 'animal', { food: 'Y' }, 'Ett', T + 10);
  const two = setFields(b, 'a', 'animal', { chip: '123' }, 'Två', T + 20);
  const m = merge(one, two, T + 30);
  assert.deepEqual(rec(m, 'a').f, { name: 'Testkatt', food: 'Y', chip: '123' });
  assert.deepEqual(lastChange(rec(m, 'a')), { time: T + 20, who: 'Två' });
});
test('same field: the latest wins, and both phones end up the same', () => {
  const b = base();
  const one = setFields(b, 'a', 'animal', { food: 'Y' }, 'Ett', T + 10);
  const two = setFields(b, 'a', 'animal', { food: 'Z' }, 'Två', T + 20);
  assert.equal(rec(merge(one, two, T + 30), 'a').f.food, 'Z');
  assert.ok(sameDoc(merge(one, two, T + 30), merge(two, one, T + 30)));
});
test('a tie is settled the same way on both phones', () => {
  const b = base();
  const one = setFields(b, 'a', 'animal', { food: 'Y' }, 'Ett', T + 10);
  const two = setFields(b, 'a', 'animal', { food: 'Z' }, 'Två', T + 10);
  assert.ok(sameDoc(merge(one, two, T + 30), merge(two, one, T + 30)));
});
test('merging again changes nothing, in any order of three', () => {
  const a = base(), b = setFields(a, 'b', 'contact', { name: 'Vet' }, '', T + 5), c = remove(a, 'a', T + 9);
  const m = merge(merge(a, b, T + 20), c, T + 20);
  assert.ok(sameDoc(m, merge(m, b, T + 20)));
  assert.ok(sameDoc(m, merge(c, merge(b, a, T + 20), T + 20)));
});
test('an empty phone never empties the shared file', () => {
  assert.ok(sameDoc(merge(emptyDoc(), base(), T + 1), base()));
});
test('deleted stays deleted, unless changed afterwards', () => {
  const b = base(), gone = remove(b, 'a', T + 10);
  assert.equal(rec(merge(gone, b, T + 20), 'a'), undefined);
  const later = setFields(b, 'a', 'animal', { food: 'Y' }, '', T + 15);
  const back = rec(merge(gone, later, T + 20), 'a');
  assert.equal(back.f.name, 'Testkatt');
  assert.equal(back.f.food, 'Y');
});
test('deletion stamps are dropped after 180 days', () => {
  const gone = remove(base(), 'a', T);
  assert.ok('a' in merge(gone, emptyDoc(), T + 179 * DAY).deleted);
  assert.ok(!('a' in merge(gone, emptyDoc(), T + 181 * DAY).deleted));
});
test('a phone with its clock behind can still change and delete', () => {
  const b = base();
  const slow = setFields(b, 'a', 'animal', { food: 'Y' }, '', T - DAY);
  assert.equal(rec(merge(b, slow, T + 1), 'a').f.food, 'Y');
  assert.equal(rec(merge(b, remove(b, 'a', T - DAY), T + 1), 'a'), undefined);
});
test('clearing a field is a change that syncs', () => {
  const b = base(), cleared = setFields(b, 'a', 'animal', { food: '' }, '', T + 10);
  assert.equal(rec(merge(b, cleared, T + 20), 'a').f.food, '');
});
test('nothing changed gives no new stamp', () => {
  const b = base();
  assert.equal(setFields(b, 'a', 'animal', { food: 'X', chip: '' }, 'Två', T + 10), b);
});
test('unknown fields and kinds from a later version survive', () => {
  const r = { id: 'w', kind: 'weight', f: { g: 5800 }, m: { g: [T, 'x'] }, extra: 1 };
  const m = merge(base(), { ...emptyDoc(), records: [r], more: { a: 1 } }, T + 1);
  assert.deepEqual(rec(m, 'w'), r);
  assert.deepEqual(m.more, { a: 1 });
});
test('inputs are not changed by merging', () => {
  const a = base(), b = setFields(a, 'a', 'animal', { food: 'Q' }, '', T + 3), before = canon([a, b]);
  merge(a, b, T + 5); remove(a, 'a', T + 5);
  assert.equal(canon([a, b]), before);
});
test('files that cannot be trusted are refused', () => {
  for (const d of [null, [], {}, { app: 'abroad', schema: 1, records: [] }, { app: 'pets', schema: 1 }]) assert.throws(() => checkDoc(d), { code: 'bad_file' });
  assert.throws(() => checkDoc({ app: 'pets', schema: 2, records: [] }), { code: 'newer_file' });
  assert.ok(checkDoc(emptyDoc()));
});
test('invitation links', () => {
  const ref = { driveId: 'ABC123', id: 'ABC123!s0f' };
  const link = inviteLink('https://karmadonkey.github.io/Pets/', CLIENT, ref);
  assert.equal(link, 'https://karmadonkey.github.io/Pets/#setup=' + CLIENT + '&folder=ABC123%7CABC123!s0f');
  assert.deepEqual(readInvite(link, CLIENT), { ref });
  assert.deepEqual(readInvite(link.slice(link.indexOf('#')), CLIENT), { ref });
  assert.equal(readInvite(link.replace('/Pets/', '/Ledger/'), CLIENT).error, 'other_app');
  assert.equal(readInvite('hej', CLIENT).error, 'no_link');
  assert.equal(readInvite('#setup=' + CLIENT, CLIENT).error, 'no_folder');
  assert.equal(readInvite('#setup=' + CLIENT + '&folder=a/b|c', CLIENT).error, 'no_folder');
  assert.equal(readInvite('#setup=' + CLIENT + '&folder=%E0%A4%A', CLIENT).error, 'no_folder');
  assert.equal(readInvite(link.replace(CLIENT, CLIENT.replace('0', '9')), CLIENT).error, 'other_client');
});
test('phone, web, age and photo', () => {
  assert.equal(telHref('010-123 45 67'), 'tel:0101234567');
  assert.equal(telHref('saknas'), '');
  assert.equal(webHref('example.se/a'), 'https://example.se/a');
  assert.equal(webHref('javascript:alert(1)'), '');
  assert.equal(age('2020-06-15', '2027-06-14'), '6 år');
  assert.equal(age('2020-06-15', '2027-06-15'), '7 år');
  assert.equal(age('2026-12-01', '2027-01-01'), '1 månad');
  assert.equal(age('2028-01-01', '2027-01-01'), '');
  assert.ok(isPhoto('data:image/jpeg;base64,AAAA'));
  assert.ok(!isPhoto('data:image/jpeg;base64,AA" onerror="x'));
});
