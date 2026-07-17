/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  let records;
  try {
    records = app.findRecordsByFilter("programs", "title='Programme Ngolfagnick'");
  } catch (e) {
    if (e.message.includes("no rows in result set")) {
      console.log("No records found, skipping");
      return;
    }
    throw e;
  }
  
  for (const record of records) {
    record.set("shortDescription", "Cit\u00e9 r\u00e9sidentielle \u00e0 Ngolfagnick-Tassette, R\u00e9gion de Thi\u00e8s. 40+ hectares, 1 300+ parcelles viabilis\u00e9es, sol Dior non inondable.");
    record.set("location", "Ngolfagnick-Tassette, Thi\u00e8s");
    record.set("region", "Thi\u00e8s");
    record.set("type", "Parcelles");
    record.set("features", "Parcelles 225 m\u00b2 viabilis\u00e9es, eau, \u00e9lectricit\u00e9, voirie bitum\u00e9e, sol Dior non inondable");
    record.set("amenities", "45 min Dakar, 15 min Diamniadio, 15 min A\u00e9roport Blaise Diagne, 20 min Mbour, mairie Sindia \u00e0 proximit\u00e9");
    record.set("price", 75000);
    record.set("status", "En commercialisation");
    try {
      app.save(record);
    } catch (e) {
      if (e.message.includes("Value must be unique")) {
        console.log("Record with unique value already exists, skipping");
      } else {
        throw e;
      }
    }
  }
}, (app) => {
  // Rollback: original values not stored, manual restore needed
})