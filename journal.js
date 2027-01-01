/*
  Pets: the journal, what is coming up, and calendar files. No DOM and no
  network, so it can be tested with `node --test`.

  Records: journal { animal, type, title, date, time, text, next, done }
  - A date in the future is something booked.
  - `next` is a reminder. It is over when `done` is 'y', or when a later entry of
    the same type and heading exists. Two different vaccines never replace each other.
*/
import { TYPES } from './fields.js';
import * as wt from './weight.js';

const str = (v) => String(v ?? '').trim();
const same = (a, b) => str(a).toLowerCase() === str(b).toLowerCase();
const isTime = (v) => /^([01]\d|2[0-3]):[0-5]\d$/.test(v || '');
export const typeName = (id) => (TYPES.find((t) => t[0] === id) || ['', 'Annat'])[1];
export const heading = (r) => str(r.f.title) || typeName(r.f.type);

// The latest first. Without an animal: everyone's.
export function entries(doc, animal = '', type = '') {
  return doc.records.filter((r) => r.kind === 'journal' && wt.isDate(r.f.date) && (!animal || r.f.animal === animal) && (!type || r.f.type === type))
    .sort((a, b) => (a.f.date + str(a.f.time) + a.id < b.f.date + str(b.f.time) + b.id ? 1 : -1));
}
const isOver = (doc, r) => r.f.done === 'y' || doc.records.some((x) => x.kind === 'journal' && x.id !== r.id && x.f.animal === r.f.animal && x.f.type === r.f.type && same(x.f.title, r.f.title) && x.f.date > r.f.date);

// An insurance is renewed every year, so a date that has passed means the same day next time.
function yearly(date, today) {
  let y = Math.max(Number(date.slice(0, 4)), Number(today.slice(0, 4)));
  const on = (n) => (wt.isDate(n + date.slice(4)) ? n + date.slice(4) : n + '-02-28');
  if (on(y) < today) y++;
  return on(y);
}
/*
  What is coming up, and reminders that have passed without being done, in order:
  [{ id, animal, date, time, title, kind, yearly }], kind 'booked' | 'next' | 'insurance' | 'revisit'.
*/
export function events(doc, today) {
  // Something dated today is booked if it has a time or was written before today. Otherwise it has just happened.
  const out = [], midnight = new Date(today + 'T00:00:00').getTime(), written = (r) => (r.m && r.m.date && r.m.date[0]) || 0;
  doc.records.filter((a) => a.kind === 'animal' && a.f.archived !== 'y').forEach((a) => {
    const add = (id, kind, date, title, o) => out.push(Object.assign({ id, animal: a.id, kind, date, time: '', title: str(a.f.name) + ': ' + title }, o));
    entries(doc, a.id).forEach((r) => {
      const what = heading(r);
      if (r.f.date > today || (r.f.date === today && (isTime(r.f.time) || written(r) < midnight))) add(r.id, 'booked', r.f.date, what, { time: isTime(r.f.time) ? r.f.time : '' });
      if (wt.isDate(r.f.next) && !isOver(doc, r)) add(r.id, 'next', r.f.next, what);
    });
    if (wt.isDate(a.f.insRenewal)) add(a.id, 'insurance', yearly(a.f.insRenewal, today), 'försäkringen förnyas', { yearly: true });
    const back = wt.planOf(doc, a.id).revisitBy;
    if (wt.isDate(back) && back >= today) add('plan-' + a.id, 'revisit', back, 'återbesök senast');
  });
  return out.sort((x, y) => (x.date + x.time + x.title < y.date + y.time + y.title ? -1 : 1));
}
// For the first page. The return visit in the weight plan has a notice of its own (weight.js).
export const soon = (doc, today) => events(doc, today).filter((e) => e.kind !== 'revisit' && wt.dayNo(e.date) - wt.dayNo(today) <= 14);

// ---------- calendar file (RFC 5545) ----------
const escape = (s) => s.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');
// A line is at most 75 bytes, and a character is never cut in two.
function fold(line) {
  const size = (c) => new TextEncoder().encode(c).length; let out = '', n = 0;
  for (const c of line) { if (n + size(c) > 74) { out += '\r\n '; n = 1; } out += c; n += size(c); }
  return out;
}
const utc = (d) => d.toISOString().replace(/[-:]|\.\d+/g, '');
/*
  Only the animal and what it is about: a calendar is often shared with more people than the app.
  The same event always gets the same id, so most calendars change it instead of making another.
*/
export function ics(list, now = new Date()) {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Pets//SV', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  const alarm = (trigger, title) => lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + title, 'TRIGGER:' + trigger, 'END:VALARM');
  list.forEach((e) => {
    const title = escape(e.title), day = (v) => v.replace(/-/g, ''), start = e.time && new Date(e.date + 'T' + e.time + ':00');
    lines.push('BEGIN:VEVENT', 'UID:' + e.kind + '-' + e.id + '@pets', 'DTSTAMP:' + utc(now), 'SEQUENCE:' + Math.floor(now.getTime() / 1000 - 1.7e9), 'SUMMARY:' + title);
    if (start) lines.push('DTSTART:' + utc(start), 'DTEND:' + utc(new Date(start.getTime() + 3600000)));
    else lines.push('DTSTART;VALUE=DATE:' + day(e.date), 'DTEND;VALUE=DATE:' + day(wt.addDays(e.date, 1)), 'TRANSP:TRANSPARENT');
    if (e.yearly) lines.push('RRULE:FREQ=YEARLY');
    // A whole day starts at midnight: these are nine in the morning a week before and the day before.
    if (start) { alarm('-P1D', title); alarm('-PT2H', title); } else { alarm('-P6DT15H', title); alarm('-PT15H', title); }
    lines.push('END:VEVENT');
  });
  return lines.concat('END:VCALENDAR').map(fold).join('\r\n') + '\r\n';
}
