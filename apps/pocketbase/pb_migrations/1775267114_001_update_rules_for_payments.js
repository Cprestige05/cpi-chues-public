/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("payments");
  collection.listRule = "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'";
  collection.viewRule = "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'";
  collection.createRule = "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'";
  collection.updateRule = "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'";
  collection.deleteRule = "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'";
  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("payments");
  collection.listRule = "@request.auth.role = 'admin'";
  collection.viewRule = "@request.auth.role = 'admin' || @request.auth.id = registrationId.userId";
  collection.createRule = "@request.auth.role = 'admin'";
  collection.updateRule = "@request.auth.role = 'admin'";
  collection.deleteRule = "@request.auth.role = 'admin'";
  return app.save(collection);
})