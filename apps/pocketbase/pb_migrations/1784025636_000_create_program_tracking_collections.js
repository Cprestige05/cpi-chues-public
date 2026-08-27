/// <reference path="../pb_data/types.d.ts" />
// Suite de 1784025631 / 1784025635 : "suivi_chantier" et "program_updates"
// existent en production (créées à la main, actuellement vides) mais dans aucune
// migration. Sans elles, la page programme d'un environnement reconstruit part
// en 404 sur deux requêtes — les erreurs sont avalées côté React, mais polluent
// la console et masquent de vrais problèmes.
// Champs déduits de leur usage dans apps/web/src/pages/ProgramDetailPage.jsx.
migrate((app) => {
  const ADMIN = "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'";

  const exists = (name) => {
    try {
      app.findCollectionByNameOrId(name);
      return true;
    } catch (e) {
      return false;
    }
  };

  const text = (name) => ({
    type: 'text', name: name, required: false, max: 0, min: 0, pattern: '',
    autogeneratePattern: '', hidden: false, presentable: false, primaryKey: false, system: false,
  });
  const file = (name, maxSelect) => ({
    type: 'file', name: name, required: false, maxSelect: maxSelect || 1, maxSize: 0,
    mimeTypes: [], thumbs: [], protected: false, hidden: false, presentable: false, system: false,
  });
  const autodates = () => ([
    { type: 'autodate', name: 'created', onCreate: true, onUpdate: false, required: false, hidden: false, presentable: false, system: false },
    { type: 'autodate', name: 'updated', onCreate: true, onUpdate: true, required: false, hidden: false, presentable: false, system: false },
  ]);

  // Photos d'avancement du chantier, rattachées à un programme (champ programId).
  if (!exists('suivi_chantier')) {
    app.save(new Collection({
      name: 'suivi_chantier',
      type: 'base',
      fields: [text('programId'), text('titre'), file('fichier'), file('image'), ...autodates()],
      listRule: '', viewRule: '',
      createRule: ADMIN, updateRule: ADMIN, deleteRule: ADMIN,
    }));
    console.log('✓ Collection créée : suivi_chantier');
  }

  // Actualités de chantier paginées (tri sur -created), avec galerie multiple.
  if (!exists('program_updates')) {
    app.save(new Collection({
      name: 'program_updates',
      type: 'base',
      fields: [text('program'), text('titre'), text('description'), file('photos', 99), ...autodates()],
      listRule: '', viewRule: '',
      createRule: ADMIN, updateRule: ADMIN, deleteRule: ADMIN,
    }));
    console.log('✓ Collection créée : program_updates');
  }
}, (app) => {
  for (const name of ['program_updates', 'suivi_chantier']) {
    try {
      app.delete(app.findCollectionByNameOrId(name));
    } catch (e) {
      // déjà absente
    }
  }
});
