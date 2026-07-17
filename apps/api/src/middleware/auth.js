import Pocketbase from 'pocketbase';
import logger from '../utils/logger.js';

const POCKETBASE_HOST = process.env.POCKETBASE_URL || 'http://localhost:8090';

/**
 * Validates the PocketBase JWT token from the Authorization header.
 * Accepts both raw token and "Bearer <token>" format.
 * Decodes the JWT payload locally (no network round-trip to PocketBase).
 * Falls back to authRefresh only if local decode fails.
 *
 * Attaches req.authUser = { id, email, role, ... } on success.
 * Returns 401 if missing/invalid/expired.
 */
export const requireAuth = async (req, res, next) => {
  const authHeader = req.headers['authorization'];

  if (!authHeader) {
    logger.warn(`[auth] Missing token — ${req.method} ${req.path}`);
    return res.status(401).json({ error: 'Non autorisé — token manquant.' });
  }

  // Accept both "Bearer <token>" (HTTP standard) and raw token
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : authHeader;

  // Quick JWT structure + expiry check via PocketBase SDK (no network)
  const tempPb = new Pocketbase(POCKETBASE_HOST);
  tempPb.autoCancellation(false);
  tempPb.authStore.save(token, null);

  if (!tempPb.authStore.isValid) {
    logger.warn(`[auth] Invalid/expired token — ${req.method} ${req.path}`);
    return res.status(401).json({ error: 'Token invalide ou expiré.' });
  }

  // Decode JWT payload locally — avoids a PocketBase network round-trip
  // PocketBase JWTs are standard HS256 JWTs; payload is base64url-encoded
  try {
    const [, payloadB64] = token.split('.');
    const payload = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8')
    );

    // Detect PocketBase superuser tokens (collectionName === '_superusers' or old admin type)
    const collectionName = payload.collectionName || '';
    const isSuperuserToken = collectionName === '_superusers' || payload.type === 'admin';

    let role = payload.role || '';
    if (!role) {
      role = isSuperuserToken ? 'superadmin' : (collectionName || 'user');
    }

    req.authUser = {
      id:    payload.id   || payload.sub || '',
      email: payload.email || '',
      role,
      ...payload,
    };

    // Fallback: if role is still 'user' and we have an ID, look up real role in DB.
    // This covers tokens that lack collectionName (e.g. old PocketBase superuser tokens).
    if (role === 'user' && req.authUser.id) {
      try {
        // Check users collection first (normal case)
        const rec = await tempPb.collection('users').getOne(req.authUser.id, { $autoCancel: false });
        req.authUser.role = rec.role || 'user';
        if (!req.authUser.email) req.authUser.email = rec.email || '';
      } catch (_) {
        // Not found in users — token may belong to _superusers with unusual payload
        // authRefresh on _superusers validates the token server-side and returns the record
        try {
          const { record } = await tempPb.collection('_superusers').authRefresh({ $autoCancel: false });
          req.authUser.role = 'superadmin';
          if (!req.authUser.email) req.authUser.email = record.email || '';
        } catch (_2) {
          // Not a superuser either — keep role as 'user'
        }
      }
    }

    logger.info(`[auth] Authenticated (JWT decode): ${req.authUser.email} (${req.authUser.role}) — ${req.method} ${req.path}`);
    return next();
  } catch (decodeErr) {
    // JWT payload decode failed — fall back to authRefresh (network call)
    logger.warn(`[auth] JWT decode failed, falling back to authRefresh: ${decodeErr.message}`);
  }

  // Fallback: try users authRefresh, then _superusers authRefresh
  try {
    const { record } = await tempPb.collection('users').authRefresh({ $autoCancel: false });
    req.authUser = record;
    logger.info(`[auth] Authenticated (authRefresh/users): ${record.email} (${record.role}) — ${req.method} ${req.path}`);
    return next();
  } catch (_) {
    // Token might belong to _superusers collection
  }

  try {
    const { record } = await tempPb.collection('_superusers').authRefresh({ $autoCancel: false });
    req.authUser = { ...record, role: 'superadmin' };
    logger.info(`[auth] Authenticated (authRefresh/_superusers): ${record.email} (superadmin) — ${req.method} ${req.path}`);
    return next();
  } catch (err) {
    logger.warn(`[auth] Token validation failed: ${err.message}`);
    return res.status(401).json({ error: 'Impossible de valider le token.' });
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
