import express from 'express';
import crypto from 'crypto';
import logger from '../utils/logger.js';
import pb from '../utils/pocketbaseClient.js';
import { generateDossierNumber } from '../utils/dossierNumberGenerator.js';
import { calculateEcheancier } from '../services/echeancierService.js';
import { validateTransition, createRegistrationLog, sendStatusNotificationEmail } from '../services/transitionService.js';
import { sendEmail, sendStatusEmail } from '../services/emailService.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

/**
 * POST /registrations/{id}/transition
 * Transition registration to new status with validation rules
 */
router.post('/:id/transition', requireAuth, requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { newStatus, convention_signee_url, accord_cbao_numero, date_signature, lot_numero, notes } = req.body;

  logger.info(`[registrations.transition] Received transition request for registration ${id} to status ${newStatus}`);

  // Validate required fields
  if (!newStatus || typeof newStatus !== 'string') {
    logger.warn('[registrations.transition] newStatus is missing or invalid');
    return res.status(400).json({ error: 'newStatus is required' });
  }

  // Fetch registration
  logger.info(`[registrations.transition] Fetching registration ${id}`);
  const registration = await pb.collection('registrations').getOne(id);

  if (!registration) {
    logger.warn(`[registrations.transition] Registration not found: ${id}`);
    throw new Error(`Registration not found: ${id}`);
  }

  const currentStatus = registration.status;
  logger.info(`[registrations.transition] Current status: ${currentStatus}, New status: ${newStatus}`);

  // Get user info for role checking
  const userId = registration.userId;
  const user = await pb.collection('users').getOne(userId);

  // Validate transition
  logger.info(`[registrations.transition] Validating transition...`);
  const validationResult = await validateTransition(currentStatus, newStatus, user, registration);

  if (!validationResult.valid) {
    logger.warn(`[registrations.transition] Transition validation failed: ${validationResult.error}`);
    throw new Error(validationResult.error);
  }

  // Create registration_logs entry
  logger.info(`[registrations.transition] Creating registration_logs entry`);
  await createRegistrationLog(id, userId, currentStatus, newStatus, notes || '');

  // Update registration status
  logger.info(`[registrations.transition] Updating registration status`);
  const updateData = {
    status: newStatus,
  };

  if (convention_signee_url) {
    updateData.convention_signee_url = convention_signee_url;
  }
  if (accord_cbao_numero) {
    updateData.accord_cbao_numero = accord_cbao_numero;
  }
  if (date_signature) {
    updateData.date_signature = date_signature;
  }

  const updatedRegistration = await pb.collection('registrations').update(id, updateData);
  logger.info(`[registrations.transition] Registration updated`);

  // Send status change notification email (non-blocking)
  logger.info(`[registrations.transition] Sending status notification email (non-blocking)`);
  sendStatusNotificationEmail(id, updatedRegistration, newStatus).catch(error => {
    logger.warn(`[registrations.transition] Background email task failed: ${error.message}`);
  });

  // If transitioning to 'Signé', create order and send welcome email
  let orderId = null;
  let numeroDossier = null;

  if (newStatus === 'Signé') {
    logger.info(`[registrations.transition] Creating order for registration ${id}`);

    // Validate convention_signee_url is provided
    if (!convention_signee_url || typeof convention_signee_url !== 'string') {
      logger.warn(`[registrations.transition] convention_signee_url is required for Signé status`);
      throw new Error('convention_signee_url is required for Signé status');
    }

    // Generate dossier number
    numeroDossier = await generateDossierNumber();
    logger.info(`[registrations.transition] Generated dossier number: ${numeroDossier}`);

    // Determine duration based on property type
    const propertyType = registration.type_bien || 'parcelle';
    const dureeMois = propertyType.toLowerCase().includes('villa') ? 240 : 120;
    logger.info(`[registrations.transition] Property type: ${propertyType}, Duration: ${dureeMois} months`);

    // Create order record
    const orderData = {
      registration_id: id,
      client_id: userId,
      numero_dossier: numeroDossier,
      type_bien: registration.type_bien || '',
      prix_total: registration.prix_total || 0,
      surface: registration.surface || 0,
      programme: registration.programme || '',
      lot_numero: lot_numero || registration.numero_lot || '',
      statut: 'Commande créée',
      date_creation: new Date().toISOString(),
    };

    logger.info(`[registrations.transition] Creating order with data:`, orderData);
    const order = await pb.collection('orders').create(orderData);
    orderId = order.id;
    logger.info(`[registrations.transition] Order created: ${orderId}`);

    // Calculate echeancier (installments)
    const tauxAnnuel = 0.085; // 8.5%
    logger.info(`[registrations.transition] Calculating echeancier for order ${orderId}`);
    const echeancierRecords = await calculateEcheancier(
      registration.prix_total || 0,
      dureeMois,
      tauxAnnuel,
      new Date()
    );

    // Insert echeancier records into PocketBase
    logger.info(`[registrations.transition] Inserting ${echeancierRecords.length} echeancier records`);
    for (const echeance of echeancierRecords) {
      await pb.collection('echeancier').create({
        ...echeance,
        order_id: orderId,
        statut: 'À payer' // Override to match PocketBase schema allowed values ['À payer', 'Payé', 'Retard']
      });
    }
    logger.info(`[registrations.transition] Echeancier records inserted`);

    // Send welcome email
    logger.info(`[registrations.transition] Sending welcome email to ${user.email}`);
    try {
      const mensualiteTotale = echeancierRecords[0]?.montant_echeance || 0;
      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';

      await sendEmail(
        user.email,
        `Bienvenue ! Votre commande CPI ${numeroDossier} est créée`,
        'order-welcome',
        {
          firstName: user.firstName || 'Client',
          numero_dossier: numeroDossier,
          type_bien: registration.type_bien || 'N/A',
          surface: registration.surface || 'N/A',
          programme: registration.programme || 'N/A',
          prix_total: (registration.prix_total || 0).toLocaleString('fr-FR'),
          mensualite_totale: mensualiteTotale.toLocaleString('fr-FR'),
          order_id: orderId,
          dashboard_url: frontendUrl,
        }
      );
      logger.info(`[registrations.transition] Welcome email sent`);
    } catch (emailError) {
      logger.error(`[registrations.transition] Failed to send welcome email: ${emailError.message}`);
      // Don't throw, continue with response
    }
  }

  logger.info(`[registrations.transition] ✅ Transition completed successfully`);
  res.json({
    success: true,
    registration_id: id,
    new_status: newStatus,
    order_id: orderId,
    numero_dossier: numeroDossier,
  });
});

