/// <reference path="../pb_data/types.d.ts" />

// Envoie un email au client quand un document est approuvé
onRecordAfterUpdateSuccess((e) => {
  const statut = e.record.get("statut");
  if (statut !== "valide" && statut !== "approuve") {
    e.next();
    return;
  }

  try {
    const user = $app.findRecordById("users", e.record.get("userId"));
    const typeDoc = e.record.get("type_document") || e.record.get("nom") || "Document";

    const message = new MailerMessage({
      from: {
        address: $app.settings().meta.senderAddress,
        name:    $app.settings().meta.senderName
      },
      to: [{ address: user.get("email") }],
      subject: "Document validé — " + typeDoc,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
          <div style="background-color:#27ae60;padding:20px;border-radius:8px 8px 0 0;">
            <h2 style="color:white;margin:0;">CPI Immobilier — Programme CHUES</h2>
          </div>
          <div style="background-color:#eafaf1;padding:25px;border-left:4px solid #27ae60;">
            <h3 style="color:#27ae60;margin-top:0;">Document validé</h3>
            <p>Bonjour <strong>${user.get("name")}</strong>,</p>
            <p>Votre document <strong>${typeDoc}</strong> a été examiné et validé par notre équipe.</p>
            <p>Consultez votre espace personnel pour voir l'état complet de votre dossier.</p>
            <p style="margin-top:20px;">
              <a href="https://cpi-chues.com/dashboard"
                 style="background-color:#27ae60;color:white;padding:10px 20px;
                        text-decoration:none;border-radius:5px;display:inline-block;">
                Accéder à mon espace
              </a>
            </p>
          </div>
          <div style="background-color:#f8f9fa;padding:15px;border-radius:0 0 8px 8px;
                      font-size:12px;color:#666;">
            <p>Pour toute question : <a href="mailto:contact@cpi-chues.com">contact@cpi-chues.com</a></p>
            <p>Cordialement, l'équipe CPI Immobilier</p>
          </div>
        </div>
      `
    });
    $app.newMailClient().send(message);
    console.log("Document approved email sent to: " + user.get("email"));
  } catch (err) {
    console.error("Error in document-approved: " + err.message);
  }

  e.next();
}, "documents");
