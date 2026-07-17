import express from 'express';
import { sendEmail, sendEmailBatch } from '../services/emailService.js';
import logger from '../utils/logger.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// POST /emails/send
router.post('/send', requireAuth, requireAdmin, async (req, res) => {
  const { to, subject, template, data } = req.body;

  logger.info(`[emails.send] Received request for template: ${template}, to: ${to}`);

  // Validate required fields
  if (!to || typeof to !== 'string') {
    logger.warn('[emails.send] Recipient email is missing or invalid type');
    return res.status(400).json({ success: false, message: 'Recipient email (to) is required' });
  }

  if (!subject || typeof subject !== 'string') {
    logger.warn('[emails.send] Subject is missing or invalid type');
    return res.status(400).json({ success: false, message: 'Subject is required' });
  }

  if (!template || typeof template !== 'string') {
    logger.warn('[emails.send] Template name is missing or invalid type');
    return res.status(400).json({ success: false, message: 'Template name is required' });
  }

  logger.info(`[emails.send] Validation passed, sending email...`);

  // Send email (errors will be caught by errorMiddleware)
  const result = await sendEmail(to, subject, template, data || {});

  logger.info(`[emails.send] ✅ Email sent successfully`);
  res.json(result);
});

// POST /emails/send-batch
router.post('/send-batch', requireAuth, requireAdmin, async (req, res) => {
  const { recipients, subject, template, data } = req.body;

  logger.info(`[emails.send-batch] Received batch request for template: ${template}, recipients count: ${recipients?.length || 0}`);

  // Validate required fields
  if (!Array.isArray(recipients) || recipients.length === 0) {
    logger.warn('[emails.send-batch] Recipients array is missing, invalid type, or empty');
    return res.status(400).json({ success: false, message: 'Recipients array must not be empty' });
  }

  if (!subject || typeof subject !== 'string') {
    logger.warn('[emails.send-batch] Subject is missing or invalid type');
    return res.status(400).json({ success: false, message: 'Subject is required' });
  }

  if (!template || typeof template !== 'string') {
    logger.warn('[emails.send-batch] Template name is missing or invalid type');
    return res.status(400).json({ success: false, message: 'Template name is required' });
  }

  logger.info(`[emails.send-batch] Validation passed, sending batch emails...`);

  // Send batch emails (errors will be caught by errorMiddleware)
  const result = await sendEmailBatch(recipients, subject, template, data || {});

  logger.info(`[emails.send-batch] ✅ Batch send completed`);
  res.json(result);
});

export default router;
