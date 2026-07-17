#!/usr/bin/env node
// run-prerender.js — Pré-rend les pages publiques listées dans .prerender-routes.json
// en visitant le build déjà généré (dist/apps/web) via un vrai navigateur headless
// (Puppeteer), puis en écrivant le HTML final capturé à la place du shell vide.
//
// Conçu pour être non bloquant : toute erreur sur une route individuelle est loguée
// et n'interrompt pas les autres. Si le script entier échoue, le dist/ issu du
// `vite build` classique reste intact et déployable tel quel (voir package.json:
// "prerender" est chaîné avec `||` dans "build").
//
// Variable d'env PRERENDER_SINGLE_ROUTE=/  → ne pré-rend que cette route (pour test).

import { readFileSync, mkdirSync, writeFileSync, existsSync, copyFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import puppeteer from 'puppeteer';
import { preview } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, '../../../dist/apps/web');
const ROUTES_FILE = path.resolve(__dirname, '../.prerender-routes.json');
const PAGE_TIMEOUT_MS = 15000;

function loadRoutes() {
	const single = process.env.PRERENDER_SINGLE_ROUTE;
	if (single) return [single];

	if (!existsSync(ROUTES_FILE)) {
		console.warn(`[prerender] ${ROUTES_FILE} introuvable — rien à pré-rendre.`);
		return [];
	}
	try {
		return JSON.parse(readFileSync(ROUTES_FILE, 'utf-8'));
	} catch (err) {
		console.warn(`[prerender] Impossible de lire ${ROUTES_FILE} (${err.message}) — rien à pré-rendre.`);
		return [];
	}
}

function routeToOutputPath(route) {
	const clean = route === '/' ? '' : route;
	return path.join(DIST_DIR, clean, 'index.html');
}

const LAUNCH_ARGS = ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu', '--disable-dev-shm-usage'];

async function launchBrowser() {
	return puppeteer.launch({ headless: true, args: LAUNCH_ARGS });
}

async function prerenderRoute(browser, baseUrl, route) {
	const page = await browser.newPage();
	try {
		await page.setViewport({ width: 1280, height: 900 });
		const url = `${baseUrl}${route}`;
		await page.goto(url, { waitUntil: 'networkidle0', timeout: PAGE_TIMEOUT_MS });

		// Attend que React ait monté du contenu réel (pas juste le shell de chargement).
		await page.waitForSelector('main, #root > *', { timeout: PAGE_TIMEOUT_MS }).catch(() => {});

		// Marque le contenu comme pré-rendu pour que main.jsx choisisse hydrateRoot().
		await page.evaluate(() => {
			const root = document.getElementById('root');
			if (root) root.setAttribute('data-prerendered', 'true');
		});

		const html = await page.evaluate(() => '<!doctype html>\n' + document.documentElement.outerHTML);

		const outPath = routeToOutputPath(route);
		mkdirSync(path.dirname(outPath), { recursive: true });
		writeFileSync(outPath, html);

		console.log(`[prerender] ✓ ${route} → ${path.relative(DIST_DIR, outPath)} (${(html.length / 1024).toFixed(1)} ko)`);
		return true;
	} catch (err) {
		console.warn(`[prerender] ✗ ${route} échoué : ${err.message}`);
		return false;
	} finally {
		await page.close().catch(() => {});
	}
}

async function main() {
	const routes = loadRoutes();
	if (routes.length === 0) {
		console.log('[prerender] Aucune route à pré-rendre, arrêt.');
		return;
	}

	if (!existsSync(DIST_DIR)) {
		throw new Error(`Dossier de build introuvable : ${DIST_DIR} (lancer "vite build" avant le prerendering)`);
	}

	// Préserve une copie du shell CSR d'origine (avant toute réécriture par le
	// prerendering) — c'est elle que nginx doit servir pour le fallback SPA des
	// routes non pré-rendues (dashboard, admin...), jamais le index.html pré-rendu
	// de la home (qui contient data-prerendered="true" et un DOM spécifique à "/").
	const shellSrc = path.join(DIST_DIR, 'index.html');
	const shellDest = path.join(DIST_DIR, 'app-shell.html');
	copyFileSync(shellSrc, shellDest);
	console.log(`[prerender] Shell CSR préservé → app-shell.html (fallback SPA des routes non pré-rendues)`);

	// Le client PocketBase (apps/web/src/lib/pocketbaseClient.js) utilise une URL
	// relative ("/hcgi/platform"), pensée pour être servie derrière le même nginx
	// que le frontend en production. Le serveur de preview local ne fait pas ce
	// proxy par défaut — sans ça, tous les appels PocketBase échoueraient pendant
	// le prerendering et chaque page retomberait sur son contenu de secours statique
	// au lieu des vraies données (déjà constaté : FAQ figée sur l'ancien fallback).
	const PB_PROXY_TARGET = process.env.PRERENDER_PB_PROXY || 'https://cpi-chues.com';

	console.log(`[prerender] Démarrage du serveur de prévisualisation local (proxy PocketBase → ${PB_PROXY_TARGET})...`);
	const previewServer = await preview({
		root: path.resolve(__dirname, '..'),
		build: { outDir: DIST_DIR },
		preview: {
			port: 0,
			strictPort: false,
			host: '127.0.0.1',
			proxy: {
				'/hcgi/platform': {
					target: PB_PROXY_TARGET,
					changeOrigin: true,
				},
			},
		},
	});
	const resolvedUrl = previewServer.resolvedUrls.local[0].replace(/\/$/, '');
	console.log(`[prerender] Serveur local prêt sur ${resolvedUrl}`);

	// Relance préventive du navigateur tous les N pages pour limiter l'accumulation
	// mémoire observée dans cet environnement (le process Chrome peut se déconnecter
	// après plusieurs dizaines d'onglets séquentiels).
	const RESTART_EVERY = 10;

	let browser = await launchBrowser();
	let success = 0;
	let failed = 0;

	try {
		for (let i = 0; i < routes.length; i++) {
			const route = routes[i];

			if (!browser.connected) {
				console.warn('[prerender] Navigateur déconnecté, relance...');
				await browser.close().catch(() => {});
				browser = await launchBrowser();
			}

			let ok;
			try {
				ok = await prerenderRoute(browser, resolvedUrl, route);
			} catch (err) {
				// Crash du navigateur en cours de route : on relance et on retente une fois.
				console.warn(`[prerender] Erreur navigateur sur ${route} (${err.message}), relance et nouvel essai...`);
				await browser.close().catch(() => {});
				browser = await launchBrowser();
				ok = await prerenderRoute(browser, resolvedUrl, route).catch(() => false);
			}
			if (ok) success++; else failed++;

			if ((i + 1) % RESTART_EVERY === 0 && i + 1 < routes.length) {
				await browser.close().catch(() => {});
				browser = await launchBrowser();
			}
		}
	} finally {
		await browser.close().catch(() => {});
		await new Promise((resolve) => previewServer.httpServer.close(resolve));
	}

	console.log(`[prerender] Terminé : ${success} réussies, ${failed} échouées sur ${routes.length} routes.`);
	if (success === 0 && routes.length > 0) {
		throw new Error('Aucune route pré-rendue avec succès.');
	}
}

main().catch(err => {
	console.error('[prerender] Erreur fatale :', err);
	process.exit(1);
});
