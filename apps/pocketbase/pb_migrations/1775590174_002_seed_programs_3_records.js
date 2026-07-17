/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("programs");

  const record0 = new Record(collection);
    record0.set("title", "Programme Ngolfagnick \u2014 Villas");
    record0.set("shortDescription", "Villas modernes \u00e0 Ngolfagnick, Thi\u00e8s");
    record0.set("description", "Programme r\u00e9sidentiel de villas de qualit\u00e9 \u00e0 Ngolfagnick, offrant un cadre de vie moderne et s\u00e9curis\u00e9 avec tous les \u00e9quipements n\u00e9cessaires.");
    record0.set("region", "Thi\u00e8s");
    record0.set("location", "Ngolfagnick");
    record0.set("type", "Villas");
    record0.set("price", 206900);
    record0.set("status", "En commercialisation");
    record0.set("features", "{\"featured\": true, \"totalLots\": 45, \"totalArea\": 8500, \"minSurface\": 180}");
  try {
    app.save(record0);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record1 = new Record(collection);
    record1.set("title", "Programme Ngolfagnick \u2014 Parcelles");
    record1.set("shortDescription", "Parcelles viabilis\u00e9es \u00e0 Ngolfagnick, Thi\u00e8s");
    record1.set("description", "Parcelles viabilis\u00e9es dans le programme Ngolfagnick, id\u00e9ales pour la construction personnalis\u00e9e avec tous les services urbains.");
    record1.set("region", "Thi\u00e8s");
    record1.set("location", "Ngolfagnick");
    record1.set("type", "Parcelles");
    record1.set("price", 59200);
    record1.set("status", "En commercialisation");
    record1.set("features", "{\"featured\": true, \"totalLots\": 120, \"totalArea\": 12000, \"minSurface\": 100}");
  try {
    app.save(record1);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record2 = new Record(collection);
    record2.set("title", "Programme Benteigner");
    record2.set("shortDescription", "Parcelles viabilis\u00e9es \u00e0 Benteigner, Thi\u00e8s");
    record2.set("description", "Programme de parcelles viabilis\u00e9es \u00e0 Benteigner offrant une excellente opportunit\u00e9 d'investissement immobilier avec une localisation strat\u00e9gique.");
    record2.set("region", "Thi\u00e8s");
    record2.set("location", "Benteigner");
    record2.set("type", "Parcelles");
    record2.set("price", 48700);
    record2.set("status", "En commercialisation");
    record2.set("features", "{\"featured\": true, \"totalLots\": 80, \"totalArea\": 8000, \"minSurface\": 100}");
  try {
    app.save(record2);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }
}, (app) => {
  // Rollback: record IDs not known, manual cleanup needed
})
