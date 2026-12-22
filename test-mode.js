/* Test mode: try anything without keeping it. While it's on, everything the app saves goes to memory only, on top
   of your real data, and Google Drive is paused (see drive.js). Leaving, or reloading, brings back the real data
   as it was. The switch belongs to this tab, so a new visit always starts in normal mode. */
const TEST = (() => {
  const KEY = 'sketchquest.test';
  let on = false; try { on = sessionStorage.getItem(KEY) === '1'; } catch (e) {}
  /* Reloads, so nothing already running can cross between real and test data. */
  function set(v) {
    try { v ? sessionStorage.setItem(KEY, '1') : sessionStorage.removeItem(KEY); } catch (e) { return false; }
    location.reload(); return true;
  }
  const mem = new Map();
  /* Stands in for localStorage. */
  const ls = !on ? {getItem: k => localStorage.getItem(k), setItem: (k, v) => localStorage.setItem(k, v), removeItem: k => localStorage.removeItem(k)}
    : {getItem: k => mem.has(k) ? mem.get(k) : localStorage.getItem(k), setItem: (k, v) => { mem.set(k, String(v)); }, removeItem: k => { mem.set(k, null); }};
  /* Wraps one IndexedDB store: {put, get, del, all} and maybe clear. */
  function layer(base) {
    if (!on) return base;
    const m = new Map(); let cleared = false; // id -> value, or null when deleted
    return {
      put: async v => { for (const x of [].concat(v)) m.set(x.id, x); },
      get: async id => m.has(id) ? m.get(id) || undefined : cleared ? undefined : base.get(id),
      del: async id => { m.set(id, null); },
      clear: async () => { m.clear(); cleared = true; },
      all: async () => { const l = cleared ? [] : await base.all() || []; return [...l.filter(x => !m.has(x.id)), ...[...m.values()].filter(Boolean)]; }
    };
  }
  return {on, set, ls, layer};
})();
