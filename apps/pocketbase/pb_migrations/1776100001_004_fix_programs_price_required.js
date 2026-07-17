/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  // The `price` field was created with required: true in the initial programs schema.
  // The current form uses `prix_mensuel` (optional) instead — user no longer fills `price`.
  // This makes the save fail with a PocketBase validation error.
  // Fix: make `price` not required so records can be saved without it.
  try {
    const collection = app.findCollectionByNameOrId("programs");
    const field = collection.fields.getByName("price");
    if (field) {
      field.required = false;
    }
    return app.save(collection);
  } catch (e) {
    console.error("Fix programs price required failed:", e.message);
    throw e;
  }
}, (app) => {
  try {
    const collection = app.findCollectionByNameOrId("programs");
    const field = collection.fields.getByName("price");
    if (field) {
      field.required = true;
    }
    return app.save(collection);
  } catch (e) {
    console.warn("Revert programs price required:", e.message);
  }
})
