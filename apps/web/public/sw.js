/* eslint-disable no-undef */

// Les assets JS/CSS ont des noms hachés par Vite (nouveau contenu = nouveau nom).
// Le cache HTTP du navigateur suffit — le SW ne les met plus en cache-first
// pour éviter de servir des fichiers obsolètes après un déploiement.
const CACHE_NAME = 'cpi-static-v14';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.map((k) => caches.delete(k)))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (request.method !== 'GET') return;
  if (url.pathname.startsWith('/hcgi/')) return;
  if (url.origin !== self.location.origin) return;

  // Navigation requests (HTML pages) — toujours réseau, jamais cache
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(() =>
        caches.match('/') ||
        new Response(
          '<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CPI Immobilier — Hors ligne</title><style>body{font-family:sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;background:#f8f4f0}div{text-align:center;padding:2rem}h1{color:#8B1A1A}p{color:#666}</style></head><body><div><h1>CPI Immobilier</h1><p>Connexion requise pour accéder au site.</p><button onclick="location.reload()">Réessayer</button></div></body></html>',
          { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
        )
      )
    );
    return;
  }

  // JS, CSS, fonts, images — on laisse le cache HTTP du navigateur gérer.
  // Les fichiers JS/CSS ont des noms hachés par Vite donc pas de risque de stale.
  // On ne répond pas → le navigateur utilise son cache HTTP natif (plus fiable).
});

self.addEventListener('push', (event) => {
  const data = event.data ? event.data.json() : {};
  event.waitUntil(
    self.registration.showNotification(data.title || 'CPI Immobilier', {
      body: data.body || '',
      icon: '/favicon.ico',
      badge: '/favicon.ico',
      data: { url: data.url || '/' },
      tag: 'cpi-notification',
      requireInteraction: false,
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = event.notification.data?.url || '/';
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          client.focus();
          client.navigate(url);
          return;
        }
      }
      if (clients.openWindow) return clients.openWindow(url);
    })
  );
});
