/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("programs");

  const record0 = new Record(collection);
    record0.set("title", "Bambilor Extension");
    record0.set("shortDescription", "250 parcelles r\u00e9sidentielles de 150 m\u00b2 \u00e0 Bambilor");
    record0.set("location", "Bambilor, Dakar");
    record0.set("region", "Dakar");
    record0.set("type", "Parcelles");
    record0.set("features", "Parcelles 150 m\u00b2, Bail en cours");
    record0.set("price", 55000);
    record0.set("status", "En commercialisation");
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
    record1.set("title", "Sangalkam");
    record1.set("shortDescription", "309 parcelles avec Titre Foncier + Certificat de conformit\u00e9");
    record1.set("location", "Sangalkam, Dakar");
    record1.set("region", "Dakar");
    record1.set("type", "Parcelles");
    record1.set("features", "Parcelles 150-200 m\u00b2, TF + Certificat conformit\u00e9");
    record1.set("price", 60000);
    record1.set("status", "En commercialisation");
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
    record2.set("title", "Benteigner");
    record2.set("shortDescription", "200 parcelles minimum 150 m\u00b2, prix d'appel 7 000 000 XOF");
    record2.set("location", "Benteigner, Thi\u00e8s");
    record2.set("region", "Thi\u00e8s");
    record2.set("type", "Parcelles");
    record2.set("features", "Parcelles 150 m\u00b2 minimum, prix 7 000 000 XOF");
    record2.set("price", 45000);
    record2.set("status", "En commercialisation");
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