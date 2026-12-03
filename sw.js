/* Sumer — service worker : cache hors-ligne (stale-while-revalidate) */
const VERSION = 'sumer-v10';
const ASSETS = ['./', 'index.html', 'manifest.webmanifest', 'css/styles.css', 'js/engine.js', 'js/fr2sux.js', 'js/speech.js', 'js/app.js',
  'data/lexicon.js', 'data/lexicon-extra.js', 'data/lex-verbes1.js', 'data/lex-verbes2.js', 'data/lex-nature.js', 'data/lex-societe.js', 'data/lex-gram.js', 'fonts/NotoSansCuneiform-Regular.ttf', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png',
  'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-32.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => {
    const net = fetch(req).then(res => { if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); } return res; }).catch(() => hit);
    return hit || net;
  }));
});
