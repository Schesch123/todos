/* To Dos – Service Worker: macht die App offline nutzbar.
   Bei jeder Änderung an Dateien VERSION erhöhen, damit das Update ankommt.
   Deine To-dos liegen im localStorage und sind davon nicht betroffen. */
const VERSION = 'todos-v1.22.4';
const DATEIEN = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './pdfjs/pdf.min.mjs',  // PDF-Anzeige (pdf.js, Apache-2.0)
  './pdfjs/pdf.worker.min.mjs',
  './x1.bin',             // optionale Erweiterung (verschlüsselt)
];
const SCHRIFTEN = ['fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSION)
      .then((cache) => cache.addAll(DATEIEN.map((u) => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((namen) => Promise.all(namen.filter((n) => n !== VERSION && n !== 'todos-schriften').map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (SCHRIFTEN.includes(url.hostname)) {
    event.respondWith(
      caches.open('todos-schriften').then((cache) =>
        cache.match(req).then((treffer) => treffer || fetch(req).then((antwort) => {
          if (antwort && (antwort.ok || antwort.type === 'opaque')) cache.put(req, antwort.clone());
          return antwort;
        }).catch(() => Response.error()))
      )
    );
    return;
  }
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.open(VERSION).then((cache) =>
      cache.match(req, { ignoreSearch: true }).then((treffer) => {
        if (treffer) return treffer;
        return fetch(req).then((antwort) => {
          if (antwort && antwort.ok) cache.put(req, antwort.clone());
          return antwort;
        }).catch(() => {
          if (req.mode === 'navigate') return cache.match('./index.html');
          return Response.error();
        });
      })
    )
  );
});
