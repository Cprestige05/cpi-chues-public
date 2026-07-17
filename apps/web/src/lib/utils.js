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
