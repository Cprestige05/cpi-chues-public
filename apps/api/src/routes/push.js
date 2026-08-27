import express from 'express';
import webpush from 'web-push';
import pb from '../utils/pocketbaseClient.js';
import logger from '../utils/logger.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// Configure VAPID details
webpush.setVapidDetails(
  process.env.VAPID_SUBJECT,
  process.env.VAPID_PUBLIC_KEY,
  process.env.VAPID_PRIVATE_KEY
);

/**
 * POST /push/send
 * Send push notification to a user
 * Body: { userId, title, body, url }
 */
router.post('/send', requireAuth, requireAdmin, async (req, res) => {
  const { userId, title, body, url } = req.body;

  logger.info(`[push.send] Received push notification request for user ${userId}`);

  // Validate required fields
  if (!userId || typeof userId !== 'string') {
    logger.warn('[push.send] userId is missing or invalid');
    return res.status(400).json({ error: 'userId is required' });
  }

  if (!title || typeof title !== 'string') {
    logger.warn('[push.send] title is missing or invalid');
    return res.status(400).json({ error: 'title is required' });
  }

  if (!body || typeof body !== 'string') {
    logger.warn('[push.send] body is missing or invalid');
    return res.status(400).json({ error: 'body is required' });
  }

  logger.info(`[push.send] Validation passed for user ${userId}`);

  // Fetch user from PocketBase
  logger.info(`[push.send] Fetching user ${userId} from PocketBase`);
  const user = await pb.collection('users').getOne(userId);

  if (!user) {
    logger.warn(`[push.send] User not found: ${userId}`);
    throw new Error(`User not found: ${userId}`);
  }

  logger.info(`[push.send] User found: ${user.email}`);

  // Check if user has push subscription
  if (!user.push_subscription) {
    logger.info(`[push.send] User ${userId} has no push subscription`);
    return res.status(200).json({ success: true, message: 'Pas de subscription push' });
  }

  logger.info(`[push.send] User has push subscription, parsing...`);

  // Parse push subscription JSON
  let subscription;
  try {
    subscription = typeof user.push_subscription === 'string'
      ? JSON.parse(user.push_subscription)
      : user.push_subscription;
    logger.info(`[push.send] Push subscription parsed successfully`);
  } catch (error) {
    logger.warn(`[push.send] Failed to parse push subscription: ${error.message}`);
    throw new Error(`Invalid push subscription format: ${error.message}`);
  }

  // Prepare notification payload
  const payload = JSON.stringify({
    title,
    body,
    url: url || '/dashboard',
    icon: '/icon-192x192.png',
    badge: '/badge-72x72.png',
  });

  logger.info(`[push.send] Sending push notification to user ${userId}`);

  try {
    // Send notification using web-push
    const result = await webpush.sendNotification(subscription, payload);
    logger.info(`[push.send] ✅ Push notification sent successfully to user ${userId}`);
    res.json({ success: true, message: 'Push notification sent' });
  } catch (error) {
    // Handle subscription expired (410 Gone)
    if (error.statusCode === 410) {
      logger.info(`[push.send] Push subscription expired for user ${userId}, clearing from database`);
      try {
        await pb.collection('users').update(userId, { push_subscription: null });
        logger.info(`[push.send] ✅ Cleared expired push subscription for user ${userId}`);
      } catch (updateError) {
        logger.warn(`[push.send] Failed to clear expired subscription: ${updateError.message}`);
      }
      return res.status(200).json({ success: true, message: 'Subscription expired and cleared' });
    }

    // Log other errors as warn (not error)
    logger.warn(`[push.send] Failed to send push notification: ${error.message}`);
    throw new Error(`Failed to send push notification: ${error.message}`);
  }
});

export default router;
