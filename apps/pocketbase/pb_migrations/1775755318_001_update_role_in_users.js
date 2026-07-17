/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("users");
  const field = collection.fields.getByName("role");
  field.values = ["user", "commercial", "agent_terrain", "admin", "superadmin", "agent_commercial"];
  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("users");
  const field = collection.fields.getByName("role");
  field.values = ["user", "commercial", "agent_terrain", "admin", "superadmin"];
  return app.save(collection);
})
