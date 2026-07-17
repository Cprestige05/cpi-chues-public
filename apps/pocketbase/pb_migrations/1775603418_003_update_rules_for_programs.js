/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("programs");
  collection.listRule = "";
  collection.viewRule = "";
  collection.createRule = "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'";
  collection.updateRule = "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'";
  collection.deleteRule = "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'";
  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("programs");
  collection.listRule = "";
  collection.viewRule = "";
  collection.createRule = "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'";
  collection.updateRule = "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'";
  collection.deleteRule = "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'";
  return app.save(collection);
})
