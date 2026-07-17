/// <reference path="../pb_data/types.d.ts" />
onRecordAfterCreateSuccess((e) => {
  const email = e.record.get("email");
  const name = e.record.get("name") || email;
  
  const message = new MailerMessage({
    from: {
      address: $app.settings().meta.senderAddress,
      name: $app.settings().meta.senderName
    },
    to: [{ address: email }],
    subject: "Bienvenue sur CPI Immobilier – Programme CHUES",
    html: `
      <h2>Bienvenue sur CPI Immobilier!</h2>
      <p>Bonjour ${name},</p>
      <p>Nous sommes heureux de vous accueillir sur la plateforme CPI Immobilier – Programme CHUES.</p>
      
      <h3>Vos informations de connexion:</h3>
      <ul>
        <li><strong>Email:</strong> ${email}</li>
        <li><strong>Mot de passe temporaire:</strong> Vous avez reçu un mot de passe temporaire lors de votre inscription</li>
      </ul>
      
      <h3>Prochaines étapes:</h3>
      <p>Lors de votre première connexion, vous serez invité à <strong>changer votre mot de passe</strong> pour des raisons de sécurité. Veuillez créer un mot de passe fort et unique.</p>
      
      <p>Si vous avez des questions ou besoin d'assistance, n'hésitez pas à nous contacter.</p>
      
      <p>Cordialement,<br>
      L'équipe CPI Immobilier</p>
    `
  });
  
  $app.newMailClient().send(message);
  e.next();
}, "users");