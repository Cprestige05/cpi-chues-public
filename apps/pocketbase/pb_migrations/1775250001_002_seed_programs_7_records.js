/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("programs");

  const record0 = new Record(collection);
    record0.set("title", "Programme Ngolfagnick");
    record0.set("shortDescription", "Parcelles r\u00e9sidentielles modernes \u00e0 Thi\u00e8s avec acc\u00e8s facile aux commodit\u00e9s");
    record0.set("description", "Programme Ngolfagnick offre des parcelles r\u00e9sidentielles bien am\u00e9nag\u00e9es dans un environnement calme et s\u00e9curis\u00e9 \u00e0 Thi\u00e8s. Id\u00e9al pour les familles cherchant un cadre de vie agr\u00e9able.");
    record0.set("location", "Thi\u00e8s");
    record0.set("region", "Thi\u00e8s");
    record0.set("type", "Parcelles");
    record0.set("price", 45000);
    record0.set("status", "En commercialisation");
    record0.set("features", "Parcelles de 500m\u00b2, \u00c9lectricit\u00e9, Eau potable, Routes bitum\u00e9es");
    record0.set("amenities", "\u00c9coles, Centres de sant\u00e9, March\u00e9s, Transports en commun");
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
    record1.set("title", "Villas Prestige Dakar");
    record1.set("shortDescription", "Villas de luxe avec vue panoramique \u00e0 Dakar");
    record1.set("description", "Villas Prestige Dakar propose des villas haut de gamme avec finitions modernes et \u00e9quipements premium. Situation privil\u00e9gi\u00e9e avec vue sur la baie de Dakar.");
    record1.set("location", "Dakar");
    record1.set("region", "Dakar");
    record1.set("type", "Villas");
    record1.set("price", 150000);
    record1.set("status", "En commercialisation");
    record1.set("features", "Villas 4-5 chambres, Piscine, Jardin am\u00e9nag\u00e9, Garage double");
    record1.set("amenities", "S\u00e9curit\u00e9 24/7, Club house, Terrain de sport, Acc\u00e8s plage");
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
    record2.set("title", "Lotissement Kaolack");
    record2.set("shortDescription", "Parcelles abordables dans le centre du S\u00e9n\u00e9gal");
    record2.set("description", "Lotissement Kaolack propose des parcelles \u00e0 prix comp\u00e9titif dans une zone en d\u00e9veloppement. Excellent potentiel d'investissement.");
    record2.set("location", "Kaolack");
    record2.set("region", "Kaolack");
    record2.set("type", "Parcelles");
    record2.set("price", 35000);
    record2.set("status", "Bient\u00f4t disponible");
    record2.set("features", "Parcelles de 400m\u00b2, Viabilisation en cours, Acc\u00e8s routier");
    record2.set("amenities", "Proximit\u00e9 march\u00e9, \u00c9coles, Mosqu\u00e9es, Centres commerciaux");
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
    record3.set("title", "R\u00e9sidence Saint-Louis");
    record3.set("shortDescription", "Villas confortables au bord du fleuve S\u00e9n\u00e9gal");
    record3.set("description", "R\u00e9sidence Saint-Louis offre des villas spacieuses avec vue sur le fleuve S\u00e9n\u00e9gal. Cadre id\u00e9al pour une retraite paisible ou un investissement touristique.");
    record3.set("location", "Saint-Louis");
    record3.set("region", "Saint-Louis");
    record3.set("type", "Villas");
    record3.set("price", 120000);
    record3.set("status", "En commercialisation");
    record3.set("features", "Villas 3-4 chambres, Terrasse avec vue fleuve, Cuisine \u00e9quip\u00e9e");
    record3.set("amenities", "Acc\u00e8s fleuve, Restaurants, Galeries d'art, Patrimoine historique");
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
    record4.set("title", "Parcelles Tambacounda");
    record4.set("shortDescription", "Parcelles dans la r\u00e9gion de Tambacounda - Complet");
    record4.set("description", "Parcelles Tambacounda a connu un grand succ\u00e8s aupr\u00e8s des investisseurs. Toutes les parcelles sont actuellement vendues.");
    record4.set("location", "Tambacounda");
    record4.set("region", "Tambacounda");
    record4.set("type", "Parcelles");
    record4.set("price", 28000);
    record4.set("status", "Complet");
    record4.set("features", "Parcelles de 300m\u00b2, Viabilis\u00e9es, Acc\u00e8s routier principal");
    record4.set("amenities", "Gare routi\u00e8re, March\u00e9 central, H\u00f4pitaux, \u00c9coles");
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
    record5.set("title", "Villas Ziguinchor");
    record5.set("shortDescription", "Villas c\u00f4ti\u00e8res dans la r\u00e9gion de Casamance");
    record5.set("description", "Villas Ziguinchor combine le charme de la Casamance avec le confort moderne. Parfait pour ceux qui cherchent une vie c\u00f4ti\u00e8re authentique.");
    record5.set("location", "Ziguinchor");
    record5.set("region", "Ziguinchor");
    record5.set("type", "Villas");
    record5.set("price", 95000);
    record5.set("status", "Bient\u00f4t disponible");
    record5.set("features", "Villas 3 chambres, Acc\u00e8s plage, Jardin tropical");
    record5.set("amenities", "Plages, Restaurants fruits de mer, March\u00e9s locaux, Patrimoine culturel");
  try {
    app.save(record5);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record6 = new Record(collection);
    record6.set("title", "Lotissement Louga");
    record6.set("shortDescription", "Parcelles r\u00e9sidentielles \u00e0 Louga avec bonne accessibilit\u00e9");
    record6.set("description", "Lotissement Louga offre des parcelles bien situ\u00e9es dans une r\u00e9gion en croissance. Investissement s\u00fbr avec potentiel de valorisation.");
    record6.set("location", "Louga");
    record6.set("region", "Louga");
    record6.set("type", "Parcelles");
    record6.set("price", 32000);
    record6.set("status", "En commercialisation");
    record6.set("features", "Parcelles de 350m\u00b2, Routes bitum\u00e9es, \u00c9lectricit\u00e9 disponible");
    record6.set("amenities", "\u00c9coles, March\u00e9s, Transports, Centres de sant\u00e9");
  try {
    app.save(record6);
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