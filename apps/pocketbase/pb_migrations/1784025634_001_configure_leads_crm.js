/// <reference path="../pb_data/types.d.ts" />
// Phase 1 CRM Leads : la collection "leads" avait été créée sans champs
// autodate (created/updated) — le tri "-created" échouait et rendait le CRM
// vide — et sans plusieurs champs utilisés par le code (données perdues).
// On ajoute created/updated + les champs manquants du pipeline unifié.
migrate((app) => {
  const collection = app.findCollectionByNameOrId("leads");

  const addText = (name) => {
    if (!collection.fields.getByName(name)) {
      collection.fields.add(new TextField({ name: name }));
    }
  };

  addText("lastName");
  addText("programme");
  addText("assignedTo");
  addText("lastContact");
  addText("priorite");
  addText("registrationId");

  if (!collection.fields.getByName("created")) {
    collection.fields.add(new AutodateField({
      name: "created", required: false, onCreate: true, onUpdate: false
    }));
  }
  if (!collection.fields.getByName("updated")) {
    collection.fields.add(new AutodateField({
      name: "updated", required: false, onCreate: true, onUpdate: true
    }));
  }

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("leads");
  ["lastName", "programme", "assignedTo", "lastContact", "priorite", "registrationId", "created", "updated"]
    .forEach((n) => collection.fields.removeByName(n));
  return app.save(collection);
})
