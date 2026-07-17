/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("registrations");

  const existing = collection.fields.getByName("accord_cbao_numero");
  if (existing) {
    if (existing.type === "text") {
      return; // field already exists with correct type, skip
    }
    collection.fields.removeByName("accord_cbao_numero"); // exists with wrong type, remove first
  }

  collection.fields.add(new TextField({
    name: "accord_cbao_numero",
    required: false
  }));

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("registrations");
  collection.fields.removeByName("accord_cbao_numero");
  return app.save(collection);
})
