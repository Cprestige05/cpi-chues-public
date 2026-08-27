/**
 * sync-financement-page.mjs
 * 1. Adds 'financement' to pages_content.page_name select values (if missing)
 * 2. Creates all financement page sections in PocketBase
 * Run: node sync-financement-page.mjs
 */
import PocketBase from 'pocketbase';

const PB_URL = process.env.PB_URL || 'https://cpi-chues.com/hcgi/platform';
const EMAIL  = process.env.PB_EMAIL;
const PASS   = process.env.PB_PASS;
if (!EMAIL || !PASS) { console.error('❌ Définir PB_EMAIL et PB_PASS dans l\'environnement.'); process.exit(1); }

const SECTIONS = [
  /* Hero */
  { section_name: 'hero_badge',        title: 'Financement CBAO Attijariwafa Bank',   description: '',                                        image_url: '', order: 1,  is_active: true },
  { section_name: 'hero_titre',        title: 'Un crédit immobilier',                  description: '',                                        image_url: '', order: 2,  is_active: true },
  { section_name: 'hero_titre_accent', title: 'taillé pour vous',                      description: '',                                        image_url: '', order: 3,  is_active: true },
  { section_name: 'hero_sous_titre',   title: '',                                       description: "Programme exclusif réservé aux membres CHUES. Taux préférentiel, démarches simplifiées, accompagnement de A à Z.", image_url: '', order: 4, is_active: true },
  { section_name: 'hero_image',        title: 'Image hero financement',                description: '',                                        image_url: 'https://images.unsplash.com/photo-1450101499163-c8848c66ca85?q=80&w=1000&auto=format&fit=crop', order: 5, is_active: true },
  /* KPIs */
  { section_name: 'kpi_1_label',  title: 'Taux',           description: '', image_url: '', order: 6,  is_active: true },
  { section_name: 'kpi_1_valeur', title: 'Dès 8,5%',       description: '', image_url: '', order: 7,  is_active: true },
  { section_name: 'kpi_2_label',  title: 'Villas',         description: '', image_url: '', order: 8,  is_active: true },
  { section_name: 'kpi_2_valeur', title: "Jusqu'à 25 ans", description: '', image_url: '', order: 9,  is_active: true },
  { section_name: 'kpi_3_label',  title: 'Parcelles',      description: '', image_url: '', order: 10, is_active: true },
  { section_name: 'kpi_3_valeur', title: "Jusqu'à 10 ans", description: '', image_url: '', order: 11, is_active: true },
  { section_name: 'kpi_4_label',  title: 'Partenaire',     description: '', image_url: '', order: 12, is_active: true },
  { section_name: 'kpi_4_valeur', title: 'CBAO Group',     description: '', image_url: '', order: 13, is_active: true },
  /* Simulateur */
  { section_name: 'sim_titre',        title: 'Estimez votre mensualité',           description: 'Calculez votre remboursement mensuel selon votre projet', image_url: '', order: 20, is_active: true },
  { section_name: 'sim_sous_titre',   title: '',                                    description: 'Calculez votre remboursement mensuel selon votre projet',  image_url: '', order: 21, is_active: true },
  /* Modalités */
  { section_name: 'modalites_titre',         title: 'Modalités par type de bien', description: '', image_url: '', order: 30, is_active: true },
  { section_name: 'modalites_tab_villa',     title: 'Villas (F3 / F4)',           description: '', image_url: '', order: 31, is_active: true },
  { section_name: 'modalites_tab_parcelle',  title: 'Parcelles',                  description: '', image_url: '', order: 32, is_active: true },
  { section_name: 'modalites_villa_note',    title: '', description: "Pour les villas : La CBAO vire les fonds en 4 tranches progressives directement à CPI Immobilier, selon l'avancement réel du chantier certifié. Vous remboursez vos mensualités selon le calendrier CBAO.", image_url: '', order: 33, is_active: true },
  { section_name: 'modalites_parcelle_note', title: '', description: "Pour les parcelles : Le client s'inscrit sur la plateforme, soumet son dossier et bénéficie d'un traitement sous 48 heures par la CBAO. Une fois le financement validé, le contrat de réservation est signé, CPI prend en charge la régularisation foncière et le titre foncier est remis au nom du client.", image_url: '', order: 34, is_active: true },
  /* Processus crédit */
  { section_name: 'processus_badge',      title: 'Le processus',                   description: '', image_url: '', order: 40, is_active: true },
  { section_name: 'processus_titre',      title: 'Comment obtenir votre crédit ?', description: '', image_url: '', order: 41, is_active: true },
  { section_name: 'processus_sous_titre', title: '',                                description: '6 étapes claires et accompagnées pour obtenir votre financement CBAO', image_url: '', order: 42, is_active: true },
  { section_name: 'etape_credit_1', title: 'Inscription',             description: "Créez votre dossier en ligne via la plateforme CPI et rejoignez le programme.",                      image_url: '', order: 43, is_active: true },
  { section_name: 'etape_credit_2', title: 'Constitution du dossier', description: "Rassemblez les pièces requises (identité, bulletins de salaire, attestation CHUES).",                image_url: '', order: 44, is_active: true },
  { section_name: 'etape_credit_3', title: 'Dépôt CBAO',              description: "Le dossier est transmis à la CBAO Attijariwafa Bank pour étude et validation.",                     image_url: '', order: 45, is_active: true },
  { section_name: 'etape_credit_4', title: 'Accord de principe',      description: "La CBAO émet un accord et fixe les conditions définitives (taux, durée, mensualité).",              image_url: '', order: 46, is_active: true },
  { section_name: 'etape_credit_5', title: 'Signature du contrat',    description: "Signature tripartite CPI–CHUES–CBAO et démarrage officiel du financement.",                        image_url: '', order: 47, is_active: true },
  { section_name: 'etape_credit_6', title: 'Déblocage des fonds',     description: "La CBAO vire les fonds directement à CPI Immobilier selon le calendrier convenu.",                 image_url: '', order: 48, is_active: true },
  /* Pièces */
  { section_name: 'docs_badge',      title: 'Préparation',          description: '', image_url: '', order: 50, is_active: true },
  { section_name: 'docs_titre',      title: 'Pièces à fournir',     description: '', image_url: '', order: 51, is_active: true },
  { section_name: 'docs_sous_titre', title: '',                      description: 'Préparez ces documents pour une étude accélérée de votre dossier CBAO', image_url: '', order: 52, is_active: true },
  { section_name: 'docs_liste', title: 'Liste des pièces', description: "Pièce d'identité nationale ou passeport (copie certifiée)\n3 derniers bulletins de salaire\nAttestation de travail ou contrat\nRelevés bancaires des 3 derniers mois\nAttestation d'adhésion à la CHUES\nFormulaire de demande de crédit CBAO\nPhotos d'identité récentes (x2)", image_url: '', order: 53, is_active: true },
  { section_name: 'docs_note', title: '', description: 'La liste peut varier selon votre profil. Notre équipe vous accompagne dans la constitution complète de votre dossier.', image_url: '', order: 54, is_active: true },
  /* CTA */
  { section_name: 'cta_titre',        title: 'Prêt à démarrer',       description: '', image_url: '', order: 60, is_active: true },
  { section_name: 'cta_titre_accent', title: 'votre financement ?',   description: '', image_url: '', order: 61, is_active: true },
  { section_name: 'cta_sous_titre',   title: '', description: "Inscrivez-vous maintenant pour constituer votre dossier. Notre équipe vous guidera à chaque étape jusqu'à l'obtention de votre crédit CBAO.", image_url: '', order: 62, is_active: true },
  { section_name: 'cta_btn1',         title: 'Commencer mon dossier', description: '/inscription', image_url: '', order: 63, is_active: true },
  { section_name: 'cta_btn2',         title: 'Parler à un conseiller', description: '/contact',   image_url: '', order: 64, is_active: true },
];

