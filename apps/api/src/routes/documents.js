import express from 'express';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import logger from '../utils/logger.js';
import pb from '../utils/pocketbaseClient.js';
import { sendEmail as sendEmailSMTP } from '../utils/smtpClient.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const EMAILS_DIR = path.join(__dirname, '../emails');
const SITE_URL = 'https://cpi-chues.com';

// Document uploads require authentication
router.use(requireAuth);

/** Charge et remplace les variables dans un template HTML */
async function renderTemplate(name, vars = {}) {
  let html = await fs.readFile(path.join(EMAILS_DIR, `${name}.html`), 'utf-8');
  for (const [k, v] of Object.entries(vars)) {
    html = html.replace(new RegExp(`{{${k}}}`, 'g'), String(v ?? ''));
  }
  return html;
}

/**
 * POST /documents/upload
 * Upload a client document using admin PocketBase access (bypasses client-side API rules).
 * Body (JSON): { client_id, registration_id, type, nom, statut, fileBase64, fileName, mimeType }
 *
 * Après upload réussi :
 *  1. Notification in-app pour tous les admins/superadmins
 *  2. Email à tous les admins/superadmins avec lien direct vers le dossier
 */
router.post('/upload', async (req, res) => {
  try {
    const { client_id, registration_id, type, nom, statut, fileBase64, fileName, mimeType } = req.body;

    if (!fileBase64 || !fileName) {
      return res.status(400).json({ error: 'fileBase64 et fileName sont requis' });
    }

    // ── Autorisation : un user ne peut uploader que pour lui-même ──
    const authUser = req.authUser;
    const isAdmin  = ['admin', 'superadmin'].includes(authUser?.role);
    if (!isAdmin && client_id && client_id !== authUser?.id) {
      logger.warn(`[documents.upload] User ${authUser?.id} tried to upload for client ${client_id}`);
      return res.status(403).json({ error: 'Accès refusé — vous ne pouvez uploader que vos propres documents.' });
    }

    // ── Validation type + taille (anti XSS stocké / abus de stockage) ──
    // SVG et HTML volontairement exclus (vecteurs XSS une fois resservis).
    const ALLOWED_MIME = new Set([
      'application/pdf',
      'image/jpeg', 'image/png', 'image/webp', 'image/heic',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ]);
    if (!ALLOWED_MIME.has(mimeType)) {
      return res.status(400).json({ error: 'Type de fichier non autorisé (PDF, image JPEG/PNG/WebP/HEIC ou Word uniquement).' });
    }
    const buffer = Buffer.from(fileBase64, 'base64');
    const MAX_BYTES = 10 * 1024 * 1024; // 10 Mo
    if (buffer.length === 0 || buffer.length > MAX_BYTES) {
      return res.status(400).json({ error: 'Fichier vide ou trop volumineux (max 10 Mo).' });
    }
    const blob = new Blob([buffer], { type: mimeType });

    const formData = new FormData();
    formData.append('file', blob, fileName);
    if (nom)             formData.append('nom', nom);
    if (type)            formData.append('type', type);
    if (client_id)       formData.append('client_id', client_id);
    if (registration_id) formData.append('registration_id', registration_id);
    formData.append('statut', statut || 'en_attente');

    const record = await pb.collection('documents_client').create(formData);
    logger.info(`[documents.upload] Created document ${record.id} for registration ${registration_id}`);

    // ── Notifications asynchrones (non-bloquantes) ───────────────────────────
    notifyAdmins({ client_id, registration_id, type, nom }).catch(() => {});

    res.json({ success: true, id: record.id });
  } catch (error) {
    logger.error('[documents.upload] Error:', error);
    const detail =
      error?.response?.message ||
      error?.data?.message ||
      (typeof error?.data === 'object' ? JSON.stringify(error.data) : null) ||
      error?.message ||
      'Erreur inconnue';
    res.status(500).json({ error: detail });
  }
});

/** Envoie notifications in-app + emails à tous les admins/superadmins */
async function notifyAdmins({ client_id, registration_id, type, nom }) {
  const refId = registration_id ? registration_id.substring(0, 8).toUpperCase() : 'N/A';
  const adminLink = `${SITE_URL}/admin/dossiers/${registration_id}`;
  const dateEnvoi = new Date().toLocaleDateString('fr-FR', {
    day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });

  // Récupérer infos client
  let clientNom = 'Client', clientEmail = '';
  if (client_id) {
    try {
      const user = await pb.collection('users').getOne(client_id, { $autoCancel: false });
      clientNom   = `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.name || user.email;
      clientEmail = user.email || '';
    } catch { /* non bloquant */ }
  }

  // Récupérer tous les admins/superadmins
  const admins = await pb.collection('users').getFullList({
    filter: 'role = "superadmin" || role = "admin"',
    $autoCancel: false,
  });

  for (const admin of admins) {
    // 1. Notification in-app
    pb.collection('notifications').create({
      userId:  admin.id,
      title:   'Nouveau document reçu',
      message: `Document "${nom || type}" soumis par ${clientNom} pour le dossier #${refId}. Cliquez pour valider.`,
      type:    'info',
      isRead:  false,
      link:    adminLink,
    }, { $autoCancel: false }).catch(() => {});

    // 2. Email (si l'admin a un email)
    if (admin.email) {
      try {
        const html = await renderTemplate('document_recu', {
          docNom:      nom || type,
          docType:     type || '—',
          clientNom,
          clientEmail,
          refId,
          dateEnvoi,
          adminLink,
        });
        await sendEmailSMTP({
          to:      admin.email,
          subject: `📄 Nouveau document CBAO — Dossier #${refId} — ${clientNom}`,
          html,
        });
        logger.info(`[documents.upload] Email envoyé à admin ${admin.email} pour dossier #${refId}`);
      } catch (mailErr) {
        logger.warn(`[documents.upload] Email admin ${admin.email} échoué: ${mailErr.message}`);
      }
    }
  }
}

export default router;
