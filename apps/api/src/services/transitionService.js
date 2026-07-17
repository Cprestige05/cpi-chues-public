import 'dotenv/config';
import logger from '../utils/logger.js';
import pb from '../utils/pocketbaseClient.js';
import { sendStatusEmail } from './emailService.js';
import axios from 'axios';

/**
 * Official CPI IMMOBILIER / CHUES statuses and their allowed transitions
 * Pipeline complet — source de vérité unique pour tous les modules
 */
const validTransitions = {
  // ─── Nouveaux statuts officiels ───────────────────────────────────────────
  'Prospect':                        ['Réservation initiée', 'Rejeté'],
  'Réservation initiée':             ['Documents manquants', 'Dossier complet', 'Rejeté'],
  'Documents manquants':             ['Dossier complet', 'Rejeté'],
  'Dossier complet':                 ['Dossier vérifié par CPI', 'Documents manquants', 'Rejeté'],
  'Dossier vérifié par CPI':        ['Dossier déposé à la CBAO', 'Documents manquants'],
  'Dossier déposé à la CBAO':       ['En analyse bancaire'],
  'En analyse bancaire':             ['Financement validé', 'Rejeté'],
  'Financement validé':              ['Premier décaissement reçu'],
  'Premier décaissement reçu':       ['Deuxième décaissement reçu', 'Terrain attribué'],
  'Deuxième décaissement reçu':      ['Troisième décaissement reçu'],
  'Troisième décaissement reçu':     ['Paiement complet reçu'],
  'Paiement complet reçu':           ['Terrain attribué', 'Chantier démarré'],
  'Terrain attribué':                ['Chantier démarré'],
  'Chantier démarré':                ['Gros œuvre terminé'],
  'Gros œuvre terminé':              ['Second œuvre terminé'],
  'Second œuvre terminé':            ['Livraison programmée'],
  'Livraison programmée':            ['Livré'],
  'Livré':                           [],
  // ─── Statuts héritage (rétrocompatibilité) ────────────────────────────────
  'Nouveau':                         ['Réservation initiée', 'En traitement', 'Rejeté'],
  'En traitement':                   ['Dossier complet', 'Pré-approuvé', 'Rejeté'],
  'Pré-approuvé':                    ['Dossier déposé à la CBAO', 'Accord CBAO', 'Rejeté'],
  'Accord CBAO':                     ['Financement validé', 'Virement reçu — en vérification'],
  'Virement reçu — en vérification': ['Contrat signé — documents déposés', 'Financement validé'],
  'Contrat signé — documents déposés': ['Signé', 'Premier décaissement reçu'],
  'Signé':                           ['Commande créée', 'Terrain attribué'],
  'Commande créée':                  ['Chantier démarré', 'Construction en cours', 'Terrain attribué'],
  'Construction en cours':           ['Gros œuvre terminé'],
  // Rejeté peut être réouvert
  'Rejeté':                          ['Prospect', 'Nouveau'],
  // Anciens statuts legacy
  'Validé CPI':                      ['Transmis à la CBAO', 'Dossier déposé à la CBAO'],
  'Transmis à la CBAO':              ['Approuvé CBAO', 'En analyse bancaire'],
  'Approuvé CBAO':                   ['Contrat signé — documents déposés', 'Accord CBAO'],
};

/**
 * Role-based permissions for status transitions
 * Defines which roles can transition to which statuses
 */
const rolePermissions = {
  'superadmin': {
    // Superadmin can transition to any status
    'Nouveau': true,
    'En traitement': true,
    'Validé CPI': true,
    'Transmis à la CBAO': true,
    'Approuvé CBAO': true,
    'Contrat signé — documents déposés': true,
    'Commande créée': true,
  },
  'admin': {
    // Admin can transition to most statuses except Commande créée
    'Nouveau': false,
    'En traitement': true,
    'Validé CPI': true,
    'Transmis à la CBAO': true,
    'Approuvé CBAO': true,
    'Contrat signé — documents déposés': true,
    'Commande créée': true,
  },
  'commercial': {
    // Commercial can only transition to En traitement
    'Nouveau': false,
    'En traitement': true,
    'Validé CPI': false,
    'Transmis à la CBAO': false,
    'Approuvé CBAO': false,
    'Contrat signé — documents déposés': false,
    'Commande créée': false,
  },
};

/**
 * Check if a user role can transition to a specific status
 * @param {string} userRole - User role (admin, commercial, superadmin)
 * @param {string} newStatus - Target status
 * @returns {boolean} - True if role has permission
 */
