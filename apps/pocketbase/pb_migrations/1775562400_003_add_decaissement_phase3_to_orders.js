/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("orders");

  const existing = collection.fields.getByName("decaissement_phase3");
  if (existing) {
    if (existing.type === "number") {
      return; // field already exists with correct type, skip
    }
    collection.fields.removeByName("decaissement_phase3"); // exists with wrong type, remove first
  }

  collection.fields.add(new NumberField({
    name: "decaissement_phase3"
  }));

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("orders");
  collection.fields.removeByName("decaissement_phase3");
  return app.save(collection);
})
