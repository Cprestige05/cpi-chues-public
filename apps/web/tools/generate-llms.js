#!/usr/bin/env node

import fs from 'fs';
import path from 'path';

const CLEAN_CONTENT_REGEX = {
	comments: /\/\*[\s\S]*?\*\/|\/\/.*$/gm,
	templateLiterals: /`[\s\S]*?`/g,
	strings: /'[^']*'|"[^"]*"/g,
	jsxExpressions: /\{.*?\}/g,
	htmlEntities: {
		quot: /&quot;/g,
		amp: /&amp;/g,
		lt: /&lt;/g,
		gt: /&gt;/g,
		apos: /&apos;/g
	}
};

const EXTRACTION_REGEX = {
	route: /<Route\s+[^>]*>/g,
	path: /path=["']([^"']+)["']/,
	element: /element=\{<(\w+)[^}]*\/?\s*>\}/,
	helmet: /<Helmet[^>]*?>([\s\S]*?)<\/Helmet>/i,
	helmetTest: /<Helmet[\s\S]*?<\/Helmet>/i,
	title: /<title[^>]*?>\s*(.*?)\s*<\/title>/i,
	description: /<meta\s+name=["']description["']\s+content=["'](.*?)["']/i
};

function cleanContent(content) {
	return content
		.replace(CLEAN_CONTENT_REGEX.comments, '')
		.replace(CLEAN_CONTENT_REGEX.templateLiterals, '""')
		.replace(CLEAN_CONTENT_REGEX.strings, '""');
}

function cleanText(text) {
	if (!text) return text;

	return text
		.replace(CLEAN_CONTENT_REGEX.jsxExpressions, '')
		.replace(CLEAN_CONTENT_REGEX.htmlEntities.quot, '"')
		.replace(CLEAN_CONTENT_REGEX.htmlEntities.amp, '&')
		.replace(CLEAN_CONTENT_REGEX.htmlEntities.lt, '<')
		.replace(CLEAN_CONTENT_REGEX.htmlEntities.gt, '>')
		.replace(CLEAN_CONTENT_REGEX.htmlEntities.apos, "'")
		.trim();
}

function extractRoutes(appJsxPath) {
	if (!fs.existsSync(appJsxPath)) return new Map();

	try {
		const content = fs.readFileSync(appJsxPath, 'utf8');
		const routes = new Map();
		const routeMatches = [...content.matchAll(EXTRACTION_REGEX.route)];

		for (const match of routeMatches) {
			const routeTag = match[0];
			const pathMatch = routeTag.match(EXTRACTION_REGEX.path);
			const elementMatch = routeTag.match(EXTRACTION_REGEX.element);
			const isIndex = routeTag.includes('index');

			if (elementMatch) {
				const componentName = elementMatch[1];
				let routePath;

				if (isIndex) {
					routePath = '/';
				} else if (pathMatch) {
					routePath = pathMatch[1].startsWith('/') ? pathMatch[1] : `/${pathMatch[1]}`;
				}

				routes.set(componentName, routePath);
			}
		}

		return routes;
	} catch (error) {
		return new Map();
	}
}

// Liste blanche des seules pages publiques à inclure dans llms.txt
const PUBLIC_PAGES_WHITELIST = new Set([
	'HomePage',
	'LogementEnseignantPage',
	'VillasPage',
	'VillaDetailPage',
	'ParcellePage',
	'ParcelleConstructionPage',
	'ProgramsCatalogPage',
	'ProgramDetailPage',
	'FinancementPage',
	'SimulateurPage',
	'CommentCaMarchePage',
	'FAQPage',
	'AboutPage',
	'ContactPage',
	'ActualitesPage',
	'ActualiteDetailPage',
	'CguPage',
	'ConfidentialitePage',
	'MentionsLegalesPage',
]);

function isPrivatePage(fileName) {
	// Exclure tout ce qui n'est pas dans la liste blanche
	return !PUBLIC_PAGES_WHITELIST.has(fileName);
}

function findReactFiles(dir) {
	return fs.readdirSync(dir)
		.filter(item => !isPrivatePage(path.basename(item, path.extname(item))))
		.map(item => path.join(dir, item));
}

function extractHelmetData(content, filePath, routes) {
	const cleanedContent = cleanContent(content);

	if (!EXTRACTION_REGEX.helmetTest.test(cleanedContent)) {
		return null;
	}

	const helmetMatch = content.match(EXTRACTION_REGEX.helmet);
	if (!helmetMatch) return null;

	const helmetContent = helmetMatch[1];
	const titleMatch = helmetContent.match(EXTRACTION_REGEX.title);
	const descMatch = helmetContent.match(EXTRACTION_REGEX.description);

	const title = cleanText(titleMatch?.[1]);
	const description = cleanText(descMatch?.[1]);

	const fileName = path.basename(filePath, path.extname(filePath));
	const url = routes.length && routes.has(fileName)
		? routes.get(fileName)
		: generateFallbackUrl(fileName);

	return {
		url,
		title: title || 'Untitled Page',
		description: description || 'No description available'
	};
}

