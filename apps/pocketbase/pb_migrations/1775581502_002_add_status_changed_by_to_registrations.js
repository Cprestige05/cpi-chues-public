/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const _pb_users_auth_Collection = app.findCollectionByNameOrId("_pb_users_auth_");
  const collection = app.findCollectionByNameOrId("registrations");

  const existing = collection.fields.getByName("status_changed_by");
  if (existing) {
    if (existing.type === "relation") {
      return; // field already exists with correct type, skip
    }
    collection.fields.removeByName("status_changed_by"); // exists with wrong type, remove first
  }

  collection.fields.add(new RelationField({
    name: "status_changed_by",
    required: false,
    collectionId: _pb_users_auth_Collection.id
  }));

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("registrations");
  collection.fields.removeByName("status_changed_by");
  return app.save(collection);
})
