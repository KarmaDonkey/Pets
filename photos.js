/*
  The photos in the sitter's instructions. They are too big for pets.json, so each
  is a file of its own in OneDrive: photos/<id>.jpg in the Pets folder. A copy is
  kept in the cache 'pets-photos' so that a sheet can be made offline. On a
  borrowed computer they are only in memory.
  What has not reached OneDrive yet is in `waiting`: { id: 'put' | 'del' }.
*/
import { guest, box } from './guest.js';

const CACHE = 'pets-photos', WAITING = 'pets.photos.waiting';
const memory = new Map(), at = (id) => new URL('./photos/' + encodeURIComponent(id) + '.jpg', location.href).href;
let waiting = {}; try { waiting = JSON.parse(box.getItem(WAITING)) || {}; } catch (e) { /* ignore */ }
const file = (id) => 'photos/' + id + '.jpg';
function keep() { try { box.setItem(WAITING, JSON.stringify(waiting)); } catch (e) { /* ignore */ } }
export const anyWaiting = () => Object.keys(waiting).length > 0;

async function saveHere(id, blob) {
  memory.set(id, blob);
  if (guest) return true;
  try { await (await caches.open(CACHE)).put(at(id), new Response(blob, { headers: { 'Content-Type': 'image/jpeg' } })); return true; } catch (e) { return false; }
}
// False if it could not be stored on the device; it is still uploaded if the app stays open.
export async function put(id, blob) { const ok = await saveHere(id, blob); waiting[id] = 'put'; keep(); return ok; }
export async function drop(id) {
  memory.delete(id); waiting[id] = 'del'; keep();
  if (!guest) try { await (await caches.open(CACHE)).delete(at(id)); } catch (e) { /* ignore */ }
}
async function here(id) {
  if (memory.has(id)) return memory.get(id);
  if (guest) return null;
  try { const r = await (await caches.open(CACHE)).match(at(id)); if (r) { const b = await r.blob(); memory.set(id, b); return b; } } catch (e) { /* ignore */ }
  return null;
}
// null when it is neither here nor in OneDrive.
export async function get(id, od) {
  const mine = await here(id); if (mine) return mine;
  if (!od.connected() || !od.cfg.folder || navigator.onLine === false) return null;
  try { const b = await od.readBlob(od.cfg.folder, file(id)); if (b) await saveHere(id, b); return b; } catch (e) { return null; }
}
let running = null;
export function upload(od) {
  running = running || (async () => {
    for (const id of Object.keys(waiting)) {
      const what = waiting[id];
      if (what === 'put') { const b = await here(id); if (b) await od.writeBlob(od.cfg.folder, file(id), b); } else await od.deleteFile(od.cfg.folder, file(id));
      if (waiting[id] === what) { delete waiting[id]; keep(); }
    }
  })().finally(() => { running = null; });
  return running;
}
// Photos someone else has removed are not kept here either.
export async function prune(ids) {
  if (guest) return;
  try { const c = await caches.open(CACHE), ok = new Set(ids.concat(Object.keys(waiting)).map(at)); for (const r of await c.keys()) if (!ok.has(r.url)) await c.delete(r); } catch (e) { /* ignore */ }
}
export function forget() { memory.clear(); waiting = {}; }
