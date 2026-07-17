/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("construction_updates");

  const existing = collection.fields.getByName("rapport_secco");
  if (existing) {
    if (existing.type === "text") {
      return; // field already exists with correct type, skip
    }
    collection.fields.removeByName("rapport_secco"); // exists with wrong type, remove first
  }

  collection.fields.add(new TextField({
    name: "rapport_secco"
  }));

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("construction_updates");
  collection.fields.removeByName("rapport_secco");
  return app.save(collection);
})
