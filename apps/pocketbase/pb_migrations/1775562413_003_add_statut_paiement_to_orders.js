/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("orders");

  const existing = collection.fields.getByName("statut_paiement");
  if (existing) {
    if (existing.type === "select") {
      return; // field already exists with correct type, skip
    }
    collection.fields.removeByName("statut_paiement"); // exists with wrong type, remove first
  }

  collection.fields.add(new SelectField({
    name: "statut_paiement",
    values: ["en_attente", "enregistre", "complet"]
  }));

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("orders");
  collection.fields.removeByName("statut_paiement");
  return app.save(collection);
})
