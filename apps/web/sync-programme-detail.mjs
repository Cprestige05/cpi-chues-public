/**
 * sync-programme-detail.mjs
 * Crée tous les champs CMS nécessaires pour la page ProgramDetailPage.
 * Page ID ciblé : programme_f0gkswy8jll1ptn (Lotissement Noolfagnick & Sipani)
 *
 * Champs nouveaux / mis à jour :
 *   - financement_taux        → taux CBAO en % (ex: "6.8")
 *   - financement_duree       → durée max affichée (ex: "Jusqu'à 25 ans")
 *   - financement_apport      → apport minimum affiché (ex: "500 000 XOF")
 *   - financement_delai       → délai réponse CBAO (ex: "5 à 10 jours")
 *   - financement_titre       → titre + sous-titre du bloc financement
 *   - equipements_titre       → titre + sous-titre de la section équipements
 *   - equipements             → liste des équipements (1 par ligne)
 *   - avantages_section_titre → titre de la section avantages
 *   - avantage_1 … avantage_6 → cartes avantages
 *   - simulateur_note         → note de bas du simulateur
 *
 * Run: node sync-programme-detail.mjs
 */
import PocketBase from 'pocketbase';

const PB_URL   = process.env.PB_URL || 'https://cpi-chues.com/hcgi/platform';
const EMAIL    = process.env.PB_EMAIL;
const PASS     = process.env.PB_PASS;
if (!EMAIL || !PASS) { console.error('❌ Définir PB_EMAIL et PB_PASS dans l\'environnement.'); process.exit(1); }
const PAGE_ID  = 'programme_f0gkswy8jll1ptn';

const SECTIONS = [
  /* ── Financement (taux, durée, apport…) ── */
  { section_name: 'financement_taux',
    title: 'Taux CBAO indicatif',
    description: '6.8',
    order: 100, is_active: true },

  { section_name: 'financement_duree',
    title: 'Durée maximale financement',
    description: "Jusqu'à 25 ans",
    order: 101, is_active: true },

  { section_name: 'financement_apport',
    title: 'Apport minimum',
    description: '500 000 XOF',
    order: 102, is_active: true },

  { section_name: 'financement_delai',
    title: 'Délai réponse CBAO',
    description: '5 à 10 jours ouvrables',
    order: 103, is_active: true },

  { section_name: 'financement_titre',
    title: 'Devenez propriétaire à votre rythme',
    description: "Solutions de financement adaptées aux enseignants et fonctionnaires sénégalais via la CBAO.",
    order: 104, is_active: true },

  /* ── Équipements ── */
  { section_name: 'equipements_titre',
    title: 'Tout le confort d\'un quartier moderne',
    description: "Le programme intègre toutes les infrastructures nécessaires à une vie de qualité.",
    order: 200, is_active: true },

  { section_name: 'equipements',
    title: 'Liste des équipements',
    description: [
      'Sécurité 24h/24',
      'Eau courante (SDE)',
      'Électricité SENELEC',
      'Espaces verts aménagés',
      'Voiries bitumées',
      'Gardiennage résidentiel',
      'Titre foncier individuel',
      'Financement CBAO disponible',
      'Écoles & mosquées à proximité',
      'Marché de quartier',
    ].join('\n'),
    order: 201, is_active: true },

  /* ── Section avantages ── */
  { section_name: 'avantages_section_titre',
    title: 'Pourquoi choisir ce programme ?',
    description: "Un investissement sécurisé dans une zone à fort potentiel de valorisation.",
    order: 300, is_active: true },

  { section_name: 'avantage_1',
    title: 'Titre foncier garanti',
    description: "Chaque parcelle dispose d'un titre foncier individuel. Propriété légale et sécurisée à 100%.",
    order: 301, is_active: true },

  { section_name: 'avantage_2',
    title: 'Fort potentiel de valorisation',
    description: "Zone en plein développement sur la RN2. Valorisation estimée de +40% sur 5 ans.",
    order: 302, is_active: true },

  { section_name: 'avantage_3',
    title: 'Financement CBAO facilité',
    description: "Apport minimum 500 000 XOF. Crédit jusqu'à 25 ans, taux préférentiel CHUES à 6,8%/an.",
    order: 303, is_active: true },

  { section_name: 'avantage_4',
    title: 'Proximité Dakar & Thiès',
    description: "À 25 km de Thiès et 75 km de Dakar. Accès direct sur l'autoroute A1 et l'AIBD.",
    order: 304, is_active: true },

  { section_name: 'avantage_5',
    title: 'Voirie & réseaux viabilisés',
    description: "Voies bitumées, eau courante SDE, électricité SENELEC. Tous les réseaux sont prévus dès la livraison.",
    order: 305, is_active: true },

  { section_name: 'avantage_6',
    title: 'Programme CHUES exclusif',
    description: "Conçu pour les enseignants et fonctionnaires sénégalais via la coopérative CHUES.",
    order: 306, is_active: true },

  /* ── Vidéos programme ── */
  { section_name: 'video_1',
    title: 'Présentation du programme',
    description: '',
    order: 400, is_active: false },

  { section_name: 'video_2',
    title: 'Visite du site',
    description: '',
    order: 401, is_active: false },

  { section_name: 'video_3',
    title: 'Témoignages clients',
    description: '',
    order: 402, is_active: false },

  /* ── CTA final ── */
  { section_name: 'cta',
    title: 'Réservez votre lot avant épuisement des disponibilités',
    description: "Plus de 2 100 lots disponibles à partir de 3 500 000 XOF. Titre foncier garanti, financement CBAO à 6,8%.",
    order: 900, is_active: true },
];

