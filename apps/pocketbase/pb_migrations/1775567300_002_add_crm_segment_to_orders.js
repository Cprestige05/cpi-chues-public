/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("orders");

  const existing = collection.fields.getByName("crm_segment");
  if (existing) {
    if (existing.type === "select") {
      return; // field already exists with correct type, skip
    }
    collection.fields.removeByName("crm_segment"); // exists with wrong type, remove first
  }

  collection.fields.add(new SelectField({
    name: "crm_segment",
    required: false,
    values: ["parcelle_seule", "parcelle_cpi_build", "villa_seule", "villa_cpi_build", "hybrid"]
  }));

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("orders");
  collection.fields.removeByName("crm_segment");
  return app.save(collection);
})
