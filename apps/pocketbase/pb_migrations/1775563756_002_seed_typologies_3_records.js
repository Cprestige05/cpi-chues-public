/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("typologies");

  const record0 = new Record(collection);
    record0.set("code", "F3_RDC");
    record0.set("nom", "Villa F3 RDC");
    record0.set("surface", 84);
    record0.set("prix_vente", 28234376);
    record0.set("mensualite_cbao", 196600);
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
    record1.set("code", "F4_RDC");
    record1.set("nom", "Villa F4 RDC");
    record1.set("surface", 99);
    record1.set("prix_vente", 31493570);
    record1.set("mensualite_cbao", 219300);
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
    record2.set("code", "F4_R1");
    record2.set("nom", "Villa F4 R+1");
    record2.set("surface", 135);
    record2.set("prix_vente", 41600520);
    record2.set("mensualite_cbao", 290200);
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
