import express from 'express';
import crypto from 'crypto';
import pb from '../utils/pocketbaseClient.js';
import logger from '../utils/logger.js';
import { validateEmail } from '../utils/emailValidator.js';
import { sendEmail, testSMTPConnection } from '../utils/smtpClient.js';

const router = express.Router();

// ─── Email template helper ─────────────────────────────────────────────────────
const buildResetEmailHtml = (resetLink) => `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Réinitialisation de mot de passe — CPI Immobilier</title>
</head>
<body style="margin:0;padding:0;background:#f4f1ec;font-family:Georgia,'Times New Roman',serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f1ec;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:4px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">

          <!-- HEADER -->
          <tr>
            <td style="background:#8B1A1A;padding:36px 48px;text-align:center;">
              <div style="font-size:13px;letter-spacing:4px;color:#C8A96E;text-transform:uppercase;font-family:Arial,sans-serif;margin-bottom:8px;">Coopérative CHUES · CPI</div>
              <div style="font-size:28px;font-weight:bold;color:#ffffff;letter-spacing:2px;">CPI Immobilier</div>
              <div style="width:48px;height:2px;background:#C8A96E;margin:16px auto 0;"></div>
            </td>
          </tr>

          <!-- BODY -->
          <tr>
            <td style="padding:48px 48px 32px;">
              <h2 style="color:#1C0A10;font-size:22px;margin:0 0 16px;font-weight:normal;letter-spacing:1px;">
                Réinitialisation de votre mot de passe
              </h2>
              <p style="color:#555;font-size:15px;line-height:1.7;margin:0 0 20px;font-family:Arial,sans-serif;">
                Bonjour,
              </p>
              <p style="color:#555;font-size:15px;line-height:1.7;margin:0 0 28px;font-family:Arial,sans-serif;">
                Nous avons reçu une demande de réinitialisation du mot de passe associé à votre compte <strong>CPI Immobilier</strong>.
                Cliquez sur le bouton ci-dessous pour choisir un nouveau mot de passe.
              </p>

              <!-- CTA BUTTON -->
              <table cellpadding="0" cellspacing="0" style="margin:0 auto 32px;">
                <tr>
                  <td style="background:#8B1A1A;border-radius:3px;padding:16px 40px;">
                    <a href="${resetLink}" style="color:#ffffff;text-decoration:none;font-size:15px;font-family:Arial,sans-serif;font-weight:bold;letter-spacing:1px;white-space:nowrap;">
                      Réinitialiser mon mot de passe →
                    </a>
                  </td>
                </tr>
              </table>

              <p style="color:#888;font-size:13px;line-height:1.6;margin:0 0 8px;font-family:Arial,sans-serif;">
                Ce lien est valable pendant <strong>24 heures</strong>. Si vous ne pouvez pas cliquer sur le bouton, copiez ce lien dans votre navigateur :
              </p>
              <p style="background:#f8f5f0;border-left:3px solid #C8A96E;padding:12px 16px;font-size:12px;color:#666;word-break:break-all;font-family:monospace;margin:0 0 32px;">
                ${resetLink}
              </p>

              <p style="color:#999;font-size:13px;font-family:Arial,sans-serif;margin:0;line-height:1.6;">
                Si vous n'avez pas demandé cette réinitialisation, ignorez simplement cet email.
                Votre mot de passe restera inchangé.
              </p>
            </td>
          </tr>

          <!-- DIVIDER -->
          <tr>
            <td style="padding:0 48px;">
              <div style="height:1px;background:#e8e0d5;"></div>
            </td>
          </tr>

          <!-- FOOTER -->
          <tr>
            <td style="padding:28px 48px;text-align:center;">
              <p style="color:#8B1A1A;font-size:13px;font-weight:bold;margin:0 0 6px;letter-spacing:1px;font-family:Arial,sans-serif;">
                CPI Immobilier SARL
              </p>
              <p style="color:#999;font-size:12px;margin:0 0 4px;font-family:Arial,sans-serif;">
                Ngor, Lot N°8 à côté de la station Shell · Dakar, Sénégal
              </p>
              <p style="color:#999;font-size:12px;margin:0 0 12px;font-family:Arial,sans-serif;">
                +221 33 820 25 07 &nbsp;|&nbsp;
                <a href="mailto:contact@cpi-chues.com" style="color:#C8A96E;text-decoration:none;">contact@cpi-chues.com</a>
              </p>
              <p style="color:#bbb;font-size:11px;margin:0;font-family:Arial,sans-serif;">
                Supervisé par la CRSE — État du Sénégal
              </p>
              <div style="margin-top:16px;">
                <span style="display:inline-block;background:#f4f1ec;border:1px solid #e8e0d5;padding:4px 10px;font-size:10px;color:#888;border-radius:2px;font-family:Arial,sans-serif;letter-spacing:1px;">CHUES</span>
                &nbsp;
                <span style="display:inline-block;background:#f4f1ec;border:1px solid #e8e0d5;padding:4px 10px;font-size:10px;color:#888;border-radius:2px;font-family:Arial,sans-serif;letter-spacing:1px;">CPI</span>
                &nbsp;
                <span style="display:inline-block;background:#f4f1ec;border:1px solid #e8e0d5;padding:4px 10px;font-size:10px;color:#888;border-radius:2px;font-family:Arial,sans-serif;letter-spacing:1px;">CBAO</span>
                &nbsp;
                <span style="display:inline-block;background:#f4f1ec;border:1px solid #e8e0d5;padding:4px 10px;font-size:10px;color:#888;border-radius:2px;font-family:Arial,sans-serif;letter-spacing:1px;">CRSE</span>
              </div>
            </td>
          </tr>

        </table>

        <!-- LEGAL -->
        <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;margin-top:24px;">
          <tr>
            <td style="text-align:center;padding:0 16px;">
              <p style="color:#aaa;font-size:11px;font-family:Arial,sans-serif;margin:0;line-height:1.6;">
                © 2026 CPI Immobilier SARL · Tous droits réservés<br/>
                Cet email a été envoyé car votre adresse est enregistrée sur <a href="https://cpi-chues.com" style="color:#C8A96E;text-decoration:none;">cpi-chues.com</a>
              </p>
            </td>
          </tr>
        </table>

      </td>
    </tr>
  </table>
</body>
</html>
`;

