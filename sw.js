// Network first, cache as backup so the app still opens offline. The app's own files are always checked with the server (no-cache),
// because the browser may keep each for 10 minutes, and after an update a new page would run with old scripts and styles.
const C = 'sq-v1';
self.addEventListener('install', e => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== location.origin && !u.hostname.startsWith('fonts.g')) return; // never cache Google sign-in or Drive
  e.respondWith(fetch(r, u.origin === location.origin ? {cache: 'no-cache'} : undefined).then(res => { if (res.ok) { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); } return res; }).catch(() => caches.match(r)));
});
