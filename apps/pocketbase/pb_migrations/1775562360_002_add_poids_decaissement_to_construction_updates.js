/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("construction_updates");

  const existing = collection.fields.getByName("poids_decaissement");
  if (existing) {
    if (existing.type === "number") {
      return; // field already exists with correct type, skip
    }
    collection.fields.removeByName("poids_decaissement"); // exists with wrong type, remove first
  }

  collection.fields.add(new NumberField({
    name: "poids_decaissement"
  }));

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("construction_updates");
  collection.fields.removeByName("poids_decaissement");
  return app.save(collection);
})
