import express from 'express';
import crypto from 'crypto';
import logger from '../utils/logger.js';
import {
  syncOrderToFluentCRM,
  getContacts,
  getContact,
} from '../services/fluentcrmService.js';

const router = express.Router();

/* Valeurs placeholder qui ne doivent JAMAIS être acceptées comme clé valide */
const PLACEHOLDER_KEYS = new Set(['', 'your_api_secret_key_here', 'changeme', 'secret']);

/**
 * Middleware to verify API key.
 * - Fail-closed : refuse si la clé serveur est absente ou reste un placeholder.
 * - En-tête uniquement (jamais en query string, qui fuiterait dans les logs).
 * - Comparaison en temps constant (anti timing-attack).
 */
const verifyApiKey = (req, res, next) => {
  const expectedKey = process.env.API_SECRET_KEY;

  if (!expectedKey || PLACEHOLDER_KEYS.has(expectedKey)) {
    logger.error('[verifyApiKey] API_SECRET_KEY absente ou placeholder — accès refusé (fail-closed)');
    return res.status(503).json({ error: 'Service indisponible : clé API non configurée côté serveur.' });
  }

  const apiKey = req.headers['x-api-key'];
  if (!apiKey) {
    logger.warn('[verifyApiKey] Missing API key');
    return res.status(401).json({ error: 'Unauthorized: Invalid API key' });
  }

  const a = Buffer.from(String(apiKey));
  const b = Buffer.from(String(expectedKey));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    logger.warn('[verifyApiKey] Invalid API key');
    return res.status(401).json({ error: 'Unauthorized: Invalid API key' });
  }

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
