
/// <reference path="../pb_data/types.d.ts" />
onRecordAfterCreateSuccess((e) => {
  const name = e.record.get("nom");
  const email = e.record.get("email");
  const phone = e.record.get("telephone");
  const subject = e.record.get("sujet");
  const message_text = e.record.get("message");
  
  const message = new MailerMessage({
    from: {
      address: $app.settings().meta.senderAddress,
      name: $app.settings().meta.senderName
    },
    to: [{ address: "cpi@cpi-immobilier.com" }],
    subject: "Nouveau message de contact - " + name,
    html: "<h2>Nouveau message de contact</h2>" +
          "<p><strong>De:</strong> " + name + "</p>" +
          "<p><strong>Email:</strong> " + email + "</p>" +
          (phone ? "<p><strong>Téléphone:</strong> " + phone + "</p>" : "") +
          "<p><strong>Sujet:</strong> " + subject + "</p>" +
          "<p><strong>Message:</strong></p>" +
          "<p>" + message_text + "</p>" +
          "<hr>" +
          "<p><em>Ce message a été envoyé via le formulaire de contact du site CPI Immobilier.</em></p>"
  });
  
  $app.newMailClient().send(message);
  e.next();
}, "contact_messages");
