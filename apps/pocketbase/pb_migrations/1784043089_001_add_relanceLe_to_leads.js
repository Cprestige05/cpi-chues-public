/// <reference path="../pb_data/types.d.ts" />
// Phase 3 CRM : champ "relanceLe" (date de prochaine relance) pour la file de relances.
migrate((app) => {
  const collection = app.findCollectionByNameOrId("leads");
  if (!collection.fields.getByName("relanceLe")) {
    collection.fields.add(new TextField({ name: "relanceLe" }));
  }
  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("leads");
  collection.fields.removeByName("relanceLe");
  return app.save(collection);
})