/**
 * GET /registrations/{id}/logs
 * Fetch all registration logs for a registration
 */
router.get('/:id/logs', requireAuth, requireAdmin, async (req, res) => {
  const { id } = req.params;

  logger.info(`[registrations.logs] Fetching logs for registration ${id}`);

  // Fetch all logs for this registration
  const logs = await pb.collection('registration_logs').getFullList({
    filter: `registration_id = "${id}"`,
    sort: '-created',
  });

  logger.info(`[registrations.logs] Fetched ${logs.length} logs`);

  // Populate user details for each log
  const logsWithUserDetails = await Promise.all(
    logs.map(async (log) => {
      try {
        const logUser = await pb.collection('users').getOne(log.user_id);
        return {
          ...log,
          user: {
            id: logUser.id,
            firstName: logUser.firstName,
            lastName: logUser.lastName,
            email: logUser.email,
            role: logUser.role,
          },
        };
      } catch (error) {
        logger.warn(`[registrations.logs] Failed to fetch user ${log.user_id}: ${error.message}`);
        return {
          ...log,
          user: null,
        };
      }
    })
  );

  logger.info(`[registrations.logs] ✅ Logs fetched with user details`);
  res.json(logsWithUserDetails);
});

/**
 * POST /registrations/:id/activate-account
 * Activate client account after admin validation:
 *  1. Generate new temporary password
 *  2. Update user password in PocketBase (admin auth)
 *  3. Send compte_valide email with credentials
 */
