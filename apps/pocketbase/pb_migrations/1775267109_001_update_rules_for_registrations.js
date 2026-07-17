/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("registrations");
  collection.listRule = "userId = @request.auth.id || @request.auth.role = 'admin' || @request.auth.role = 'superadmin'";
  collection.viewRule = "userId = @request.auth.id || @request.auth.role = 'admin' || @request.auth.role = 'superadmin'";
  collection.createRule = "@request.auth.id != ''";
  collection.updateRule = "userId = @request.auth.id || @request.auth.role = 'admin' || @request.auth.role = 'superadmin'";
  collection.deleteRule = "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'";
  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("registrations");
  collection.listRule = "userId = @request.auth.id || @request.auth.role = 'admin'";
  collection.viewRule = "userId = @request.auth.id || @request.auth.role = 'admin'";
  collection.createRule = "@request.auth.id != ''";
  collection.updateRule = "userId = @request.auth.id || @request.auth.role = 'admin'";
  collection.deleteRule = "@request.auth.role = 'admin'";
  return app.save(collection);
})