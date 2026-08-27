/// <reference path="../pb_data/types.d.ts" />
// Correctifs de sécurité (audit 2026-08-04) :
//  - password_resets : jetons de réinitialisation NE doivent JAMAIS être publics
//    (fuite = prise de contrôle de compte). → admin only (null).
//  - agents : PII employés (tel/WhatsApp/email) → réservé aux authentifiés.
//  - appointments / parrainage_commissions / audit_logs / dossier_history :
//    stoppe la lecture inter-utilisateurs (tout authentifié lisait tout).
//  - messages : update réservé au propriétaire/admin (le patch 006 visait un
//    champ inexistant `registration_id`; la vraie clé est `client_id`).
migrate((app) => {
  const A = "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'";
  const AUTH = "@request.auth.id != ''";

  const fixes = [
    // CRITIQUE — aucun accès client légitime ; tout passe par des hooks privilégiés.
    { name: 'password_resets', rules: {
        listRule: null, viewRule: null, createRule: null, updateRule: null, deleteRule: null } },

    // PII employés — au minimum authentifié (retire l'accès anonyme).
    { name: 'agents', rules: {
        listRule: AUTH, viewRule: AUTH } },

    // Collections internes (create_pb_collections.mjs) — isolation par propriétaire/rôle.
    { name: 'appointments', rules: {
        listRule: `${A} || clientEmail = @request.auth.email || agentId = @request.auth.id`,
        viewRule: `${A} || clientEmail = @request.auth.email || agentId = @request.auth.id`,
        createRule: A, updateRule: A, deleteRule: A } },
    { name: 'parrainage_commissions', rules: {
        listRule: `${A} || parrainEmail = @request.auth.email`,
        viewRule: `${A} || parrainEmail = @request.auth.email`,
        createRule: A, updateRule: A, deleteRule: A } },
    { name: 'audit_logs', rules: {
        listRule: A, viewRule: A, createRule: AUTH, updateRule: null, deleteRule: null } },
    { name: 'dossier_history', rules: {
        listRule: A, viewRule: A, createRule: AUTH, updateRule: A, deleteRule: A } },

    // messages : lecture déjà scopée par client_id ; on ferme l'update global.
    { name: 'messages', rules: {
        updateRule: `client_id = @request.auth.id || ${A}` } },
  ];

  for (const fix of fixes) {
    try {
      const col = app.findCollectionByNameOrId(fix.name);
      for (const [key, value] of Object.entries(fix.rules)) col[key] = value;
      app.save(col);
      console.log(`✓ Sécurité: règles corrigées pour ${fix.name}`);
    } catch (e) {
      // Collection absente (ex. create_pb_collections.mjs non exécuté) → on ignore.
      console.warn(`⚠ ${fix.name}: ${e.message}`);
    }
  }
}, (app) => {
  // Revert no-op : les anciennes règles étaient précisément la faille à ne pas restaurer.
})
