/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("registrations");
  const field = collection.fields.getByName("status");
  field.values = ["Nouveau", "En traitement", "Pr\u00e9-approuv\u00e9", "Accord CBAO", "Contrat sign\u00e9 \u2014 documents d\u00e9pos\u00e9s", "Sign\u00e9", "Virement re\u00e7u \u2014 en v\u00e9rification", "Construction en cours", "Commande cr\u00e9\u00e9e", "Rejet\u00e9"];
  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("registrations");
  const field = collection.fields.getByName("status");
  field.values = ["Nouveau", "En traitement", "Pr\u00e9-approuv\u00e9", "Dossier CBAO", "Sign\u00e9", "Commande cr\u00e9\u00e9e"];
  return app.save(collection);
})