const canTransitionTo = (userRole, newStatus) => {
  logger.info(`[canTransitionTo] Checking if role '${userRole}' can transition to '${newStatus}'`);

  const permissions = rolePermissions[userRole];
  if (!permissions) {
    logger.warn(`[canTransitionTo] Unknown role: ${userRole}`);
    return false;
  }

  const hasPermission = permissions[newStatus] === true;
  logger.info(`[canTransitionTo] Role '${userRole}' permission for '${newStatus}': ${hasPermission}`);
  return hasPermission;
};

/**
 * Validate transition requirements based on current and new status
 * Checks document uploads, IPN verification, and other prerequisites
 * @param {string} currentStatus - Current registration status
 * @param {string} newStatus - Desired new status
 * @param {object} record - Registration record from PocketBase
 * @returns {Promise<object>} - { valid: boolean, error?: string }
 */
const validateTransitionRequirements = async (currentStatus, newStatus, record) => {
  logger.info(`[validateTransitionRequirements] Validating requirements for transition: ${currentStatus} -> ${newStatus}`);

  try {
    // Requirement 1: documents_uploaded === true before transitioning to 'Validé CPI'
    if (newStatus === 'Validé CPI') {
      logger.info(`[validateTransitionRequirements] Checking documents_uploaded for 'Validé CPI' transition`);
      if (!record.documents_uploaded) {
        logger.warn(`[validateTransitionRequirements] Documents not uploaded for registration ${record.id}`);
        return {
          valid: false,
          error: 'Les documents doivent être téléchargés avant de valider le dossier CPI',
        };
      }
      logger.info(`[validateTransitionRequirements] ✅ Documents uploaded requirement satisfied`);
    }

    // Requirement 2: ipn_verified === true before transitioning to 'Transmis à la CBAO'
    if (newStatus === 'Transmis à la CBAO') {
      logger.info(`[validateTransitionRequirements] Checking ipn_verified for 'Transmis à la CBAO' transition`);
      if (!record.ipn_verified) {
        logger.warn(`[validateTransitionRequirements] IPN not verified for registration ${record.id}`);
        return {
          valid: false,
          error: 'La vérification IPN doit être complétée avant de transmettre à la CBAO',
        };
      }
      logger.info(`[validateTransitionRequirements] ✅ IPN verified requirement satisfied`);
    }

    // Requirement 3: justificatif_virement_uploaded === true before transitioning to 'Contrat signé — documents déposés'
    if (newStatus === 'Contrat signé — documents déposés') {
      logger.info(`[validateTransitionRequirements] Checking justificatif_virement_uploaded for 'Contrat signé — documents déposés' transition`);
      if (!record.justificatif_virement_uploaded) {
        logger.warn(`[validateTransitionRequirements] Justificatif virement not uploaded for registration ${record.id}`);
        return {
          valid: false,
          error: 'Le justificatif de virement doit être téléchargé avant de finaliser le contrat',
        };
      }
      logger.info(`[validateTransitionRequirements] ✅ Justificatif virement requirement satisfied`);
    }

    logger.info(`[validateTransitionRequirements] ✅ All transition requirements satisfied`);
    return { valid: true };
  } catch (error) {
    logger.error(`[validateTransitionRequirements] Error validating requirements: ${error.message}`);
    throw new Error(`Erreur lors de la validation des prérequis: ${error.message}`);
  }
};

/**
 * Validate registration status transition
 * @param {string} currentStatus - Current registration status
 * @param {string} newStatus - Desired new status
 * @param {object} user - User object with role property
 * @param {object} registration - Registration object from PocketBase
 * @returns {Promise<object>} - { valid: boolean, error?: string }
 */
