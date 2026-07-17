
import React from 'react';
import ReactDOM from 'react-dom/client';
import { MotionConfig } from 'framer-motion';
import App from '@/App';
import '@/index.css';

const container = document.getElementById('root');
const isPrerendered = container.getAttribute('data-prerendered') === 'true';

const app = (
	<MotionConfig reducedMotion="user">
		<App />
	</MotionConfig>
);

// Les pages publiques pré-rendues (cf. apps/web/tools/run-prerender.js) sont marquées
// data-prerendered="true" sur #root — on les hydrate au lieu de les re-render à vide,
// pour éviter un flash de contenu vide pendant le chargement du bundle JS.
if (isPrerendered) {
	ReactDOM.hydrateRoot(container, app);
} else {
	ReactDOM.createRoot(container).render(app);
}

// ── Service Worker : nettoyage unique puis enregistrement ──
const SW_CLEAN_KEY = 'cpi_sw_v3_clean';

if ('serviceWorker' in navigator) {
  const alreadyClean = localStorage.getItem(SW_CLEAN_KEY);

  if (!alreadyClean) {
    // First visit after a new deployment: kill any old SW + caches, then reload once.
    Promise.all([
      navigator.serviceWorker.getRegistrations(),
      caches.keys(),
    ])
      .then(([regs, cacheKeys]) => {
        const oldCaches = cacheKeys.filter((k) => k !== 'cpi-static-v3');
        return Promise.all([
          ...regs.map((r) => r.unregister()),
          ...oldCaches.map((k) => caches.delete(k)),
        ]).then(() => {
          localStorage.setItem(SW_CLEAN_KEY, '1');
          if (regs.length > 0 || oldCaches.length > 0) {
            // Old SW or stale cache found — reload for a clean start (happens once)
            window.location.reload();
          } else {
            registerSW();
          }
        });
      })
      .catch(() => {
        localStorage.setItem(SW_CLEAN_KEY, '1');
        registerSW();
      });
  } else {
    registerSW();
  }
}

function registerSW() {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => console.log('[SW] Enregistré:', reg.scope))
      .catch((err) => console.warn('[SW] Erreur:', err));
  });
}
