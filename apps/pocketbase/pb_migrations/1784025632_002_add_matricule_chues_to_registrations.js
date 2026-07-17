/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("registrations");

  const existing = collection.fields.getByName("matricule_chues");
  if (existing) {
    if (existing.type === "text") {
      return; // field already exists with correct type, skip
    }
    collection.fields.removeByName("matricule_chues"); // exists with wrong type, remove first
  }

  collection.fields.add(new TextField({
    name: "matricule_chues"
  }));

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("registrations");
  collection.fields.removeByName("matricule_chues");
  return app.save(collection);
})
