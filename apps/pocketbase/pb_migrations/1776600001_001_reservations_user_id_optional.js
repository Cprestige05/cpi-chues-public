/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  // Une attribution AGENT crée une reservations_temporaires pour un client walk-in
  // (client_nom/email), sans compte utilisateur → user_id ne doit pas être requis.
  const collection = app.findCollectionByNameOrId("reservations_temporaires");
  const f = collection.fields.getByName("user_id");
  if (f) { f.required = false; }
  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("reservations_temporaires");
  const f = collection.fields.getByName("user_id");
  if (f) { f.required = true; }
  return app.save(collection);
})
