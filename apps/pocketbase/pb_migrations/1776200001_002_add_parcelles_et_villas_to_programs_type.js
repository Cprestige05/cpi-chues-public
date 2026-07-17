/// <reference path="../pb_data/types.d.ts" />
// Add "Parcelles et Villas" to the programs.type select field values
// The form already exposes this option but PocketBase was rejecting it.
migrate((app) => {
  const collection = app.findCollectionByNameOrId("programs");
  const field = collection.fields.getByName("type");
  if (field) {
    field.values = ["Parcelles", "Villas", "Parcelles et Villas"];
  }
  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("programs");
  const field = collection.fields.getByName("type");
  if (field) {
    field.values = ["Parcelles", "Villas"];
  }
  return app.save(collection);
})
