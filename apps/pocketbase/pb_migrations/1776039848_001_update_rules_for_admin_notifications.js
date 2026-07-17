/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("admin_notifications");
  collection.listRule = "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'";
  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("admin_notifications");
  collection.listRule = "@request.auth.role = 'admin' || @request.auth.role = 'superadmin'";
  return app.save(collection);
})
