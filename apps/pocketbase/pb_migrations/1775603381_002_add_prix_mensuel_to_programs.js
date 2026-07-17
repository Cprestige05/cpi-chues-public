/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("programs");

  const existing = collection.fields.getByName("prix_mensuel");
  if (existing) {
    if (existing.type === "number") {
      return; // field already exists with correct type, skip
    }
    collection.fields.removeByName("prix_mensuel"); // exists with wrong type, remove first
  }

  collection.fields.add(new NumberField({
    name: "prix_mensuel"
  }));

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("programs");
  collection.fields.removeByName("prix_mensuel");
  return app.save(collection);
})
