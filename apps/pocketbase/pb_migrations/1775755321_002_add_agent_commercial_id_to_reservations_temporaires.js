/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const usersCollection = app.findCollectionByNameOrId("users");
  const collection = app.findCollectionByNameOrId("reservations_temporaires");

  const existing = collection.fields.getByName("agent_commercial_id");
  if (existing) {
    if (existing.type === "relation") {
      return; // field already exists with correct type, skip
    }
    collection.fields.removeByName("agent_commercial_id"); // exists with wrong type, remove first
  }

  collection.fields.add(new RelationField({
    name: "agent_commercial_id",
    required: false,
    collectionId: usersCollection.id
  }));

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("reservations_temporaires");
  collection.fields.removeByName("agent_commercial_id");
  return app.save(collection);
})
