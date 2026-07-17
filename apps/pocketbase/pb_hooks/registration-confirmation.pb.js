/// <reference path="../pb_data/types.d.ts" />
onRecordAfterCreateSuccess((e) => {
  try {
    if (e.record.collection().name !== 'registrations') {
      e.next();
      return;
    }

    const email      = e.record.get('email');
    const firstName  = e.record.get('firstName');
    const lastName   = e.record.get('lastName');
    const phone      = e.record.get('phone') || 'N/A';
    const country    = e.record.get('country') || 'N/A';
    const program    = e.record.get('program') || 'N/A';
    const registrationId = e.record.id;

    // (1) Créer le compte utilisateur BLOQUÉ (verified: false)
    // Le mot de passe sera défini uniquement lors de la validation du dossier
    let newUser;
    try {
      const usersCollection = $app.findCollectionByNameOrId('users');
      newUser = new Record(usersCollection);
      const junkPass = Math.random().toString(36).slice(-16) + Math.random().toString(36).slice(-16);
      newUser.set('email', email);
      newUser.set('password', junkPass);
      newUser.set('passwordConfirm', junkPass);
      newUser.set('name', firstName + ' ' + lastName);
      newUser.set('verified', false);
      $app.save(newUser);
    } catch (userError) {
      console.error('Error creating user account: ' + userError.message);
      newUser = null; // empêche l'ID fantôme d'être utilisé si $app.save() a échoué
    }

    // (2) Lier userId à l'inscription (seulement si l'utilisateur a bien été créé et si pas déjà lié)
    if (newUser && newUser.id) {
      try {
        const reg = $app.findRecordById('registrations', registrationId);
        if (!reg.get('userId')) {
          reg.set('userId', newUser.id);
          $app.save(reg);
        }
      } catch (updateError) {
        console.error('Error updating registration with userId: ' + updateError.message);
      }
    }

    // (3) Email au client — SANS identifiants (compte en attente de validation)
    try {
      const clientMsg = new MailerMessage({
        from: { address: $app.settings().meta.senderAddress, name: $app.settings().meta.senderName },
        to: [{ address: email }],
        subject: 'Votre demande d\'inscription CPI a été reçue',
        html: "<div style=\"font-family:Arial,sans-serif;max-width:600px;margin:0 auto;\">" +
              "<div style=\"background-color:#1a5276;padding:20px;border-radius:8px 8px 0 0;\">" +
              "<h2 style=\"color:white;margin:0;\">CPI Immobilier — Programme CHUES</h2></div>" +
              "<div style=\"background-color:#eaf4fb;padding:25px;border-left:4px solid #1a5276;\">" +
              "<h3 style=\"color:#1a5276;margin-top:0;\">Demande d'inscription reçue</h3>" +
              "<p>Bonjour <strong>" + firstName + " " + lastName + "</strong>,</p>" +
              "<p>Nous avons bien reçu votre demande d'inscription au <strong>Programme CHUES</strong>.</p>" +
              "<p>Votre dossier est actuellement <strong>en cours d'examen</strong> par notre équipe.</p>" +
              "<div style=\"background-color:#d6eaf8;padding:15px;border-radius:6px;margin:20px 0;\">" +
              "<p style=\"margin:0;\"><strong>Prochaine étape :</strong> Dès que votre dossier sera validé, " +
              "vous recevrez un email avec vos identifiants de connexion pour accéder à votre espace personnel.</p></div>" +
              "<p>Pour toute question : <a href=\"mailto:contact@cpi-chues.com\">contact@cpi-chues.com</a></p>" +
              "</div>" +
              "<div style=\"background-color:#f8f9fa;padding:15px;border-radius:0 0 8px 8px;font-size:12px;color:#666;\">" +
              "<p>Cordialement, l'équipe CPI Immobilier</p></div></div>"
      });
      $app.newMailClient().send(clientMsg);
    } catch (emailError) {
      console.error('Error sending client confirmation email: ' + emailError.message);
    }

    // (4) Email de notification aux admins
    try {
      const adminMsg = new MailerMessage({
        from: { address: $app.settings().meta.senderAddress, name: $app.settings().meta.senderName },
        to: [
          { address: 'mamadouguueye2001@gmail.com' },
          { address: 'contact@cpi-chues.com' }
        ],
        subject: 'Nouvelle inscription — ' + firstName + ' ' + lastName,
        html: "<h2>Nouvelle inscription reçue</h2>" +
              "<ul>" +
              "<li><strong>Nom :</strong> " + firstName + " " + lastName + "</li>" +
              "<li><strong>Email :</strong> " + email + "</li>" +
              "<li><strong>Téléphone :</strong> " + phone + "</li>" +
              "<li><strong>Pays :</strong> " + country + "</li>" +
              "<li><strong>Programme :</strong> " + program + "</li>" +
              "<li><strong>ID Inscription :</strong> " + registrationId + "</li>" +
              "</ul>" +
              "<p>Connectez-vous au tableau de bord pour traiter ce dossier.</p>"
      });
      $app.newMailClient().send(adminMsg);
    } catch (adminEmailError) {
      console.error('Error sending admin email: ' + adminEmailError.message);
    }

    // (5) Notification admin dans la base
    try {
      const adminNotifCol = $app.findCollectionByNameOrId('admin_notifications');
      const admins = $app.findRecordsByFilter('users', "role = 'superadmin' || role = 'admin'", '', 10, 0);
      for (const admin of admins) {
        const notif = new Record(adminNotifCol);
        notif.set('admin_id', admin.id);
        notif.set('type', 'new_registration');
        notif.set('title', 'Nouvelle inscription');
        notif.set('message', firstName + ' ' + lastName + ' (' + email + ') s\'est inscrit(e)');
        notif.set('related_id', registrationId);
        notif.set('is_read', false);
        $app.save(notif);
      }
    } catch (notifError) {
      console.error('Error creating admin notification: ' + notifError.message);
    }

    e.next();
  } catch (error) {
    console.error('Critical error in registration-confirmation hook: ' + error.message);
    e.next();
  }
}, 'registrations');
