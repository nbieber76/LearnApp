// Netz zuerst, damit Updates sofort ankommen. Ohne Netz kommt die letzte Fassung aus dem Speicher.
const C = 'learnapp-1';
const D = ['./', 'app.css', 'manifest.webmanifest', 'js/app.js', 'js/kern.js', 'js/sync.js', 'js/bild.js', 'icons/icon-192.png',
  ...['plan', 'vokabeln', 'grammatik', 'texte'].map(n => `content/franzoesisch/${n}.json`)];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(D)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('learnapp-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(C).then(c => c.put(e.request, k))); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || Response.error())));
});
