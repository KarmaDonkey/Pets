import test from 'node:test';
import assert from 'node:assert/strict';
import * as w from '../weight.js';
import { emptyDoc, setFields, merge, sameDoc } from '../core.js';

// Invented numbers throughout.
let n = 0;
const weigh = (d, date, grams, scale = 'baby', method = 'direct') => setFields(d, 'w' + String(++n).padStart(3, '0'), 'weight', { animal: 'a', date, grams, scale, method }, '', 1e12);
const plan = (d, f) => setFields(d, 'plan-a', 'plan', { animal: 'a', ...f }, '', 1e12);
const ration = (d, from, f) => setFields(d, 'r' + from, 'ration', { animal: 'a', from, ...f }, '', 1e12);
const feed = (d, date, choice) => setFields(d, w.feedId('a', date), 'feed', { animal: 'a', date, choice }, '', 1e12);
const PACE = { start: 6000, target: 5000, rateMin: 0.5, rateMax: 1, rateStop: 2, weighEvery: 14 };

test('kilograms and numbers as typed', () => {
  assert.equal(w.parseKg('6,3'), 6300); assert.equal(w.parseKg(' 6.35 kg'), 6350); assert.equal(w.parseKg('71'), 71000);
  for (const bad of ['', 'x', '-1', '6,3,1', '1e3', '7,1234']) assert.equal(w.parseKg(bad), null, bad);
  assert.equal(w.parseNumber('0,5'), 0.5); assert.equal(w.parseNumber('5 %'), null);
  assert.equal(w.showKg(6300, 100), '6,3 kg'); assert.equal(w.showKg(6300, 10), '6,30 kg'); assert.equal(w.showKg(6350, 100), '6,35 kg');
});
test('dates across months, leap years and summer time', () => {
  assert.equal(w.addDays('2027-01-31', 1), '2027-02-01'); assert.equal(w.addDays('2028-03-01', -1), '2028-02-29');
  assert.equal(w.dayNo('2027-03-29') - w.dayNo('2027-03-27'), 2);
  assert.ok(w.isDate('2027-02-28')); assert.ok(!w.isDate('2027-02-30')); assert.ok(!w.isDate(''));
});
test('holding the animal: median of the differences, own weight not returned', () => {
  assert.deepEqual(w.fromPairs([[70000, 76000], [70100, 76000], [70000, 76300]]), { grams: 6000, readings: [6000, 5900, 6300] });
  assert.equal(w.fromPairs([[70000, 75900], [70000, 76000]]).grams, 5950);
  assert.equal(w.fromPairs([[76000, 70000]]), null); assert.equal(w.fromPairs([]), null);
});
test('trend needs three days over two weeks, on one scale', () => {
  let d = weigh(weigh(emptyDoc(), '2027-01-01', 6000), '2027-01-08', 5950);
  assert.equal(w.trend(d, 'a'), null);
  d = weigh(d, '2027-01-15', 5900);
  const t = w.trend(d, 'a');
  assert.equal(t.perWeek, -50); assert.ok(Math.abs(t.percent + 0.847) < 0.01); assert.equal(t.from.date, '2027-01-01');
  assert.equal(w.trend(weigh(d, '2027-01-16', 6100, 'person', 'hold'), 'a'), null, 'a new scale starts over');
  assert.equal(w.trend(weigh(d, '2027-01-16', 6100, 'vet'), 'a').perWeek, -50, 'the vet’s scale is left out');
});
test('trend only uses the last four weeks', () => {
  let d = emptyDoc();
  for (const [date, g] of [['2026-10-01', 9000], ['2027-01-01', 6000], ['2027-01-15', 6000], ['2027-01-29', 6000]]) d = weigh(d, date, g);
  assert.equal(w.trend(d, 'a').perWeek, 0);
});
test('two-week check on a fine scale', () => {
  const base = plan(ration(emptyDoc(), '2027-01-01', { dry: 60 }), { ...PACE, rateMin: 1 });
  const at = (g, date = '2027-01-15') => w.twoWeekCheck(weigh(weigh(base, '2027-01-01', 6000), date, g), 'a');
  assert.equal(at(5880), 'down'); assert.equal(at(6000), 'not'); assert.equal(at(6100), 'not'); assert.equal(at(6000, '2027-01-14'), null);
});
test('two-week check on a coarse scale says unsure, then decides with more time', () => {
  let d = plan(ration(emptyDoc(), '2027-01-01', { dry: 60 }), PACE);
  d = weigh(weigh(d, '2027-01-01', 6000, 'person', 'hold'), '2027-01-15', 6000, 'person', 'hold');
  assert.equal(w.twoWeekCheck(d, 'a'), 'unsure');
  d = weigh(weigh(d, '2027-01-29', 6000, 'person', 'hold'), '2027-02-05', 6000, 'person', 'hold');
  assert.equal(w.twoWeekCheck(d, 'a'), 'not');
});
test('a new amount gets two weeks of its own', () => {
  let d = plan(ration(emptyDoc(), '2027-01-01', { dry: 60 }), { ...PACE, rateMin: 1 });
  d = weigh(weigh(d, '2027-01-01', 6000), '2027-01-15', 6000);
  assert.equal(w.twoWeekCheck(d, 'a'), 'not');
  d = ration(d, '2027-01-16', { dry: 55 });
  assert.equal(w.twoWeekCheck(weigh(d, '2027-01-22', 6000), 'a'), null);
  assert.equal(w.twoWeekCheck(weigh(d, '2027-01-29', 5850), 'a'), 'down');
});
test('no plan gives no verdicts', () => {
  const d = weigh(weigh(weigh(emptyDoc(), '2027-01-01', 6000), '2027-01-08', 5000), '2027-01-15', 4500);
  assert.deepEqual(w.notices(d, 'a', '2027-01-15'), []);
});
test('too fast: by trend, and between two weighings', () => {
  let d = plan(emptyDoc(), PACE);
  d = weigh(weigh(d, '2027-01-01', 6000), '2027-01-08', 5950);
  assert.equal(w.tooFast(d, 'a'), false);
  assert.equal(w.tooFast(weigh(d, '2027-01-15', 5700), 'a'), true);
  assert.equal(w.tooFast(weigh(weigh(plan(emptyDoc(), PACE), '2027-01-01', 6000, 'person', 'hold'), '2027-01-08', 5900, 'person', 'hold'), 'a'), false, 'one step on a coarse scale is not an alarm');
  let t = plan(emptyDoc(), PACE);
  for (const [date, g] of [['2027-01-01', 6000], ['2027-01-08', 5840], ['2027-01-15', 5680]]) t = weigh(t, date, g);
  assert.equal(w.tooFast(t, 'a'), true);
});
test('amounts: dry first, the one in force, and the cut', () => {
  const d = ration(ration(emptyDoc(), '2027-01-01', { dry: 60, mixDry: 40, mixWet: 1 }), '2027-02-01', { dry: 55.5, mixWet: 2 });
  assert.equal(w.rationAt(d, 'a', '2026-12-31'), null);
  assert.equal(w.rationText(w.rationAt(d, 'a', '2027-01-31')), '60 g torrfoder, eller 40 g torrfoder + 1 påse blötmat');
  assert.equal(w.rationText(w.rationAt(d, 'a', '2027-02-01')), '55,5 g torrfoder, eller 2 påsar blötmat');
  assert.deepEqual(w.cutRange(80, 5, 10), [72, 76]);
});
test('food log: missed days show, days before the start do not', () => {
  const d = feed(ration(emptyDoc(), '2027-01-01', { dry: 60 }), '2027-01-02', 'dry');
  assert.deepEqual(w.feedDays(d, 'a', '2027-01-03', 14).map((x) => [x.date, !!x.post]), [['2027-01-03', false], ['2027-01-02', true], ['2027-01-01', false]]);
  assert.deepEqual(w.feedDays(emptyDoc(), 'a', '2027-01-03', 14), []);
});
test('both phones log the same day: one post, the latest stands', () => {
  const f = (choice, who, t) => setFields(emptyDoc(), w.feedId('a', '2027-01-02'), 'feed', { animal: 'a', date: '2027-01-02', choice }, who, t);
  const m = merge(f('dry', 'Ett', 1e12), f('mix', 'Två', 1e12 + 5), 1e12 + 9);
  assert.equal(m.records.length, 1); assert.equal(m.records[0].f.choice, 'mix');
  assert.ok(sameDoc(m, merge(f('mix', 'Två', 1e12 + 5), f('dry', 'Ett', 1e12), 1e12 + 9)));
});
test('notices', () => {
  const codes = (d, day) => w.notices(d, 'a', day).map((x) => x.code);
  let d = plan(ration(emptyDoc(), '2027-01-01', { dry: 60 }), { ...PACE, revisitBy: '2027-03-01' });
  assert.deepEqual(w.notices(d, 'a', '2027-01-01'), [{ code: 'weigh', first: true, date: '2027-01-01' }]);
  d = weigh(d, '2027-01-01', 6000);
  assert.deepEqual(codes(d, '2027-01-14'), []); assert.deepEqual(codes(d, '2027-01-15'), ['weigh']);
  assert.deepEqual(codes(d, '2027-02-15'), ['revisit', 'weigh']);
  assert.deepEqual(w.notices(feed(d, '2027-01-05', 'little'), 'a', '2027-01-05'), [{ code: 'little', days: 1 }]);
  assert.deepEqual(w.notices(feed(feed(d, '2027-01-04', 'little'), '2027-01-05', 'little'), 'a', '2027-01-06')[0], { code: 'little', days: 2 });
  assert.deepEqual(codes(feed(d, '2027-01-04', 'little'), '2027-01-06'), []);
  assert.ok(codes(weigh(d, '2027-01-15', 5100), '2027-01-15').includes('near'));
});
test('the step of a scale can be changed', () => {
  const d = setFields(emptyDoc(), 'scale-person', 'scale', { step: 50 }, '', 1e12);
  assert.equal(w.scaleStep(d, 'person'), 50); assert.equal(w.scaleStep(d, 'baby'), 10);
});
