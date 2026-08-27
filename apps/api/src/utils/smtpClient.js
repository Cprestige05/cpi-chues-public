import 'dotenv/config';
import nodemailer from 'nodemailer';
import logger from './logger.js';

let transporter = null;
let transporterConfig = null; // track which config was used

/**
 * Initialize (or re-initialize) SMTP transporter.
 * Resets if env vars changed since last init.
 */
const initializeTransporter = () => {
  const currentConfig = JSON.stringify({
    host: process.env.MAIL_SMTP_HOST,
    port: process.env.MAIL_SMTP_PORT,
    user: process.env.MAIL_SMTP_USERNAME,
    pass: process.env.MAIL_SMTP_PASSWORD,
    tls: process.env.MAIL_SMTP_TLS,
  });

  // Re-init if config changed or never set
  if (transporter && transporterConfig === currentConfig) {
    return transporter;
  }

  const smtpConfig = {
    host: process.env.MAIL_SMTP_HOST,
    port: parseInt(process.env.MAIL_SMTP_PORT, 10),
    secure: process.env.MAIL_SMTP_TLS === 'true', // true = port 465, false = STARTTLS
    auth: {
      user: process.env.MAIL_SMTP_USERNAME,
      pass: process.env.MAIL_SMTP_PASSWORD,
    },
    // Vérifier le certificat TLS du serveur SMTP (anti-MITM sur les identifiants).
    // Hostinger présente un certificat valide ; ne désactiver qu'en dernier recours
    // via MAIL_SMTP_INSECURE_TLS=true (déconseillé).
    tls: {
      rejectUnauthorized: process.env.MAIL_SMTP_INSECURE_TLS !== 'true',
    },
  };

  logger.info('[SMTP] Initializing transporter:', {
    host: smtpConfig.host,
    port: smtpConfig.port,
    secure: smtpConfig.secure,
    user: smtpConfig.auth.user,
  });

  transporter = nodemailer.createTransport(smtpConfig);
  transporterConfig = currentConfig;
  return transporter;
};

/**
 * Test SMTP connection — throws on failure
 */
const testSMTPConnection = async () => {
  const transport = initializeTransporter();
  logger.info('[SMTP] Verifying connection...');
  await transport.verify();
  logger.info('[SMTP] ✅ Connection verified');
  return true;
};

/**
 * Send an email
 * @param {{ to: string, subject: string, html: string, text?: string }} options
 */
const sendEmail = async ({ to, subject, html, text }) => {
  const transport = initializeTransporter();

  logger.info(`[SMTP] Sending to: ${to} | Subject: ${subject}`);

  const mailOptions = {
    from: `"${process.env.MAIL_SENDER_NAME}" <${process.env.MAIL_SENDER_ADDRESS}>`,
    replyTo: `"${process.env.MAIL_SENDER_NAME}" <${process.env.MAIL_SENDER_ADDRESS}>`,
    to,
    subject,
    html,
    text: text || html.replace(/<[^>]*>/g, ' ').replace(/\s{2,}/g, ' ').trim(),
    headers: {
      'X-Mailer': 'NodeMailer',
      'X-Priority': '3',
      'Precedence': 'bulk',
      'List-Unsubscribe': `<mailto:contact@cpi-chues.com?subject=Desabonnement>`,
    },
  };

  const info = await transport.sendMail(mailOptions);
  logger.info(`[SMTP] ✅ Sent to ${to} | MessageId: ${info.messageId}`);
  return info;
};

/**
 * Reset transporter cache (call after env var changes)
 */
const resetTransporter = () => {
  transporter = null;
  transporterConfig = null;
  logger.info('[SMTP] Transporter cache cleared');
};

export { initializeTransporter, testSMTPConnection, sendEmail, resetTransporter };
