/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  // Fix chantier_updates listRule and viewRule so clients only see their own records.
  // The collection was created with empty rules (public access) — tighten to per-client.
  try {
    const collection = app.findCollectionByNameOrId("chantier_updates");

    // Clients can list only their own updates via registration_id → userId
    // Admins and superadmins can list all
    collection.listRule = "registration_id.userId = @request.auth.id || @request.auth.role = 'admin' || @request.auth.role = 'superadmin'";
    collection.viewRule = "registration_id.userId = @request.auth.id || @request.auth.role = 'admin' || @request.auth.role = 'superadmin'";

    // Only admins/superadmins can create/update/delete
    collection.createRule = "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'";
    collection.updateRule = "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'";
    collection.deleteRule = "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'";

    return app.save(collection);
  } catch (e) {
    console.error("chantier_updates security fix failed:", e.message);
    throw e;
  }
}, (app) => {
  // Revert: restore open rules (as they were)
  try {
    const collection = app.findCollectionByNameOrId("chantier_updates");
    collection.listRule = "";
    collection.viewRule = "";
    return app.save(collection);
  } catch (e) {
    console.warn("Revert chantier_updates rules:", e.message);
  }
})
