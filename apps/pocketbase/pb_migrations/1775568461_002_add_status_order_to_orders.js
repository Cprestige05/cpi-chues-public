/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("orders");

  const existing = collection.fields.getByName("status_order");
  if (existing) {
    if (existing.type === "select") {
      return; // field already exists with correct type, skip
    }
    collection.fields.removeByName("status_order"); // exists with wrong type, remove first
  }

  collection.fields.add(new SelectField({
    name: "status_order",
    required: false,
    values: ["pending", "in_progress", "completed", "rejected"]
  }));

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("orders");
  collection.fields.removeByName("status_order");
  return app.save(collection);
})
