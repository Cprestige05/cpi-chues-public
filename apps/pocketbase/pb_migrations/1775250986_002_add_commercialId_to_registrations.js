/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("registrations");

  const existing = collection.fields.getByName("commercialId");
  if (existing) {
    if (existing.type === "text") {
      return; // field already exists with correct type, skip
    }
    collection.fields.removeByName("commercialId"); // exists with wrong type, remove first
  }

  collection.fields.add(new TextField({
    name: "commercialId",
    required: false
  }));

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("registrations");
  collection.fields.removeByName("commercialId");
  return app.save(collection);
})