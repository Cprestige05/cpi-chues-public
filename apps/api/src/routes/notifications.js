import express from 'express';
import logger from '../utils/logger.js';
import { validateEmail } from '../utils/emailValidator.js';
import { sendNotificationEmail, sendOrderStatusChangeNotification, sendDocumentReadyNotification } from '../services/notificationService.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

/**
 * POST /send-email
 * Send email notification
 * Body: { to, subject, html }
 */
router.post('/send-email', requireAuth, requireAdmin, async (req, res) => {
  const { to, subject, html } = req.body;

  logger.info('[notifications.send-email] Received request');

  // Validate required fields
  if (!to || typeof to !== 'string') {
    logger.warn('[notifications.send-email] Recipient email is missing or invalid type');
    return res.status(400).json({ success: false, message: 'Recipient email (to) is required' });
  }

  if (!subject || typeof subject !== 'string') {
    logger.warn('[notifications.send-email] Subject is missing or invalid type');
    return res.status(400).json({ success: false, message: 'Subject is required' });
  }

  if (!html || typeof html !== 'string') {
    logger.warn('[notifications.send-email] HTML content is missing or invalid type');
    return res.status(400).json({ success: false, message: 'HTML content is required' });
  }

  // Validate email format
  if (!validateEmail(to)) {
    logger.warn(`[notifications.send-email] Invalid email format: ${to}`);
    return res.status(400).json({ success: false, message: 'Invalid email format' });
  }

  logger.info(`[notifications.send-email] Sending email to ${to}`);

  // Errors will be caught by errorMiddleware
  const result = await sendNotificationEmail(to, subject, html);

  logger.info(`[notifications.send-email] ✅ Email sent successfully`);
  res.json(result);
});

/**
 * POST /order-status-change
 * Trigger order status change notification
 * Body: { orderId, newStatus }
 */
router.post('/order-status-change', requireAuth, requireAdmin, async (req, res) => {
  const { orderId, newStatus } = req.body;

  logger.info('[notifications.order-status-change] Received request');

  // Validate required fields
  if (!orderId || typeof orderId !== 'string') {
    logger.warn('[notifications.order-status-change] Order ID is missing or invalid type');
    return res.status(400).json({ success: false, message: 'Order ID is required' });
  }

  if (!newStatus || typeof newStatus !== 'string') {
    logger.warn('[notifications.order-status-change] New status is missing or invalid type');
    return res.status(400).json({ success: false, message: 'New status is required' });
  }

  logger.info(`[notifications.order-status-change] Processing status change for order ${orderId} to ${newStatus}`);

  // Errors will be caught by errorMiddleware
  const result = await sendOrderStatusChangeNotification(orderId, newStatus);

  logger.info(`[notifications.order-status-change] ✅ Notification sent successfully`);
  res.json(result);
});

/**
 * POST /document-ready
 * Trigger document ready notification
 * Body: { clientId, documentId }
 */
router.post('/document-ready', requireAuth, requireAdmin, async (req, res) => {
  const { clientId, documentId } = req.body;

  logger.info('[notifications.document-ready] Received request');

  // Validate required fields
  if (!clientId || typeof clientId !== 'string') {
    logger.warn('[notifications.document-ready] Client ID is missing or invalid type');
    return res.status(400).json({ success: false, message: 'Client ID is required' });
  }

  if (!documentId || typeof documentId !== 'string') {
    logger.warn('[notifications.document-ready] Document ID is missing or invalid type');
    return res.status(400).json({ success: false, message: 'Document ID is required' });
  }

  logger.info(`[notifications.document-ready] Processing document ready notification for client ${clientId}, document ${documentId}`);

  // Errors will be caught by errorMiddleware
  const result = await sendDocumentReadyNotification(clientId, documentId);

  logger.info(`[notifications.document-ready] ✅ Notification sent successfully`);
  res.json(result);
});

export default router;
