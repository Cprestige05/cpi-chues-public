/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("construction_updates");

  const existing = collection.fields.getByName("validee_admin");
  if (existing) {
    if (existing.type === "bool") {
      return; // field already exists with correct type, skip
    }
    collection.fields.removeByName("validee_admin"); // exists with wrong type, remove first
  }

  collection.fields.add(new BoolField({
    name: "validee_admin"
  }));

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("construction_updates");
  collection.fields.removeByName("validee_admin");
  return app.save(collection);
})
