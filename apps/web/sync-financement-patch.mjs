/**
 * sync-financement-patch.mjs
 * Crée les sections financement dont title était vide (requis par PocketBase).
 * Pour ces sections, le contenu CMS est dans `description` — le title sert juste d'identifiant lisible.
 * Run: node sync-financement-patch.mjs
 */
import PocketBase from 'pocketbase';

const PB_URL = process.env.PB_URL || 'https://cpi-chues.com/hcgi/platform';
const EMAIL  = process.env.PB_EMAIL;
const PASS   = process.env.PB_PASS;
if (!EMAIL || !PASS) { console.error('❌ Définir PB_EMAIL et PB_PASS dans l\'environnement.'); process.exit(1); }

// Sections dont le title était '' → on utilise un libellé descriptif
// Le contenu visible sur le site est toujours dans description (lu par cmsd())
const MISSING = [
  { section_name: 'hero_sous_titre',       title: 'Sous-titre hero',         description: "Programme exclusif réservé aux membres CHUES. Taux préférentiel, démarches simplifiées, accompagnement de A à Z.", image_url: '', order: 4,  is_active: true },
  { section_name: 'sim_sous_titre',        title: 'Sous-titre simulateur',   description: 'Calculez votre remboursement mensuel selon votre projet',                                                       image_url: '', order: 21, is_active: true },
  { section_name: 'modalites_villa_note',  title: 'Note modalités villas',   description: "Pour les villas : La CBAO vire les fonds en 4 tranches progressives directement à CPI Immobilier, selon l'avancement réel du chantier certifié. Vous remboursez vos mensualités selon le calendrier CBAO.", image_url: '', order: 33, is_active: true },
  { section_name: 'modalites_parcelle_note', title: 'Note modalités parcelles', description: "Pour les parcelles : Le client s'inscrit sur la plateforme, soumet son dossier et bénéficie d'un traitement sous 48 heures par la CBAO. Une fois le financement validé, le contrat de réservation est signé, CPI prend en charge la régularisation foncière et le titre foncier est remis au nom du client.", image_url: '', order: 34, is_active: true },
  { section_name: 'processus_sous_titre',  title: 'Sous-titre processus',    description: '6 étapes claires et accompagnées pour obtenir votre financement CBAO',                                         image_url: '', order: 42, is_active: true },
  { section_name: 'docs_sous_titre',       title: 'Sous-titre documents',    description: 'Préparez ces documents pour une étude accélérée de votre dossier CBAO',                                        image_url: '', order: 52, is_active: true },
  { section_name: 'docs_note',             title: 'Note liste documents',    description: 'La liste peut varier selon votre profil. Notre équipe vous accompagne dans la constitution complète de votre dossier.', image_url: '', order: 54, is_active: true },
  { section_name: 'cta_sous_titre',        title: 'Sous-titre CTA',          description: "Inscrivez-vous maintenant pour constituer votre dossier. Notre équipe vous guidera à chaque étape jusqu'à l'obtention de votre crédit CBAO.", image_url: '', order: 62, is_active: true },
];

async function main() {
  const pb = new PocketBase(PB_URL);
  await pb.collection('_superusers').authWithPassword(EMAIL, PASS);
  console.log('✅ Authentifié.\n');

  // Fetch existing financement sections
  const existing = await pb.collection('pages_content').getFullList({
    filter: 'page_name = "financement"',
    $autoCancel: false,
  }).catch(() => []);
  const existingMap = {};
  existing.forEach(r => { existingMap[r.section_name] = r; });

  let created = 0, updated = 0;
  for (const sec of MISSING) {
    const data = { ...sec, page_name: 'financement' };
    try {
      if (existingMap[sec.section_name]) {
        await pb.collection('pages_content').update(existingMap[sec.section_name].id, data);
        updated++;
        console.log(`  ✏️  Update  ${sec.section_name}`);
      } else {
        await pb.collection('pages_content').create(data);
        created++;
        console.log(`  ➕ Create  ${sec.section_name}`);
      }
    } catch (e) {
      console.error(`  ❌ Erreur sur ${sec.section_name}: ${e.message}`);
    }
  }

  console.log(`\n✅ Patch terminé — ${created} créées, ${updated} mises à jour.`);
}

main().catch(err => {
  console.error('Erreur fatale:', err.message);
  if (err.data) console.error(JSON.stringify(err.data, null, 2));
  process.exit(1);
});
