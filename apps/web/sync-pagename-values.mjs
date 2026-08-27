/**
 * sync-pagename-values.mjs
 * Ajoute toutes les valeurs de page_name manquantes dans le champ SELECT de pages_content.
 * Run: node sync-pagename-values.mjs
 */
import PocketBase from 'pocketbase';

const PB_URL = process.env.PB_URL || 'https://cpi-chues.com/hcgi/platform';
const EMAIL  = process.env.PB_EMAIL;
const PASS   = process.env.PB_PASS;
if (!EMAIL || !PASS) { console.error('❌ Définir PB_EMAIL et PB_PASS dans l\'environnement.'); process.exit(1); }

// Toutes les valeurs nécessaires pour la plateforme CPI
const REQUIRED_VALUES = [
  'accueil',
  'apropos',
  'contact',
  'faq',
  'financement',
  'comment-ca-marche',
  'programmes',
  'programmes_catalog',
  'villas',
  'villa_F3',
  'villa_F4',
  'villa_F4_R1',
  'parcelles',
  'parcelles_construction',
  'financement_cbao',
  'acquisition_cbao',
  'programme_f0gkswy8jll1ptn',
  'header',
  'footer',
  'inscription',
  'connexion',
  'simulateur',
];

async function main() {
  const pb = new PocketBase(PB_URL);
  await pb.collection('_superusers').authWithPassword(EMAIL, PASS);
  console.log('✅ Authentifié.\n');

  const col = await pb.collections.getOne('pages_content');
  const pageNameField = col.fields.find(f => f.name === 'page_name');
  const current = pageNameField?.values || [];

  const missing = REQUIRED_VALUES.filter(v => !current.includes(v));
  if (missing.length === 0) {
    console.log('ℹ️  Toutes les valeurs sont déjà présentes.');
    return;
  }

  console.log(`Ajout de ${missing.length} valeur(s) manquante(s) :`, missing);

  const updatedFields = col.fields.map(f => {
    if (f.name === 'page_name') {
      return { ...f, values: [...current, ...missing] };
    }
    return f;
  });

  await pb.collections.update('pages_content', { fields: updatedFields });
  console.log('\n✅ Champ page_name mis à jour avec succès.');
  console.log('Nouvelles valeurs autorisées :', [...current, ...missing].join(', '));
}

main().catch(err => {
  console.error('Erreur fatale:', err.message);
  if (err.data) console.error(JSON.stringify(err.data, null, 2));
  process.exit(1);
});
