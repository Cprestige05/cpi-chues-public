/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("programs");
  const field = collection.fields.getByName("type");
  field.values = ["Parcelles", "Villas"];
  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("programs");
  const field = collection.fields.getByName("type");
  field.values = ["Maison", "Appartement", "Terrain"];
  return app.save(collection);
})