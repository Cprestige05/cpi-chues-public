/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("registrations");

  const existing = collection.fields.getByName("status_changed_at");
  if (existing) {
    if (existing.type === "autodate") {
      return; // field already exists with correct type, skip
    }
    collection.fields.removeByName("status_changed_at"); // exists with wrong type, remove first
  }

  collection.fields.add(new AutodateField({
    name: "status_changed_at",
    required: false,
    onCreate: false,
    onUpdate: true
  }));

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("registrations");
  collection.fields.removeByName("status_changed_at");
  return app.save(collection);
})
