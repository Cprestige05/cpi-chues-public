import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs) {
	return twMerge(clsx(inputs));
}

/**
 * Injecte f_auto,q_auto dans une URL Cloudinary pour servir automatiquement
 * le format le plus léger (WebP/AVIF) et la qualité adaptée au navigateur.
 * Ne touche pas aux URLs non-Cloudinary ou qui ont déjà des transformations.
 */
export function cloudinaryOptimize(url) {
	if (!url || typeof url !== 'string') return url;
	if (!url.includes('res.cloudinary.com') || !url.includes('/upload/')) return url;
	const [base, rest] = url.split('/upload/');
	if (/^[a-z]_[^/]*,/.test(rest) || /^f_auto|^q_auto/.test(rest)) return url;
	return `${base}/upload/f_auto,q_auto/${rest}`;
}

export function slugifyProgram(titre) {
	if (!titre) return '';
	const map = {
		'à':'a','â':'a','ä':'a','á':'a','ã':'a',
		'è':'e','é':'e','ê':'e','ë':'e',
		'î':'i','ï':'i','í':'i','ì':'i',
		'ô':'o','ö':'o','ó':'o','ò':'o','õ':'o',
		'ù':'u','û':'u','ü':'u','ú':'u',
		'ç':'c','ñ':'n','ý':'y',
	};
	return titre
		.toLowerCase()
		.split('')
		.map(c => map[c] !== undefined ? map[c] : c)
		.join('')
		.replace(/[()[\]]/g, '')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '');
}

export function programUrl(program) {
	const slug = slugifyProgram(program?.titre || program?.title || '');
	return slug ? `/programmes/${slug}` : `/programmes/${program?.id}`;
}

/* ── Couche de formatage canonique ──────────────────────────────────────────
 * Source unique pour montants, nombres et dates. Locale fr-SN (Sénégal).
 * Remplace les helpers formatCurrency/fmt/toLocale(...) dupliqués par fichier.
 */

/** Nombre simple avec séparateurs de milliers : « 2 500 ». */
export function formatNumber(n) {
	return new Intl.NumberFormat('fr-FR').format(Number(n) || 0);
}

/** Montant en francs CFA : « 6 500 000 FCFA » (convention dominante du site). */
export function formatXOF(amount) {
	return `${formatNumber(amount)} FCFA`;
}

/** Date longue : « 14 août 2026 ». Renvoie '—' si invalide. */
export function formatDate(date) {
	if (!date) return '—';
	const d = new Date(date);
	if (Number.isNaN(d.getTime())) return '—';
	return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
}

/** Date + heure : « 14 août 2026 à 09:30 ». Renvoie '—' si invalide. */
export function formatDateTime(date) {
	if (!date) return '—';
	const d = new Date(date);
	if (Number.isNaN(d.getTime())) return '—';
	return d.toLocaleString('fr-FR', {
		day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
	});
}
