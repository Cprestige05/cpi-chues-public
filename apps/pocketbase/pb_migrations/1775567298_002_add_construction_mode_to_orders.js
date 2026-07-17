/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("orders");

  const existing = collection.fields.getByName("construction_mode");
  if (existing) {
    if (existing.type === "select") {
      return; // field already exists with correct type, skip
    }
    collection.fields.removeByName("construction_mode"); // exists with wrong type, remove first
  }

  collection.fields.add(new SelectField({
    name: "construction_mode",
    required: false,
    values: ["self_build", "cpi_build", "undecided"]
  }));

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("orders");
  collection.fields.removeByName("construction_mode");
  return app.save(collection);
})
