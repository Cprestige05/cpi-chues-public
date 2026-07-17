import express from 'express';
import logger from '../utils/logger.js';
import {
  syncOrderToFluentCRM,
  getContacts,
  getContact,
} from '../services/fluentcrmService.js';

const router = express.Router();

/**
 * Middleware to verify API key
 */
const verifyApiKey = (req, res, next) => {
  const apiKey = req.headers['x-api-key'] || req.query.api_key;
  const expectedKey = process.env.API_SECRET_KEY;

  logger.info('[verifyApiKey] Verifying API key');

  if (!apiKey || apiKey !== expectedKey) {
    logger.warn('[verifyApiKey] Invalid or missing API key');
    return res.status(401).json({ error: 'Unauthorized: Invalid API key' });
  }

  logger.info('[verifyApiKey] ✅ API key verified');
  next();
};

// Apply API key verification to all routes
router.use(verifyApiKey);

/**
 * POST /fluentcrm/sync-order
 * Sync order to FluentCRM
 * Receives order and userData from PocketBase hook
 */
router.post('/sync-order', async (req, res) => {
  const { order, userData } = req.body;

  logger.info('[sync-order] Received sync order request');

  // Validate required fields
  if (!order || typeof order !== 'object') {
    logger.warn('[sync-order] Order data is missing or invalid');
    return res.status(400).json({ error: 'Order data is required' });
  }

  if (!userData || typeof userData !== 'object') {
    logger.warn('[sync-order] User data is missing or invalid');
    return res.status(400).json({ error: 'User data is required' });
  }

  logger.info(`[sync-order] Syncing order ${order.id} for user ${userData.email}`);

  // Errors will be caught by errorMiddleware
  const result = await syncOrderToFluentCRM(order, userData);

  logger.info('[sync-order] ✅ Order synced successfully');
  res.json(result);
});

/**
 * GET /fluentcrm/contacts
 * Fetch all contacts from FluentCRM
 */
router.get('/contacts', async (req, res) => {
  logger.info('[contacts] Fetching all contacts from FluentCRM');

  const options = {
    page: req.query.page || 1,
    per_page: req.query.per_page || 50,
  };

  // Errors will be caught by errorMiddleware
  const contacts = await getContacts(options);

  logger.info(`[contacts] ✅ Fetched ${contacts.length} contacts`);
  res.json(contacts);
});

/**
 * GET /fluentcrm/contacts/:id
 * Fetch single contact from FluentCRM
 */
router.get('/contacts/:id', async (req, res) => {
  const { id } = req.params;

  logger.info(`[contacts/:id] Fetching contact ${id} from FluentCRM`);

  if (!id || isNaN(id)) {
    logger.warn(`[contacts/:id] Invalid contact ID: ${id}`);
    return res.status(400).json({ error: 'Valid contact ID is required' });
  }

  // Errors will be caught by errorMiddleware
  const contact = await getContact(parseInt(id, 10));

  logger.info(`[contacts/:id] ✅ Fetched contact ${id}`);
  res.json(contact);
});

export default router;
