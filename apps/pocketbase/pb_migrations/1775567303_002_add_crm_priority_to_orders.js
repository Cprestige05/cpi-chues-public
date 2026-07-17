/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("orders");

  const existing = collection.fields.getByName("crm_priority");
  if (existing) {
    if (existing.type === "number") {
      return; // field already exists with correct type, skip
    }
    collection.fields.removeByName("crm_priority"); // exists with wrong type, remove first
  }

  collection.fields.add(new NumberField({
    name: "crm_priority",
    required: false,
    min: 1,
    max: 5
  }));

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("orders");
  collection.fields.removeByName("crm_priority");
  return app.save(collection);
})
