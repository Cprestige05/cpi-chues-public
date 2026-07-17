/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("orders");

  const existing = collection.fields.getByName("date_livraison_prevue");
  if (existing) {
    if (existing.type === "date") {
      return; // field already exists with correct type, skip
    }
    collection.fields.removeByName("date_livraison_prevue"); // exists with wrong type, remove first
  }

  collection.fields.add(new DateField({
    name: "date_livraison_prevue"
  }));

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("orders");
  collection.fields.removeByName("date_livraison_prevue");
  return app.save(collection);
})