async function main() {
  const pb = new PocketBase(PB_URL);
  await pb.collection('_superusers').authWithPassword(EMAIL, PASS);
  console.log('✅ Authentifié.\n');

  // ── 1. Ajouter 'financement' aux valeurs autorisées du select page_name ──
  console.log("Vérification du champ page_name...");
  try {
    const col = await pb.collections.getOne('pages_content');
    const pageNameField = col.fields.find(f => f.name === 'page_name');
    if (pageNameField && !pageNameField.values.includes('financement')) {
      console.log("  ➕ Ajout de 'financement' aux valeurs autorisées...");
      const updatedFields = col.fields.map(f => {
        if (f.name === 'page_name') {
          return { ...f, values: [...f.values, 'financement'] };
        }
        return f;
      });
      await pb.collections.update('pages_content', { fields: updatedFields });
      console.log("  ✅ 'financement' ajouté avec succès.");
    } else {
      console.log("  ℹ️  'financement' déjà présent dans les valeurs autorisées.");
    }
  } catch (err) {
    console.warn("  ⚠️  Impossible de vérifier le champ page_name:", err.message);
  }

  // ── 2. Créer / mettre à jour les sections ──
  console.log('\nSynchronisation des sections financement...');
  const existing = await pb.collection('pages_content').getFullList({
    filter: 'page_name = "financement"',
  }).catch(() => []);

  const existingMap = {};
  existing.forEach(r => { existingMap[r.section_name] = r; });

  let created = 0, updated = 0;
  for (const sec of SECTIONS) {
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

  console.log(`\n✅ Terminé — ${created} créées, ${updated} mises à jour.`);
}

main().catch(err => {
  console.error('Erreur fatale:', err.message);
  if (err.data) console.error(JSON.stringify(err.data, null, 2));
  process.exit(1);
});
