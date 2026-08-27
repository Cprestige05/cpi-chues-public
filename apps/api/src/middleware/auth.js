import Pocketbase from 'pocketbase';
import logger from '../utils/logger.js';

const POCKETBASE_HOST = process.env.POCKETBASE_URL || 'http://localhost:8090';

/**
 * Validates the PocketBase JWT token from the Authorization header.
 * Accepts both raw token and "Bearer <token>" format.
 *
 * SÉCURITÉ : la signature du token est TOUJOURS vérifiée côté serveur via
 * authRefresh (appel à PocketBase). Le payload JWT n'est JAMAIS décodé
 * localement pour en déduire l'identité ou le rôle — un attaquant pourrait
 * forger un payload `role=superadmin` avec une signature invalide.
 * L'identité et le rôle proviennent uniquement du record renvoyé par PocketBase.
 *
 * Attaches req.authUser = { id, email, role, ... } on success.
 * Returns 401 if missing/invalid/expired/signature-invalide.
 */
export const requireAuth = async (req, res, next) => {
  const authHeader = req.headers['authorization'];

  if (!authHeader) {
    logger.warn(`[auth] Missing token — ${req.method} ${req.path}`);
    return res.status(401).json({ error: 'Non autorisé — token manquant.' });
  }

  // Accept both "Bearer <token>" (HTTP standard) and raw token
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : authHeader;

  const tempPb = new Pocketbase(POCKETBASE_HOST);
  tempPb.autoCancellation(false);
  tempPb.authStore.save(token, null);

  // Pré-contrôle bon marché : structure + expiration (locale, NON suffisant seul).
  // La vérification de SIGNATURE est faite ci-dessous par authRefresh.
  if (!tempPb.authStore.isValid) {
    logger.warn(`[auth] Invalid/expired token — ${req.method} ${req.path}`);
    return res.status(401).json({ error: 'Token invalide ou expiré.' });
  }

  // 1) Validation serveur contre la collection users (signature vérifiée par PocketBase)
  try {
    const { record } = await tempPb.collection('users').authRefresh({ $autoCancel: false });
    req.authUser = { ...record, id: record.id, email: record.email, role: record.role || 'user' };
    logger.info(`[auth] Authenticated (users): ${record.email} (${req.authUser.role}) — ${req.method} ${req.path}`);
    return next();
  } catch (_) {
    // Le token appartient peut-être à la collection _superusers
  }

  // 2) Validation serveur contre la collection _superusers
  try {
    const { record } = await tempPb.collection('_superusers').authRefresh({ $autoCancel: false });
    req.authUser = { ...record, id: record.id, email: record.email, role: 'superadmin' };
    logger.info(`[auth] Authenticated (_superusers): ${record.email} (superadmin) — ${req.method} ${req.path}`);
    return next();
  } catch (err) {
    // authRefresh a échoué sur les deux collections → signature invalide, token révoqué,
    // ou utilisateur inexistant. On refuse.
    logger.warn(`[auth] Token signature validation failed — ${req.method} ${req.path}: ${err.message}`);
    return res.status(401).json({ error: 'Token invalide.' });
  }
};

/**
 * Must be used AFTER requireAuth.
 * Allows only admin and superadmin roles.
 */
export const requireAdmin = (req, res, next) => {
  if (!req.authUser) return res.status(401).json({ error: 'Non authentifié.' });
  if (req.authUser.role !== 'admin' && req.authUser.role !== 'superadmin') {
    logger.warn(`[auth] Access denied for role "${req.authUser.role}" — ${req.method} ${req.path}`);
    return res.status(403).json({ error: 'Accès refusé — droits administrateur requis.' });
  }
  next();
};

/**
 * Must be used AFTER requireAuth.
 * Allows only superadmin role.
 */
export const requireSuperAdmin = (req, res, next) => {
  if (!req.authUser) return res.status(401).json({ error: 'Non authentifié.' });
  if (req.authUser.role !== 'superadmin') {
    logger.warn(`[auth] SuperAdmin access denied for role "${req.authUser.role}" — ${req.method} ${req.path}`);
    return res.status(403).json({ error: 'Accès refusé — droits Super Admin requis.' });
  }
  next();
};
