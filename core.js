/*
  Pets: data model and merging. No DOM and no network, so it can be tested
  with `node --test`.

  A document is { app, schema, records, deleted }.
  - records: { id, kind, f: { field: value }, m: { field: [time, who] } }
    Every field has its own stamp, so two people can change different fields of
    the same animal at the same time without losing anything.
  - deleted: { id: time }. A record changed after it was deleted comes back.
  Fields, kinds and values this version does not know are kept as they are.
*/
export const APP = 'pets';
export const SCHEMA = 1;
const TOMBSTONE_MS = 180 * 24 * 3600 * 1000;

const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
export function emptyDoc() { return { app: APP, schema: SCHEMA, records: [], deleted: {} }; }
export function newId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }

// Same content always gives the same text, whatever order the keys came in.
export function canon(v) {
  if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
  if (isObj(v)) return '{' + Object.keys(v).sort().filter((k) => v[k] !== undefined).map((k) => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}';
  return JSON.stringify(v === undefined ? null : v);
}
export function sameDoc(a, b) { return canon(a) === canon(b); }

// Checks a file before it is used. Throws rather than guessing: a file that
// cannot be read must never be replaced by what happens to be on this phone.
export function checkDoc(d) {
  if (!isObj(d) || d.app !== APP || !Array.isArray(d.records)) throw Object.assign(new Error('bad_file'), { code: 'bad_file' });
  if (!(d.schema <= SCHEMA)) throw Object.assign(new Error('newer_file'), { code: 'newer_file' });
  return d;
}

function stamp(rec, field) { const s = isObj(rec.m) && rec.m[field]; return Array.isArray(s) && Number.isFinite(s[0]) ? s : [0, '']; }
export function lastChange(rec) {
  let best = [0, ''];
  Object.keys(rec.f || {}).forEach((k) => { const s = stamp(rec, k); if (s[0] > best[0]) best = s; });
  return { time: best[0], who: String(best[1] || '') };
}

function mergeRecord(a, b) {
  const out = Object.assign({}, b, a, { f: {}, m: {} });
  new Set([...Object.keys(a.f || {}), ...Object.keys(b.f || {})]).forEach((k) => {
    const inA = Object.hasOwn(a.f || {}, k), inB = Object.hasOwn(b.f || {}, k);
    const sa = stamp(a, k), sb = stamp(b, k);
    const useA = !inB || (inA && (sa[0] > sb[0] || (sa[0] === sb[0] && canon([a.f[k], sa]) >= canon([b.f[k], sb]))));
    out.f[k] = useA ? a.f[k] : b.f[k];
    out.m[k] = useA ? sa : sb;
  });
  return out;
}

export function merge(a, b, now = Date.now()) {
  const deleted = {};
  [a.deleted, b.deleted].forEach((d) => Object.keys(d || {}).forEach((id) => {
    const t = Number(d[id]) || 0;
    if (now - t < TOMBSTONE_MS) deleted[id] = Math.max(deleted[id] || 0, t);
  }));
  const byId = new Map();
  [...a.records, ...b.records].forEach((r) => {
    if (!isObj(r) || typeof r.id !== 'string') return;
    byId.set(r.id, byId.has(r.id) ? mergeRecord(byId.get(r.id), r) : r);
  });
  const records = [...byId.values()].filter((r) => !(r.id in deleted) || lastChange(r).time > deleted[r.id])
    .sort((x, y) => (x.id < y.id ? -1 : 1));
  return Object.assign({}, b, a, { app: APP, schema: SCHEMA, records, deleted });
}

// Both return a new document. Only fields that really change get a new stamp.
export function setFields(doc, id, kind, changes, who = '', now = Date.now()) {
  const old = doc.records.find((r) => r.id === id) || { id, kind, f: {}, m: {} };
  const rec = Object.assign({}, old, { f: Object.assign({}, old.f), m: Object.assign({}, old.m) });
  let changed = false;
  Object.keys(changes).forEach((k) => {
    if (canon(rec.f[k] ?? '') === canon(changes[k] ?? '')) return;
    // Later than both the previous change and a deletion, even if this phone's clock is behind.
    rec.m[k] = [Math.max(now, stamp(rec, k)[0] + 1, (doc.deleted[id] || 0) + 1), who];
    rec.f[k] = changes[k];
    changed = true;
  });
  if (!changed) return doc;
  return Object.assign({}, doc, { records: doc.records.filter((r) => r.id !== id).concat(rec).sort((x, y) => (x.id < y.id ? -1 : 1)) });
}
export function remove(doc, id, now = Date.now()) {
  const rec = doc.records.find((r) => r.id === id);
  if (!rec) return doc;
  return Object.assign({}, doc, {
    records: doc.records.filter((r) => r.id !== id),
    deleted: Object.assign({}, doc.deleted, { [id]: Math.max(now, lastChange(rec).time) })
  });
}

// ---- invitation links, the same format as Ledger v3.26 and Abroad v2.1 ----
//   <app address>#setup=<Client ID>&folder=<driveId>|<itemId>
export function inviteLink(base, clientId, ref) {
  return base + '#setup=' + encodeURIComponent(clientId) + '&folder=' + encodeURIComponent(ref.driveId + '|' + ref.id);
}
// Returns { ref } or { error: 'other_app' | 'no_link' | 'no_folder' | 'other_client' }.
export function readInvite(text, clientId) {
  const s = String(text || '').trim();
  const path = s.match(/^https?:\/\/[^/\s]+\/([^/#?\s]*)/i);
  if (path && path[1].toLowerCase() !== APP) return { error: 'other_app', app: path[1] };
  const part = (key) => {
    const m = s.match(new RegExp('[#&?]' + key + '=([^&\\s]+)'));
    try { return m ? decodeURIComponent(m[1]) : ''; } catch (e) { return ''; }
  };
  const setup = part('setup'), folder = part('folder');
  if (!setup && !folder) return { error: 'no_link' };
  if (setup && setup.toLowerCase() !== clientId.toLowerCase()) return { error: 'other_client' };
  const ids = folder.split('|'), ok = /^[A-Za-z0-9!_.\-]{1,120}$/;
  if (ids.length !== 2 || !ids.every((i) => ok.test(i))) return { error: 'no_folder' };
  return { ref: { driveId: ids[0], id: ids[1] } };
}

// ---- small helpers for showing things ----
export function telHref(v) { const n = String(v || '').replace(/[^0-9+*#]/g, ''); return n.replace(/\D/g, '').length >= 2 ? 'tel:' + n : ''; }
export function webHref(v) {
  const s = String(v || '').trim();
  if (!s) return '';
  try {
    const u = new URL(/^[a-z][a-z0-9+.\-]*:/i.test(s) ? s : 'https://' + s);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : '';
  } catch (e) { return ''; }
}
export function age(birth, today) {
  const b = /^(\d{4})-(\d\d)-(\d\d)$/.exec(birth || ''), t = /^(\d{4})-(\d\d)-(\d\d)$/.exec(today || '');
  if (!b || !t) return '';
  const months = (t[1] - b[1]) * 12 + (t[2] - b[2]) - (Number(t[3]) < Number(b[3]) ? 1 : 0);
  if (months < 0) return '';
  return months < 24 ? months + (months === 1 ? ' månad' : ' månader') : Math.floor(months / 12) + ' år';
}
export function isPhoto(v) { return typeof v === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(v); }
