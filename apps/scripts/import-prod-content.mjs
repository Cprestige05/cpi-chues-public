/**
 * import-prod-content.mjs
 * Recopie le CONTENU ÉDITORIAL PUBLIC de la production vers une base PocketBase
 * locale, pour disposer d'un site de développement réellement rempli (textes,
 * photos, programmes, lots, actualités).
 *
 * Ne recopie QUE des collections publiques : aucune donnée client (users,
 * registrations, orders, payments, documents, messages…) n'est touchée.
 *
 * Écrit directement dans pb_data/data.db via le CLI sqlite3 : pas besoin d'un
 * compte super-admin local. PocketBase DOIT être arrêté pendant l'import.
 *
 * Run:
 *   node apps/scripts/import-prod-content.mjs
 *   PROD_PB_URL=https://autre-domaine/hcgi/platform node apps/scripts/import-prod-content.mjs
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PB_DIR = path.resolve(__dirname, '../pocketbase');
const DB = path.join(PB_DIR, 'pb_data/data.db');
const STORAGE = path.join(PB_DIR, 'pb_data/storage');

const PROD = (process.env.PROD_PB_URL || 'https://cpi-chues.com/hcgi/platform').replace(/\/$/, '');
const COLLECTIONS = ['pages_content', 'programs', 'biens', 'faq_items', 'typologies', 'news'];

const sqlite = (sql) => execFileSync('sqlite3', [DB, sql], { encoding: 'utf8', maxBuffer: 1 << 28 });

const quote = (v) => `'${String(v).replace(/'/g, "''")}'`;

/** Valeur JS → littéral SQL, selon ce que PocketBase stocke dans la colonne. */
const toSql = (value) => {
	if (value === null || value === undefined) return "''";
	if (typeof value === 'boolean') return value ? '1' : '0';
	if (typeof value === 'number') return String(value);
	if (typeof value === 'object') return quote(JSON.stringify(value));
	return quote(value);
};

async function fetchAll(collection) {
	const items = [];
	for (let page = 1; ; page++) {
		const url = `${PROD}/api/collections/${collection}/records?page=${page}&perPage=500&skipTotal=1`;
		const res = await fetch(url);
		if (!res.ok) throw new Error(`${collection} : HTTP ${res.status}`);
		const body = await res.json();
		items.push(...body.items);
		if (body.items.length < 500) break;
	}
	return items;
}

/** Colonnes réellement présentes dans la table locale. */
const columnsOf = (table) =>
	sqlite(`PRAGMA table_info(${table});`)
		.trim()
		.split('\n')
		.filter(Boolean)
		.map((line) => line.split('|')[1]);

/** Champs de type "file" de la collection locale (leurs valeurs sont des noms de fichiers). */
const fileFieldsOf = (collection) =>
	sqlite(
		`select json_extract(value,'$.name') from _collections, json_each(_collections.fields) ` +
		`where _collections.name='${collection}' and json_extract(value,'$.type')='file';`,
	)
		.trim()
		.split('\n')
		.filter(Boolean);

const localCollectionId = (collection) =>
	sqlite(`select id from _collections where name='${collection}';`).trim();

async function downloadFiles(collection, records) {
	const fileFields = fileFieldsOf(collection);
	if (fileFields.length === 0) return 0;

	const localId = localCollectionId(collection);
	let downloaded = 0;

	for (const rec of records) {
		const names = fileFields
			.flatMap((f) => (Array.isArray(rec[f]) ? rec[f] : [rec[f]]))
			.filter(Boolean);

		for (const name of names) {
			const dest = path.join(STORAGE, localId, rec.id, name);
			if (existsSync(dest)) continue;
			// Les fichiers sont servis par la collection d'ORIGINE (id côté prod).
			const url = `${PROD}/api/files/${rec.collectionId}/${rec.id}/${encodeURIComponent(name)}`;
			const res = await fetch(url);
			if (!res.ok) {
				console.warn(`   ⚠ fichier ignoré (HTTP ${res.status}) : ${name}`);
				continue;
			}
			mkdirSync(path.dirname(dest), { recursive: true });
			writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
			downloaded++;
		}
	}
	return downloaded;
}

async function main() {
	console.log(`\n📥 Import du contenu public   ${PROD}  →  ${DB}\n`);

	for (const collection of COLLECTIONS) {
		const columns = columnsOf(collection);
		if (columns.length === 0) {
			console.warn(`⏭  ${collection} : collection absente en local, ignorée`);
			continue;
		}

		const records = await fetchAll(collection);
		if (records.length === 0) {
			console.log(`•  ${collection} : aucun enregistrement en production`);
			continue;
		}

		// INSERT OR REPLACE : ré-exécuter le script remet la copie locale à niveau.
		const statements = records.map((rec) => {
			const keys = Object.keys(rec).filter((k) => columns.includes(k));
			const cols = keys.map((k) => `"${k}"`).join(',');
			const vals = keys.map((k) => toSql(rec[k])).join(',');
			return `INSERT OR REPLACE INTO "${collection}" (${cols}) VALUES (${vals});`;
		});

		const sqlFile = path.join(PB_DIR, `.import-${collection}.sql`);
		writeFileSync(sqlFile, `BEGIN;\n${statements.join('\n')}\nCOMMIT;\n`);
		execFileSync('sqlite3', [DB, `.read ${sqlFile}`], { encoding: 'utf8' });
		execFileSync('rm', [sqlFile]);

		const files = await downloadFiles(collection, records);
		console.log(
			`✓  ${collection.padEnd(15)} ${String(records.length).padStart(5)} enregistrements` +
			(files ? `  + ${files} fichier(s)` : ''),
		);
	}

	console.log('\n✅ Import terminé — redémarrez PocketBase.\n');
}

main().catch((err) => {
	console.error('\n❌', err.message, '\n');
	process.exit(1);
});
