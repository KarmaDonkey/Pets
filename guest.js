/*
  "Inte min dator": for a borrowed or public computer. The common rule is in
  projekt-nav, konventioner/familjeappar.md ("Nödåtkomst utan telefon").

  Everything Pets keeps on a device goes through `box`. In this mode it is only
  in memory, so there is nothing to clean up if the tab is closed or crashes.
  Only the choice itself and what is needed to come back from Microsoft's
  sign-in page are in sessionStorage, which belongs to the tab.
*/
const FLAG = 'pets.guest';
export const guest = (() => { try { return sessionStorage.getItem(FLAG) === '1'; } catch (e) { return false; } })();

const memory = new Map();
export const box = guest ? {
  getItem: (k) => (memory.has(k) ? memory.get(k) : null),
  setItem: (k, v) => { memory.set(k, String(v)); },
  removeItem: (k) => { memory.delete(k); }
} : {
  getItem: (k) => localStorage.getItem(k),
  setItem: (k, v) => localStorage.setItem(k, v),
  removeItem: (k) => localStorage.removeItem(k)
};

// Removes everything Pets has saved in this browser, and nothing from the other apps on the same address.
// At start the answer from the sign-in page is still needed: { session: false }.
export async function wipe({ session = true } = {}) {
  memory.clear();
  for (const s of session ? ['localStorage', 'sessionStorage'] : ['localStorage']) {
    try { Object.keys(window[s]).filter((k) => k.startsWith('pets.') && k !== FLAG).forEach((k) => window[s].removeItem(k)); } catch (e) { /* ignore */ }
  }
  try {
    const here = new URL('./', location.href).href;
    for (const r of await navigator.serviceWorker.getRegistrations()) if (r.scope === here) await r.unregister();
  } catch (e) { /* ignore */ }
  try { for (const k of await caches.keys()) if (k.startsWith('pets-')) await caches.delete(k); } catch (e) { /* ignore */ }
}
export async function setGuest(on) {
  if (on) { sessionStorage.setItem(FLAG, '1'); await wipe(); } else sessionStorage.removeItem(FLAG);
}
