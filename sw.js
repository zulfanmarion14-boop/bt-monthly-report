/* sw.js — Service worker PWA: aset statis cache-dulu + segarkan di latar; navigasi jaringan-dulu dengan cadangan offline.
 * Permintaan ke Google Apps Script / Google login TIDAK PERNAH di-cache. VERSI & ASET diperbarui oleh tools/build.js. */
const VERSI = 'bt-1.2.0-dd6a135a';
const ASET = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./fonts/pjs-400.woff2",
  "./fonts/pjs-500.woff2",
  "./fonts/pjs-600.woff2",
  "./fonts/pjs-700.woff2",
  "./css/app.css?v=1.2.0-dd6a135a",
  "./js/config.js?v=1.2.0-dd6a135a",
  "./js/ikon.js?v=1.2.0-dd6a135a",
  "./js/qr.js?v=1.2.0-dd6a135a",
  "./js/rapor.js?v=1.2.0-dd6a135a",
  "./js/inti.js?v=1.2.0-dd6a135a",
  "./js/xlsx.js?v=1.2.0-dd6a135a",
  "./js/cetak.js?v=1.2.0-dd6a135a",
  "./js/halaman.js?v=1.2.0-dd6a135a",
  "./js/halaman2.js?v=1.2.0-dd6a135a",
  "./js/mulai.js?v=1.2.0-dd6a135a"
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSI).then((c) => c.addAll(ASET)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== VERSI).map((x) => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;           // GAS, Google login, CDN: lewati
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((r) => { const c = r.clone(); caches.open(VERSI).then((x) => x.put('./index.html', c)); return r; })
      .catch(() => caches.match('./index.html').then((r) => r || caches.match('./'))));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => {
    const jaringan = fetch(req).then((r) => { if (r.ok) { const c = r.clone(); caches.open(VERSI).then((x) => x.put(req, c)); } return r; }).catch(() => hit);
    return hit || jaringan;
  }));
});