// ─── POST /auth/forgot-password ────────────────────────────────────────────────
router.post('/forgot-password', async (req, res) => {
  const { email } = req.body;

  logger.info(`[forgot-password] Request for: ${email}`);

  // Validate input
  if (!email || typeof email !== 'string') {
    return res.status(400).json({ success: false, message: 'Email requis' });
  }
  if (!validateEmail(email)) {
    return res.status(400).json({ success: false, message: 'Format email invalide' });
  }

  try {
    // Check user exists — email is already validated by validateEmail() above
    // Additional sanitization: strip any non-email chars as defense-in-depth
    const safeEmail = email.replace(/[^a-zA-Z0-9@._\-+]/g, '');
    const users = await pb.collection('users').getFullList({
      filter: `email = "${safeEmail}"`,
    });

    if (users.length === 0) {
      logger.warn(`[forgot-password] User not found: ${email}`);
      // Return generic success to avoid email enumeration
      return res.json({ success: true, message: 'Email envoyé si le compte existe' });
    }

    const user = users[0];
    logger.info(`[forgot-password] User found: ${user.id}`);

    // Generate token
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    // Store reset record
    await pb.collection('password_resets').create({
      email: user.email,
      token,
      expiresAt: expiresAt.toISOString(),
    });

    logger.info(`[forgot-password] Reset token stored, expires: ${expiresAt.toISOString()}`);

    // Build and send email
    const resetLink = `https://cpi-chues.com/reset-password?token=${token}`;

    await sendEmail({
      to: email,
      subject: '🔐 Réinitialisation de votre mot de passe CPI Immobilier',
      html: buildResetEmailHtml(resetLink),
    });

    logger.info(`[forgot-password] ✅ Reset email sent to ${email}`);
    return res.json({ success: true, message: 'Email envoyé si le compte existe' });

  } catch (err) {
    logger.error(`[forgot-password] ❌ Error: ${err.message}`);
    return res.status(500).json({
      success: false,
      message: 'Une erreur est survenue. Veuillez réessayer dans quelques instants.',
      detail: process.env.NODE_ENV === 'development' ? err.message : undefined,
    });
  }
});

