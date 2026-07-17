/// <reference path="../pb_data/types.d.ts" />
onRecordAfterUpdateSuccess((e) => {
  // Only process if phase 4 is validated
  if (e.record.get("validee_admin") !== true || e.record.get("phase") !== "remise_cles") {
    e.next();
    return;
  }
  
  try {
    // (1) Fetch related order and bien
    const orderId = e.record.get("order_id");
    const order = $app.findRecordById("orders", orderId);
    if (!order) {
      throw new BadRequestError("Order not found for this construction update");
    }
    const bien = $app.findRecordById("biens", order.get("bien_id"));
    const user = $app.findRecordById("users", order.get("registrationId").get("userId"));
    
    // (2) Update order: status='Livré'
    order.set("status", "Soldee");
    $app.save(order);
    
    // (3) Update bien: statut='livre'
    bien.set("statut", "livre");
    $app.save(bien);
    
    // (4) Update order: decaissement_phase4=true
    order.set("decaissement_phase4", true);
    $app.save(order);
    
    // (5) Create notification
    const notification = new Record($app.findCollectionByNameOrId("notifications"));
    notification.set("userId", order.get("registrationId").get("userId"));
    notification.set("titre", "Remise des clés");
    notification.set("type", "success");
    notification.set("message", "Votre villa est prête ! Cérémonie de remise des clés le " + e.record.get("date_fin_reelle"));
    $app.save(notification);
    
    // (6) Send remiseDesCles email via HTTP POST
    const httpClient = new http.Client();
    const emailPayload = {
      to: user.get("email"),
      subject: "Remise des clés — Prochaines étapes",
      template: "remiseDesCles",
      data: {
        nom: user.get("name"),
        numero_lot: bien.get("numero_lot"),
        zone: bien.get("zone"),
        date_ceremonie: e.record.get("date_fin_reelle"),
        adresse_site: "Ngolfagny-Tassette, Dakar"
      }
    };
    
    const emailRequest = new http.Request({
      url: "/hcgi/api/emails/send",
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(emailPayload)
    });
    
    httpClient.send(emailRequest);
    
    // (7) Create document
    const document = new Record($app.findCollectionByNameOrId("documents"));
    document.set("userId", order.get("registrationId").get("userId"));
    document.set("fileName", "PV_Livraison_" + bien.get("numero_lot") + "_" + new Date().toISOString().split("T")[0] + ".pdf");
    document.set("fileType", "pdf");
    $app.save(document);
    
    // (8) Update order: date_livraison_reelle=now()
    order.set("date_livraison_reelle", new Date().toISOString().split("T")[0]);
    $app.save(order);
    
    // (9) Create audit_log
    const auditLog = new Record($app.findCollectionByNameOrId("audit_log"));
    const currentUser = $app.auth().record;
    auditLog.set("user_id", currentUser ? currentUser.id : null);
    auditLog.set("action", "Phase 4 validée — Remise des clés");
    auditLog.set("entite", "construction_updates");
    auditLog.set("entite_id", e.record.id);
    auditLog.set("ancien_valeur", "validee_admin: false");
    auditLog.set("nouveau_valeur", "validee_admin: true");
    $app.save(auditLog);
    
  } catch (err) {
    throw new BadRequestError("Phase 4 completion failed: " + err.message);
  }
  
  e.next();
}, "construction_updates");