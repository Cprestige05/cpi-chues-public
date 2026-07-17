/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  // The documents_client collection was created with:
  //   createRule = "@request.auth.role = 'admin'"  → clients cannot upload their own docs
  //   type field only allowing: contract/invoice/quote/receipt/other  → CBAO types not allowed
  //   Missing fields: nom, registration_id, statut, motif_rejet
  //
  // This migration:
  //  1. Allows clients to create documents for themselves
  //  2. Adds CBAO document types to the type select field
  //  3. Adds nom, registration_id, statut, motif_rejet fields
  try {
    const collection = app.findCollectionByNameOrId("documents_client");

    // 1. Fix createRule — authenticated users can create docs where they are client_id
    collection.createRule = "@request.auth.id != '' && client_id = @request.auth.id";
    // Clients can list/view their own docs, admins can see all
    collection.listRule = "client_id = @request.auth.id || @request.auth.role = 'admin' || @request.auth.role = 'superadmin'";
    collection.viewRule = "client_id = @request.auth.id || @request.auth.role = 'admin' || @request.auth.role = 'superadmin'";
    collection.updateRule = "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'";

    // 2. Update type field to allow CBAO document types
    const typeField = collection.fields.getByName("type");
    if (typeField) {
      typeField.required = false;
      typeField.values = [
        "cni", "domicile", "domiciliation", "bulletin", "attestation",
        "contract", "invoice", "quote", "receipt", "other"
      ];
    }

    // 3. Add nom field (display name for the document)
    if (!collection.fields.getByName("nom")) {
      collection.fields.add(new TextField({ name: "nom", required: false }));
    }

    // 4. Add registration_id field
    const registrationsCollection = app.findCollectionByNameOrId("registrations");
    if (!collection.fields.getByName("registration_id")) {
      collection.fields.add(new RelationField({
        name: "registration_id",
        required: false,
        collectionId: registrationsCollection.id,
        maxSelect: 1,
        cascadeDelete: false
      }));
    }

    // 5. Add statut field (document validation status)
    if (!collection.fields.getByName("statut")) {
      collection.fields.add(new SelectField({
        name: "statut",
        required: false,
        values: ["en_attente", "valide", "rejete"]
      }));
    }

    // 6. Add motif_rejet field
    if (!collection.fields.getByName("motif_rejet")) {
      collection.fields.add(new TextField({ name: "motif_rejet", required: false }));
    }

    // 7. Make title not required (field is "nom" now, title kept for admin docs)
    const titleField = collection.fields.getByName("title");
    if (titleField) {
      titleField.required = false;
    }

    return app.save(collection);
  } catch (e) {
    console.error("fix_documents_client failed:", e.message);
    throw e;
  }
}, (app) => {
  try {
    const collection = app.findCollectionByNameOrId("documents_client");
    collection.createRule = "@request.auth.role = 'admin'";
    return app.save(collection);
  } catch (e) {
    console.warn("Revert fix_documents_client:", e.message);
  }
})
