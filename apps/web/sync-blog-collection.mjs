/**
 * sync-blog-collection.mjs
 * Creates the blog_articles collection in PocketBase if it does not exist.
 * Run from apps/web/ : node sync-blog-collection.mjs
 */
import PocketBase from 'pocketbase';

const PB_URL = process.env.PB_URL || 'https://cpi-chues.com/hcgi/platform';
const EMAIL  = process.env.PB_EMAIL;
const PASS   = process.env.PB_PASS;
if (!EMAIL || !PASS) { console.error('❌ Définir PB_EMAIL et PB_PASS dans l\'environnement.'); process.exit(1); }
const COLLECTION_NAME = 'blog_articles';

async function main() {
  const pb = new PocketBase(PB_URL);

  // ── 1. Authenticate ────────────────────────────────────────────────────────
  await pb.collection('_superusers').authWithPassword(EMAIL, PASS);
  console.log('✅ Authentifié.\n');

  // ── 2. Check existence ────────────────────────────────────────────────────
  let exists = false;
  try {
    await pb.collections.getOne(COLLECTION_NAME);
    exists = true;
  } catch (_) {}

  if (exists) {
    console.log(`ℹ️  La collection "${COLLECTION_NAME}" existe déjà — rien à faire.`);
    return;
  }

  console.log(`Création de la collection "${COLLECTION_NAME}"…`);

  // ── 3. Field list (flat PocketBase 0.23+ format) ─────────────────────────
  const fields = [
    // Content
    { name: 'titre',               type: 'text',   required: true  },
    { name: 'slug',                type: 'text',   required: true  },
    { name: 'resume',              type: 'text',   required: false },
    { name: 'contenu',             type: 'text',   required: false },
    // Media
    { name: 'image_couverture_url',type: 'text',   required: false },
    { name: 'video_url',           type: 'text',   required: false },
    { name: 'pdf_url',             type: 'text',   required: false },
    { name: 'galerie',             type: 'text',   required: false },
    // Author
    { name: 'auteur',              type: 'text',   required: false },
    { name: 'auteur_avatar',       type: 'text',   required: false },
    { name: 'date_publication',    type: 'text',   required: false },
    { name: 'temps_lecture',       type: 'number', required: false, min: 0, max: null, onlyInt: true },
    // Taxonomy
    {
      name: 'categorie', type: 'select', required: false,
      maxSelect: 1,
      values: ['actualites','immobilier','financement','conseils','villas','parcelles','temoignages','programmes','chues','cbao','guides','diaspora','investissement'],
    },
    { name: 'tags',                type: 'text',   required: false },
    // Status
    {
      name: 'statut', type: 'select', required: false,
      maxSelect: 1,
      values: ['brouillon','publie','archive','programme'],
    },
    // Flags
    { name: 'a_la_une',            type: 'bool',   required: false },
    { name: 'recommande',          type: 'bool',   required: false },
    // Analytics
    { name: 'vues',                type: 'number', required: false, min: 0, max: null, onlyInt: true },
    // SEO
    { name: 'meta_titre',          type: 'text',   required: false },
    { name: 'meta_description',    type: 'text',   required: false },
    { name: 'meta_mots_cles',      type: 'text',   required: false },
    { name: 'og_image_url',        type: 'text',   required: false },
    // Rich content
    { name: 'faq',                 type: 'text',   required: false },
    { name: 'cta_texte',           type: 'text',   required: false },
    { name: 'cta_lien',            type: 'text',   required: false },
  ];

  // ── 4. Create ─────────────────────────────────────────────────────────────
  try {
    const col = await pb.collections.create({
      name:       COLLECTION_NAME,
      type:       'base',
      listRule:   '',     // public read
      viewRule:   '',     // public read
      createRule: null,   // admin only
      updateRule: null,
      deleteRule: null,
      fields,
    });
    console.log(`✅ Collection "${col.name}" créée avec succès (id: ${col.id})`);
    console.log(`   ${fields.length} champs définis.`);
  } catch (err) {
    console.error('❌ Échec :', err.message);
    if (err.data) console.error(JSON.stringify(err.data, null, 2));
    process.exit(1);
  }
}

main().catch(err => {
  console.error('Erreur fatale :', err.message);
  process.exit(1);
});
