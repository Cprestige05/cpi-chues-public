/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("registrations");
  collection.listRule = "@request.auth.role = 'admin' || @request.auth.role = 'superadmin' || userId = @request.auth.id";
  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("registrations");
  collection.listRule = "userId = @request.auth.id";
  return app.save(collection);
})
