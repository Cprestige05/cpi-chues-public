/**
 * sync-all-pages.mjs
 * Synchronise toutes les sections manquantes pour toutes les pages connues.
 * Lit les defaults depuis le SuperAdminContentEditorPage (copié ici).
 * Run: node sync-all-pages.mjs
 */
import PocketBase from 'pocketbase';

const PB_URL = process.env.PB_URL || 'https://cpi-chues.com/hcgi/platform';
const EMAIL  = process.env.PB_EMAIL;
const PASS   = process.env.PB_PASS;
if (!EMAIL || !PASS) { console.error('❌ Définir PB_EMAIL et PB_PASS dans l\'environnement.'); process.exit(1); }

// Sections à synchroniser par page — avantages programme + sections clés manquantes
const EXTRA_SECTIONS = {
  'programme_f0gkswy8jll1ptn': [
    { section_name: 'avantages_section_titre', title: 'Pourquoi choisir ce programme ?',       description: 'Un investissement sécurisé dans une zone à fort potentiel de valorisation', image_url: '', order: 120, is_active: true },
    { section_name: 'avantage_1', title: 'Titre foncier garanti',          description: "Chaque parcelle dispose d'un titre foncier individuel. Propriété légale et sécurisée à 100%.",             image_url: '', order: 121, is_active: true },
    { section_name: 'avantage_2', title: 'Fort potentiel de valorisation', description: 'Zone en plein développement sur la RN2. Valorisation estimée de +40% sur 5 ans.',                          image_url: '', order: 122, is_active: true },
    { section_name: 'avantage_3', title: 'Financement CBAO facilité',      description: "Apport minimum 500 000 XOF. Crédit jusqu'à 25 ans, mensualités adaptées à votre profil.",                  image_url: '', order: 123, is_active: true },
    { section_name: 'avantage_4', title: 'Proximité Dakar & Thiès',        description: "À 25 km de Thiès et 75 km de Dakar. Accès direct sur l'autoroute A1 et l'AIBD.",                          image_url: '', order: 124, is_active: true },
    { section_name: 'avantage_5', title: 'Voirie & réseaux viabilisés',    description: 'Voies bitumées, eau courante SDE, électricité SENELEC. Tous les réseaux sont prévus.',                     image_url: '', order: 125, is_active: true },
    { section_name: 'avantage_6', title: 'Programme CHUES',                description: 'Conçu pour les enseignants et fonctionnaires sénégalais via la coopérative CHUES.',                        image_url: '', order: 126, is_active: true },
    { section_name: 'video_1',    title: 'Présentation du programme',      description: '',                                                                                                             image_url: '', order: 110, is_active: false },
    { section_name: 'video_2',    title: 'Visite du site',                 description: '',                                                                                                             image_url: '', order: 111, is_active: false },
    { section_name: 'video_3',    title: 'Témoignages acquéreurs',         description: '',                                                                                                             image_url: '', order: 112, is_active: false },
  ],
};

async function syncPage(pb, pageId, sections) {
  const existing = await pb.collection('pages_content').getFullList({
    filter: `page_name = "${pageId}"`,
    $autoCancel: false,
  }).catch(() => []);
  const existingMap = {};
  existing.forEach(r => { existingMap[r.section_name] = r; });

  let created = 0, skipped = 0;
  for (const sec of sections) {
    if (existingMap[sec.section_name]) {
      skipped++;
      continue; // ne pas écraser les données existantes
    }
    try {
      await pb.collection('pages_content').create({ ...sec, page_name: pageId }, { $autoCancel: false });
      created++;
      console.log(`  ➕ ${pageId} / ${sec.section_name}`);
    } catch (e) {
      console.error(`  ❌ ${pageId} / ${sec.section_name}: ${e.message}`);
    }
  }
  return { created, skipped };
}

async function main() {
  const pb = new PocketBase(PB_URL);
  await pb.collection('_superusers').authWithPassword(EMAIL, PASS);
  console.log('✅ Authentifié.\n');

  let totalCreated = 0;
  for (const [pageId, sections] of Object.entries(EXTRA_SECTIONS)) {
    console.log(`📄 Page : ${pageId}`);
    const { created, skipped } = await syncPage(pb, pageId, sections);
    totalCreated += created;
    console.log(`   → ${created} créées, ${skipped} déjà présentes\n`);
  }

  console.log(`✅ Sync terminé — ${totalCreated} section(s) créée(s) au total.`);
}

main().catch(err => {
  console.error('Erreur fatale:', err.message);
  if (err.data) console.error(JSON.stringify(err.data, null, 2));
  process.exit(1);
});
