/// <reference path="../pb_data/types.d.ts" />
onRecordAfterUpdateSuccess((e) => {
  // Only process if statut changed to 'rejete'
  if (e.record.get("statut") !== "rejete") {
    e.next();
    return;
  }

  try {
    // Fetch the user record
    const user = $app.findRecordById("users", e.record.get("userId"));

    // Send rejection email
    const message = new MailerMessage({
      from: {
        address: $app.settings().meta.senderAddress,
        name: $app.settings().meta.senderName
      },
      to: [{ address: user.get("email") }],
      subject: "Document rejeté",
      html: `
        <h2>Document rejeté</h2>
        <p>Bonjour ${user.get("name")},</p>
        <p>Un document a été rejeté et nécessite une correction.</p>
        <ul>
          <li><strong>Type de document:</strong> ${e.record.get("type_document") || e.record.get("nom") || "Document"}</li>
          <li><strong>Motif du rejet:</strong> ${e.record.get("motif_rejet") || "Non spécifié"}</li>
          <li><strong>Délai d'action:</strong> 7 jours</li>
        </ul>
        <p>Veuillez corriger et renvoyer le document dans les délais impartis.</p>
      `
    });
    $app.newMailClient().send(message);

    // Create notification
    const notification = new Record($app.findCollectionByNameOrId("notifications"));
    notification.set("userId", e.record.get("userId"));
    notification.set("titre", "Document rejeté");
    notification.set("type", "warning");
    notification.set("message", "Un document a été rejeté et nécessite une correction.");
    $app.save(notification);
  } catch (err) {
    console.log("Error in document-rejected:", err);
  }
  
  e.next();
}, "documents");