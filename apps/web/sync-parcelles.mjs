/**
 * sync-parcelles.mjs
 * Synchronise toutes les sections de la page "parcelles" dans PocketBase.
 * Exécuter depuis apps/web/ : node sync-parcelles.mjs
 */
import PocketBase from 'pocketbase';

const PB_URL  = process.env.PB_URL || 'https://cpi-chues.com/hcgi/platform';
const EMAIL   = process.env.PB_EMAIL;
const PASS    = process.env.PB_PASS;
if (!EMAIL || !PASS) { console.error('❌ Définir PB_EMAIL et PB_PASS dans l\'environnement.'); process.exit(1); }
const PAGE    = 'parcelles';

const SECTIONS = [
  // ── HERO ──
  { section_name: 'hero_image',            title: 'Image de fond hero parcelles',           description: '',                image_url: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?q=80&w=1600&auto=format&fit=crop', order: 1,  is_active: true },
  { section_name: 'hero_badge',            title: 'Programme Enseignants CHUES',             description: '',                image_url: '', order: 2,  is_active: true },
  { section_name: 'hero_titre',            title: 'Parcelles viabilisées',                   description: '',                image_url: '', order: 3,  is_active: true },
  { section_name: 'hero_titre_accent',     title: 'par îlot',                                description: '',                image_url: '', order: 4,  is_active: true },
  { section_name: 'hero_sous_titre',       title: 'Sous-titre hero',                         description: '',                image_url: '', order: 5,  is_active: true },
  { section_name: 'hero_stat_label_dispo', title: 'Lots disponibles',                        description: '',                image_url: '', order: 6,  is_active: true },
  { section_name: 'hero_stat_label_ilots', title: 'Îlots',                                   description: '',                image_url: '', order: 7,  is_active: true },
  { section_name: 'hero_stat_cbao',        title: '10 ans',                                  description: 'Durée CBAO',      image_url: '', order: 8,  is_active: true },
  { section_name: 'hero_stat_titre',       title: 'Individuel',                              description: 'Titre foncier',   image_url: '', order: 9,  is_active: true },
  { section_name: 'hero_cta_reserve',      title: 'Réserver ma parcelle',                    description: '',                image_url: '', order: 10, is_active: true },
  { section_name: 'hero_cta_ilots',        title: 'Voir les îlots',                          description: '',                image_url: '', order: 11, is_active: true },
  { section_name: 'hero_scroll',           title: 'Explorer les îlots',                      description: '',                image_url: '', order: 12, is_active: true },
  // ── PLAN DE MASSE ──
  { section_name: 'plan_masse',            title: 'Plan de lot — Programme CPI Enseignants', description: "Plan de masse officiel du lotissement. Retrouvez la localisation de chaque îlot, les dimensions et l'organisation générale du site.", image_url: '', order: 20, is_active: true },
  { section_name: 'plan_badge',            title: 'Plan du lotissement',                     description: '',                image_url: '', order: 21, is_active: true },
  { section_name: 'plan_btn_fullscreen',   title: 'Plein écran',                             description: '',                image_url: '', order: 22, is_active: true },
  { section_name: 'plan_btn_download',     title: 'Télécharger',                             description: '',                image_url: '', order: 23, is_active: true },
  // ── CATALOGUE DES LOTS ──
  { section_name: 'catalogue_badge',              title: 'Catalogue des lots', description: '',                           image_url: '', order: 30, is_active: true },
  { section_name: 'catalogue_btn_expand',         title: 'Tout déplier',       description: '',                           image_url: '', order: 31, is_active: true },
  { section_name: 'catalogue_btn_collapse',       title: 'Tout replier',       description: '',                           image_url: '', order: 32, is_active: true },
  { section_name: 'filtre_tous',                  title: 'Tous',               description: '',                           image_url: '', order: 33, is_active: true },
  { section_name: 'filtre_dispo',                 title: '● Disponibles',      description: '',                           image_url: '', order: 34, is_active: true },
  { section_name: 'filtre_reserve',               title: '● Réservés',         description: '',                           image_url: '', order: 35, is_active: true },
  { section_name: 'filtre_vendu',                 title: '● Vendus',           description: '',                           image_url: '', order: 36, is_active: true },
  { section_name: 'catalogue_search_placeholder', title: 'N° lot ou îlot…',    description: '',                           image_url: '', order: 37, is_active: true },
  { section_name: 'note_lots',                    title: 'Note lots viabilisés',description: "Tous les lots sont viabilisés — eau, électricité et voirie accessibles. Titre foncier individuel remis à chaque propriétaire. Prix indicatifs, conditions de financement définitives fixées par la CBAO.", image_url: '', order: 38, is_active: true },
  // ── AVANTAGES ──
  { section_name: 'avantages_badge', title: 'Les avantages',                              description: '', image_url: '', order: 50, is_active: true },
  { section_name: 'avantages_titre', title: 'Pourquoi choisir une parcelle CPI ?',         description: '', image_url: '', order: 51, is_active: true },
  { section_name: 'avantage_1',      title: 'Sécurité juridique',                         description: 'Titre foncier individuel remis à chaque propriétaire.',          image_url: '', order: 52, is_active: true },
  { section_name: 'avantage_2',      title: 'Viabilisation totale',                       description: 'Eau, électricité et voirie accessibles.',                        image_url: '', order: 53, is_active: true },
  { section_name: 'avantage_3',      title: 'Financement CBAO',                           description: 'Crédit immobilier sur 10 ans, taux préférentiel CHUES.',         image_url: '', order: 54, is_active: true },
  { section_name: 'avantage_4',      title: 'Cadre légal CHUES',                          description: 'Convention tripartite signée le 07/01/2026.',                    image_url: '', order: 55, is_active: true },
  { section_name: 'avantage_5',      title: 'Construire à votre rythme',                  description: 'La construction peut venir quand vous voulez.',                  image_url: '', order: 56, is_active: true },
  { section_name: 'avantage_6',      title: 'Option villa',                               description: "Combinez parcelle + construction d'une villa CPI.",              image_url: '', order: 57, is_active: true },
  // ── BLOC FINANCEMENT CBAO ──
  { section_name: 'cbao_badge',       title: 'Financement exclusif CBAO Attijariwafa Bank', description: '',                                                                                                                            image_url: '', order: 65, is_active: true },
  { section_name: 'cbao_description', title: 'Description CBAO parcelles',                  description: "Pour les parcelles, la CBAO verse la totalité du financement en une seule fois à CPI Immobilier après validation de votre dossier. Vous remboursez ensuite mensuellement pendant 10 ans maximum.", image_url: '', order: 66, is_active: true },
  { section_name: 'cbao_cta',         title: 'Voir les conditions complètes',               description: '/financement',                                                                                                                image_url: '', order: 67, is_active: true },
  // ── PROCESSUS ACQUISITION ──
  { section_name: 'acq_badge',      title: 'Financement CBAO',                             description: '',                                                            image_url: '', order: 70, is_active: true },
  { section_name: 'acq_titre',      title: "Processus d'acquisition foncière",              description: '',                                                            image_url: '', order: 71, is_active: true },
  { section_name: 'acq_sous_titre', title: 'Sous-titre processus',                         description: "De l'inscription à la remise du titre foncier — 5 étapes simples.", image_url: '', order: 72, is_active: true },
  // ── FAQ ──
  { section_name: 'faq_titre', title: 'Questions fréquentes',                              description: 'Tout ce que vous devez savoir sur nos parcelles et îlots',     image_url: '', order: 80, is_active: true },
  { section_name: 'faq_1',     title: "Puis-je acheter une parcelle sans être enseignant ?", description: "Non, le programme est réservé aux membres de la CHUES en règle avec leurs cotisations.",                                   image_url: '', order: 81, is_active: true },
  { section_name: 'faq_2',     title: 'Le titre foncier est-il individuel ?',              description: 'Oui. Chaque acquéreur reçoit un titre foncier individuel à son nom.',                                                       image_url: '', order: 82, is_active: true },
  { section_name: 'faq_3',     title: 'Puis-je construire immédiatement ?',                description: 'Oui, les terrains sont viabilisés. Vous pouvez aussi attendre.',                                                          image_url: '', order: 83, is_active: true },
  { section_name: 'faq_4',     title: 'Comment est versé le financement CBAO ?',           description: 'La CBAO effectue un versement unique à CPI. Vous remboursez sur 10 ans max.',                                            image_url: '', order: 84, is_active: true },
  { section_name: 'faq_5',     title: "Qu'est-ce qu'un lot en angle ou double façade ?",   description: "Un lot 'Angle' est en coin d'îlot (2 façades exposées sur la rue). 'Double Facade' signifie que le lot bénéficie d'une exposition sur deux voies publiques.", image_url: '', order: 85, is_active: true },
  { section_name: 'faq_6',     title: 'Comment est calculée la mensualité ?',              description: "Sur la base d'un taux CBAO de 8,5% annuel sur 10 ans. Les conditions définitives sont fixées par la CBAO.",              image_url: '', order: 86, is_active: true },
  // ── CTA FINAL ──
  { section_name: 'cta_badge',        title: 'Stock limité',              description: '',                                                                                                                                          image_url: '', order: 90, is_active: true },
  { section_name: 'cta_titre',        title: 'Sécurisez votre terrain',   description: '',                                                                                                                                          image_url: '', order: 91, is_active: true },
  { section_name: 'cta_titre_accent', title: "dès aujourd'hui",           description: '',                                                                                                                                          image_url: '', order: 92, is_active: true },
  { section_name: 'cta_description',  title: 'Description CTA final',     description: "Les parcelles sont disponibles en nombre limité dans chaque îlot. Inscrivez-vous pour constituer votre dossier et sécuriser votre terrain avant la clôture du programme.", image_url: '', order: 93, is_active: true },
  { section_name: 'cta_btn1',         title: 'Commencer mon dossier',     description: '/inscription',                                                                                                                              image_url: '', order: 94, is_active: true },
  { section_name: 'cta_btn2',         title: 'Voir les villas',           description: '/villas',                                                                                                                                   image_url: '', order: 95, is_active: true },
];

async function main() {
  const pb = new PocketBase(PB_URL);
  // PocketBase SDK 0.22+ uses _superusers collection instead of pb.admins
  await pb.collection('_superusers').authWithPassword(EMAIL, PASS);
  console.log('✅ Connecté à PocketBase\n');

  // Fetch existing records for this page
  const allExisting = await pb.collection('pages_content').getFullList({
    filter: `page_name = "${PAGE}"`,
  });
  const existingMap = {};
  allExisting.forEach(r => { existingMap[r.section_name] = r; });

  let created = 0, updated = 0, skipped = 0;

  for (const sec of SECTIONS) {
    const data = { page_name: PAGE, ...sec };
    const rec  = existingMap[sec.section_name];

    if (!rec) {
      await pb.collection('pages_content').create(data);
      console.log(`✅ Créé : ${sec.section_name}`);
      created++;
    } else {
      // Don't overwrite plan_masse image if admin already uploaded one
      if (sec.section_name === 'plan_masse' && rec.image_url) {
        console.log(`⏭  Ignoré (image admin présente) : ${sec.section_name}`);
        skipped++;
        continue;
      }
      // For existing sections: only sync order, keep admin edits intact
      await pb.collection('pages_content').update(rec.id, { order: sec.order });
      console.log(`🔄 Ordre mis à jour : ${sec.section_name}`);
      updated++;
    }
  }

  console.log(`\nTerminé : ${created} créés, ${updated} mis à jour, ${skipped} ignorés.`);
}

main().catch(err => {
  console.error('Erreur :', err.message);
  process.exit(1);
});
