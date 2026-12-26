'use strict';
/* Funke ohne Internet. VERSION und DATEIEN schreibt «node version.js».
   Im Netz: alles aus dem Speicher, eine neue Version kommt als Ganzes.
   Auf dem Mac mit eigenem Server: immer frisch, der Speicher ist nur der Rückfall. */
const VERSION = '1cb8941fe0';
const DATEIEN = ['./', 'css/app.css', 'icons/apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon.svg', 'js/chess-engine.js', 'js/chess.js', 'js/core.js', 'js/data.js', 'js/focus.js', 'js/games.js', 'js/learn.js', 'js/music.js', 'js/poetry.js', 'js/stats.js', 'js/today.js', 'js/write.js', 'manifest.webmanifest'];
const NAME = 'funke-' + VERSION, LOCAL = /^(localhost|127\.0\.0\.1)$/.test(self.location.hostname);

self.addEventListener('install', e => {
  if (LOCAL || !self.registration.active) self.skipWaiting();
  e.waitUntil(caches.open(NAME).then(c => c.addAll(DATEIEN.map(u => new Request(u, { cache: 'reload' })))));
});
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(ks => Promise.all(ks.filter(k => k.startsWith('funke-') && k !== NAME).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });

async function kept(req) { const c = await caches.open(NAME); return (await c.match(req, { ignoreSearch: true })) || (req.mode === 'navigate' ? c.match('./') : undefined); }
async function fresh(req) {
  try { const r = await fetch(req); if (r.ok) { const c = await caches.open(NAME); c.put(req, r.clone()); } return r; }
  catch (e) { const r = await kept(req); if (r) return r; throw e; }
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== self.location.origin || u.pathname.includes('/api/')) return;
  e.respondWith(LOCAL ? fresh(e.request) : kept(e.request).then(r => r || fetch(e.request)));
});
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window' }).then(l => (l[0] ? l[0].focus() : self.clients.openWindow('./')))); });
