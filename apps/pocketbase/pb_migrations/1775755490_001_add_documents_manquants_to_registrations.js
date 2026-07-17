/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("registrations");

  const existing = collection.fields.getByName("documents_manquants");
  if (existing) {
    if (existing.type === "text") {
      return; // field already exists with correct type, skip
    }
    collection.fields.removeByName("documents_manquants"); // exists with wrong type, remove first
  }

  collection.fields.add(new TextField({
    name: "documents_manquants",
    required: false
  }));

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("registrations");
  collection.fields.removeByName("documents_manquants");
  return app.save(collection);
})
