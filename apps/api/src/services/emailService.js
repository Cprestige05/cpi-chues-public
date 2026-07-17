import 'dotenv/config';
import nodemailer from 'nodemailer';
import logger from '../utils/logger.js';
import { validateEmail } from '../utils/emailValidator.js';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { sendEmail as sendEmailViaSMTP } from '../utils/smtpClient.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const emailsDir = path.join(__dirname, '../emails');

let transporter = null;

/**
 * Initialize SMTP transporter
 * @returns {object} - Nodemailer transporter instance
 */
const initializeTransporter = () => {
  if (transporter) {
    return transporter;
  }

  const smtpConfig = {
    host: process.env.MAIL_SMTP_HOST,
    port: parseInt(process.env.MAIL_SMTP_PORT, 10),
    secure: process.env.MAIL_SMTP_TLS === 'true',
    auth: {
      user: process.env.MAIL_SMTP_USERNAME,
      pass: process.env.MAIL_SMTP_PASSWORD,
    },
  };

  logger.info('Initializing SMTP transporter with config:', {
    host: smtpConfig.host,
    port: smtpConfig.port,
    secure: smtpConfig.secure,
    user: smtpConfig.auth.user,
  });

  transporter = nodemailer.createTransport(smtpConfig);
  return transporter;
};

/**
 * Load and process email template
 * @param {string} template - Template name (without .html extension)
 * @param {object} data - Data to replace placeholders
 * @returns {Promise<string>} - Processed HTML content
 */
const loadTemplate = async (template, data = {}) => {
  const templatePath = path.join(emailsDir, `${template}.html`);
  logger.info(`[emailService] Loading template from: ${templatePath}`);

  let htmlContent;
  try {
    htmlContent = await fs.readFile(templatePath, 'utf-8');
    logger.info(`[emailService] Template loaded successfully: ${template}`);
  } catch (error) {
    logger.error(`[emailService] Template not found: ${template}`);
    throw new Error(`Email template not found: ${template}`);
  }

  // Replace placeholders with data values
  let processedHtml = htmlContent;
  if (data && typeof data === 'object') {
    logger.info(`[emailService] Replacing placeholders with data...`);
    Object.entries(data).forEach(([key, value]) => {
      const placeholder = `{{${key}}}`;
      processedHtml = processedHtml.replace(new RegExp(placeholder, 'g'), String(value));
      logger.debug(`[emailService] Replaced ${placeholder} with ${value}`);
    });
  }

  return processedHtml;
};

/**
 * Send single email
 * @param {string} to - Recipient email
 * @param {string} subject - Email subject
 * @param {string} template - Template name
 * @param {object} data - Data for template placeholders
 * @returns {Promise<object>} - { success: true, messageId }
 */
