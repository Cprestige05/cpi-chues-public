/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("registrations");

  const existing = collection.fields.getByName("eligibilite_cbao");
  if (existing) {
    if (existing.type === "select") {
      return; // field already exists with correct type, skip
    }
    collection.fields.removeByName("eligibilite_cbao"); // exists with wrong type, remove first
  }

  collection.fields.add(new SelectField({
    name: "eligibilite_cbao",
    values: ["non_eligible", "pre_qual", "eligible"]
  }));

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("registrations");
  collection.fields.removeByName("eligibilite_cbao");
  return app.save(collection);
})
