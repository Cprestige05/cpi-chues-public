/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const ordersCollection = app.findCollectionByNameOrId("orders");
  const collection = app.findCollectionByNameOrId("orders");

  const existing = collection.fields.getByName("linked_orders");
  if (existing) {
    if (existing.type === "relation") {
      return; // field already exists with correct type, skip
    }
    collection.fields.removeByName("linked_orders"); // exists with wrong type, remove first
  }

  collection.fields.add(new RelationField({
    name: "linked_orders",
    required: false,
    collectionId: ordersCollection.id,
    maxSelect: 0
  }));

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("orders");
  collection.fields.removeByName("linked_orders");
  return app.save(collection);
})
