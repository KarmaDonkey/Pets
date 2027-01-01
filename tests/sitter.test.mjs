import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as core from '../core.js';
import * as sit from '../sitter.js';
import { readDocx, makeDocx, pdfImages } from '../docx.js';

const T = '2027-02-20';
const put = (d, id, kind, f) => core.setFields(d, id, kind, f, 'A', 1000);
function family() {
  let d = core.emptyDoc();
  d = put(d, 'a1', 'animal', { name: 'Exempelkatt', group: 'cats', chip: '999000000000001', insNumber: 'F-1', food: 'Torrfoder', foodAmount: 'gammal mängd', rx: 'Ordinationstext' });
  d = put(d, 'a2', 'animal', { name: 'Exempelhund', group: 'dogs', chip: '999000000000002' });
  d = put(d, 'a3', 'animal', { name: 'Arkivkatt', group: 'cats', archived: 'y' });
  d = put(d, 'r1', 'ration', { animal: 'a1', from: '2027-01-01', dry: 60 });
  d = put(d, 'r2', 'ration', { animal: 'a1', from: '2027-02-25', dry: 55 });
  d = put(d, 'r3', 'ration', { animal: 'a1', from: '2027-04-01', dry: 50 });
  d = put(d, 'c1', 'contact', { role: 'vet', name: 'Exempelkliniken', phone: '08-000 00 00' });
  d = put(d, 'c2', 'contact', { role: 'family', name: 'Ägaren', phone: '070-000 00 00' });
  d = put(d, 's1', 'section', { group: 'cats', title: 'Nycklar', text: 'Kod 0000', secret: 'y', order: 2 });
  d = put(d, 's2', 'section', { group: 'cats', title: 'Rutin', text: '- Fyll på vatten', order: 1 });
  d = put(d, 's3', 'section', { group: 'dogs', title: 'Promenader', text: 'Tre om dagen', order: 1 });
  d = put(d, 'p1', 'photo', { section: 's1', caption: 'Kroken', order: 1 });
  return put(d, 'sitter-cats', 'sitter', { from: '2027-02-24', to: '2027-03-02', careOk: 'y', careLimit: '5 000 kr', name: 'Vakten' });
}
const say = (d, what, off = []) => JSON.stringify(sit.content(d, what, off, T));

