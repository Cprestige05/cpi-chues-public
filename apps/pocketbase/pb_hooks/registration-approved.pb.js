/// <reference path="../pb_data/types.d.ts" />
onRecordAfterUpdateSuccess((e) => {
  const status = e.record.get("status");

  if (status !== "Pré-approuvé" && status !== "Signé" && status !== "Commande créée") {
    e.next();
    return;
  }

  const firstName = e.record.get("firstName") || "Client";
  const lastName  = e.record.get("lastName")  || "";
  const email     = e.record.get("email");
  const userId    = e.record.get("userId");
  const recordId  = e.record.id;

  // ─── Pré-approuvé : générer et définir les vrais identifiants ────────────
  let credentialsHtml = "";
  if (status === "Pré-approuvé" && userId) {
    try {
      // Générer un mot de passe fort (12 caractères, chiffres + lettres)
      const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
      let newPassword = "";
      for (let i = 0; i < 12; i++) {
        newPassword += chars.charAt(Math.floor(Math.random() * chars.length));
      }

      // Mettre à jour le compte utilisateur : nouveau mot de passe + débloquer
      const user = $app.findRecordById("users", userId);
      user.set("password", newPassword);
      user.set("passwordConfirm", newPassword);
      user.set("verified", true);
      $app.save(user);

      // Préparer le bloc identifiants pour l'email
      credentialsHtml = "<div style=\"background-color:#d4efdf;padding:15px;border-radius:6px;margin:20px 0;border-left:4px solid #27ae60;\">" +
                        "<p style=\"margin:0 0 8px 0;\"><strong>Vos identifiants de connexion :</strong></p>" +
                        "<p style=\"margin:4px 0;\">Courriel : <strong>" + email + "</strong></p>" +
                        "<p style=\"margin:4px 0;\">Mot de passe : <strong>" + newPassword + "</strong></p>" +
                        "<p style=\"margin:12px 0 0 0;font-size:12px;color:#555;\">Changez ce mot de passe dès votre première connexion.</p>" +
                        "</div>";
    } catch (credErr) {
      console.error("Error setting user credentials: " + credErr.message);
      credentialsHtml = "<p>Vous pouvez accéder à votre espace en utilisant votre adresse email et en réinitialisant votre mot de passe via le lien \"Mot de passe oublié\".</p>";
    }
  }

  // ─── Email au client ──────────────────────────────────────────────────────
  try {
    const TITRES = {
      "Pré-approuvé":  "Votre dossier CPI a été validé — Félicitations !",
      "Signé":         "Votre contrat a été signé",
      "Commande créée":"Votre commande a été créée"
    };
    const CORPS = {
      "Pré-approuvé":  "Votre dossier a été examiné et <strong>validé avec succès</strong> par notre équipe." +
                       "<br><br>Vous pouvez maintenant vous connecter à votre espace personnel." +
                       (credentialsHtml ? "<br><br>" + credentialsHtml : ""),
      "Signé":         "Votre contrat est maintenant signé. Notre équipe va procéder aux prochaines étapes de votre dossier." +
                       "<br><br>Connectez-vous à votre espace pour suivre l'avancement.",
      "Commande créée":"Votre commande a été officiellement créée dans notre système." +
                       "<br><br>Consultez tous les détails de votre commande dans votre tableau de bord."
    };

    const titre = TITRES[status];
    const corps = CORPS[status];

    const message = new MailerMessage({
      from: { address: $app.settings().meta.senderAddress, name: $app.settings().meta.senderName },
      to: [{ address: email }],
      subject: titre,
      html: "<div style=\"font-family:Arial,sans-serif;max-width:600px;margin:0 auto;\">" +
            "<div style=\"background-color:#27ae60;padding:20px;border-radius:8px 8px 0 0;\">" +
            "<h2 style=\"color:white;margin:0;\">CPI Immobilier — Programme CHUES</h2></div>" +
            "<div style=\"background-color:#eafaf1;padding:25px;border-left:4px solid #27ae60;\">" +
            "<h3 style=\"color:#27ae60;margin-top:0;\">" + titre + "</h3>" +
            "<p>Bonjour <strong>" + firstName + " " + lastName + "</strong>,</p>" +
            "<p>" + corps + "</p>" +
            "<p style=\"margin-top:20px;\">" +
            "<a href=\"https://cpi-chues.com/dashboard\" " +
            "style=\"background-color:#27ae60;color:white;padding:10px 20px;" +
            "text-decoration:none;border-radius:5px;display:inline-block;\">Accéder à mon espace</a></p></div>" +
            "<div style=\"background-color:#f8f9fa;padding:15px;border-radius:0 0 8px 8px;font-size:12px;color:#666;\">" +
            "<p>Pour toute question : <a href=\"mailto:contact@cpi-chues.com\">contact@cpi-chues.com</a></p>" +
            "<p>Cordialement, l'équipe CPI Immobilier</p></div></div>"
    });
    $app.newMailClient().send(message);
  } catch (emailError) {
    console.error("Error sending approval email: " + emailError.message);
  }

  // ─── Notification admin ───────────────────────────────────────────────────
  try {
    const admins = $app.findRecordsByFilter("users", "role = 'superadmin' || role = 'admin'", "", 10, 0);
    for (const admin of admins) {
      const adminNotif = new Record($app.findCollectionByNameOrId("admin_notifications"));
      adminNotif.set("admin_id", admin.id);
      adminNotif.set("type", "dossier_status_changed");
      adminNotif.set("title", "Dossier validé");
      adminNotif.set("message", firstName + " " + lastName + " - Statut: " + status);
      adminNotif.set("related_id", recordId);
      adminNotif.set("is_read", false);
      $app.save(adminNotif);
    }
  } catch (notifError) {
    console.error("Error creating admin notification: " + notifError.message);
  }

  e.next();
}, "registrations");
