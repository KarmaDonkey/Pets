// Invented animals, clinics and numbers only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyDoc, setFields } from '../core.js';
import * as wt from '../weight.js';
import { SCHEMA, SYSTEM, read, match, suggest, apply, withoutIds } from '../import.js';

const T = '2027-01-10';
const pairs = (o) => Object.entries(o).map(([key, value]) => ({ key, value }));
const animal = (o = {}) => Object.assign({ name: '', chip: '', fields: [], plan: [], ration: [], weights: [], title: '', text: '' }, o);
const answer = (o = {}) => Object.assign({ animals: [], contacts: [], unclear: [] }, o);
const family = () => setFields(setFields(setFields(emptyDoc(), 'a1', 'animal', { name: 'Exempelkatt', group: 'cats', chip: '999 000 000 000 001', allergies: 'Fisk' }, 'X', 1),
  'a2', 'animal', { name: 'Andrakatt', group: 'cats' }, 'X', 1), 'c1', 'contact', { name: 'Exempelkliniken', role: 'vet', phone: '+46 8 000 00 00' }, 'X', 1);
const one = (doc, a, target) => { const e = read(answer({ animals: [animal(a)] })).entries[0]; return suggest(doc, e, target, T); };

test('the schema only uses what structured outputs accept', () => {
  (function walk(s) {
    Object.keys(s).forEach((k) => assert(['type', 'properties', 'required', 'additionalProperties', 'items', 'enum'].includes(k), k));
    if (s.type === 'object') { assert.equal(s.additionalProperties, false); assert.deepEqual(s.required, Object.keys(s.properties)); Object.values(s.properties).forEach(walk); }
    if (s.items) walk(s.items);
  })(SCHEMA);
  assert(!/family = Vi/.test(SYSTEM)); assert(/rateStop: Aldrig mer än/.test(SYSTEM));
});
test('values are checked, and what cannot be read is reported instead of saved', () => {
  const r = read(answer({ animals: [animal({ fields: pairs({ birth: 'våren 2020', sex: 'm', neutered: 'kanske', breed: ' Huskatt ' }), plan: pairs({ target: '5,8', weighEvery: '14 dagar', cutMin: '5 %' }), weights: [{ date: '', kg: 'sex' }, { date: '2027-01-02', kg: '6.3' }] })] }));
  const e = r.entries[0];
  assert.deepEqual(e.fields, { sex: 'm', breed: 'Huskatt' });
  assert.deepEqual(e.plan, { target: 5800, weighEvery: 14, cutMin: 5 });
  assert.deepEqual(e.weights, [{ grams: 6300, date: '2027-01-02' }]);
  assert.equal(r.unclear.length, 3);
  assert.deepEqual(read(null), { entries: [], unclear: [] });
});
test('personal identity numbers are removed, chip and phone numbers are not', () => {
  assert.equal(withoutIds('Ägare 19700101-0000, 700101-0000 och 197001010000.'), 'Ägare [borttaget], [borttaget] och [borttaget].');
  ['999000000000001', '08-000 00 00', '0701234567', '070-123 45 67', '2027-01-10', '55-58 g'].forEach((s) => assert.equal(withoutIds(s), s));
});
test('animals are matched on chip, then name, and doubt is left to the user', () => {
  const d = family(), m = (o, here) => match(d, read(answer({ animals: [animal(o)] })).entries[0], here);
  assert.equal(m({ name: 'Fel Namn', chip: '999000000000001' }), 'a1');
  assert.equal(m({ name: 'ANDRAKATT', chip: '999000000000009' }), 'a2');
  assert.equal(m({ name: 'Exempelkatt', chip: '999000000000009' }), '');
  assert.equal(m({ name: 'Okänd' }), '');
  assert.equal(m({ name: 'Okänd' }, 'a1'), '');
  assert.equal(m({}), ''); assert.equal(m({}, 'a2'), 'a2');
  assert.equal(match(emptyDoc(), read(answer({ animals: [animal({ name: 'Ny' })] })).entries[0]), 'new');
});
test('new, same, added and changed are told apart', () => {
  let d = setFields(family(), 'a1', 'animal', { breed: 'Huskatt', rx: 'Gammal ordination' }, 'X', 2);
  const s = one(d, { chip: '999000000000001', fields: pairs({ breed: 'huskatt', birth: '2020-05-01', rx: 'Ny ordination', allergies: 'Kyckling' }) }, 'a1');
  assert.deepEqual(s.map((x) => [x.fields[0][0], x.state]), [['breed', 'same'], ['birth', 'new'], ['chip', 'same'], ['rx', 'change'], ['allergies', 'add']]);
  assert.equal(s[3].old, 'Gammal ordination'); assert.equal(s[4].values.allergies, 'Fisk\nKyckling');
});
test('a whole letter: plan, ration, weight, clinic and text', () => {
  const d = family(), r = read(answer({
    animals: [animal({ name: 'Andrakatt', plan: pairs({ start: '6,3', startDate: '2027-01-02', target: '5,5' }), ration: pairs({ dry: '60', mixDry: '40', mixWet: '1' }), fields: pairs({ foodAmount: '60 g' }), weights: [{ date: '2027-01-02', kg: '6,3' }], title: 'Behandlingsråd', text: 'Ge 60 g om dagen.' })],
    contacts: [{ fields: pairs({ name: 'Exempelkliniken AB', phone: '08-000 00 00', email: 'info@example.com', role: 'family' }) }] }));
  const [a, c] = r.entries, s = suggest(d, a, 'a2', T);
  assert(!s.some((x) => x.values.foodAmount)); assert.match(s.find((x) => x.type === 'ration').note, /Startdatum/);
  let n = apply(d, 'animal', 'a2', s, 'X', T);
  assert.equal(wt.weights(n, 'a2').length, 1); assert.equal(wt.rationAt(n, 'a2', T).f.dry, 60); assert.equal(wt.planOf(n, 'a2').target, 5500);
  assert.deepEqual(n.records.filter((x) => x.kind === 'source').map((x) => [x.f.title, x.f.date, x.f.animal]), [['Behandlingsråd', T, 'a2']]);
  assert(suggest(n, a, 'a2', T).every((x) => x.state === 'same'), 'a second reading finds nothing new');
  assert.equal(match(n, c), 'c1');
  const cs = suggest(n, c, 'c1', T);
  assert.deepEqual(cs.map((x) => [x.fields[0][0], x.state]), [['name', 'change'], ['phone', 'same'], ['email', 'new']]);
  assert.equal(apply(n, 'contact', 'c1', [cs[2]], 'X', T).records.find((x) => x.id === 'c1').f.name, 'Exempelkliniken');
});
test('another amount from the same day corrects that amount', () => {
  const d = setFields(family(), 'r1', 'ration', { animal: 'a1', from: '2027-01-01', dry: 60 }, 'X', 1);
  const s = one(d, { ration: pairs({ from: '2027-01-01', dry: '55' }) }, 'a1');
  assert.equal(s[0].state, 'change');
  const n = apply(d, 'animal', 'a1', s, 'X', T);
  assert.deepEqual(wt.rations(n, 'a1').map((x) => x.f.dry), [55]);
});
test('a new animal gets its own record', () => {
  const s = one(emptyDoc(), { name: 'Ny', fields: pairs({ group: 'dogs', breed: 'Tax' }) }, 'new');
  assert.deepEqual(s[0].values, { name: 'Ny', group: 'dogs' });
  const n = apply(emptyDoc(), 'animal', 'new', s, 'X', T);
  assert.equal(n.records.length, 1); assert.equal(n.records[0].f.breed, 'Tax');
});
