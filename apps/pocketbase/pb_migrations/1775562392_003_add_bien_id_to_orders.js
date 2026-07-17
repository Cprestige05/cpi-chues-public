/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const biensCollection = app.findCollectionByNameOrId("biens");
  const collection = app.findCollectionByNameOrId("orders");

  const existing = collection.fields.getByName("bien_id");
  if (existing) {
    if (existing.type === "relation") {
      return; // field already exists with correct type, skip
    }
    collection.fields.removeByName("bien_id"); // exists with wrong type, remove first
  }

  collection.fields.add(new RelationField({
    name: "bien_id",
    collectionId: biensCollection.id
  }));

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("orders");
  collection.fields.removeByName("bien_id");
  return app.save(collection);
})
