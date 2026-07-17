/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("construction_updates");

  const existing = collection.fields.getByName("decaissement_cbao");
  if (existing) {
    if (existing.type === "number") {
      return; // field already exists with correct type, skip
    }
    collection.fields.removeByName("decaissement_cbao"); // exists with wrong type, remove first
  }

  collection.fields.add(new NumberField({
    name: "decaissement_cbao"
  }));

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("construction_updates");
  collection.fields.removeByName("decaissement_cbao");
  return app.save(collection);
})
