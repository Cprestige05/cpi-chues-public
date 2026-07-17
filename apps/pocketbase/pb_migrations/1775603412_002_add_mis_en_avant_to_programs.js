/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("programs");

  const existing = collection.fields.getByName("mis_en_avant");
  if (existing) {
    if (existing.type === "bool") {
      return; // field already exists with correct type, skip
    }
    collection.fields.removeByName("mis_en_avant"); // exists with wrong type, remove first
  }

  collection.fields.add(new BoolField({
    name: "mis_en_avant"
  }));

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("programs");
  collection.fields.removeByName("mis_en_avant");
  return app.save(collection);
})