router.post('/:id/activate-account', requireAuth, requireAdmin, async (req, res) => {
  const { id } = req.params;
  logger.info(`[registrations.activate-account] Starting account activation for registration ${id}`);

  // Fetch registration
  const registration = await pb.collection('registrations').getOne(id);

  // Resolve the real user: try userId first, then fall back to lookup by email
  let realUser = null;
  if (registration.userId) {
    try {
      realUser = await pb.collection('users').getOne(registration.userId);
    } catch (e) {
      logger.warn(`[registrations.activate-account] userId ${registration.userId} not found (phantom), falling back to email lookup`);
    }
  }
  if (!realUser && registration.email) {
    try {
      realUser = await pb.collection('users').getFirstListItem(`email="${registration.email}"`);
      logger.info(`[registrations.activate-account] Found user by email: ${realUser.id}`);
      // Repair the broken userId on the registration
      await pb.collection('registrations').update(id, { userId: realUser.id });
    } catch (e) {
      logger.warn(`[registrations.activate-account] No user found by email either: ${e.message}`);
    }
  }
  if (!realUser) {
    logger.warn(`[registrations.activate-account] No user found for registration ${id}`);
    return res.status(400).json({ success: false, message: 'Aucun compte utilisateur trouvé pour cette inscription.' });
  }

  // Generate new temporary password — CSPRNG (crypto), non prédictible
  const suffix = crypto.randomBytes(6).toString('hex').toUpperCase(); // 12 hex, ~48 bits
  const newTempPassword = `CPI-${suffix}`;

  // Reset user password AND activate account (verified: true)
  await pb.collection('users').update(realUser.id, {
    password: newTempPassword,
    passwordConfirm: newTempPassword,
    verified: true,
  });
  logger.info(`[registrations.activate-account] Password reset + verified=true for user ${realUser.id}`);

  const frontendUrl = process.env.FRONTEND_URL || 'https://cpi-chues.com';

  // Send validation email with credentials
  await sendEmail(
    registration.email,
    'Votre compte CPI Immobilier est activé — Vos identifiants de connexion',
    'compte_valide',
    {
      firstName:    registration.firstName || 'Cher client',
      email:        registration.email,
      tempPassword: newTempPassword,
      loginLink:    `${frontendUrl}/connexion`,
    }
  );

  logger.info(`[registrations.activate-account] ✅ Account activated and email sent to ${registration.email}`);
  res.json({ success: true });
});

/**
 * POST /registrations/:id/send-status-email
 * Envoie l'email de notification de statut au client.
 * Appelé par le frontend après chaque changement de statut direct (PocketBase).
 */
router.post('/:id/send-status-email', requireAuth, requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { newStatus } = req.body;

  if (!newStatus || typeof newStatus !== 'string') {
    return res.status(400).json({ success: false, message: 'newStatus requis' });
  }

  logger.info(`[registrations.send-status-email] id=${id} status="${newStatus}"`);

  const registration = await pb.collection('registrations').getOne(id);

  // Récupérer les infos du client (compte utilisateur ou données de l'inscription)
  let client;
  if (registration.userId) {
    client = await pb.collection('users').getOne(registration.userId);
  } else {
    client = { email: registration.email, firstName: registration.firstName || 'Client' };
  }

  if (!client.email) {
    logger.warn(`[registrations.send-status-email] Pas d'email pour la registration ${id}`);
    return res.status(400).json({ success: false, message: 'Email client introuvable' });
  }

  const result = await sendStatusEmail(client, registration, newStatus);
  logger.info(`[registrations.send-status-email] ✅ Email envoyé à ${client.email}`);
  res.json(result);
});

export default router;