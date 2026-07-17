/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("registrations");
  collection.listRule = "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'";
  collection.viewRule = "@request.auth.role = 'admin' || @request.auth.role = 'superadmin' || userId = @request.auth.id";
  collection.createRule = "";
  collection.updateRule = "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'";
  collection.deleteRule = "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'";
  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("registrations");
  collection.createRule = "";
  collection.listRule = "userId = @request.auth.id || @request.auth.role = 'admin' || @request.auth.role = 'superadmin'";
  collection.viewRule = "userId = @request.auth.id || @request.auth.role = 'admin' || @request.auth.role = 'superadmin'";
  collection.updateRule = "userId = @request.auth.id || @request.auth.role = 'admin' || @request.auth.role = 'superadmin'";
  collection.deleteRule = "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'";
  return app.save(collection);
})