const validateTransition = async (currentStatus, newStatus, user, registration) => {
  logger.info(`[validateTransition] Validating transition: ${currentStatus} -> ${newStatus}`);

  try {
    const userRole = user.role || 'client';
    const isSuperAdmin = userRole === 'superadmin';

    logger.info(`[validateTransition] User role: ${userRole}`);

    // Check if transition is valid (unless superadmin)
    if (!isSuperAdmin) {
      const allowedTransitions = validTransitions[currentStatus];
      if (!allowedTransitions || !allowedTransitions.includes(newStatus)) {
        logger.warn(`[validateTransition] Invalid transition: ${currentStatus} -> ${newStatus}`);
        return {
          valid: false,
          error: `Transition invalide de '${currentStatus}' vers '${newStatus}'`,
        };
      }
      logger.info(`[validateTransition] ✅ Transition is in valid transitions list`);
    }

    // Check role permissions (unless superadmin)
    if (!isSuperAdmin) {
      const hasPermission = canTransitionTo(userRole, newStatus);
      if (!hasPermission) {
        logger.warn(`[validateTransition] Role '${userRole}' does not have permission to transition to '${newStatus}'`);
        return {
          valid: false,
          error: `Votre rôle n'a pas la permission de transitionner vers '${newStatus}'`,
        };
      }
      logger.info(`[validateTransition] ✅ Role has permission for this transition`);
    }

    // Validate transition-specific requirements
    logger.info(`[validateTransition] Validating transition requirements`);
    const requirementsResult = await validateTransitionRequirements(currentStatus, newStatus, registration);
    if (!requirementsResult.valid) {
      logger.warn(`[validateTransition] Transition requirements not met: ${requirementsResult.error}`);
      return requirementsResult;
    }
    logger.info(`[validateTransition] ✅ All transition requirements satisfied`);

    logger.info(`[validateTransition] ✅ Transition is valid`);
    return { valid: true };
  } catch (error) {
    logger.error(`[validateTransition] Error validating transition: ${error.message}`);
    throw new Error(`Erreur lors de la validation de la transition: ${error.message}`);
  }
};

/**
 * Create registration log entry
 * @param {string} registrationId - Registration ID
 * @param {string} userId - User ID who made the transition
 * @param {string} oldStatus - Previous status
 * @param {string} newStatus - New status
 * @param {string} notes - Optional notes
 * @returns {Promise<object>} - Created log entry
 */
const createRegistrationLog = async (registrationId, userId, oldStatus, newStatus, notes = '') => {
  logger.info(`[createRegistrationLog] Creating log for registration ${registrationId}`);

  try {
    const logEntry = await pb.collection('registration_logs').create({
      registration_id: registrationId,
      user_id: userId,
      ancien_status: oldStatus,
      nouveau_status: newStatus,
      notes,
      date_transition: new Date().toISOString(),
    });

    logger.info(`[createRegistrationLog] ✅ Log entry created: ${logEntry.id}`);
    return logEntry;
  } catch (error) {
    logger.error(`[createRegistrationLog] Error creating log: ${error.message}`);
    throw new Error(`Erreur lors de la création du journal de transition: ${error.message}`);
  }
};

/**
 * Send status change notification email (non-blocking)
 * @param {string} registrationId - Registration ID
 * @param {object} updatedRegistration - Updated registration object
 * @param {string} newStatus - New status
 * @returns {Promise<void>} - Resolves immediately, email sent in background
 */
const sendStatusNotificationEmail = async (registrationId, updatedRegistration, newStatus) => {
  try {
    logger.info(`[sendStatusNotificationEmail] Fetching client for registration ${registrationId}`);
    const client = await pb.collection('users').getOne(updatedRegistration.userId, { $autoCancel: false });

    logger.info(`[sendStatusNotificationEmail] Sending status email to ${client.email}`);
    await sendStatusEmail(client, updatedRegistration, newStatus);

    logger.info(`[sendStatusNotificationEmail] ✅ Status notification email sent successfully`);
  } catch (error) {
    logger.warn(`[sendStatusNotificationEmail] ⚠️ Failed to send status notification email: ${error.message}`);
    // Do not throw - this is non-blocking
  }
};

/**
 * Send push notification for status change (non-blocking)
 * @param {string} userId - User ID
 * @param {string} newStatus - New status
 * @returns {Promise<void>} - Resolves immediately, push sent in background
 */
const sendStatusChangePushNotification = async (userId, newStatus) => {
  try {
    logger.info(`[sendStatusChangePushNotification] Sending push notification for status change to user ${userId}`);

    const apiBaseUrl = `http://localhost:${process.env.PORT || 3001}`;
    const pushUrl = `${apiBaseUrl}/push/send`;

    await axios.post(pushUrl, {
      userId,
      title: 'CPI Immobilier — Dossier mis à jour',
      body: `Votre dossier est maintenant : ${newStatus}`,
      url: '/dashboard',
    });

    logger.info(`[sendStatusChangePushNotification] ✅ Push notification sent successfully`);
  } catch (error) {
    logger.warn(`[sendStatusChangePushNotification] ⚠️ Failed to send push notification: ${error.message}`);
    // Do not throw - this is non-blocking
  }
};

export {
  validateTransition,
  createRegistrationLog,
  sendStatusNotificationEmail,
  sendStatusChangePushNotification,
  validTransitions,
  rolePermissions,
  canTransitionTo,
  validateTransitionRequirements,
};
