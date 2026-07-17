/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("orders");

  const existing = collection.fields.getByName("titre_foncier_remis");
  if (existing) {
    if (existing.type === "bool") {
      return; // field already exists with correct type, skip
    }
    collection.fields.removeByName("titre_foncier_remis"); // exists with wrong type, remove first
  }

  collection.fields.add(new BoolField({
    name: "titre_foncier_remis"
  }));

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("orders");
  collection.fields.removeByName("titre_foncier_remis");
  return app.save(collection);
})
