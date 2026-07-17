/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("registrations");

  const existing = collection.fields.getByName("typologie_choisie");
  if (existing) {
    if (existing.type === "select") {
      return; // field already exists with correct type, skip
    }
    collection.fields.removeByName("typologie_choisie"); // exists with wrong type, remove first
  }

  collection.fields.add(new SelectField({
    name: "typologie_choisie",
    values: ["F3_RDC", "F4_RDC", "F4_R1"]
  }));

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("registrations");
  collection.fields.removeByName("typologie_choisie");
  return app.save(collection);
})
