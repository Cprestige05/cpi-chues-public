import 'dotenv/config';
import logger from '../utils/logger.js';
import { sendEmail } from '../utils/smtpClient.js';
import pb from '../utils/pocketbaseClient.js';

/**
 * Send notification email
 * @param {string} to - Recipient email
 * @param {string} subject - Email subject
 * @param {string} html - Email HTML content
 * @returns {Promise<object>} - { success: true, messageId }
 */
const sendNotificationEmail = async (to, subject, html) => {
  logger.info(`[notificationService.sendNotificationEmail] Sending notification email to ${to}`);

  try {
    const info = await sendEmail({
      to,
      subject,
      html,
    });

    logger.info(`[notificationService.sendNotificationEmail] ✅ Notification email sent successfully, messageId: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    logger.error(`[notificationService.sendNotificationEmail] ❌ Failed to send notification email: ${error.message}`);
    throw new Error(`Failed to send notification email: ${error.message}`);
  }
};

/**
 * Send order status change notification
 * @param {string} orderId - Order ID from PocketBase
 * @param {string} newStatus - New order status
 * @returns {Promise<object>} - { success: true, orderId, status, notificationSent }
 */
const sendOrderStatusChangeNotification = async (orderId, newStatus) => {
  logger.info(`[notificationService.sendOrderStatusChangeNotification] Processing order status change: ${orderId} -> ${newStatus}`);

  try {
    // Fetch order from PocketBase
    logger.info(`[notificationService.sendOrderStatusChangeNotification] Fetching order ${orderId} from PocketBase`);
    const order = await pb.collection('orders').getOne(orderId);

    if (!order) {
      logger.warn(`[notificationService.sendOrderStatusChangeNotification] Order not found: ${orderId}`);
      throw new Error(`Order not found: ${orderId}`);
    }

    logger.info(`[notificationService.sendOrderStatusChangeNotification] Order found: ${order.id}`);

    // Fetch user/client data
    logger.info(`[notificationService.sendOrderStatusChangeNotification] Fetching user data for order`);
    const user = await pb.collection('users').getOne(order.userId);

    if (!user || !user.email) {
      logger.warn(`[notificationService.sendOrderStatusChangeNotification] User email not found for order ${orderId}`);
      throw new Error(`User email not found for order ${orderId}`);
    }

    logger.info(`[notificationService.sendOrderStatusChangeNotification] User found: ${user.email}`);

    // Prepare notification email
    const statusMessages = {
      'pending': 'Votre commande est en attente de traitement',
      'confirmed': 'Votre commande a été confirmée',
      'processing': 'Votre commande est en cours de traitement',
      'completed': 'Votre commande a été complétée',
      'cancelled': 'Votre commande a été annulée',
    };

    const statusMessage = statusMessages[newStatus] || `Votre commande a été mise à jour: ${newStatus}`;

    const emailHtml = `
      <h2>Mise à jour de votre commande</h2>
      <p>Bonjour ${user.firstName || 'Client'},</p>
      <p>${statusMessage}</p>
      <p><strong>Numéro de commande:</strong> ${order.id}</p>
      <p><strong>Nouveau statut:</strong> ${newStatus}</p>
      <p>Merci de votre confiance.</p>
      <p>Cordialement,<br/>CPI Immobilier</p>
    `;

    logger.info(`[notificationService.sendOrderStatusChangeNotification] Sending status change notification to ${user.email}`);

    // Send notification email
    const info = await sendEmail({
      to: user.email,
      subject: `Mise à jour de votre commande - ${order.id}`,
      html: emailHtml,
    });

    logger.info(`[notificationService.sendOrderStatusChangeNotification] ✅ Order status change notification sent, messageId: ${info.messageId}`);

    return {
      success: true,
      orderId: order.id,
      status: newStatus,
      notificationSent: true,
      messageId: info.messageId,
    };
  } catch (error) {
    logger.error(`[notificationService.sendOrderStatusChangeNotification] ❌ Failed to send order status change notification: ${error.message}`);
    throw new Error(`Failed to send order status change notification: ${error.message}`);
  }
};

/**
 * Send document ready notification
 * @param {string} clientId - Client ID from PocketBase
 * @param {string} documentId - Document ID from PocketBase
 * @returns {Promise<object>} - { success: true, clientId, documentId, notificationSent }
 */
const sendDocumentReadyNotification = async (clientId, documentId) => {
  logger.info(`[notificationService.sendDocumentReadyNotification] Processing document ready notification: client ${clientId}, document ${documentId}`);

  try {
    // Fetch client/user from PocketBase
    logger.info(`[notificationService.sendDocumentReadyNotification] Fetching client ${clientId} from PocketBase`);
    const client = await pb.collection('users').getOne(clientId);

    if (!client || !client.email) {
      logger.warn(`[notificationService.sendDocumentReadyNotification] Client email not found: ${clientId}`);
      throw new Error(`Client email not found: ${clientId}`);
    }

    logger.info(`[notificationService.sendDocumentReadyNotification] Client found: ${client.email}`);

    // Fetch document from PocketBase
    logger.info(`[notificationService.sendDocumentReadyNotification] Fetching document ${documentId} from PocketBase`);
    const document = await pb.collection('documents').getOne(documentId);

    if (!document) {
      logger.warn(`[notificationService.sendDocumentReadyNotification] Document not found: ${documentId}`);
      throw new Error(`Document not found: ${documentId}`);
    }

    logger.info(`[notificationService.sendDocumentReadyNotification] Document found: ${document.id}`);

    // Prepare notification email
    const documentName = document.name || document.title || 'Votre document';
    const downloadLink = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/documents/${documentId}`;

    const emailHtml = `
      <h2>Votre document est prêt</h2>
      <p>Bonjour ${client.firstName || 'Client'},</p>
      <p>Nous vous informons que votre document est maintenant prêt à être téléchargé.</p>
      <p><strong>Document:</strong> ${documentName}</p>
      <p><a href="${downloadLink}" style="background-color: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">Télécharger le document</a></p>
      <p>Merci de votre confiance.</p>
      <p>Cordialement,<br/>CPI Immobilier</p>
    `;

    logger.info(`[notificationService.sendDocumentReadyNotification] Sending document ready notification to ${client.email}`);

    // Send notification email
    const info = await sendEmail({
      to: client.email,
      subject: `Votre document est prêt - ${documentName}`,
      html: emailHtml,
    });

    logger.info(`[notificationService.sendDocumentReadyNotification] ✅ Document ready notification sent, messageId: ${info.messageId}`);

    return {
      success: true,
      clientId,
      documentId: document.id,
      documentName,
      notificationSent: true,
      messageId: info.messageId,
    };
  } catch (error) {
    logger.error(`[notificationService.sendDocumentReadyNotification] ❌ Failed to send document ready notification: ${error.message}`);
    throw new Error(`Failed to send document ready notification: ${error.message}`);
  }
};

export {
  sendNotificationEmail,
  sendOrderStatusChangeNotification,
  sendDocumentReadyNotification,
};
