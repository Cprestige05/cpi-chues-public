/**
 * sync-parcelles-construction.mjs
 * Synchronise toutes les sections de la page "parcelles_construction" dans PocketBase.
 * Exécuter depuis apps/web/ : node sync-parcelles-construction.mjs
 */
import PocketBase from 'pocketbase';

const PB_URL = process.env.PB_URL || 'https://cpi-chues.com/hcgi/platform';
const EMAIL  = process.env.PB_EMAIL;
const PASS   = process.env.PB_PASS;
if (!EMAIL || !PASS) { console.error('❌ Définir PB_EMAIL et PB_PASS dans l\'environnement.'); process.exit(1); }
const PAGE   = 'parcelles_construction';

const SECTIONS = [
  // ── HERO ──
  { section_name: 'hero_image',       title: 'Image de fond hero',                       description: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?q=80&w=2075&auto=format&fit=crop', image_url: '', order: 1,  is_active: true },
  { section_name: 'hero_badge',       title: 'Parcours flexible pour enseignants',        description: '',                                                                                               image_url: '', order: 2,  is_active: true },
  { section_name: 'hero_titre',       title: 'Votre maison en',                           description: '',                                                                                               image_url: '', order: 3,  is_active: true },
  { section_name: 'hero_titre_accent',title: 'deux étapes',                               description: '',                                                                                               image_url: '', order: 4,  is_active: true },
  { section_name: 'hero_sous_titre',  title: 'Sous-titre hero',                           description: "Achetez votre parcelle aujourd'hui. Construisez demain avec CPI. Sécurisez votre foncier maintenant et planifiez la construction à votre rythme.", image_url: '', order: 5,  is_active: true },
  { section_name: 'hero_cta1',        title: "Je réserve ma parcelle d'abord",            description: '/reserve-parcelle',                                                                             image_url: '', order: 6,  is_active: true },
  { section_name: 'hero_cta2',        title: 'Je veux une villa complète',                description: '/programmes',                                                                                    image_url: '', order: 7,  is_active: true },
  // ── TIMELINE ──
  { section_name: 'timeline_titre',   title: 'Un parcours maîtrisé',                     description: "Séparez l'acquisition du terrain et la construction pour alléger votre budget mensuel.", image_url: '', order: 10, is_active: true },
  { section_name: 'etape1_titre',     title: 'Étape 1 : Acquisition Parcelle',            description: 'Sécurisez votre terrain viabilisé avec Titre Foncier.',                                   image_url: '', order: 11, is_active: true },
  { section_name: 'etape1_duree',     title: 'Immédiat',                                  description: '',                                                                                           image_url: '', order: 12, is_active: true },
  { section_name: 'etape1_budget',    title: 'À partir de 6.5M FCFA',                    description: '',                                                                                           image_url: '', order: 13, is_active: true },
  { section_name: 'etape1_details',   title: 'Détails étape 1',                           description: "Titre Foncier individuel\nViabilisation complète\nFinancement CBAO possible",               image_url: '', order: 14, is_active: true },
  { section_name: 'etape2_titre',     title: 'Étape 2 : Construction',                    description: "Confiez-nous la construction quand vous êtes prêt.",                                        image_url: '', order: 15, is_active: true },
  { section_name: 'etape2_duree',     title: '24-30 mois',                                description: '',                                                                                           image_url: '', order: 16, is_active: true },
  { section_name: 'etape2_budget',    title: 'Selon modèle choisi',                       description: '',                                                                                           image_url: '', order: 17, is_active: true },
  { section_name: 'etape2_details',   title: 'Détails étape 2',                           description: "Plans architecturaux inclus\nSuivi de chantier rigoureux\nGarantie décennale",             image_url: '', order: 18, is_active: true },
  // ── AVANTAGES ──
  { section_name: 'avantage_1',       title: 'Flexibilité budgétaire',                    description: "Ne vous surendettez pas. Payez le terrain d'abord, reconstituez votre épargne, puis lancez la construction.", image_url: '', order: 20, is_active: true },
  { section_name: 'avantage_2',       title: 'Sécurité foncière',                         description: "Le terrain vous appartient avec un Titre Foncier en votre nom avant même le début des travaux.",              image_url: '', order: 21, is_active: true },
  { section_name: 'avantage_3',       title: 'Accompagnement CPI',                        description: "Un seul interlocuteur de l'achat du terrain jusqu'à la remise des clés de votre villa.",                      image_url: '', order: 22, is_active: true },
  // ── SIMULATEUR ──
  { section_name: 'sim_titre',        title: 'Simulateur de projet global',               description: "Estimez le coût total de votre projet hybride (Parcelle + Construction) et ajustez votre apport pour voir l'impact sur vos mensualités.", image_url: '', order: 30, is_active: true },
  { section_name: 'sim_parcelle_200', title: '6500000',                                   description: '',                                                                                           image_url: '', order: 31, is_active: true },
  { section_name: 'sim_parcelle_225', title: '7300000',                                   description: '',                                                                                           image_url: '', order: 32, is_active: true },
  { section_name: 'sim_villa_f3a',    title: 'Villa F3 A (87 m²)',                        description: '29700000',                                                                                   image_url: '', order: 33, is_active: true },
  { section_name: 'sim_villa_f3b',    title: 'Villa F3 B (89 m²)',                        description: '31500000',                                                                                   image_url: '', order: 34, is_active: true },
  { section_name: 'sim_villa_f4c',    title: 'Villa F4 C (126 m²)',                       description: '35400000',                                                                                   image_url: '', order: 35, is_active: true },
  { section_name: 'sim_villa_f4d',    title: 'Villa F4 D (161 m²)',                       description: '48200000',                                                                                   image_url: '', order: 36, is_active: true },
  { section_name: 'sim_warning',      title: 'Note simulateur',                           description: '⚠️ Durée max CBAO pour terrain nu : 10 ans. Pour acquisition + construction CPI : jusqu\'à 25 ans.', image_url: '', order: 37, is_active: true },
  { section_name: 'sim_cta',          title: 'Démarrer mon projet',                       description: '/reserve-parcelle',                                                                          image_url: '', order: 38, is_active: true },
  // ── FAQ ──
  { section_name: 'faq_titre',        title: 'Questions Fréquentes',                      description: '',                                                                                           image_url: '', order: 40, is_active: true },
  { section_name: 'faq_1',           title: "Suis-je obligé de construire avec CPI si j'achète la parcelle ?", description: "Non, l'achat de la parcelle est indépendant. Cependant, choisir CPI pour la construction vous garantit le respect du cahier des charges de la cité et vous fait bénéficier de tarifs préférentiels.", image_url: '', order: 41, is_active: true },
  { section_name: 'faq_2',           title: "Combien de temps puis-je attendre avant de construire ?",         description: "Vous êtes propriétaire de votre terrain. Vous pouvez attendre le temps nécessaire pour reconstituer votre épargne ou obtenir un nouveau financement.",                                              image_url: '', order: 42, is_active: true },
  { section_name: 'faq_3',           title: "Le crédit CBAO couvre-t-il les deux étapes ?",                    description: "Vous pouvez faire un premier crédit pour le terrain. Une fois remboursé (ou si votre capacité d'endettement le permet), vous pouvez solliciter un second crédit pour la construction.",         image_url: '', order: 43, is_active: true },
  // ── CONTACT ──
  { section_name: 'contact_titre',    title: 'Un conseiller dédié pour votre projet hybride', description: '',                                                                                        image_url: '', order: 50, is_active: true },
];

async function main() {
  const pb = new PocketBase(PB_URL);
  await pb.collection('_superusers').authWithPassword(EMAIL, PASS);
  console.log('✅ Connecté à PocketBase\n');

  const allExisting = await pb.collection('pages_content').getFullList({
    filter: `page_name = "${PAGE}"`,
  });
  const existingMap = {};
  allExisting.forEach(r => { existingMap[r.section_name] = r; });

  let created = 0, updated = 0;

  for (const sec of SECTIONS) {
    const data = { page_name: PAGE, ...sec };
    const rec  = existingMap[sec.section_name];

    if (!rec) {
      await pb.collection('pages_content').create(data);
      console.log(`✅ Créé : ${sec.section_name}`);
      created++;
    } else {
      await pb.collection('pages_content').update(rec.id, { order: sec.order });
      console.log(`🔄 Ordre mis à jour : ${sec.section_name}`);
      updated++;
    }
  }

  console.log(`\nTerminé : ${created} créés, ${updated} mis à jour.`);
}

main().catch(err => {
  console.error('Erreur :', err.message);
  process.exit(1);
});
