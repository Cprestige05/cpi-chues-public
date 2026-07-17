/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("registrations");
  collection.fields.removeByName("propertyType");
  return app.save(collection);
}, (app) => {

  const collection = app.findCollectionByNameOrId("registrations");
  collection.fields.add(new SelectField({
    name: "propertyType",
    required: true,
    values: ["Parcelle viabilisee", "Villa F3", "Villa F4", "Je ne sais pas encore"],
    maxSelect: 1
  }));
  return app.save(collection);
})
