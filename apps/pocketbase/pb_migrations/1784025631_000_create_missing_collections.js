/// <reference path="../pb_data/types.d.ts" />
// Les collections "dossier_history" et "leads" avaient été créées à la main dans
// l'UI d'administration de la production — aucune migration ne les crée. Sur toute
// base reconstruite depuis pb_migrations (poste de dev, nouvel environnement), les
// migrations suivantes échouaient donc au démarrage :
//   - 1784025633_001_add_created_updated_to_dossier_history.js
//   - 1784025634_001_configure_leads_crm.js
//   - 1784043089_001_add_relanceLe_to_leads.js
// On crée ici les deux collections dans leur état d'origine (sans les champs
// ajoutés par ces migrations, qui s'appliquent juste après). Idempotent : si la
// collection existe déjà — cas de la production — la migration ne fait rien.
migrate((app) => {
  const ADMIN = "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'";
  const AUTH = '@request.auth.id != ""';

  const exists = (name) => {
    try {
      app.findCollectionByNameOrId(name);
      return true;
    } catch (e) {
      return false;
    }
  };

  const text = (name, required, max) => ({
    type: 'text',
    name: name,
    required: !!required,
    max: max || 0,
    min: 0,
    pattern: '',
    autogeneratePattern: '',
    hidden: false,
    presentable: false,
    primaryKey: false,
    system: false,
  });

  // ── dossier_history — schéma repris de create_pb_collections.mjs ──────────
  // Sans created/updated : ils sont ajoutés par 1784025633 (fidèle à l'historique
  // de la production, où la collection avait bien été créée sans ces champs).
  if (!exists('dossier_history')) {
    app.save(new Collection({
      name: 'dossier_history',
      type: 'base',
      fields: [
        text('registration_id', true),
        text('action'),
        text('from_status'),
        text('to_status'),
        text('author'),
        text('author_id'),
        text('note', false, 2000),
      ],
      listRule: ADMIN,
      viewRule: ADMIN,
      createRule: AUTH,
      updateRule: ADMIN,
      deleteRule: ADMIN,
    }));
    console.log('✓ Collection créée : dossier_history');
  }

  // ── leads (CRM) ──────────────────────────────────────────────────────────
  // Champs d'origine uniquement ; lastName, programme, assignedTo, lastContact,
  // priorite, registrationId, created et updated arrivent avec 1784025634, et
  // relanceLe avec 1784043089.
  // createRule public : les leads sont créés par des visiteurs anonymes
  // (newsletter du footer, formulaire de contact, simulateur). La lecture, elle,
  // reste réservée aux admins — ce sont des données personnelles.
  if (!exists('leads')) {
    app.save(new Collection({
      name: 'leads',
      type: 'base',
      fields: [
        text('firstName'),
        { type: 'email', name: 'email', required: false, exceptDomains: null, onlyDomains: null, hidden: false, presentable: false, system: false },
        text('phone'),
        text('source'),
        text('status'),
        text('interest'),
        text('notes', false, 2000),
      ],
      listRule: ADMIN,
      viewRule: ADMIN,
      createRule: '',
      updateRule: ADMIN,
      deleteRule: ADMIN,
    }));
    console.log('✓ Collection créée : leads');
  }
}, (app) => {
  for (const name of ['leads', 'dossier_history']) {
    try {
      app.delete(app.findCollectionByNameOrId(name));
    } catch (e) {
      // déjà absente
    }
  }
});
