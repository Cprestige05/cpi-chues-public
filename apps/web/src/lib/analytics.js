/* ── Plausible custom events ─────────────────────────────────────────────
   window.plausible est injecté par le script chargé dans index.html.
   Peut être absent (bloqueur de pub, script pas encore chargé) — toujours
   garder ces appels silencieux et non bloquants. */

export function trackEvent(name, props) {
	try {
		if (typeof window !== 'undefined' && typeof window.plausible === 'function') {
			window.plausible(name, props ? { props } : undefined);
		}
	} catch {
		// jamais bloquant pour l'UX
	}
}
