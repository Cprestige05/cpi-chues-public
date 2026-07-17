
/// <reference path="../pb_data/types.d.ts" />
onRecordAfterCreateSuccess((e) => {
  const email = e.record.get("email");
  const name = e.record.get("name") || email.split("@")[0];
  
  const message = new MailerMessage({
    from: {
      address: $app.settings().meta.senderAddress,
      name: $app.settings().meta.senderName
    },
    to: [{ address: email }],
    subject: "Bienvenue chez CPI Immobilier",
    html: "<h2>Bienvenue " + name + "!</h2>" +
          "<p>Nous sommes heureux de vous accueillir chez CPI Immobilier.</p>" +
          "<p>Votre compte a été créé avec succès. Vous pouvez maintenant accéder à votre tableau de bord pour:</p>" +
          "<ul>" +
          "<li>Consulter nos programmes immobiliers</li>" +
          "<li>Gérer vos inscriptions</li>" +
          "<li>Suivre l'avancement de votre chantier</li>" +
          "<li>Recevoir les mises à jour de construction</li>" +
          "</ul>" +
          "<p><a href='https://cpi-immobilier.com/dashboard'>Accéder à votre tableau de bord</a></p>" +
          "<p>Si vous avez des questions, n'hésitez pas à nous contacter.</p>" +
          "<p>Cordialement,<br>L'équipe CPI Immobilier</p>"
  });
  
  $app.newMailClient().send(message);
  e.next();
}, "users");
