/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  // ── Fix 1: teachingLevel ──────────────────────────────────────────────────
  // DB had values without accents ("Prescolaire", "Elementaire", "Superieur")
  // Form sends accented French ("Préscolaire", "Élémentaire", "Supérieur")
  // → Update to match the form's French-accented values
  try {
    const collection = app.findCollectionByNameOrId("registrations");

    const tlField = collection.fields.getByName("teachingLevel");
    if (tlField) {
      tlField.required = false;
      tlField.values = [
        "Préscolaire",
        "Élémentaire",
        "Moyen",
        "Secondaire",
        "Supérieur",
        "Formation professionnelle"
      ];
    }

    // ── Fix 2: typologie_choisie ──────────────────────────────────────────────
    // DB had: ["F3_RDC", "F4_RDC", "F4_R1"] — PARCELLE missing, codes wrong
    // Form sends: "PARCELLE", "F3", "F4", "F4_R1"
    const typoField = collection.fields.getByName("typologie_choisie");
    if (typoField) {
      typoField.required = false;
      typoField.values = ["PARCELLE", "F3", "F4", "F4_R1"];
    } else {
      // Field not yet present — add it
      collection.fields.add(new SelectField({
        name: "typologie_choisie",
        required: false,
        values: ["PARCELLE", "F3", "F4", "F4_R1"]
      }));
    }

    return app.save(collection);
  } catch (e) {
    console.error("fix_registrations_select_values failed:", e.message);
    throw e;
  }
}, (app) => {
  try {
    const collection = app.findCollectionByNameOrId("registrations");
    const tlField = collection.fields.getByName("teachingLevel");
    if (tlField) {
      tlField.values = ["Prescolaire", "Elementaire", "Moyen", "Secondaire", "Superieur", "Formation professionnelle"];
    }
    const typoField = collection.fields.getByName("typologie_choisie");
    if (typoField) {
      typoField.values = ["F3_RDC", "F4_RDC", "F4_R1"];
    }
    return app.save(collection);
  } catch (e) {
    console.warn("Revert fix_registrations_select_values:", e.message);
  }
})
