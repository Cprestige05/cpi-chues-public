import express from 'express';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { sendEmail } from '../utils/smtpClient.js';
import logger from '../utils/logger.js';
import { validateEmail } from '../utils/emailValidator.js';

const router = express.Router();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const emailsDir = path.join(__dirname, '../emails');

/* Liste blanche des templates autorisés via cet endpoint public */
const ALLOWED_TEMPLATES = [
  'inscription_admin', 'inscription_client', 'welcome', 'compte_valide',
  'compte_refuse', 'document_recu', 'notification', 'contact_message',
  'order-welcome',
];

/*
 * Cet endpoint est PUBLIC par nécessité (formulaire de contact + inscription,
 * appelés par des visiteurs non authentifiés). Pour empêcher son usage comme
 * relais de phishing, on n'injecte JAMAIS de HTML brut fourni par l'appelant :
 * toute valeur `data` est échappée avant insertion dans le template.
 */
const escapeHtml = (str) => String(str)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#039;');

// POST /send-email
router.post('/send-email', async (req, res) => {
  const { to, subject, templateName, data } = req.body;

  logger.info(`[send-email] Received request for template: ${templateName}, to: ${to}`);

  // Validate required fields
  if (!to || typeof to !== 'string') {
    logger.warn('[send-email] Recipient email is missing or invalid type');
    return res.status(400).json({ success: false, message: 'Recipient email (to) is required' });
  }

  if (!subject || typeof subject !== 'string') {
    logger.warn('[send-email] Subject is missing or invalid type');
    return res.status(400).json({ success: false, message: 'Subject is required' });
  }

  if (!templateName || typeof templateName !== 'string') {
    logger.warn('[send-email] Template name is missing or invalid type');
    return res.status(400).json({ success: false, message: 'Template name is required' });
  }

  // Vérifier que le template est dans la liste blanche
  if (!ALLOWED_TEMPLATES.includes(templateName)) {
    logger.warn(`[send-email] Template not allowed: ${templateName}`);
    return res.status(400).json({ success: false, message: 'Template not allowed' });
  }

  // Validate email format
  if (!validateEmail(to)) {
    logger.warn(`[send-email] Invalid email format: ${to}`);
    return res.status(400).json({ success: false, message: 'Invalid email format' });
  }

  logger.info(`[send-email] Email format validated: ${to}`);

  // Load template file
  const templatePath = path.join(emailsDir, `${templateName}.html`);
  logger.info(`[send-email] Loading template from: ${templatePath}`);

  let htmlContent;
  try {
    htmlContent = await fs.readFile(templatePath, 'utf-8');
    logger.info(`[send-email] Template loaded successfully: ${templateName}`);
  } catch (error) {
    logger.error(`[send-email] Template not found: ${templateName}`);
    throw new Error(`Email template not found: ${templateName}`);
  }

  // Replace placeholders with data values
  let processedHtml = htmlContent;
  if (data && typeof data === 'object') {
    logger.info(`[send-email] Replacing placeholders with data...`);
    Object.entries(data).forEach(([key, value]) => {
      const placeholder = `{{${key}}}`;
      // Remplacement littéral (split/join) + échappement HTML : pas d'injection regex ni HTML
      processedHtml = processedHtml.split(placeholder).join(escapeHtml(value));
      logger.debug(`[send-email] Replaced ${placeholder}`);
    });
  }

  // Send email
  logger.info(`[send-email] Sending email to ${to} with subject: ${subject}`);
  const info = await sendEmail({
    to,
    subject,
    html: processedHtml,
  });

  logger.info(`[send-email] ✅ Email sent successfully to ${to}, messageId: ${info.messageId}`);
  res.json({ success: true, messageId: info.messageId });
});

export default router;
