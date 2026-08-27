/// <reference path="../pb_data/types.d.ts" />
//
// Synchronise biens.statut avec les réservations, côté serveur (privilèges système),
// car la règle d'update de `biens` est réservée admin/superadmin. Un agent ou un client,
// qui peuvent créer/confirmer une reservations_temporaires, déclenchent ainsi le passage
// du lot en "reserve" sans écrire eux-mêmes dans `biens`. Libéré si expiré/annulé.
//
// NB : chaque callback est AUTO-CONTENU (PocketBase exécute les hooks dans un contexte
// isolé — pas d'accès aux fonctions top-level du fichier).

onRecordAfterCreateSuccess((e) => {
  try {
    const r = e.record;
    const bienId = String(r.get("bien_id") || "");
    const isAgent = !!String(r.get("agent_commercial_id") || "");
    const status = String(r.get("status") || "");
    // Attribution agent = réserve tout de suite ; simple verrou client "en_attente" = non.
    if (bienId && (isAgent || /confirm/i.test(status))) {
      const bien = $app.findRecordById("biens", bienId);
      if (bien) {
        bien.set("statut", "reserve");
        const cid = String(r.get("user_id") || "");
        if (cid) bien.set("client_id", cid);
        $app.save(bien);
      }
    }
  } catch (err) {
    // best-effort : une erreur de synchro du statut ne doit pas casser la réservation
  }
  e.next();
}, "reservations_temporaires");

onRecordAfterUpdateSuccess((e) => {
  try {
    const r = e.record;
    const bienId = String(r.get("bien_id") || "");
    if (bienId) {
      const status = String(r.get("status") || "");
      if (/confirm/i.test(status)) {
        const bien = $app.findRecordById("biens", bienId);
        if (bien) {
          bien.set("statut", "reserve");
          const cid = String(r.get("user_id") || "");
          if (cid) bien.set("client_id", cid);
          $app.save(bien);
        }
      } else if (/expir|annul/i.test(status)) {
        const bien = $app.findRecordById("biens", bienId);
        if (bien) {
          bien.set("statut", "disponible");
          bien.set("client_id", "");
          bien.set("registrationId", "");
          $app.save(bien);
        }
      }
    }
  } catch (err) {
    // best-effort : une erreur de synchro du statut ne doit pas casser la réservation
  }
  e.next();
}, "reservations_temporaires");
