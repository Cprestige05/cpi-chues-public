/**
 * CPI Platform — PocketBase Collections Setup Script
 * ─────────────────────────────────────────────────────
 * Crée automatiquement toutes les collections manquantes dans PocketBase :
 *   - appointments         (Calendrier des rendez-vous)
 *   - parrainage_commissions (Commissions parrainage)
 *   - audit_logs           (Journal d'audit équipe)
 *   - dossier_history      (Historique des dossiers)
 *
 * Usage :
 *   node create_pb_collections.mjs
 *
 * Variables d'environnement requises (ou modifier ci-dessous) :
 *   PB_URL     — URL de votre PocketBase (ex: https://cprestige-immobilier.com/hcgi/platform)
 *   PB_EMAIL   — Email de l'administrateur PocketBase
 *   PB_PASS    — Mot de passe de l'administrateur PocketBase
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ⚠️  RÈGLE CRITIQUE — Collection "registrations" (PocketBase Admin → Collections)
 * ─────────────────────────────────────────────────────────────────────────────
 * La listRule de la collection "registrations" DOIT être configurée ainsi
 * dans PocketBase Admin (Settings → Collections → registrations → API Rules) :
 *
 *   listRule:
 *     userId = @request.auth.id || @request.auth.role = "admin" || @request.auth.role = "superadmin"
 *
 * Cette règle garantit :
 *   - Le client ne voit QUE ses propres inscriptions (userId = @request.auth.id)
 *   - Les admins et superadmins voient TOUT
 *
 * Si cette règle est manquante ou trop restrictive, le tableau de bord client
 * retourne une erreur 403 (Permission denied) au lieu de 404 (non trouvé),
 * et l'espace client s'affiche vide avec un message d'erreur de configuration.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import 'dotenv/config';

// ─── CONFIG (modifier si nécessaire) ────────────────────────────────────────
const PB_URL   = process.env.PB_URL   || 'https://cpi-chues.com/hcgi/platform';
const PB_EMAIL = process.env.PB_EMAIL || ''; // ← renseigner votre email admin PocketBase
const PB_PASS  = process.env.PB_PASS  || ''; // ← renseigner votre mot de passe admin PocketBase

// ─── SCHEMAS DES COLLECTIONS ────────────────────────────────────────────────

const COLLECTIONS = [

  // ── 1. Calendrier des rendez-vous ────────────────────────────────────────
  {
    name: 'appointments',
    type: 'base',
    schema: [
      { name: 'title',       type: 'text',   required: true,  options: { min: 1, max: 200 } },
      { name: 'description', type: 'text',   required: false, options: { max: 1000 } },
      { name: 'date',        type: 'text',   required: true,  options: {} },
      { name: 'time',        type: 'text',   required: false, options: {} },
      { name: 'duration',    type: 'number', required: false, options: { min: 5, max: 480 } },
      { name: 'clientName',  type: 'text',   required: false, options: {} },
      { name: 'clientEmail', type: 'email',  required: false, options: {} },
      { name: 'clientPhone', type: 'text',   required: false, options: {} },
      {
        name: 'type',
        type: 'select',
        required: false,
        options: {
          maxSelect: 1,
          values: ['Visite terrain', 'Signature contrat', 'Consultation', 'Appel téléphonique'],
        },
      },
      {
        name: 'status',
        type: 'select',
        required: false,
        options: {
          maxSelect: 1,
          values: ['Planifié', 'Confirmé', 'Annulé', 'Terminé'],
        },
      },
      { name: 'notes',   type: 'text', required: false, options: { max: 2000 } },
      { name: 'agentId', type: 'text', required: false, options: {} },
    ],
    listRule:   "@request.auth.role = 'admin' || @request.auth.role = 'superadmin' || clientEmail = @request.auth.email || agentId = @request.auth.id",
    viewRule:   "@request.auth.role = 'admin' || @request.auth.role = 'superadmin' || clientEmail = @request.auth.email || agentId = @request.auth.id",
    createRule: "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'",
    updateRule: "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'",
    deleteRule: "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'",
  },

  // ── 2. Commissions parrainage ────────────────────────────────────────────
  {
    name: 'parrainage_commissions',
    type: 'base',
    schema: [
      { name: 'parrainEmail',          type: 'email',  required: true,  options: {} },
      { name: 'parrainName',           type: 'text',   required: false, options: {} },
      { name: 'filleulEmail',          type: 'email',  required: false, options: {} },
      { name: 'filleulName',           type: 'text',   required: false, options: {} },
      { name: 'filleulRegistrationId', type: 'text',   required: false, options: {} },
      { name: 'amount',                type: 'number', required: true,  options: { min: 0 } },
      {
        name: 'status',
        type: 'select',
        required: false,
        options: {
          maxSelect: 1,
          values: ['En attente', 'Validée', 'Payée', 'Annulée'],
        },
      },
      { name: 'notes',       type: 'text', required: false, options: { max: 2000 } },
      { name: 'paymentDate', type: 'text', required: false, options: {} },
    ],
    listRule:   "@request.auth.role = 'admin' || @request.auth.role = 'superadmin' || parrainEmail = @request.auth.email",
    viewRule:   "@request.auth.role = 'admin' || @request.auth.role = 'superadmin' || parrainEmail = @request.auth.email",
    createRule: "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'",
    updateRule: "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'",
    deleteRule: "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'",
  },

  // ── 3. Journal d'audit ───────────────────────────────────────────────────
  {
    name: 'audit_logs',
    type: 'base',
    schema: [
      { name: 'action',      type: 'text',  required: true,  options: {} },
      { name: 'collection',  type: 'text',  required: false, options: {} },
      { name: 'record_id',   type: 'text',  required: false, options: {} },
      { name: 'user_id',     type: 'text',  required: false, options: {} },
      { name: 'user_email',  type: 'email', required: false, options: {} },
      { name: 'user_name',   type: 'text',  required: false, options: {} },
      { name: 'data',        type: 'json',  required: false, options: {} },
      { name: 'ip',          type: 'text',  required: false, options: {} },
    ],
    listRule:   "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'",
    viewRule:   "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'",
    createRule: '@request.auth.id != ""',
    updateRule: null,
    deleteRule: null,
  },

  // ── 4. Historique des dossiers ───────────────────────────────────────────
  {
    name: 'dossier_history',
    type: 'base',
    schema: [
      { name: 'registration_id', type: 'text', required: true,  options: {} },
      { name: 'action',          type: 'text', required: false, options: {} },
      { name: 'from_status',     type: 'text', required: false, options: {} },
      { name: 'to_status',       type: 'text', required: false, options: {} },
      { name: 'author',          type: 'text', required: false, options: {} },
      { name: 'author_id',       type: 'text', required: false, options: {} },
      { name: 'note',            type: 'text', required: false, options: { max: 2000 } },
    ],
    listRule:   "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'",
    viewRule:   "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'",
    createRule: '@request.auth.id != ""',
    updateRule: "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'",
    deleteRule: "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'",
  },
];

// ─── MAIN ────────────────────────────────────────────────────────────────────

async function main() {
  console.log('\n🚀 CPI Platform — PocketBase Collections Setup');
  console.log('━'.repeat(55));
  console.log(`📍 PocketBase URL : ${PB_URL}`);

  if (!PB_EMAIL || !PB_PASS) {
    console.error('\n❌ Erreur : PB_EMAIL et PB_PASS sont requis.');
    console.error('   Définissez-les en variables d\'environnement ou modifiez le script.');
    console.error('\n   Exemple :');
    console.error('   PB_EMAIL=admin@example.com PB_PASS=yourpassword node create_pb_collections.mjs\n');
    process.exit(1);
  }

  // 1. Authenticate as PocketBase superadmin
  console.log('\n🔐 Authentification…');
  let token;
  try {
    const res = await fetch(`${PB_URL}/api/admins/auth-with-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identity: PB_EMAIL, password: PB_PASS }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(`HTTP ${res.status}: ${err.message || res.statusText}`);
    }
    const data = await res.json();
    token = data.token;
    console.log(`   ✅ Connecté en tant que : ${data.admin?.email || PB_EMAIL}`);
  } catch (err) {
    console.error(`\n❌ Échec de l'authentification : ${err.message}`);
    console.error('   Vérifiez PB_EMAIL et PB_PASS.\n');
    process.exit(1);
  }

  // 2. Get existing collections
  console.log('\n📦 Vérification des collections existantes…');
  let existing = new Set();
  try {
    const res = await fetch(`${PB_URL}/api/collections?perPage=200`, {
      headers: { Authorization: token },
    });
    const data = await res.json();
    (data.items || []).forEach(c => existing.add(c.name));
    console.log(`   ${existing.size} collection(s) trouvée(s) : ${[...existing].join(', ')}`);
  } catch (err) {
    console.warn(`   ⚠️  Impossible de lister les collections : ${err.message}`);
  }

  // 3. Create missing collections
  console.log('\n🛠  Création des collections manquantes…');
  let created = 0, skipped = 0, failed = 0;

  for (const col of COLLECTIONS) {
    if (existing.has(col.name)) {
      console.log(`   ⏭  ${col.name} — déjà existante, ignorée`);
      skipped++;
      continue;
    }

    try {
      const res = await fetch(`${PB_URL}/api/collections`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token,
        },
        body: JSON.stringify(col),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(`HTTP ${res.status}: ${JSON.stringify(err)}`);
      }

      console.log(`   ✅ ${col.name} — créée avec ${col.schema.length} champ(s)`);
      created++;
    } catch (err) {
      console.error(`   ❌ ${col.name} — échec : ${err.message}`);
      failed++;
    }
  }

  // 4. Summary
  console.log('\n' + '━'.repeat(55));
  console.log(`📊 Résumé :`);
  console.log(`   ✅ Créées  : ${created}`);
  console.log(`   ⏭  Ignorées : ${skipped}`);
  if (failed > 0) console.log(`   ❌ Échouées : ${failed}`);
  console.log('\n✨ Configuration terminée !');
  console.log('   Rechargez la plateforme CPI pour activer les nouvelles fonctionnalités.\n');
}

main().catch(err => {
  console.error('\n❌ Erreur inattendue :', err);
  process.exit(1);
});
