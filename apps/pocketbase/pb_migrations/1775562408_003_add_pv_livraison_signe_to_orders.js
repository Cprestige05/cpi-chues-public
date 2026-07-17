/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("orders");

  const existing = collection.fields.getByName("pv_livraison_signe");
  if (existing) {
    if (existing.type === "bool") {
      return; // field already exists with correct type, skip
    }
    collection.fields.removeByName("pv_livraison_signe"); // exists with wrong type, remove first
  }

  collection.fields.add(new BoolField({
    name: "pv_livraison_signe"
  }));

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("orders");
  collection.fields.removeByName("pv_livraison_signe");
  return app.save(collection);
})
