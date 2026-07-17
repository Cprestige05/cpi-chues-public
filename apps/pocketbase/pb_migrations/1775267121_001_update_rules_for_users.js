/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("users");
  collection.listRule = "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'";
  collection.viewRule = "id = @request.auth.id || @request.auth.role = 'admin' || @request.auth.role = 'superadmin'";
  collection.createRule = "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'";
  collection.updateRule = "id = @request.auth.id || @request.auth.role = 'admin' || @request.auth.role = 'superadmin'";
  collection.deleteRule = "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'";
  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("users");
  collection.listRule = "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'";
  collection.viewRule = "@request.auth.id = id || @request.auth.role = 'admin' || @request.auth.role = 'superadmin'";
  collection.createRule = "";
  collection.updateRule = "@request.auth.id = id || @request.auth.role = 'admin' || @request.auth.role = 'superadmin'";
  collection.deleteRule = "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'";
  return app.save(collection);
})