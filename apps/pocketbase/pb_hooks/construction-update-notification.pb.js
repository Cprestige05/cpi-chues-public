/// <reference path="../pb_data/types.d.ts" />
onRecordAfterCreateSuccess((e) => {
  try {
    // Find the order directly via order_id
    const orderId = e.record.get("order_id");
    const order = $app.findRecordById("orders", orderId);
    if (!order) {
      e.next();
      return;
    }

    const user = $app.findRecordById("users", order.get("registrationId").get("userId"));
    
    // Fetch bien if available
    let bienInfo = "";
    if (order.get("bien_id")) {
      const bien = $app.findRecordById("biens", order.get("bien_id"));
      bienInfo = `
        <li><strong>Numéro de lot:</strong> ${bien.get("numero_lot")}</li>
        <li><strong>Zone:</strong> ${bien.get("zone")}</li>
      `;
    }
    
    // Send construction update email
    const message = new MailerMessage({
      from: {
        address: $app.settings().meta.senderAddress,
        name: $app.settings().meta.senderName
      },
      to: [{ address: user.get("email") }],
      subject: "Mise à jour de votre chantier",
      html: `
        <h2>Mise à jour de votre chantier</h2>
        <p>Bonjour ${user.get("name")},</p>
        <p>Une nouvelle mise à jour est disponible pour votre chantier.</p>
        <ul>
          ${bienInfo}
          <li><strong>Phase:</strong> ${e.record.get("etape")}</li>
          <li><strong>Avancement:</strong> ${e.record.get("pourcentage")}%</li>
          <li><strong>Date de début:</strong> ${e.record.get("date_debut_phase")}</li>
          <li><strong>Date prévue de fin:</strong> ${e.record.get("date_fin_prevue")}</li>
        </ul>
        <p>Consultez votre espace personnel pour plus de détails.</p>
      `
    });
    $app.newMailClient().send(message);
    
    // Create notification
    const notification = new Record($app.findCollectionByNameOrId("notifications"));
    notification.set("userId", order.get("registrationId").get("userId"));
    notification.set("titre", "Mise à jour chantier");
    notification.set("type", "info");
    notification.set("message", "Nouvelle mise à jour disponible pour votre chantier.");
    $app.save(notification);
  } catch (err) {
    console.log("Error in construction-update-notification:", err);
  }
  
  e.next();
}, "construction_updates");