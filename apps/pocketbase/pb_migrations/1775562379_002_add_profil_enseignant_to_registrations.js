/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("registrations");

  const existing = collection.fields.getByName("profil_enseignant");
  if (existing) {
    if (existing.type === "select") {
      return; // field already exists with correct type, skip
    }
    collection.fields.removeByName("profil_enseignant"); // exists with wrong type, remove first
  }

  collection.fields.add(new SelectField({
    name: "profil_enseignant",
    values: ["debutant", "instituteur", "prof_certifie", "directeur", "inspecteur"]
  }));

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("registrations");
  collection.fields.removeByName("profil_enseignant");
  return app.save(collection);
})