// ─── POST /auth/reset-password ─────────────────────────────────────────────────
router.post('/reset-password', async (req, res) => {
  const { token, password, passwordConfirm } = req.body;

  logger.info('[reset-password] Reset password request received');

  if (!token || typeof token !== 'string') {
    return res.status(400).json({ success: false, message: 'Token requis' });
  }
  // Le token est un hex de 64 caractères (crypto.randomBytes(32)). Toute autre
  // forme est rejetée — empêche l'injection de filtre PocketBase.
  if (!/^[a-f0-9]{64}$/.test(token)) {
    logger.warn('[reset-password] Format de token invalide (rejeté)');
    return res.status(400).json({ success: false, message: 'Lien invalide ou expiré' });
  }
  if (!password || typeof password !== 'string') {
    return res.status(400).json({ success: false, message: 'Mot de passe requis' });
  }
  if (!passwordConfirm || typeof passwordConfirm !== 'string') {
    return res.status(400).json({ success: false, message: 'Confirmation requise' });
  }
  if (password !== passwordConfirm) {
    return res.status(400).json({ success: false, message: 'Les mots de passe ne correspondent pas' });
  }
  if (password.length < 8) {
    return res.status(400).json({ success: false, message: 'Le mot de passe doit contenir au moins 8 caractères' });
  }

  try {
    // Find reset record
    const resetRecords = await pb.collection('password_resets').getFullList({
      filter: pb.filter('token = {:token}', { token }),
    });

    if (resetRecords.length === 0) {
      return res.status(400).json({ success: false, message: 'Lien invalide ou expiré' });
    }

    const resetRecord = resetRecords[0];

    // Check expiry
    if (new Date(resetRecord.expiresAt) < new Date()) {
      await pb.collection('password_resets').delete(resetRecord.id).catch(() => {});
      return res.status(400).json({ success: false, message: 'Ce lien a expiré. Veuillez refaire une demande.' });
    }

    // Find user
    const users = await pb.collection('users').getFullList({
      filter: pb.filter('email = {:email}', { email: resetRecord.email }),
    });

    if (users.length === 0) {
      return res.status(404).json({ success: false, message: 'Compte introuvable' });
    }

    const user = users[0];

    // Update password
    await pb.collection('users').update(user.id, { password, passwordConfirm });

    // Delete reset record
    await pb.collection('password_resets').delete(resetRecord.id);

    logger.info(`[reset-password] ✅ Password reset successful for ${resetRecord.email}`);
    return res.json({ success: true, message: 'Mot de passe réinitialisé avec succès' });

  } catch (err) {
    logger.error(`[reset-password] ❌ Error: ${err.message}`);
    return res.status(500).json({
      success: false,
      message: 'Une erreur est survenue. Veuillez réessayer.',
      detail: process.env.NODE_ENV === 'development' ? err.message : undefined,
    });
  }
});

// ─── POST /auth/test-smtp ──────────────────────────────────────────────────────
router.post('/test-smtp', async (req, res) => {
  try {
    logger.info('[test-smtp] Starting SMTP connection test...');
    await testSMTPConnection();

    const testEmail = process.env.MAIL_SENDER_ADDRESS;
    logger.info(`[test-smtp] Sending test email to ${testEmail}...`);

    await sendEmail({
      to: testEmail,
      subject: '✅ Test SMTP — CPI Immobilier',
      html: `
        <div style="font-family:Arial,sans-serif;padding:32px;background:#f4f1ec;">
          <h2 style="color:#8B1A1A;">Test SMTP réussi ✅</h2>
          <p>Le serveur SMTP est correctement configuré.</p>
          <table style="border-collapse:collapse;margin-top:16px;">
            <tr><td style="padding:4px 16px 4px 0;color:#666;font-weight:bold;">Host</td><td style="color:#333;">${process.env.MAIL_SMTP_HOST}</td></tr>
            <tr><td style="padding:4px 16px 4px 0;color:#666;font-weight:bold;">Port</td><td style="color:#333;">${process.env.MAIL_SMTP_PORT}</td></tr>
            <tr><td style="padding:4px 16px 4px 0;color:#666;font-weight:bold;">TLS</td><td style="color:#333;">${process.env.MAIL_SMTP_TLS}</td></tr>
            <tr><td style="padding:4px 16px 4px 0;color:#666;font-weight:bold;">From</td><td style="color:#333;">${process.env.MAIL_SENDER_ADDRESS}</td></tr>
            <tr><td style="padding:4px 16px 4px 0;color:#666;font-weight:bold;">Timestamp</td><td style="color:#333;">${new Date().toISOString()}</td></tr>
          </table>
        </div>
      `,
    });

    logger.info('[test-smtp] ✅ SMTP test completed');
    return res.json({
      success: true,
      message: 'Email de test envoyé avec succès',
      config: {
        host: process.env.MAIL_SMTP_HOST,
        port: process.env.MAIL_SMTP_PORT,
        tls: process.env.MAIL_SMTP_TLS,
        from: process.env.MAIL_SENDER_ADDRESS,
      },
    });
  } catch (err) {
    logger.error(`[test-smtp] ❌ SMTP test failed: ${err.message}`);
    return res.status(500).json({
      success: false,
      message: `Échec SMTP : ${err.message}`,
    });
  }
});

/* ── POST /auth/heartbeat ─────────────────────────────────────────────────────
   Updates last_seen_at for the authenticated user.
   Called by the frontend every 2 minutes to maintain "online" status.
──────────────────────────────────────────────────────────────────────────────*/
import { requireAuth } from '../middleware/auth.js';

