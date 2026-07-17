/// <reference path="../pb_data/types.d.ts" />
// La collection "dossier_history" avait été créée sans les champs autodate
// created/updated. Le frontend trie par "-created" et affiche h.created :
// sans ce champ, le tri échoue → l'historique restait vide alors que des
// actions existaient bien en base. On ajoute les deux champs manquants.
migrate((app) => {
  const collection = app.findCollectionByNameOrId("dossier_history");

  if (!collection.fields.getByName("created")) {
    collection.fields.add(new AutodateField({
      name: "created",
      required: false,
      onCreate: true,
      onUpdate: false
    }));
  }

  if (!collection.fields.getByName("updated")) {
    collection.fields.add(new AutodateField({
      name: "updated",
      required: false,
      onCreate: true,
      onUpdate: true
    }));
  }

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("dossier_history");
  collection.fields.removeByName("created");
  collection.fields.removeByName("updated");
  return app.save(collection);
})
