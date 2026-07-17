/// <reference path="../pb_data/types.d.ts" />
onRecordAfterUpdateSuccess((e) => {
  const status = e.record.get("status");
  
  // Only process if status is "Rejeté"
  if (status !== "Rejeté") {
    e.next();
    return;
  }

  const firstName = e.record.get("firstName") || "Enseignant";
  const email = e.record.get("email");
  const rejectionReason = e.record.get("raison_rejet") || "non spécifié";

  // Send rejection email
  try {
    const message = new MailerMessage({
      from: {
        address: $app.settings().meta.senderAddress,
        name: $app.settings().meta.senderName
      },
      to: [{ address: email }],
      subject: "Décision concernant votre dossier CPI",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #e74c3c;">Décision concernant votre dossier</h2>
          <p>Cher ${firstName},</p>
          <p>Après examen attentif de votre dossier, nous regrettons de vous informer que votre candidature n'a pas pu être retenue à ce stade.</p>
          <div style="background-color: #fadbd8; padding: 15px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #e74c3c;">
            <p><strong>Raison:</strong></p>
            <p>${rejectionReason}</p>
          </div>
          <p>Nous vous encourageons à nous contacter si vous souhaitez discuter de cette décision ou explorer d'autres opportunités.</p>
          <p>Nous restons à votre disposition pour toute question.</p>
          <p>Cordialement,<br>L'équipe CPI Prestige Immobilier</p>
        </div>
      `
    });
    $app.newMailClient().send(message);
  } catch (emailError) {
    // Silently fail on email error
  }

  // Create admin notification
  try {
    const lastName = e.record.get("lastName") || "";
    
    const adminNotif = new Record($app.findCollectionByNameOrId("admin_notifications"), {
      type: "registration_rejected",
      title: "Dossier rejeté",
      message: `${firstName} ${lastName} - Raison: ${rejectionReason}`,
      related_id: e.record.id,
      is_read: false
    });
    $app.save(adminNotif);
  } catch (notifError) {
    // Silently fail on notification error
  }

  e.next();
}, "registrations");