function generateFallbackUrl(fileName) {
	const cleanName = fileName.replace(/Page$/, '').toLowerCase();
	return cleanName === 'app' ? '/' : `/${cleanName}`;
}

// Liste statique complète — plus fiable que le parsing JSX dynamique
const STATIC_PAGES = [
	{ url: '/logement-enseignant-senegal', title: 'Logement Enseignant Sénégal — CPI × CHUES Thiès', description: 'Programme logement enseignants Sénégal : villas F3, F4, F4 R+1 et parcelles à Thiès. Financement CBAO, titre foncier. Membres CHUES prioritaires.' },
	{ url: '/', title: 'Villas & Parcelles enseignants Thiès | CPI Immobilier', description: 'Villas & parcelles pour enseignants du Sénégal à Thiès. Financement CBAO, titre foncier garanti. Programme CPI × CHUES — F3 dès 29,7M FCFA.' },
	{ url: '/villas', title: 'Villas enseignants Thiès — F3, F4, F4 R+1 | CPI', description: 'Villas enseignants à Thiès — F3 dès 29,7M, F4 dès 35,4M, F4 R+1 dès 48,2M FCFA. Clé en main, titre foncier individuel, financement CBAO 25 ans.' },
	{ url: '/villas/f3', title: 'Villa F3 pour enseignants — Programme CHUES Thiès | CPI', description: 'Villa F3 85 m², 2 chambres, clé en main à Ngolfagnick Thiès. Dès 29 700 000 FCFA. Financement CBAO, titre foncier individuel.' },
	{ url: '/villas/f4', title: 'Villa F4 RDC pour enseignants — Programme CHUES Thiès | CPI', description: 'Villa F4 RDC 110 m², 3 chambres, suite parentale, jardin privatif. Dès 35 400 000 FCFA. Financement CBAO, titre foncier.' },
	{ url: '/villas/f4-r1', title: 'Villa F4 R+1 pour enseignants — Programme CHUES Thiès | CPI', description: 'Villa F4 R+1 130 m², 4 chambres, terrasse, 2 niveaux. Dès 48 200 000 FCFA. Financement CBAO, titre foncier individuel.' },
	{ url: '/parcelles', title: 'Terrain enseignant Thiès — Parcelles viabilisées | CPI', description: 'Parcelles viabilisées 200-225 m² à Ngolfagnick Thiès pour enseignants CHUES. Titre foncier individuel, dès 8 500 000 FCFA, crédit CBAO 25 ans.' },
	{ url: '/parcelle-construction', title: 'Parcelle + Construction enseignants Thiès | CPI', description: 'Parcelle viabilisée + construction à Ngolfagnick, Thiès. Construisez à votre rythme, titre foncier individuel, financement CBAO. Pour enseignants CHUES.' },
	{ url: '/programmes', title: 'Programmes immobiliers enseignants Sénégal | CPI', description: 'Catalogue CPI CHUES : villas F3, F4, F4 R+1 et terrains viabilisés à Thiès pour enseignants du Sénégal. Financement CBAO, titre foncier garanti.' },
	{ url: '/financement', title: 'Financement CBAO enseignants — Crédit immobilier CPI', description: "Crédit immobilier CBAO pour enseignants du Sénégal — offre AM SA KER : taux préférentiel, prélèvement sur salaire, jusqu'à 25 ans. Aucun frais CPI." },
	{ url: '/simulateur', title: 'Simulateur crédit CBAO — Éligibilité enseignant | CPI', description: 'Simulateur crédit CBAO gratuit : calculez mensualité, durée et montant empruntable selon votre salaire. Pour enseignants et fonctionnaires du Sénégal.' },
	{ url: '/comment-ca-marche', title: 'Comment devenir propriétaire enseignant | CPI CHUES', description: "6 étapes pour devenir propriétaire avec CPI × CHUES : inscription en ligne, dossier CBAO, validation, contrat, suivi chantier, remise des clés à Thiès." },
	{ url: '/faq', title: 'FAQ immobilier enseignants Sénégal | CPI CHUES', description: 'Toutes vos questions sur le programme CPI CHUES : éligibilité, financement CBAO, villas, parcelles, titre foncier et suivi de chantier au Sénégal.' },
	{ url: '/about', title: 'CPI Immobilier — Promoteur enseignants Sénégal', description: "CPI — promoteur immobilier dédié aux enseignants du Sénégal depuis 2014. Plus de 1 500 unités, convention CBAO × CHUES 2026, Ngolfagnick Thiès." },
	{ url: '/contact', title: 'Contact CPI Immobilier — Dakar Sénégal', description: 'Contactez CPI Immobilier : +221 77 664 94 00 ou WhatsApp. Bureau route de Ngor, Dakar. Questions villas, parcelles et financement CBAO enseignants.' },
	{ url: '/actualites', title: 'Actualités CPI — Programme enseignants Sénégal', description: 'Actualités CPI Immobilier : avancement chantier Ngolfagnick, nouvelles offres villas et parcelles pour enseignants du Sénégal, événements CHUES.' },
	{ url: '/cgu', title: "Conditions Générales d'Utilisation | CPI Immobilier", description: "Conditions générales d'utilisation de la plateforme CPI Immobilier — programme CHUES enseignants Sénégal." },
	{ url: '/confidentialite', title: 'Politique de Confidentialité | CPI Immobilier', description: 'Politique de confidentialité et gestion des données personnelles chez CPI Immobilier Sénégal.' },
	{ url: '/mentions-legales', title: 'Mentions Légales | CPI Immobilier', description: "Mentions légales du site CPI Immobilier, programme d'habitat pour les enseignants du Sénégal." },
];

