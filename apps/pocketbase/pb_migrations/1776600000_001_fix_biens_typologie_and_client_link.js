/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("biens");

  // ── Fix: typologie select allowed values ──────────────────────────────────
  // The field only allowed ["F3_RDC","F4_RDC","F4_R1"], but the live data uses
  // F3, F4, F4_R1, PARCELLE_200, PARCELLE_225. Result: EVERY biens update failed
  // validation ("Invalid value PARCELLE_225"), blocking any statut change
  // (attribution / réservation). Widen the set to cover all values in use.
  const typoField = collection.fields.getByName("typologie");
  if (typoField) {
    typoField.required = false;
    typoField.values = [
      "F3_RDC", "F4_RDC", "F4_R1",
      "F3", "F4",
      "PARCELLE_200", "PARCELLE_225",
    ];
  }

  // ── Add client-link fields used by the reservation/attribution flows ──────
  if (!collection.fields.getByName("registrationId")) {
    collection.fields.add(new TextField({ name: "registrationId", required: false }));
  }
  if (!collection.fields.getByName("client_id")) {
    collection.fields.add(new TextField({ name: "client_id", required: false }));
  }
  if (!collection.fields.getByName("reservation_id")) {
    collection.fields.add(new TextField({ name: "reservation_id", required: false }));
  }

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("biens");
  const typoField = collection.fields.getByName("typologie");
  if (typoField) {
    typoField.values = ["F3_RDC", "F4_RDC", "F4_R1"];
  }
  return app.save(collection);
})
