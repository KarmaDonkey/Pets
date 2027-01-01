/*
  Pets: weighing, pace, rations and the food log. No DOM and no network, so it
  can be tested with `node --test`.

  Weights are whole grams. Dates are 'YYYY-MM-DD'. Nothing here knows what a
  good pace or amount is: limits come from the plan, where the vet's numbers are
  typed in. Without them only the weight is shown.

  Records (all in pets.json, all with `animal`):
  - weight: date, grams, scale, method ('direct' | 'hold'), readings (the
    differences only: the weight of the person holding the animal is not saved)
  - plan    (id plan-<animal>): see PLAN in index.html
  - ration: from, dry, mixDry, mixWet, kcal, notes. The latest one that has begun is in force.
  - feed    (id feed-<animal>-<date>): date, choice, amount, note. One per day, so two phones make one post.
*/
export const SCALES = [
  { id: 'person', name: 'Personvåg', step: 100 },
  { id: 'baby', name: 'Babyvåg', step: 10 },
  { id: 'vet', name: 'Hos veterinären', step: 50 }
];
const DAY = 86400000;
export const isDate = (v) => /^\d{4}-\d\d-\d\d$/.test(v || '') && addDays(v, 0) === v;
export function dayNo(v) { const [y, m, d] = v.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / DAY); }
export function addDays(v, n) { const d = new Date((dayNo(v) + n) * DAY); return isNaN(d) ? '' : d.toISOString().slice(0, 10); }

// '6,3' and '6.30' are 6300 g. Anything else is null.
export function parseKg(text) {
  const s = String(text || '').trim().replace(/\s*kg$/i, '').replace(',', '.');
  return /^\d{1,3}(\.\d{1,3})?$/.test(s) ? Math.round(Number(s) * 1000) : null;
}
export function parseNumber(text) {
  const s = String(text || '').trim().replace(',', '.');
  return /^\d+(\.\d+)?$/.test(s) ? Number(s) : null;
}
export function showKg(g, step = 10) { return (g / 1000).toFixed(step >= 100 && g % 100 === 0 ? 1 : 2).replace('.', ',') + ' kg'; }

export function median(list) {
  const s = [...list].sort((a, b) => a - b), m = s.length >> 1;
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
}
// Pairs of [me, me and the animal] in grams. null if a pair makes no sense.
export function fromPairs(pairs) {
  const diffs = pairs.map(([me, both]) => both - me);
  return diffs.length && diffs.every((d) => d > 0) ? { grams: median(diffs), readings: diffs } : null;
}

const of = (doc, kind, animal) => doc.records.filter((r) => r.kind === kind && r.f.animal === animal);
export function weights(doc, animal) {
  return of(doc, 'weight', animal).filter((r) => isDate(r.f.date) && r.f.grams > 0)
    .sort((a, b) => (a.f.date + a.id < b.f.date + b.id ? -1 : 1));
}
export function scaleStep(doc, id) {
  const own = doc.records.find((r) => r.kind === 'scale' && r.id === 'scale-' + id);
  return (own && own.f.step > 0 && own.f.step) || (SCALES.find((s) => s.id === id) || SCALES[0]).step;
}
export function planOf(doc, animal) { const r = doc.records.find((x) => x.id === 'plan-' + animal && x.kind === 'plan'); return r ? r.f : {}; }

// How far apart two weighings must be before the difference means anything:
// two standard deviations of the rounding (two readings each when the animal is
// held), and never under 50 g, since food and water move a small animal that much.
export function margin(doc, a, b) {
  const v = [a, b].reduce((sum, w) => { const s = scaleStep(doc, w.f.scale); return sum + (w.f.method === 'hold' ? 2 : 1) * s * s / 12; }, 0);
  return Math.max(50, Math.round(2 * Math.sqrt(v)));
}

// The home weighings on the same scale as the latest one. Two scales can differ
// by more than an animal loses in weeks, so they are never mixed.
export function homeSeries(doc, animal) {
  const home = weights(doc, animal).filter((w) => w.f.scale !== 'vet');
  const last = home[home.length - 1];
  return last ? home.filter((w) => w.f.scale === last.f.scale) : [];
}

// A straight line through the last four weeks. null = too early to say.
export function trend(doc, animal) {
  const all = homeSeries(doc, animal), last = all[all.length - 1];
  if (!last) return null;
  const end = dayNo(last.f.date), pts = all.filter((w) => end - dayNo(w.f.date) <= 28).map((w) => [dayNo(w.f.date), w.f.grams]);
  if (new Set(pts.map((p) => p[0])).size < 3 || end - pts[0][0] < 14) return null;
  const mx = pts.reduce((s, p) => s + p[0], 0) / pts.length, my = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  const slope = pts.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0) / pts.reduce((s, p) => s + (p[0] - mx) ** 2, 0);
  const at = (d) => my + slope * (d - mx);
  const perWeek = slope * 7;
  return { perWeek: Math.round(perWeek), percent: perWeek / at(end) * 100, from: { date: addDays('1970-01-01', pts[0][0]), grams: at(pts[0][0]) }, to: { date: last.f.date, grams: at(end) } };
}

