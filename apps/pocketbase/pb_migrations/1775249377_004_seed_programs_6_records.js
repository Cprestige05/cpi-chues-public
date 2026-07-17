/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("programs");

  const record0 = new Record(collection);
    record0.set("title", "Villa Dakar Plateau");
    record0.set("description", "Magnifique villa moderne situe au coeur du plateau de Dakar avec vue panoramique sur la ville. Propriete de prestige avec tous les equipements haut de gamme.");
    record0.set("shortDescription", "Villa moderne avec vue sur Dakar");
    record0.set("price", 45000000);
    record0.set("location", "Dakar");
    record0.set("region", "Dakar");
    record0.set("type", "Maison");
    record0.set("features", "Piscine, Jardin paysager, Garage double, Terrasse");
    record0.set("amenities", "Climatisation, Cuisine equipee, Salle de cinema, Salle de sport");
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
    record1.set("title", "Appartement Almadies");
    record1.set("description", "Appartement spacieux dans le quartier pris\u00e9 des Almadies avec acces direct a la plage. Immeuble securise avec ascenseur et parking souterrain.");
    record1.set("shortDescription", "Appartement luxe aux Almadies");
    record1.set("price", 28000000);
    record1.set("location", "Dakar");
    record1.set("region", "Dakar");
    record1.set("type", "Appartement");
    record1.set("features", "Balcon vue mer, 3 chambres, 2 salles de bain, Cuisine ouverte");
    record1.set("amenities", "Ascenseur, Parking, Securite 24/24, Piscine commune");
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
    record2.set("title", "Terrain Thi\u00e8s");
    record2.set("description", "Terrain constructible de grande superficie dans la ville de Thi\u00e8s. Localisation ideale pour projet immobilier ou habitation personnelle.");
    record2.set("shortDescription", "Terrain constructible a Thi\u00e8s");
    record2.set("price", 12000000);
    record2.set("location", "Thi\u00e8s");
    record2.set("region", "Thi\u00e8s");
    record2.set("type", "Terrain");
    record2.set("features", "Terrain plat, Acces route principale, Eau et electricite disponibles");
    record2.set("amenities", "Proximite commerces, Ecoles a proximite, Hopital proche");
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
    record3.set("title", "Maison Kaolack");
    record3.set("description", "Maison traditionnelle renovee dans la ville de Kaolack. Propriete avec cour spacieuse et dependances. Ideal pour famille ou investissement.");
    record3.set("shortDescription", "Maison renovee a Kaolack");
    record3.set("price", 35000000);
    record3.set("location", "Kaolack");
    record3.set("region", "Kaolack");
    record3.set("type", "Maison");
    record3.set("features", "Cour spacieuse, Dependances, Puits, Verger");
    record3.set("amenities", "Proximite marche, Ecoles, Hopital, Mosquee");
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
    record4.set("title", "R\u00e9sidence Kolda");
    record4.set("description", "Appartement dans residence securisee a Kolda. Immeuble moderne avec tous les services. Investissement immobilier rentable.");
    record4.set("shortDescription", "Appartement en residence a Kolda");
    record4.set("price", 22000000);
    record4.set("location", "Kolda");
    record4.set("region", "Kolda");
    record4.set("type", "Appartement");
    record4.set("features", "2 chambres, Salon, Cuisine, Salle de bain");
    record4.set("amenities", "Securite, Parking, Eau et electricite, Acces route");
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
    record5.set("title", "Propri\u00e9t\u00e9 Saint-Louis");
    record5.set("description", "Maison coloniale restauree a Saint-Louis avec charme historique. Propriete situee dans le quartier ancien avec acces au fleuve Senegal.");
    record5.set("shortDescription", "Maison coloniale a Saint-Louis");
    record5.set("price", 38000000);
    record5.set("location", "Saint-Louis");
    record5.set("region", "Saint-Louis");
    record5.set("type", "Maison");
    record5.set("features", "Architecture coloniale, Terrasse, Jardin, Vue sur fleuve");
    record5.set("amenities", "Proximite musees, Restaurants, Marche artisanal, Fleuve");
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