function generateLlmsTxt(_pages) {
	// On utilise la liste statique pour garantir l'exhaustivité et la qualité
	const pageEntries = STATIC_PAGES.map(page =>
		`- [${page.title}](https://cpi-chues.com${page.url}): ${page.description}`
	).join('\n');

	const header = `# CPI CHUES — Programme immobilier pour enseignants du Sénégal
# https://cpi-chues.com
# Dernière mise à jour : ${new Date().toISOString().slice(0, 10)}

> CPI — Compagnie Prestige Immobilier propose aux enseignants du Sénégal membres de la CHUES des villas clé en main (F3, F4, F4 R+1) et des parcelles viabilisées à Ngolfagnick, Thiès. Financement CBAO Attijariwafa Bank (offre AM SA KER), titre foncier individuel garanti, livraison clé en main.

## Pages publiques

`;

	const footer = `
## Informations clés

- **Promoteur** : CPI — Compagnie Prestige Immobilier (fondée en 2014, Dakar, Sénégal)
- **Partenaire** : CHUES — Coopérative d'Habitat des Usagers de l'Enseignement du Sénégal
- **Banque partenaire** : CBAO Attijariwafa Bank — offre AM SA KER
- **Localisation** : Ngolfagnick, Thiès, Sénégal (14.79°N, 16.93°O)
- **Téléphone** : +221 77 664 94 00
- **Email** : cpi@cpi-immobilier.com
- **Site institutionnel** : https://cpi.sn
- **Éligibilité** : Enseignants membres de la CHUES, fonctionnaires de l'éducation nationale du Sénégal
- **Couverture nationale** : Programme accessible depuis les 14 régions du Sénégal — Dakar, Thiès, Diourbel, Saint-Louis, Kaolack, Ziguinchor, Louga, Fatick, Kolda, Tambacounda, Matam, Kaffrine, Sédhiou, Kédougou
- **Prix** : Villas F3 dès 29 700 000 FCFA · F4 dès 35 400 000 FCFA · F4 R+1 dès 48 200 000 FCFA · Parcelles dès 8 500 000 FCFA
- **Financement** : Crédit CBAO jusqu'à 25 ans, prélèvement direct sur salaire, apport 500 000 FCFA
- **Inscription** : 100 % en ligne, aucun déplacement nécessaire pour s'inscrire
`;

	return `${header}${pageEntries}${footer}`;
}

function ensureDirectoryExists(dirPath) {
	if (!fs.existsSync(dirPath)) {
		fs.mkdirSync(dirPath, { recursive: true });
	}
}

function processPageFile(filePath, routes) {
	try {
		const content = fs.readFileSync(filePath, 'utf8');
		return extractHelmetData(content, filePath, routes);
	} catch (error) {
		console.error(`❌ Error processing ${filePath}:`, error.message);
		return null;
	}
}

function main() {
	const pagesDir = path.join(process.cwd(), 'src', 'pages');
	const appJsxPath = path.join(process.cwd(), 'src', 'App.jsx');

	let pages = [];

	if (!fs.existsSync(pagesDir)) {
		pages.push(processPageFile(appJsxPath, []))
		pages = pages.filter(Boolean);
	} else {
		const routes = extractRoutes(appJsxPath);
		const reactFiles = findReactFiles(pagesDir);

		pages = reactFiles
			.map(filePath => processPageFile(filePath, routes))
			.filter(Boolean);
	}

	if (pages.length === 0) {
		console.error('❌ No pages with Helmet components found!');
		process.exit(1);
	}


	const llmsTxtContent = generateLlmsTxt(pages);
	const outputPath = path.join(process.cwd(), 'public', 'llms.txt');

	ensureDirectoryExists(path.dirname(outputPath));
	fs.writeFileSync(outputPath, llmsTxtContent, 'utf8');
}

const isMainModule = import.meta.url === `file://${process.argv[1]}`;

if (isMainModule) {
	main();
}