export function rations(doc, animal) { return of(doc, 'ration', animal).filter((r) => isDate(r.f.from)).sort((a, b) => (a.f.from + a.id < b.f.from + b.id ? -1 : 1)); }
export function rationAt(doc, animal, date) { return rations(doc, animal).filter((r) => r.f.from <= date).pop() || null; }
const num = (n) => String(n).replace('.', ',');
// The day's alternatives, dry food first.
export function choices(ration) {
  const f = ration ? ration.f : {}, out = [];
  if (f.dry > 0) out.push({ id: 'dry', text: num(f.dry) + ' g torrfoder' });
  const mix = [f.mixDry > 0 ? num(f.mixDry) + ' g torrfoder' : '', f.mixWet > 0 ? num(f.mixWet) + (f.mixWet === 1 ? ' påse' : ' påsar') + ' blötmat' : ''].filter(Boolean);
  if (mix.length) out.push({ id: 'mix', text: mix.join(' + ') });
  return out;
}
export function rationText(ration) { return choices(ration).map((c) => c.text).join(', eller '); }
// What a cut of min-max percent comes to, for the dry-only amount.
export function cutRange(grams, min, max) { return [Math.round(grams * (1 - max / 100)), Math.round(grams * (1 - min / 100))]; }

// Has the weight gone down, two weeks or more after the food was set?
// 'down' | 'not' | 'unsure' (the scale is too coarse to tell yet) | null (too early, or no pace given)
export function twoWeekCheck(doc, animal) {
  const plan = planOf(doc, animal), all = homeSeries(doc, animal), last = all[all.length - 1];
  if (!last || !(plan.rateMin > 0)) return null;
  const r = rationAt(doc, animal, last.f.date), end = dayNo(last.f.date);
  // A weighing up to three days before the change counts as the start.
  const first = Math.max(end - 42, r ? dayNo(r.f.from) - 3 : 0);
  const before = all.filter((w) => dayNo(w.f.date) >= first && end - dayNo(w.f.date) >= 14).reverse();
  if (!before.length) return null;
  for (const w of before) {
    const loss = w.f.grams - last.f.grams, m = margin(doc, w, last), weeks = (end - dayNo(w.f.date)) / 7;
    if (loss > m) return 'down';
    if (loss < -m || w.f.grams * plan.rateMin / 100 * weeks > m) return 'not';
  }
  return 'unsure';
}
// Faster than the vet's limit. Also between two weighings, before there is a trend.
export function tooFast(doc, animal) {
  const stop = planOf(doc, animal).rateStop;
  if (!(stop > 0)) return false;
  const t = trend(doc, animal);
  if (t && -t.percent > stop) return true;
  const all = homeSeries(doc, animal), last = all[all.length - 1];
  const prev = last && all.filter((w) => dayNo(last.f.date) - dayNo(w.f.date) >= 5).pop();
  if (!prev) return false;
  const loss = prev.f.grams - last.f.grams - margin(doc, prev, last);
  return loss / prev.f.grams * 100 / ((dayNo(last.f.date) - dayNo(prev.f.date)) / 7) > stop;
}
export function nextWeighing(doc, animal, today) {
  const every = planOf(doc, animal).weighEvery;
  if (!(every > 0)) return null;
  const home = weights(doc, animal).filter((w) => w.f.scale !== 'vet'), last = home[home.length - 1];
  return last ? addDays(last.f.date, every) : today;
}

export const feedId = (animal, date) => 'feed-' + animal + '-' + date;
export function feedOn(doc, animal, date) { return doc.records.find((r) => r.id === feedId(animal, date) && r.kind === 'feed' && r.f.choice) || null; }
// The latest days first, from the day the first ration began.
export function feedDays(doc, animal, today, count) {
  const first = rations(doc, animal)[0], out = [];
  for (let i = 0; first && i < count; i++) {
    const date = addDays(today, -i);
    if (date < first.f.from) break;
    out.push({ date, post: feedOn(doc, animal, date) });
  }
  return out;
}

// What needs attention, most serious first: [{ code, ... }]
export function notices(doc, animal, today) {
  const plan = planOf(doc, animal), out = [], ws = weights(doc, animal), last = ws[ws.length - 1];
  const little = (d) => { const p = feedOn(doc, animal, d); return !!p && p.f.choice === 'little'; };
  const y = addDays(today, -1);
  if (little(today) || little(y)) out.push({ code: 'little', days: (little(today) && little(y)) || (little(y) && little(addDays(today, -2))) ? 2 : 1 });
  if (tooFast(doc, animal)) out.push({ code: 'fast' });
  const check = twoWeekCheck(doc, animal);
  if (check === 'not' || check === 'unsure') out.push({ code: check });
  const near = last && plan.target > 0 && plan.start > plan.target && last.f.grams <= plan.target * 1.03;
  if (near) out.push({ code: 'near' });
  else if (isDate(plan.revisitBy) && dayNo(plan.revisitBy) - dayNo(today) <= 14 && check !== 'down') out.push({ code: 'revisit', date: plan.revisitBy });
  const next = nextWeighing(doc, animal, today);
  if (next && next <= today) out.push({ code: 'weigh', first: !homeSeries(doc, animal).length, date: next });
  return out;
}
