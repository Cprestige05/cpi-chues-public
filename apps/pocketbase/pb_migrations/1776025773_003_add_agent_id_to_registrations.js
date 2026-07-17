/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const agentsCollection = app.findCollectionByNameOrId("agents");
  const collection = app.findCollectionByNameOrId("registrations");

  const existing = collection.fields.getByName("agent_id");
  if (existing) {
    if (existing.type === "relation") {
      return; // field already exists with correct type, skip
    }
    collection.fields.removeByName("agent_id"); // exists with wrong type, remove first
  }

  collection.fields.add(new RelationField({
    name: "agent_id",
    collectionId: agentsCollection.id
  }));

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("registrations");
  collection.fields.removeByName("agent_id");
  return app.save(collection);
})
