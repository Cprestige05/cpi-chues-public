/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("registrations");
  const field = collection.fields.getByName("teachingLevel");
  field.required = false;
  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("registrations");
  const field = collection.fields.getByName("teachingLevel");
  field.required = true;
  return app.save(collection);
})
