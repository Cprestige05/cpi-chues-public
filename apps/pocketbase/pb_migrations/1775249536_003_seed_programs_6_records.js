/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("programs");

  const record0 = new Record(collection);
    record0.set("title", "Maison Dakar");
    record0.set("price", 45000000);
    record0.set("location", "Dakar");
    record0.set("region", "Dakar");
    record0.set("type", "Maison");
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
    record1.set("title", "Appartement Thi\u00e8s");
    record1.set("price", 28000000);
    record1.set("location", "Thi\u00e8s");
    record1.set("region", "Thi\u00e8s");
    record1.set("type", "Appartement");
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
    record2.set("title", "Terrain Kaolack");
    record2.set("price", 15000000);
    record2.set("location", "Kaolack");
    record2.set("region", "Kaolack");
    record2.set("type", "Terrain");
  try {
    app.save(record2);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record3 = new Record(collection);
    record3.set("title", "Maison Saint-Louis");
    record3.set("price", 52000000);
    record3.set("location", "Saint-Louis");
    record3.set("region", "Saint-Louis");
    record3.set("type", "Maison");
  try {
    app.save(record3);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record4 = new Record(collection);
    record4.set("title", "Appartement Kolda");
    record4.set("price", 22000000);
    record4.set("location", "Kolda");
    record4.set("region", "Kolda");
    record4.set("type", "Appartement");
  try {
    app.save(record4);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record5 = new Record(collection);
    record5.set("title", "Terrain Tambacounda");
    record5.set("price", 18000000);
    record5.set("location", "Tambacounda");
    record5.set("region", "Tambacounda");
    record5.set("type", "Terrain");
  try {
    app.save(record5);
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