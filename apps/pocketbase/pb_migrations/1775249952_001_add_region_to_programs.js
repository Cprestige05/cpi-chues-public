/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("programs");

  const existing = collection.fields.getByName("region");
  if (existing) {
    if (existing.type === "select") {
      return; // field already exists with correct type, skip
    }
    collection.fields.removeByName("region"); // exists with wrong type, remove first
  }

  collection.fields.add(new SelectField({
    name: "region",
    required: false,
    values: ["Dakar", "Thi\u00e8s", "Diourbel", "Fatick", "Kaolack", "Kaffrine", "Tambacounda", "K\u00e9dougou", "Ziguinchor", "S\u00e9dhiou", "Kolda", "Saint-Louis", "Louga", "Matam"]
  }));

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("programs");
  collection.fields.removeByName("region");
  return app.save(collection);
})