router.post('/heartbeat', requireAuth, async (req, res) => {
  try {
    const userId = req.authUser?.id;
    if (!userId) return res.status(401).json({ error: 'User ID not found' });

    await pb.collection('users').update(userId, {
      last_seen_at: new Date().toISOString(),
    }, { $autoCancel: false });

    return res.json({ ok: true, last_seen_at: new Date().toISOString() });
  } catch (err) {
    // Non-blocking — heartbeat failure must not break the app
    logger.warn('[heartbeat] Failed to update last_seen_at:', err?.message);
    return res.json({ ok: false, error: err?.message });
  }
});

/* ── GET /auth/team-stats ─────────────────────────────────────────────────────
   Returns all team members + paginated clients + recent audit_logs.
   Superadmin/admin only.
──────────────────────────────────────────────────────────────────────────────*/
router.get('/team-stats', requireAuth, async (req, res) => {
  try {
    const { role } = req.authUser;
    if (!['superadmin', 'admin'].includes(role)) {
      return res.status(403).json({ error: 'Accès refusé' });
    }

    const page     = Math.max(1, parseInt(req.query.page)     || 1);
    const perPage  = Math.min(50, parseInt(req.query.perPage) || 20);
    const roleFilter = req.query.roleFilter || '';
    const onlineFilter = req.query.onlineFilter || '';
    // Sanitize search: allow only alphanumeric, spaces, @, ., _, - to prevent filter injection
    const rawSearch = req.query.search || '';
    const searchQ   = rawSearch.replace(/[^a-zA-ZÀ-ÿ0-9@._\-\s]/g, '').slice(0, 100);

    // ── Internal team (all roles except 'user') ──
    const team = await pb.collection('users').getFullList({
      filter: 'role != "user" && role != ""',
      sort: '-last_seen_at,-updated',
      $autoCancel: false,
    });

    // ── Clients (role = 'user') with pagination ──
    let clientFilter = 'role = "user"';
    if (searchQ) clientFilter += ` && (name ~ "${searchQ}" || email ~ "${searchQ}" || firstName ~ "${searchQ}" || lastName ~ "${searchQ}")`;
    if (onlineFilter === 'online') {
      const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
      clientFilter += ` && last_seen_at >= "${fiveMinAgo}"`;
    } else if (onlineFilter === 'recent') {
      const thirtyMinAgo = new Date(Date.now() - 30 * 60 * 1000).toISOString();
      clientFilter += ` && last_seen_at >= "${thirtyMinAgo}"`;
    }

    const clientsResult = await pb.collection('users').getList(page, perPage, {
      filter: clientFilter,
      sort: '-last_seen_at,-updated',
      $autoCancel: false,
    });

    // ── Registrations for client enrichment ──
    const clientIds = clientsResult.items.map(c => c.id).filter(Boolean);
    let registrations = [];
    if (clientIds.length > 0) {
      const idFilter = clientIds.map(id => `userId = "${id}"`).join(' || ');
      registrations = await pb.collection('registrations').getFullList({
        filter: idFilter,
        sort: '-created',
        $autoCancel: false,
      }).catch(() => []);
    }
    const regByUserId = {};
    registrations.forEach(r => {
      if (!regByUserId[r.userId]) regByUserId[r.userId] = r;
    });

    // ── Recent audit_logs ──
    let auditLogs = [];
    try {
      auditLogs = await pb.collection('audit_logs').getList(1, 100, {
        sort: '-created',
        $autoCancel: false,
      }).then(r => r.items);
    } catch (_) {}

    // ── Online counts ──
    const now = Date.now();
    const onlineThreshold  = 5  * 60 * 1000;
    const recentThreshold  = 30 * 60 * 1000;

    const computeStatus = (u) => {
      const ts = u.last_seen_at || u.updated;
      if (!ts) return 'offline';
      const diff = now - new Date(ts).getTime();
      if (diff < onlineThreshold)  return 'online';
      if (diff < recentThreshold)  return 'recent';
      return 'offline';
    };

    const teamWithStatus   = team.map(u => ({ ...u, _status: computeStatus(u) }));
    const clientsWithStatus = clientsResult.items.map(u => ({
      ...u,
      _status: computeStatus(u),
      _registration: regByUserId[u.id] || null,
    }));

    return res.json({
      team: teamWithStatus,
      clients: {
        items: clientsWithStatus,
        totalItems: clientsResult.totalItems,
        totalPages: clientsResult.totalPages,
        page: clientsResult.page,
        perPage: clientsResult.perPage,
      },
      auditLogs,
      stats: {
        totalTeam:    team.length,
        totalClients: clientsResult.totalItems,
        teamOnline:   teamWithStatus.filter(u => u._status === 'online').length,
        teamRecent:   teamWithStatus.filter(u => u._status === 'recent').length,
        clientsOnline: clientsWithStatus.filter(u => u._status === 'online').length,
        todayRegistrations: 0, // computed separately
      },
    });
  } catch (err) {
    logger.error('[team-stats]', err?.message);
    return res.status(500).json({ error: err?.message });
  }
});

export default router;
