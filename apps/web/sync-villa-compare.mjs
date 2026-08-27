/**
 * sync-villa-compare.mjs
 * Adds compare_* sections to villa_F3, villa_F4, villa_F4_R1 pages in PocketBase.
 * Run: node sync-villa-compare.mjs
 */
import PocketBase from 'pocketbase';

const PB_URL = process.env.PB_URL || 'https://cpi-chues.com/hcgi/platform';
const EMAIL  = process.env.PB_EMAIL;
const PASS   = process.env.PB_PASS;
if (!EMAIL || !PASS) { console.error('❌ Définir PB_EMAIL et PB_PASS dans l\'environnement.'); process.exit(1); }

const COMPARE_SECTIONS = [
  { section_name: 'compare_actif',        title: 'Afficher la section comparaison', description: 'Masquer = désactiver cette section (is_active: false)', image_url: '', order: 130, is_active: true },
  { section_name: 'compare_badge',        title: 'Comparer les modèles',            description: 'Texte du badge au-dessus du titre de la section',     image_url: '', order: 131, is_active: true },
  { section_name: 'compare_titre',        title: 'Nos autres villas',               description: 'Titre principal de la section comparaison',           image_url: '', order: 132, is_active: true },
  { section_name: 'compare_active_badge', title: 'Ce modèle',                       description: 'Badge affiché sur la villa active (courante)',         image_url: '', order: 133, is_active: true },
  { section_name: 'compare_btn',          title: 'Voir ce modèle',                  description: 'Texte du bouton sur les cartes villas inactives',     image_url: '', order: 134, is_active: true },
];

const VILLA_PAGES = ['villa_F3', 'villa_F4', 'villa_F4_R1'];

async function main() {
  const pb = new PocketBase(PB_URL);
  await pb.collection('_superusers').authWithPassword(EMAIL, PASS);
  console.log('✅ Authentifié.\n');

  for (const pageName of VILLA_PAGES) {
    console.log(`\n📄 Page : ${pageName}`);

    // Fetch existing records for this page
    const existing = await pb.collection('pages_content').getFullList({
      filter: `page_name = "${pageName}"`,
    }).catch(() => []);

    const existingMap = {};
    existing.forEach(r => { existingMap[r.section_name] = r; });

    for (const sec of COMPARE_SECTIONS) {
      const data = { ...sec, page_name: pageName };

      if (existingMap[sec.section_name]) {
        console.log(`  ✏️  Update  ${sec.section_name}`);
        await pb.collection('pages_content').update(existingMap[sec.section_name].id, data);
      } else {
        console.log(`  ➕ Create  ${sec.section_name}`);
        await pb.collection('pages_content').create(data);
      }
    }
  }

  console.log('\n✅ Synchronisation compare_* terminée.');
}

main().catch(err => {
  console.error('Erreur fatale :', err.message);
  if (err.data) console.error(JSON.stringify(err.data, null, 2));
  process.exit(1);
});
