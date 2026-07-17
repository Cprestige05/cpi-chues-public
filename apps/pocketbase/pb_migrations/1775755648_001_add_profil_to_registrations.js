/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("registrations");

  const existing = collection.fields.getByName("profil");
  if (existing) {
    if (existing.type === "select") {
      return; // field already exists with correct type, skip
    }
    collection.fields.removeByName("profil"); // exists with wrong type, remove first
  }

  collection.fields.add(new SelectField({
    name: "profil",
    required: false,
    values: ["senegal", "diaspora"]
  }));

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("registrations");
  collection.fields.removeByName("profil");
  return app.save(collection);
})