async function main() {
  const pb = new PocketBase(PB_URL);
  await pb.collection('_superusers').authWithPassword(EMAIL, PASS);
  console.log('✅ Authentifié.\n');
  console.log(`📄 ${PAGE_ID}`);

  /* Charge les sections existantes */
  const existing = await pb.collection('pages_content').getFullList({
    filter: `page_name = "${PAGE_ID}"`,
    $autoCancel: false,
  }).catch(() => []);
  const existingMap = {};
  existing.forEach(r => { existingMap[r.section_name] = r; });

  let created = 0, updated = 0, skipped = 0;

  for (const sec of SECTIONS) {
    const existing_rec = existingMap[sec.section_name];
    if (existing_rec) {
      /* Ne ré-écrase pas les champs déjà renseignés en prod (sauf taux) */
      if (sec.section_name === 'financement_taux' && !existing_rec.description) {
        /* Si le champ taux est vide, on le met à jour */
        await pb.collection('pages_content').update(existing_rec.id, { description: sec.description }, { $autoCancel: false });
        console.log(`  🔄 ${sec.section_name} (taux mis à jour → ${sec.description})`);
        updated++;
      } else {
        skipped++;
      }
      continue;
    }
    try {
      await pb.collection('pages_content').create({ ...sec, page_name: PAGE_ID }, { $autoCancel: false });
      console.log(`  ➕ ${sec.section_name}`);
      created++;
    } catch (e) {
      console.error(`  ❌ ${sec.section_name}: ${e.message}`);
    }
  }

  console.log(`\n✅ Terminé — ${created} créées, ${updated} mises à jour, ${skipped} déjà présentes.`);
  console.log('\n💡 Pour modifier le taux depuis le superadmin :');
  console.log('   Superadmin → Éditeur de contenu → Programmes → programme_f0gkswy8jll1ptn');
  console.log('   → Section "financement_taux" → champ Description = "6.8"');
}

main().catch(err => {
  console.error('Erreur fatale:', err.message);
  if (err.data) console.error(JSON.stringify(err.data, null, 2));
  process.exit(1);
});
