/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("typologies");
  collection.indexes.push("CREATE UNIQUE INDEX idx_typologies_code ON typologies (code)");
  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("typologies");
  collection.indexes = collection.indexes.filter(idx => !idx.includes("idx_typologies_code"));
  return app.save(collection);
})
