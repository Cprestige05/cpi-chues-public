/**
 * sync-site-complet.mjs
 * Synchronise toutes les pages du site — équivalent au bouton "Sync tout le site" du SuperAdmin.
 * Ne crée que les sections manquantes, ne modifie pas l'existant.
 * Run: node sync-site-complet.mjs
 */
import PocketBase from 'pocketbase';

const PB_URL = process.env.PB_URL || 'https://cpi-chues.com/hcgi/platform';
const EMAIL  = process.env.PB_EMAIL;
const PASS   = process.env.PB_PASS;
if (!EMAIL || !PASS) { console.error('❌ Définir PB_EMAIL et PB_PASS dans l\'environnement.'); process.exit(1); }

// Sections par défaut pour chaque page (repris du SuperAdmin)
// Seules les pages principales non encore initialisées
const DEFAULTS = {
  'header': [
    { section_name: 'logo_texte',       title: 'CPI Immobilier',           description: 'Texte du logo principal',         order: 1,  is_active: true },
    { section_name: 'logo_sous_texte',  title: 'Pour les enseignants',      description: 'Sous-titre sous le logo',         order: 2,  is_active: true },
    { section_name: 'annonce_bandeau',  title: 'Bandeau annonce',           description: '',                                order: 3,  is_active: false },
    { section_name: 'nav_accueil',      title: 'Accueil',                   description: '/',                              order: 10, is_active: true },
    { section_name: 'nav_villas',       title: 'Les Villas',                description: '/villas',                        order: 11, is_active: true },
    { section_name: 'nav_parcelles',    title: 'Les Parcelles',             description: '/parcelles',                     order: 12, is_active: true },
    { section_name: 'nav_programmes',   title: 'Programmes',                description: '/programmes',                    order: 13, is_active: true },
    { section_name: 'nav_financement',  title: 'Financement CBAO',          description: '/financement',                   order: 14, is_active: true },
    { section_name: 'nav_comment',      title: 'Comment ça marche',         description: '/comment-ca-marche',             order: 15, is_active: true },
    { section_name: 'nav_apropos',      title: 'À propos',                  description: '/apropos',                       order: 16, is_active: true },
    { section_name: 'nav_contact',      title: 'Contact',                   description: '/contact',                       order: 17, is_active: true },
    { section_name: 'cta_bouton',       title: "S'inscrire",                description: '/inscription',                   order: 20, is_active: true },
  ],
  'footer': [
    { section_name: 'logo_texte',           title: 'CPI Immobilier',                   description: 'Texte du logo dans le footer',     order: 1,  is_active: true },
    { section_name: 'tagline',              title: 'Pour les enseignants',              description: "La Coopérative CHUES en partenariat avec CPI pour faciliter l'accès à la propriété aux enseignants du Sénégal.", order: 2, is_active: true },
    { section_name: 'supervision',          title: 'Supervisé par la CRSE — État du Sénégal', description: '',                          order: 3,  is_active: true },
    { section_name: 'copyright',            title: '© 2026 CPI Immobilier SARL · Tous droits réservés · Supervision : Mme Aminata Sall SY, Commissaire Principale', description: '', order: 99, is_active: true },
    { section_name: 'lien_cgu',             title: 'Conditions générales',             description: '/cgu',                            order: 50, is_active: true },
    { section_name: 'lien_confidentialite', title: 'Politique de confidentialité',     description: '/confidentialite',                order: 51, is_active: true },
    { section_name: 'lien_mentions',        title: 'Mentions légales',                 description: '/mentions-legales',               order: 52, is_active: true },
    { section_name: 'newsletter_titre',     title: 'Restez informé',                   description: 'Nos dernières offres et actualités immobilières', order: 60, is_active: true },
    { section_name: 'newsletter_bouton',    title: "S'abonner",                        description: '',                                order: 61, is_active: true },
  ],
  'inscription': [
    { section_name: 'hero',            title: "Rejoignez le programme CPI",  description: "Créez votre compte et déposez votre dossier en quelques minutes. Réservé aux enseignants et membres CHUES.", order: 10, is_active: true },
    { section_name: 'badge_securite',  title: 'Données sécurisées',          description: 'Vos informations sont protégées et jamais revendues.',                                               order: 20, is_active: true },
    { section_name: 'badge_gratuit',   title: 'Inscription gratuite',        description: "Aucun frais pour créer votre compte et déposer votre dossier.",                                      order: 21, is_active: true },
    { section_name: 'badge_cbao',      title: 'Partenaire CBAO officiel',    description: 'Financement validé par la CBAO — taux préférentiel enseignants.',                                    order: 22, is_active: true },
    { section_name: 'cta',            title: 'Déjà inscrit ? Connectez-vous', description: '/connexion',                                                                                        order: 90, is_active: true },
  ],
  'connexion': [
    { section_name: 'hero',               title: 'Bienvenue sur CPI Immobilier',   description: "Connectez-vous à votre espace personnel.",                            order: 10, is_active: true },
    { section_name: 'badge_securite',     title: 'Connexion sécurisée',            description: 'Vos données sont protégées par chiffrement SSL.',                      order: 20, is_active: true },
    { section_name: 'mot_de_passe_oublie',title: 'Mot de passe oublié ?',          description: 'Recevez un lien de réinitialisation par email.',                       order: 30, is_active: true },
    { section_name: 'cta',               title: 'Pas encore inscrit ?',            description: '/inscription',                                                         order: 90, is_active: true },
  ],
  'simulateur': [
    { section_name: 'hero',           title: 'Simulez votre financement',    description: "Estimez votre mensualité CBAO en quelques secondes. Taux indicatif 8,5% sur 25 ans pour les villas, 10 ans pour les parcelles.", order: 10, is_active: true },
    { section_name: 'taux_villa',     title: '8,5%',                         description: 'Taux annuel indicatif pour les villas (sur 25 ans max)',                     order: 20, is_active: true },
    { section_name: 'taux_parcelle',  title: '8,5%',                         description: 'Taux annuel indicatif pour les parcelles (sur 10 ans max)',                  order: 21, is_active: true },
    { section_name: 'disclaimer',     title: 'Simulation non contractuelle', description: "Ce simulateur est fourni à titre indicatif. Les conditions définitives sont fixées par la CBAO.", order: 90, is_active: true },
  ],
  'programmes_catalog': [
    { section_name: 'hero',           title: 'Tous nos programmes',          description: 'Découvrez nos programmes immobiliers actifs au Sénégal.',                    order: 10, is_active: true },
    { section_name: 'hero_badge',     title: 'Catalogue programmes',         description: '',                                                                             order: 11, is_active: true },
    { section_name: 'cta',           title: 'Votre projet commence ici',    description: "Choisissez le programme qui correspond à votre situation et déposez votre candidature.", order: 90, is_active: true },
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
    if (existingMap[sec.section_name]) { skipped++; continue; }
    try {
      await pb.collection('pages_content').create({ ...sec, page_name: pageId }, { $autoCancel: false });
      created++;
      console.log(`  ➕ ${sec.section_name}`);
    } catch (e) {
      console.error(`  ❌ ${sec.section_name}: ${e.message}`);
    }
  }
  return { created, skipped };
}

async function main() {
  const pb = new PocketBase(PB_URL);
  await pb.collection('_superusers').authWithPassword(EMAIL, PASS);
  console.log('✅ Authentifié.\n');

  let totalCreated = 0;
  for (const [pageId, sections] of Object.entries(DEFAULTS)) {
    console.log(`📄 ${pageId}`);
    const { created, skipped } = await syncPage(pb, pageId, sections);
    totalCreated += created;
    if (created === 0 && skipped > 0) console.log(`   ✅ Déjà complète (${skipped} sections)\n`);
    else console.log(`   → ${created} créées, ${skipped} déjà présentes\n`);
  }

  console.log(`\n✅ Sync complet terminé — ${totalCreated} section(s) créée(s).`);
}

main().catch(err => {
  console.error('Erreur fatale:', err.message);
  if (err.data) console.error(JSON.stringify(err.data, null, 2));
  process.exit(1);
});
