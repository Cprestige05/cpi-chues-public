/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("registrations");

  const existing = collection.fields.getByName("type_financement");
  if (existing) {
    if (existing.type === "select") {
      return; // field already exists with correct type, skip
    }
    collection.fields.removeByName("type_financement"); // exists with wrong type, remove first
  }

  collection.fields.add(new SelectField({
    name: "type_financement",
    required: false,
    values: ["personnel", "cbao", "autre"]
  }));

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("registrations");
  collection.fields.removeByName("type_financement");
  return app.save(collection);
})
