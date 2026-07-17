#!/usr/bin/env node
// generate-prerender-routes.js — Construit la liste des URLs publiques à pré-rendre.
// Écrit apps/web/.prerender-routes.json, consommé par run-prerender.js.
// Non bloquant : si PocketBase est injoignable, on continue sans les routes dynamiques
// concernées plutôt que de faire échouer le build.

import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import PocketBase from 'pocketbase';
import { slugifyProgram } from '../src/lib/utils.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Même logique que ActualitesPage.jsx (export const slugify) — dupliquée ici pour
// éviter d'importer un fichier .jsx (react-helmet/framer-motion) dans ce script Node pur.
const slugifyNews = (str = '') =>
	str.toLowerCase()
		.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');

const PB_URL = process.env.PRERENDER_PB_URL || 'https://cpi-chues.com/hcgi/platform';

const STATIC_ROUTES = [
	'/',
	'/villas',
	'/villas/f3',
	'/villas/f4',
	'/villas/f4-r1',
	'/parcelles',
	'/parcelle-construction',
	'/programmes',
	'/financement',
	'/simulateur',
	'/comment-ca-marche',
	'/faq',
	'/actualites',
	'/about',
	'/contact',
	'/logement-enseignant-senegal',
];

const REGIONS = [
	'dakar', 'thies', 'diourbel', 'saint-louis', 'kaolack', 'ziguinchor',
	'louga', 'fatick', 'kolda', 'tambacounda', 'matam', 'kaffrine',
	'sedhiou', 'kedougou',
];

// Collection PocketBase 'programs' : pas de champ slug stocké, le slug est calculé
// côté client à partir du titre (cf. ProgramDetailPage.jsx → slugifyProgram(titre)).
async function fetchProgramSlugs(pb) {
	try {
		const records = await pb.collection('programs').getFullList({ fields: 'titre,title', batch: 200 });
		return records
			.map(r => slugifyProgram(r.titre || r.title || ''))
			.filter(Boolean);
	} catch (err) {
		console.warn(`[prerender-routes] PocketBase injoignable pour "programs" (${err.message}). Routes /programmes/:slug ignorées pour ce build.`);
		return [];
	}
}

// Collection PocketBase 'news' (route publique /actualites/:slug) : utilise le champ
// slug s'il existe, sinon le même fallback que ActualiteDetailPage.jsx (slugify(titre)).
async function fetchNewsSlugs(pb) {
	try {
		const records = await pb.collection('news').getFullList({ fields: 'titre,title,slug', batch: 200 });
		return records
			.map(r => r.slug || slugifyNews(r.titre || r.title || ''))
			.filter(Boolean);
	} catch (err) {
		console.warn(`[prerender-routes] PocketBase injoignable pour "news" (${err.message}). Routes /actualites/:slug ignorées pour ce build.`);
		return [];
	}
}

async function main() {
	const pb = new PocketBase(PB_URL);

	const regionRoutes = REGIONS.map(r => `/logement-enseignant-${r}`);
	const [programmeSlugs, actualiteSlugs] = await Promise.all([
		fetchProgramSlugs(pb),
		fetchNewsSlugs(pb),
	]);

	const routes = [
		...STATIC_ROUTES,
		...regionRoutes,
		...programmeSlugs.map(s => `/programmes/${s}`),
		...actualiteSlugs.map(s => `/actualites/${s}`),
	];

	const outPath = path.resolve(__dirname, '../.prerender-routes.json');
	writeFileSync(outPath, JSON.stringify(routes, null, 2));

	console.log(`[prerender-routes] ${routes.length} routes générées (${STATIC_ROUTES.length} statiques, ${regionRoutes.length} régions, ${programmeSlugs.length} programmes, ${actualiteSlugs.length} actualités) → ${outPath}`);
}

main().catch(err => {
	console.error('[prerender-routes] Erreur inattendue, routes statiques uniquement en fallback:', err);
	const outPath = path.resolve(__dirname, '../.prerender-routes.json');
	writeFileSync(outPath, JSON.stringify(STATIC_ROUTES, null, 2));
	process.exit(0); // non bloquant
});
