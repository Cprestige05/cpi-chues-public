
import express from 'express';
import logger from '../utils/logger.js';
import pb from '../utils/pocketbaseClient.js';
import { generateDossierNumber } from '../utils/dossierNumberGenerator.js';
import { calculateEcheancier } from '../services/echeancierService.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// All order operations require admin authentication
router.use(requireAuth, requireAdmin);

/**
 * POST /orders
 * Create order manually (fallback)
 */
router.post('/', async (req, res) => {
  const { registration_id, type_bien, prix_total, surface, programme, lot_numero } = req.body;

  logger.info(`[orders.create] Received manual order creation request`);

  // Validate required fields
  if (!registration_id || typeof registration_id !== 'string') {
    logger.warn('[orders.create] registration_id is missing or invalid');
    return res.status(400).json({ error: 'registration_id is required' });
  }

  if (!type_bien || typeof type_bien !== 'string') {
    logger.warn('[orders.create] type_bien is missing or invalid');
    return res.status(400).json({ error: 'type_bien is required' });
  }

  if (typeof prix_total !== 'number' || prix_total <= 0) {
    logger.warn('[orders.create] prix_total is missing or invalid');
    return res.status(400).json({ error: 'prix_total must be a positive number' });
  }

  // Fetch registration
  logger.info(`[orders.create] Fetching registration ${registration_id}`);
  const registration = await pb.collection('registrations').getOne(registration_id);

  if (!registration) {
    logger.warn(`[orders.create] Registration not found: ${registration_id}`);
    throw new Error(`Registration not found: ${registration_id}`);
  }

  // Validate registration status is 'Signé'
  if (registration.status !== 'Signé') {
    logger.warn(`[orders.create] Registration status is not 'Signé': ${registration.status}`);
    throw new Error(`Registration must be in 'Signé' status, current status: ${registration.status}`);
  }

  logger.info(`[orders.create] Registration validated`);

  // ── Guard: Check if order already exists for this registration (prevent duplicates) ──
  const existingOrders = await pb.collection('orders').getFullList({
    filter: `registration_id = "${registration_id}"`,
    $autoCancel: false,
  }).catch(() => []);
  if (existingOrders.length > 0) {
    logger.warn(`[orders.create] Order already exists for registration ${registration_id}: ${existingOrders[0].id}`);
    return res.status(409).json({
      error: 'Une commande existe déjà pour cette inscription.',
      order_id: existingOrders[0].id,
      numero_dossier: existingOrders[0].numero_dossier,
    });
  }

  // Generate dossier number
  const numeroDossier = await generateDossierNumber();
  logger.info(`[orders.create] Generated dossier number: ${numeroDossier}`);

  // Determine duration based on property type
  const dureeMois = type_bien.toLowerCase().includes('villa') ? 240 : 120;
  logger.info(`[orders.create] Property type: ${type_bien}, Duration: ${dureeMois} months`);

  // Create order record
  const orderData = {
    registration_id,
    client_id: registration.userId,
    numero_dossier: numeroDossier,
    type_bien,
    prix_total,
    surface: surface || 0,
    programme: programme || '',
    lot_numero: lot_numero || '',
    statut: 'Commande créée',
    date_creation: new Date().toISOString(),
  };

  logger.info(`[orders.create] Creating order with data:`, orderData);
  const order = await pb.collection('orders').create(orderData);
  logger.info(`[orders.create] Order created: ${order.id}`);

  // Calculate echeancier (installments)
  const tauxAnnuel = 0.085; // 8.5%
  logger.info(`[orders.create] Calculating echeancier for order ${order.id}`);
  const echeancierRecords = await calculateEcheancier(prix_total, dureeMois, tauxAnnuel, new Date());

  // Insert echeancier records into PocketBase
  logger.info(`[orders.create] Inserting ${echeancierRecords.length} echeancier records`);
  for (const echeance of echeancierRecords) {
    await pb.collection('echeancier').create({
      ...echeance,
      order_id: order.id,
      statut: 'À payer' // Override to match PocketBase schema allowed values ['À payer', 'Payé', 'Retard']
    });
  }
  logger.info(`[orders.create] Echeancier records inserted`);

  logger.info(`[orders.create] ✅ Order created successfully`);
  res.json({
    success: true,
    order_id: order.id,
    numero_dossier: numeroDossier,
  });
});

export default router;
