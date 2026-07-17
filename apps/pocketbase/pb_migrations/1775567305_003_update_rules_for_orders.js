/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("orders");
  collection.listRule = "registrationId.userId = @request.auth.id || @request.auth.role = 'admin' || @request.auth.role = 'superadmin'";
  collection.viewRule = "registrationId.userId = @request.auth.id || @request.auth.role = 'admin' || @request.auth.role = 'superadmin'";
  collection.updateRule = "registrationId.userId = @request.auth.id || @request.auth.role = 'admin' || @request.auth.role = 'superadmin'";
  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("orders");
  collection.listRule = "registrationId.userId = @request.auth.id || @request.auth.role = 'admin' || @request.auth.role = 'superadmin'";
  collection.viewRule = "registrationId.userId = @request.auth.id || @request.auth.role = 'admin' || @request.auth.role = 'superadmin'";
  collection.updateRule = "registrationId.userId = @request.auth.id || @request.auth.role = 'admin' || @request.auth.role = 'superadmin'";
  return app.save(collection);
})