const sendEmail = async (to, subject, template, data = {}) => {
  logger.info(`[emailService.sendEmail] Sending email to ${to}, template: ${template}`);

  // Validate email
  if (!validateEmail(to)) {
    logger.warn(`[emailService.sendEmail] Invalid email format: ${to}`);
    throw new Error(`Invalid email format: ${to}`);
  }

  // Load and process template
  const htmlContent = await loadTemplate(template, data);

  try {
    const info = await sendEmailViaSMTP({ to, subject, html: htmlContent });
    logger.info(`[emailService.sendEmail] ✅ Email sent successfully to ${to}, messageId: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    logger.error(`[emailService.sendEmail] ❌ Failed to send email to ${to}: ${error.message}`);
    throw new Error(`Email sending failed: ${error.message}`);
  }
};

/**
 * Send batch emails
 * @param {array} recipients - Array of recipient emails
 * @param {string} subject - Email subject
 * @param {string} template - Template name
 * @param {object} data - Data for template placeholders
 * @returns {Promise<object>} - { success: true, sent: count, failed: count }
 */
const sendEmailBatch = async (recipients, subject, template, data = {}) => {
  logger.info(`[emailService.sendEmailBatch] Starting batch send to ${recipients.length} recipients, template: ${template}`);

  if (!Array.isArray(recipients) || recipients.length === 0) {
    logger.warn('[emailService.sendEmailBatch] Recipients array is empty or invalid');
    throw new Error('Recipients array must not be empty');
  }

  // Load template once for all recipients
  const htmlContent = await loadTemplate(template, data);

  let sent = 0;
  let failed = 0;
  const failedRecipients = [];

  try {
    for (const recipient of recipients) {
      try {
        // Validate email
        if (!validateEmail(recipient)) {
          logger.warn(`[emailService.sendEmailBatch] Invalid email format: ${recipient}`);
          failed++;
          failedRecipients.push({ email: recipient, reason: 'Invalid email format' });
          continue;
        }

        const info = await sendEmailViaSMTP({ to: recipient, subject, html: htmlContent });
        logger.info(`[emailService.sendEmailBatch] ✅ Email sent to ${recipient}, messageId: ${info.messageId}`);
        sent++;
      } catch (error) {
        logger.error(`[emailService.sendEmailBatch] ❌ Failed to send email to ${recipient}: ${error.message}`);
        failed++;
        failedRecipients.push({ email: recipient, reason: error.message });
      }
    }

    logger.info(`[emailService.sendEmailBatch] Batch complete - Sent: ${sent}, Failed: ${failed}`);

    if (failed > 0) {
      logger.warn(`[emailService.sendEmailBatch] Failed recipients:`, failedRecipients);
    }

    return { success: true, sent, failed, failedRecipients };
  } catch (error) {
    logger.error(`[emailService.sendEmailBatch] ❌ Batch send failed: ${error.message}`);
    throw new Error(`Batch email sending failed: ${error.message}`);
  }
};

/**
 * Send status change email
 * @param {object} client - Client/user object with firstName and email
 * @param {object} registration - Registration object
 * @param {string} newStatus - New registration status
 * @returns {Promise<object>} - { success: true, messageId }
 */
const sendStatusEmail = async (client, registration, newStatus) => {
  logger.info(`[emailService.sendStatusEmail] Sending status email for status: ${newStatus} to ${client.email}`);

  // Do not send email for 'Nouveau' status
  if (newStatus === 'Nouveau') {
    logger.info(`[emailService.sendStatusEmail] Skipping email for 'Nouveau' status`);
    return { success: true, skipped: true };
  }

  // Validate client email
  if (!client || !client.email) {
    logger.warn(`[emailService.sendStatusEmail] Client email is missing`);
    throw new Error('Client email is required');
  }

  if (!validateEmail(client.email)) {
    logger.warn(`[emailService.sendStatusEmail] Invalid email format: ${client.email}`);
    throw new Error(`Invalid email format: ${client.email}`);
  }

  const firstName = client.firstName || 'Client';
  let subject = '';
  let messageBody = '';

  // Construct email subject and body based on status
  switch (newStatus) {
    case 'En traitement':
      subject = 'Votre dossier CPI est en cours de traitement';
      messageBody = `Bonjour ${firstName}, votre dossier a bien été reçu par l'équipe CPI Immobilier et est actuellement en cours d'examen. Vous serez notifié(e) dès la prochaine étape. Pour toute question : +221 33 820 25 07.`;
      break;

    case 'Validé CPI':
      subject = 'Dossier validé — Prochaine étape : CBAO';
      messageBody = `Bonjour ${firstName}, excellente nouvelle ! Votre dossier a été validé par l'équipe CPI. Il va maintenant être transmis à la CBAO Groupe Attijariwafa Bank pour étude de financement. Assurez-vous que vos 4 pièces sont complètes : CNI ou Passeport valide, Justificatif de domicile (moins de 3 mois), 3 derniers bulletins de salaire, Accréditif CHUES.`;
      break;

    case 'Transmis à la CBAO':
      subject = 'Votre dossier a été transmis à la CBAO';
      messageBody = `Bonjour ${firstName}, votre dossier complet a été transmis à la CBAO Groupe Attijariwafa Bank. La banque va procéder à l'étude de votre demande de financement. Ce processus peut prendre quelques jours. Vous serez informé(e) dès que la CBAO aura rendu sa décision.`;
      break;

    case 'Approuvé CBAO':
      subject = 'Financement approuvé par la CBAO — Félicitations !';
      messageBody = `Bonjour ${firstName}, félicitations ! La CBAO Groupe Attijariwafa Bank a approuvé votre demande de financement. L'équipe CPI va maintenant préparer votre contrat de réservation. Vous recevrez une notification dès que vos documents sont disponibles dans votre espace personnel. Connectez-vous sur cpi-immobilier.com.`;
      break;

    case 'Contrat signé — documents déposés':
      subject = 'Vos documents sont disponibles — Contrat de réservation';
      messageBody = `Bonjour ${firstName}, vos documents officiels ont été déposés dans votre espace personnel CPI : contrat de réservation, reçu de paiement et attestation de vente. Connectez-vous sur cpi-immobilier.com rubrique "Mes documents" pour les consulter et les télécharger. Bienvenue dans la famille CPI !`;
      break;

    case 'Commande créée':
      subject = 'Votre commande est confirmée — Suivi chantier activé';
      messageBody = `Bonjour ${firstName}, votre commande est officiellement enregistrée. Vous pouvez désormais suivre l'avancement de la construction de votre bien en temps réel depuis votre espace personnel, rubrique "Mon chantier". Les travaux démarreront prochainement. Toute l'équipe CPI vous remercie de votre confiance.`;
      break;

    case 'Prospect':
      subject = 'Votre dossier CPI est enregistré';
      messageBody = `Bonjour ${firstName}, votre dossier a bien été enregistré dans notre système. Un conseiller CPI prendra contact avec vous prochainement pour initier votre réservation. Pour toute question : +221 33 820 25 07.`;
      break;

    case 'Réservation initiée':
      subject = 'Réservation initiée — CPI Immobilier';
      messageBody = `Bonjour ${firstName}, votre réservation a été initiée avec succès. Veuillez préparer les documents requis pour compléter votre dossier : CNI ou Passeport valide, Justificatif de domicile (moins de 3 mois), 3 derniers bulletins de salaire, Accréditif CHUES.`;
      break;

    case 'Documents manquants':
      subject = 'Documents manquants — Action requise';
      messageBody = `Bonjour ${firstName}, des documents sont manquants dans votre dossier. Veuillez vous connecter à votre espace personnel sur cpi-chues.com pour consulter la liste des pièces manquantes et les soumettre au plus vite afin de ne pas retarder l'étude de votre dossier.`;
      break;

    case 'Dossier complet':
      subject = 'Dossier complet — En cours de vérification';
      messageBody = `Bonjour ${firstName}, votre dossier est complet ! L'équipe CPI va maintenant procéder à la vérification de vos documents. Vous serez notifié(e) dès que cette étape sera finalisée.`;
      break;

    case 'Dossier vérifié par CPI':
      subject = 'Dossier vérifié par CPI — Prochaine étape : dépôt CBAO';
      messageBody = `Bonjour ${firstName}, votre dossier a été vérifié et validé par l'équipe CPI. Il va maintenant être préparé pour être déposé auprès de la CBAO Groupe Attijariwafa Bank pour étude de financement.`;
      break;

    case 'Dossier déposé à la CBAO':
      subject = "Dossier déposé à la CBAO — En attente d'analyse";
      messageBody = `Bonjour ${firstName}, votre dossier a été officiellement déposé à la CBAO Groupe Attijariwafa Bank. La banque va procéder à l'analyse de votre demande. Ce processus peut prendre plusieurs jours ouvrés. Nous vous tiendrons informé(e) dès que la décision sera rendue.`;
      break;

    case 'En analyse bancaire':
      subject = 'Dossier en cours d\'analyse bancaire';
      messageBody = `Bonjour ${firstName}, votre dossier est actuellement en cours d'analyse par la CBAO Groupe Attijariwafa Bank. Cette étape est cruciale pour l'obtention de votre financement. Nous vous contacterons dès que l'analyse sera terminée.`;
      break;

    case 'Financement validé':
      subject = 'Financement validé — Félicitations !';
      messageBody = `Bonjour ${firstName}, excellente nouvelle ! Votre demande de financement a été validée par la banque. L'équipe CPI va maintenant préparer les documents contractuels. Vous serez notifié(e) pour la prochaine étape. Connectez-vous sur cpi-chues.com pour suivre votre dossier.`;
      break;

    case 'Premier décaissement reçu':
      subject = 'Premier décaissement reçu — CPI Immobilier';
      messageBody = `Bonjour ${firstName}, nous avons bien reçu votre premier décaissement. Votre dossier avance conformément au calendrier prévu. Suivez l'avancement depuis votre espace personnel sur cpi-chues.com.`;
      break;

    case 'Deuxième décaissement reçu':
      subject = 'Deuxième décaissement reçu — CPI Immobilier';
      messageBody = `Bonjour ${firstName}, votre deuxième décaissement a bien été reçu. Le financement de votre projet progresse. Connectez-vous sur cpi-chues.com pour suivre toutes les étapes.`;
      break;

    case 'Troisième décaissement reçu':
      subject = 'Troisième décaissement reçu — CPI Immobilier';
      messageBody = `Bonjour ${firstName}, votre troisième décaissement a bien été reçu. Nous approchons de la finalisation du financement de votre bien. Consultez votre espace sur cpi-chues.com.`;
      break;

    case 'Paiement complet reçu':
      subject = 'Paiement complet reçu — Dossier finalisé';
      messageBody = `Bonjour ${firstName}, félicitations ! L'intégralité du financement de votre bien a été reçue. L'équipe CPI va maintenant procéder à l'attribution définitive de votre terrain/logement. Connectez-vous sur cpi-chues.com.`;
      break;

    case 'Terrain attribué':
      subject = 'Terrain attribué — Démarrage chantier imminent';
      messageBody = `Bonjour ${firstName}, votre terrain a été officiellement attribué ! L'équipe CPI va procéder au démarrage des travaux dans les meilleurs délais. Vous recevrez une notification dès le lancement du chantier. Bienvenue chez vous !`;
      break;

    case 'Chantier démarré':
      subject = 'Chantier démarré — Suivez l\'avancement en temps réel';
      messageBody = `Bonjour ${firstName}, les travaux de construction de votre bien ont officiellement démarré ! Connectez-vous sur cpi-chues.com, rubrique "Mon chantier", pour suivre l'avancement en temps réel avec photos et rapports de chantier.`;
      break;

    case 'Gros œuvre terminé':
      subject = 'Gros œuvre terminé — Avancement chantier';
      messageBody = `Bonjour ${firstName}, le gros œuvre de votre bien est terminé. Les travaux avancent conformément au planning. Le second œuvre (finitions) va maintenant démarrer. Consultez les photos sur cpi-chues.com, rubrique "Mon chantier".`;
      break;

    case 'Second œuvre terminé':
      subject = 'Second œuvre terminé — Livraison en approche';
      messageBody = `Bonjour ${firstName}, les finitions de votre bien sont terminées. Votre logement est presque prêt ! La livraison sera programmée très prochainement. L'équipe CPI vous contactera pour fixer la date de remise des clés.`;
      break;

    case 'Livraison programmée':
      subject = 'Livraison programmée — Remise des clés bientôt !';
      messageBody = `Bonjour ${firstName}, la livraison de votre bien est programmée ! L'équipe CPI vous contactera sous peu pour confirmer la date et l'heure de la remise des clés. Préparez-vous à intégrer votre nouveau logement !`;
      break;

    case 'Livré':
      subject = 'Félicitations — Votre bien vous a été remis !';
      messageBody = `Bonjour ${firstName}, félicitations et bienvenue dans votre nouveau logement ! Toute l'équipe CPI Immobilier et la CHUES vous souhaitent un heureux emménagement. Merci de votre confiance et à très bientôt.`;
      break;

    case 'Pré-approuvé':
      subject = 'Dossier pré-approuvé — CPI Immobilier';
      messageBody = `Bonjour ${firstName}, votre dossier a été pré-approuvé par notre équipe. Des documents complémentaires peuvent être nécessaires avant la transmission à la CBAO. Connectez-vous sur cpi-chues.com pour vérifier votre dossier.`;
      break;

    case 'Accord CBAO':
      subject = 'Accord de financement CBAO — Prochaines étapes';
      messageBody = `Bonjour ${firstName}, la CBAO Groupe Attijariwafa Bank a donné son accord de financement. L'équipe CPI prépare la suite de votre dossier. Vous serez notifié(e) des prochaines étapes très prochainement.`;
      break;

    case 'Virement reçu — en vérification':
      subject = 'Virement reçu — En cours de vérification';
      messageBody = `Bonjour ${firstName}, nous avons bien reçu un virement en votre nom. Notre équipe est en train de vérifier les détails. Vous serez notifié(e) dès que la vérification sera terminée. Merci de votre patience.`;
      break;

    case 'Signé':
      subject = 'Contrat signé — Félicitations !';
      messageBody = `Bonjour ${firstName}, votre contrat a été signé avec succès. Vos documents officiels sont disponibles dans votre espace personnel CPI. Connectez-vous sur cpi-chues.com pour les consulter et les télécharger.`;
      break;

    case 'Construction en cours':
      subject = 'Construction en cours — Votre chantier avance';
      messageBody = `Bonjour ${firstName}, les travaux de construction de votre bien sont en cours. Retrouvez les mises à jour régulières sur cpi-chues.com, rubrique "Mon chantier". N'hésitez pas à contacter votre conseiller pour toute question.`;
      break;

    case 'Rejeté':
      subject = 'Information concernant votre dossier CPI';
      messageBody = `Bonjour ${firstName}, nous vous informons que votre dossier n'a pas pu être validé à ce stade. Pour connaître les raisons et les démarches possibles, veuillez contacter l'équipe CPI au +221 33 820 25 07 ou par email à contact@cpi-chues.com. Nous restons à votre disposition.`;
      break;

    default:
      logger.warn(`[emailService.sendStatusEmail] Unknown status: ${newStatus}`);
      return { success: false, error: `Unknown status: ${newStatus}` };
  }

  try {
    // Load notification template and replace placeholders
    const templatePath = path.join(emailsDir, 'notification.html');
    let htmlContent = await fs.readFile(templatePath, 'utf-8');

    // Replace placeholders
    htmlContent = htmlContent.replace(/{{recipientName}}/g, firstName);
    htmlContent = htmlContent.replace(/{{message}}/g, messageBody);
    htmlContent = htmlContent.replace(/{{statut}}/g, newStatus);

    logger.info(`[emailService.sendStatusEmail] Sending email to ${client.email} with subject: ${subject}`);

    // Send email via SMTP
    const info = await sendEmailViaSMTP({
      to: client.email,
      subject,
      html: htmlContent,
    });

    logger.info(`[emailService.sendStatusEmail] ✅ Status email sent successfully to ${client.email}, messageId: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    logger.error(`[emailService.sendStatusEmail] ❌ Failed to send status email: ${error.message}`);
    throw new Error(`Failed to send status email: ${error.message}`);
  }
};

export { sendEmail, sendEmailBatch, initializeTransporter, sendStatusEmail };