test('the sheet has only its own group, and the amounts that apply during the trip', () => {
  const s = say(family(), 'cats');
  for (const t of ['Exempelkatt', 'Exempelkliniken', 'Ägaren', 'Kod 0000', 'Kroken', '60 g', '55 g', 'En katt som inte äter', 'Jag ger Vakten']) assert(s.includes(t), t);
  for (const t of ['Exempelhund', 'Promenader', 'Arkivkatt', '50 g', 'gammal mängd']) assert(!s.includes(t), t);
  assert(s.indexOf('Rutin') < s.indexOf('Nycklar'));
  assert(!say(family(), 'dogs').includes('En katt som inte äter'));
});
test('everything can be left out', () => {
  const d = family();
  for (const what of ['cats', 'dogs', 'binder']) {
    const keys = sit.parts(d, what).flatMap((g) => g[1].map((p) => p[0]));
    assert.equal(new Set(keys).size, keys.length);
    assert.deepEqual(sit.content(d, what, keys, T).filter((b) => !['title', 'page'].includes(b.t)), []);
  }
  assert(!say(d, 'cats', ['s1']).includes('Kod 0000'));
  assert(!say(d, 'cats', ['insurance']).includes('F-1'));
  assert(!say(d, 'cats', ['pictures']).includes('p1'));
});
test('the binder has both groups and archived animals', () => {
  const s = say(family(), 'binder');
  for (const t of ['Exempelkatt', 'Exempelhund', 'Arkivkatt', 'Promenader', 'Kod 0000']) assert(s.includes(t), t);
});
test('a sheet is out of date when it would say something else', () => {
  let d = family();
  assert.equal(sit.sheetState(d, 'cats', T), 'missing');
  d = put(d, 'print-cats', 'print', { off: ['rx'], sig: sit.signature(d, 'cats', ['rx'], T), at: 5 });
  assert.equal(sit.sheetState(d, 'cats', T), '');
  assert.equal(sit.sheetState(put(d, 'w', 'weight', { animal: 'a1', date: T, grams: 5000, scale: 'person' }), 'cats', T), '');
  assert.equal(sit.sheetState(core.setFields(d, 'a1', 'animal', { rx: 'Ny' }, 'A'), 'cats', T), '');
  assert.equal(sit.sheetState(core.setFields(d, 'a1', 'animal', { chip: '1' }, 'A'), 'cats', T), 'stale');
  assert.equal(sit.sheetState(core.remove(d, 's2'), 'cats', T), 'stale');
  assert.equal(sit.tripSoon(d, 'cats', T), true);
  assert.equal(sit.tripSoon(d, 'cats', '2027-02-01'), false);
  assert.equal(sit.tripSoon(d, 'cats', '2027-03-03'), false);
});
test('an answer from Claude is checked, and each picture is used once', () => {
  const a = sit.read({ group: 'fish', greeting: 'Hej', sections: [{ title: 'Mat', text: 'Ägare 19700101-0000', secret: false, pictures: [{ number: 1, caption: 'Burk' }, { number: 1, caption: '' }, { number: 9, caption: '' }] }, { title: 'Tom', text: '', pictures: [{ number: 2, caption: '' }] }],
    animals: [{ name: 'Exempelkatt', picture: 2 }], contacts: [{ role: 'x', name: 'Y' }, { role: 'backup', name: 'Grannen', phone: '070' }] }, 3);
  assert.equal(a.group, ''); assert.deepEqual(a.trip, { greeting: 'Hej' });
  assert.deepEqual(a.sections, [{ title: 'Mat', text: 'Ägare [borttaget]', secret: false, pictures: [{ number: 1, caption: 'Burk' }] }]);
  assert.deepEqual(a.animals, [{ name: 'Exempelkatt', picture: 2 }]); assert.equal(a.contacts.length, 1);
  assert.doesNotThrow(() => sit.read(null, 0));
});
test('what was chosen is saved, and a section with the same heading is replaced', () => {
  const d = family(), old = sit.sectionLike(d, 'cats', ' rutin ');
  const r = sit.apply(d, { group: 'cats', trip: { pay: '100 kr' }, animals: [], contacts: [{ values: { role: 'backup', name: 'Grannen' } }],
    sections: [{ id: old.id, title: 'Rutin', text: 'Ny', secret: false, pictures: [] }, { id: '', title: 'Sopor', text: 'x', secret: false, pictures: [{ number: 3, caption: 'Dörren' }] }] }, 'A');
  const all = sit.sections(r.doc, 'cats');
  assert.deepEqual(all.map((s) => s.f.title), ['Rutin', 'Nycklar', 'Sopor']); assert.equal(all[0].f.text, 'Ny');
  assert.equal(r.pictures[0].number, 3); assert.equal(sit.photos(r.doc, all[2].id)[0].id, r.pictures[0].id);
  assert.equal(sit.sitterOf(r.doc, 'cats').careLimit, '5 000 kr');
});
test('a Word file that is made can be read again', async () => {
  const jpg = new Uint8Array([0xff, 0xd8, 1, 2, 0xff, 0xd9]);
  const blob = makeDocx([{ t: 'title', text: 'Å & <b>\u0001' }, { t: 'p', text: 'Rad ett\n- punkt' }, { t: 'imgs', items: [{ id: 'p1', caption: 'Kroken' }] }], new Map([['p1', { bytes: jpg, w: 4, h: 3 }]]), { title: 'T', footer: 'F' });
  const r = await readDocx(new Uint8Array(await blob.arrayBuffer()));
  assert.match(r.text, /^Å & <b>\nRad ett\n•\tpunkt/); assert.match(r.text, /\[\[Bild 1\]\]\nKroken/);
  assert.deepEqual(r.images, [{ bytes: jpg, type: 'image/jpeg' }]);
  await assert.rejects(readDocx(new Uint8Array(50)));
});
test('photos are taken out of a PDF', () => {
  const e = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0));
  const pdf = (w, f) => e('1 0 obj\n<</Type/XObject/Subtype/Image/Width ' + w + '/Height 900/DecodeParms<</A 1>>/Filter/' + f + '/Length 6>>\nstream\r\n\xff\xd8ab\xff\xd9\r\nendstream');
  assert.equal(pdfImages(pdf(800, 'DCTDecode')).length, 1); assert.equal(pdfImages(pdf(40, 'DCTDecode')).length, 0); assert.equal(pdfImages(pdf(800, 'FlateDecode')).length, 0);
});
