/// <reference path="../pb_data/types.d.ts" />

// Envoie un email au client à chaque changement de statut du dossier
// Statuts couverts ici (valeurs réelles du champ select "status") :
//   En traitement, Accord CBAO, Contrat signé — documents déposés,
//   Virement reçu — en vérification, Construction en cours
// Statuts gérés ailleurs :
//   Pré-approuvé / Signé / Commande créée → registration-approved.pb.js
//   Rejeté → registration-rejected.pb.js
onRecordAfterUpdateSuccess((e) => {
  const status = e.record.get("status");

  const HANDLED_ELSEWHERE = ["Pré-approuvé", "Signé", "Commande créée", "Rejeté", "Nouveau", ""];
  if (!status || HANDLED_ELSEWHERE.includes(status)) {
    e.next();
    return;
  }

  const firstName = e.record.get("firstName") || "Client";
  const lastName  = e.record.get("lastName")  || "";
  const email     = e.record.get("email");
  if (!email) { e.next(); return; }

  const ETAPES = {
    "En traitement": {
      sujet:   "Votre dossier est en cours de traitement",
      couleur: "#2980b9",
      fond:    "#eaf4fb",
      titre:   "Dossier en cours de traitement",
      corps:   "<p>Notre équipe examine actuellement votre dossier.</p>" +
               "<p>Nous vous informerons dès qu'une décision sera prise. En cas de besoin de documents supplémentaires, nous vous contacterons directement.</p>",
      cta: false
    },
    "Accord CBAO": {
      sujet:   "Accord CBAO obtenu — Votre financement est confirmé !",
      couleur: "#27ae60",
      fond:    "#eafaf1",
      titre:   "Accord CBAO",
      corps:   "<p>Excellente nouvelle ! La CBAO a accordé votre financement.</p>" +
               "<p>Notre équipe vous contactera très prochainement pour organiser la signature de votre contrat.</p>",
      cta: true
    },
    "Contrat signé — documents déposés": {
      sujet:   "Confirmation — Contrat signé et documents déposés",
      couleur: "#27ae60",
      fond:    "#eafaf1",
      titre:   "Contrat signé",
      corps:   "<p>Nous confirmons la bonne réception de votre contrat signé et de l'ensemble des documents associés.</p>" +
               "<p>Votre dossier est maintenant en cours de finalisation.</p>",
      cta: false
    },
    "Virement reçu — en vérification": {
      sujet:   "Votre virement a été reçu — vérification en cours",
      couleur: "#8e44ad",
      fond:    "#f5eef8",
      titre:   "Virement reçu",
      corps:   "<p>Nous avons bien reçu votre virement. Notre service comptable procède actuellement à sa vérification.</p>" +
               "<p>Vous recevrez une confirmation définitive une fois la vérification effectuée.</p>",
      cta: false
    },
    "Construction en cours": {
      sujet:   "Les travaux de votre villa ont démarré !",
      couleur: "#e67e22",
      fond:    "#fef9f0",
      titre:   "Construction en cours",
      corps:   "<p>Bonne nouvelle ! Les travaux de construction de votre villa ont officiellement démarré.</p>" +
               "<p>Suivez l'avancement de votre chantier en temps réel depuis votre tableau de bord.</p>",
      cta: true
    }
  };

  const etape = ETAPES[status];
  if (!etape) { e.next(); return; }

  try {
    const ctaHtml = etape.cta
      ? "<p style=\"margin-top:20px;\">" +
        "<a href=\"https://cpi-chues.com/dashboard\" " +
        "style=\"background-color:" + etape.couleur + ";color:white;padding:10px 20px;" +
        "text-decoration:none;border-radius:5px;display:inline-block;\">" +
        "Accéder à mon espace</a></p>"
      : "";

    const message = new MailerMessage({
      from: {
        address: $app.settings().meta.senderAddress,
        name:    $app.settings().meta.senderName
      },
      to: [{ address: email }],
      subject: etape.sujet,
      html: "<div style=\"font-family:Arial,sans-serif;max-width:600px;margin:0 auto;\">" +
            "<div style=\"background-color:" + etape.couleur + ";padding:20px;border-radius:8px 8px 0 0;\">" +
            "<h2 style=\"color:white;margin:0;\">CPI Immobilier — Programme CHUES</h2></div>" +
            "<div style=\"background-color:" + etape.fond + ";padding:25px;border-left:4px solid " + etape.couleur + ";\">" +
            "<h3 style=\"color:" + etape.couleur + ";margin-top:0;\">" + etape.titre + "</h3>" +
            "<p>Bonjour <strong>" + firstName + " " + lastName + "</strong>,</p>" +
            etape.corps + ctaHtml + "</div>" +
            "<div style=\"background-color:#f8f9fa;padding:15px;border-radius:0 0 8px 8px;font-size:12px;color:#666;\">" +
            "<p>Pour toute question : <a href=\"mailto:contact@cpi-chues.com\">contact@cpi-chues.com</a></p>" +
            "<p>Cordialement, l'équipe CPI Immobilier</p></div></div>"
    });
    $app.newMailClient().send(message);
  } catch (err) {
    console.error("Error sending status email: " + err.message);
  }

  e.next();
}, "registrations");
