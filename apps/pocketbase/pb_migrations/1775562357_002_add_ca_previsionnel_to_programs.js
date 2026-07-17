/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("programs");

  const existing = collection.fields.getByName("ca_previsionnel");
  if (existing) {
    if (existing.type === "number") {
      return; // field already exists with correct type, skip
    }
    collection.fields.removeByName("ca_previsionnel"); // exists with wrong type, remove first
  }

  collection.fields.add(new NumberField({
    name: "ca_previsionnel"
  }));

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("programs");
  collection.fields.removeByName("ca_previsionnel");
  return app.save(collection);
})
