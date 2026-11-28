/* RumahKas — Service Worker
   - Hanya menyimpan "kerangka" aplikasi (halaman, ikon, manifest) agar cepat & tetap terbuka saat sinyal putus.
   - TIDAK pernah menyimpan data keuangan: permintaan ke Supabase (domain lain) tidak disentuh.
   - Halaman selalu diambil dari internet lebih dulu, jadi update di GitHub/Vercel langsung terpakai. */
const VERSION = 'rumahkas-v2.3';
const SHELL = ['/', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // Supabase, font, dll. tidak di-cache

  // Halaman: internet dulu, cadangan dari cache bila offline
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put('/', copy)); }
          return res;
        })
        .catch(() => caches.match('/').then((m) => m || Response.error()))
    );
    return;
  }

  // Ikon & manifest: cache dulu
  if (url.pathname.startsWith('/icons/') || url.pathname === '/manifest.webmanifest') {
    e.respondWith(caches.match(req).then((m) => m || fetch(req)));
  }
});
