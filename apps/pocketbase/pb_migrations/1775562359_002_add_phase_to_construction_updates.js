/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("construction_updates");

  const existing = collection.fields.getByName("phase");
  if (existing) {
    if (existing.type === "select") {
      return; // field already exists with correct type, skip
    }
    collection.fields.removeByName("phase"); // exists with wrong type, remove first
  }

  collection.fields.add(new SelectField({
    name: "phase",
    values: ["gros_oeuvre", "second_oeuvre", "finitions", "remise_cles"]
  }));

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("construction_updates");
  collection.fields.removeByName("phase");
  return app.save(collection);
})
