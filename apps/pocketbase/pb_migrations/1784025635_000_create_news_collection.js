/// <reference path="../pb_data/types.d.ts" />
// Comme "leads" et "dossier_history" (cf. 1784025631), la collection "news"
// — les actualités du site public — a été créée à la main dans l'UI de la
// production et n'existe dans aucune migration. Toute base reconstruite depuis
// pb_migrations démarre donc sans elle et la page /actualites reste vide.
// Schéma repris des enregistrements de production. Idempotent.
migrate((app) => {
  const ADMIN = "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'";

  try {
    app.findCollectionByNameOrId('news');
    return; // déjà présente (production)
  } catch (e) {
    // absente → on la crée
  }

  const text = (name, max) => ({
    type: 'text',
    name: name,
    required: false,
    max: max || 0,
    min: 0,
    pattern: '',
    autogeneratePattern: '',
    hidden: false,
    presentable: false,
    primaryKey: false,
    system: false,
  });
  const json = (name) => ({
    type: 'json', name: name, required: false, maxSize: 0,
    hidden: false, presentable: false, system: false,
  });

  app.save(new Collection({
    name: 'news',
    type: 'base',
    fields: [
      text('titre'),
      text('slug'),
      text('resume', 5000),
      text('contenu'),
      text('image_url'),
      text('image_couverture'),
      json('gallery'),
      json('videos'),
      json('tags'),
      text('categorie'),
      text('auteur'),
      text('statut'),
      { type: 'bool', name: 'epingle', required: false, hidden: false, presentable: false, system: false },
      text('publie_le'),
      { type: 'number', name: 'vues', required: false, onlyInt: true, hidden: false, presentable: false, system: false },
    ],
    // Contenu éditorial public : lecture ouverte, écriture réservée aux admins.
    listRule: '',
    viewRule: '',
    createRule: ADMIN,
    updateRule: ADMIN,
    deleteRule: ADMIN,
  }));
  console.log('✓ Collection créée : news');
}, (app) => {
  try {
    app.delete(app.findCollectionByNameOrId('news'));
  } catch (e) {
    // déjà absente
  }
});
