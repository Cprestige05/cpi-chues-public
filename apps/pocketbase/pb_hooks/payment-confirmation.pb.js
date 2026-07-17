/// <reference path="../pb_data/types.d.ts" />
onRecordAfterCreateSuccess((e) => {
  const clientName = e.record.get("clientName");
  const programName = e.record.get("programName");
  const amount = e.record.get("amount");
  const paymentDate = e.record.get("paymentDate");
  const paymentMode = e.record.get("paymentMode");
  const receiptNumber = e.record.get("receiptNumber");
  const registrationId = e.record.get("registrationId");
  
  // Lookup registration to get email
  let registrationEmail = "";
  try {
    const registration = $app.findRecordById("registrations", registrationId);
    registrationEmail = registration.get("email");
  } catch (err) {
    console.log("Could not find registration email");
  }
  
  if (!registrationEmail) {
    e.next();
    return;
  }
  
  const message = new MailerMessage({
    from: {
      address: $app.settings().meta.senderAddress,
      name: $app.settings().meta.senderName
    },
    to: [{ address: registrationEmail }],
    subject: "Confirmation de paiement - CPI Immobilier",
    html: "<h2>Confirmation de paiement</h2>" +
          "<p>Votre paiement a été enregistré avec succès.</p>" +
          "<p><strong>Détails du paiement:</strong></p>" +
          "<ul>" +
          "<li>Client: " + clientName + "</li>" +
          "<li>Programme: " + programName + "</li>" +
          "<li>Montant: " + amount + " FCFA</li>" +
          "<li>Date de paiement: " + paymentDate + "</li>" +
          "<li>Mode de paiement: " + paymentMode + "</li>" +
          (receiptNumber ? "<li>Numéro de reçu: " + receiptNumber + "</li>" : "") +
          "</ul>" +
          "<p>Merci pour votre paiement. Vous pouvez consulter l'historique de vos paiements dans votre tableau de bord.</p>" +
          "<p>Cordialement,<br>L'équipe CPI Immobilier</p>"
  });
  
  $app.newMailClient().send(message);
  e.next();
}, "payments");