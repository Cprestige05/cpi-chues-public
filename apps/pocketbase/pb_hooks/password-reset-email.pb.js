/// <reference path="../pb_data/types.d.ts" />
onRecordAfterCreateSuccess((e) => {
  const email = e.record.get("email");
  const token = e.record.get("token");
  
  const resetLink = "https://cpi-immobilier.com/reset-password/" + token;
  
  const message = new MailerMessage({
    from: {
      address: $app.settings().meta.senderAddress,
      name: $app.settings().meta.senderName
    },
    to: [{ address: email }],
    subject: "Réinitialisation de votre mot de passe - CPI Immobilier",
    html: "<h2>Réinitialisation de votre mot de passe</h2>" +
          "<p>Bonjour,</p>" +
          "<p>Vous avez demandé une réinitialisation de votre mot de passe. Cliquez sur le lien ci-dessous pour créer un nouveau mot de passe :</p>" +
          "<p><a href=\"" + resetLink + "\" style=\"background-color: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;\">Réinitialiser mon mot de passe</a></p>" +
          "<p><strong>Lien direct :</strong> <a href=\"" + resetLink + "\">" + resetLink + "</a></p>" +
          "<p><strong>Important :</strong> Ce lien est valide pendant 1 heure. Passé ce délai, vous devrez demander une nouvelle réinitialisation.</p>" +
          "<p><strong>Instructions :</strong></p>" +
          "<ol>" +
          "<li>Cliquez sur le lien ci-dessus ou copiez-collez l'URL dans votre navigateur</li>" +
          "<li>Entrez votre nouveau mot de passe</li>" +
          "<li>Confirmez votre nouveau mot de passe</li>" +
          "<li>Vous serez redirigé vers la page de connexion</li>" +
          "</ol>" +
          "<p>Si vous n'avez pas demandé cette réinitialisation, ignorez cet email. Votre compte reste sécurisé.</p>" +
          "<p>Cordialement,<br>L'équipe CPI Immobilier</p>"
  });
  
  $app.newMailClient().send(message);
  e.next();
}, "password_resets");