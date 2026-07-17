/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  // Ensure proper data isolation across all client-facing collections.
  // Each client can only access their own records.

  const fixes = [
    {
      name: "notifications",
      rules: {
        listRule: "user_id = @request.auth.id",
        viewRule: "user_id = @request.auth.id",
        updateRule: "user_id = @request.auth.id",
        createRule: "@request.auth.id != ''",
        deleteRule: "user_id = @request.auth.id",
      }
    },
    {
      name: "orders",
      rules: {
        listRule: "registrationId.userId = @request.auth.id || @request.auth.role = 'admin' || @request.auth.role = 'superadmin'",
        viewRule: "registrationId.userId = @request.auth.id || @request.auth.role = 'admin' || @request.auth.role = 'superadmin'",
        createRule: "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'",
        updateRule: "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'",
        deleteRule: "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'",
      }
    },
    {
      name: "echeancier",
      rules: {
        listRule: "order_id.registrationId.userId = @request.auth.id || @request.auth.role = 'admin' || @request.auth.role = 'superadmin'",
        viewRule: "order_id.registrationId.userId = @request.auth.id || @request.auth.role = 'admin' || @request.auth.role = 'superadmin'",
        createRule: "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'",
        updateRule: "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'",
        deleteRule: "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'",
      }
    },
    {
      name: "messages",
      rules: {
        listRule: "registration_id.userId = @request.auth.id || @request.auth.role = 'admin' || @request.auth.role = 'superadmin'",
        viewRule: "registration_id.userId = @request.auth.id || @request.auth.role = 'admin' || @request.auth.role = 'superadmin'",
        createRule: "@request.auth.id != ''",
        updateRule: "@request.auth.id != ''",
        deleteRule: "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'",
      }
    },
    {
      name: "payment_receipts",
      rules: {
        listRule: "order_id.registrationId.userId = @request.auth.id || @request.auth.role = 'admin' || @request.auth.role = 'superadmin'",
        viewRule: "order_id.registrationId.userId = @request.auth.id || @request.auth.role = 'admin' || @request.auth.role = 'superadmin'",
      }
    },
    {
      name: "chantier_updates",
      rules: {
        listRule: "registration_id.userId = @request.auth.id || @request.auth.role = 'admin' || @request.auth.role = 'superadmin'",
        viewRule: "registration_id.userId = @request.auth.id || @request.auth.role = 'admin' || @request.auth.role = 'superadmin'",
        createRule: "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'",
        updateRule: "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'",
        deleteRule: "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'",
      }
    },
  ];

  for (const fix of fixes) {
    try {
      const col = app.findCollectionByNameOrId(fix.name);
      for (const [key, value] of Object.entries(fix.rules)) {
        col[key] = value;
      }
      app.save(col);
      console.log(`✓ Fixed rules for: ${fix.name}`);
    } catch (e) {
      console.warn(`Could not fix rules for ${fix.name}: ${e.message}`);
    }
  }
}, (app) => {
  // Revert is a no-op — rules were already set before
})
