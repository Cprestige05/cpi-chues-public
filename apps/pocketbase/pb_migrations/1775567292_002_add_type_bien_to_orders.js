/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("orders");

  const existing = collection.fields.getByName("type_bien");
  if (existing) {
    if (existing.type === "select") {
      return; // field already exists with correct type, skip
    }
    collection.fields.removeByName("type_bien"); // exists with wrong type, remove first
  }

  collection.fields.add(new SelectField({
    name: "type_bien",
    required: true,
    values: ["villa", "parcelle", "villa_et_parcelle"]
  }));

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("orders");
  collection.fields.removeByName("type_bien");
  return app.save(collection);
})
