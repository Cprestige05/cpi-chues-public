import express from 'express';
import logger from '../utils/logger.js';
import pb from '../utils/pocketbaseClient.js';
import { generateReceiptPDF, generateOrderSummaryPDF } from '../services/pdfReceiptService.js';
import { generateReceiptNumber } from '../utils/receiptNumberGenerator.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// All payment operations require admin authentication
router.use(requireAuth, requireAdmin);

/**
 * POST /payments/receipt
 * Generate and upload payment receipt
 */
router.post('/receipt', async (req, res) => {
  const { echeanceId, montantPaye, referencePaiement } = req.body;

  logger.info(`[payments.receipt] Received receipt generation request for echeance ${echeanceId}`);

  if (!echeanceId || typeof echeanceId !== 'string') {
    logger.warn('[payments.receipt] echeanceId is missing or invalid');
    return res.status(400).json({ error: 'echeanceId is required' });
  }

  if (typeof montantPaye !== 'number' || montantPaye <= 0) {
    logger.warn('[payments.receipt] montantPaye is missing or invalid');
    return res.status(400).json({ error: 'montantPaye must be a positive number' });
  }

  if (!referencePaiement || typeof referencePaiement !== 'string') {
    logger.warn('[payments.receipt] referencePaiement is missing or invalid');
    return res.status(400).json({ error: 'referencePaiement is required' });
  }

  logger.info(`[payments.receipt] Fetching echeancier ${echeanceId}`);
  const echeancier = await pb.collection('echeancier').getOne(echeanceId);

  if (!echeancier) {
    logger.warn(`[payments.receipt] Echeancier not found: ${echeanceId}`);
    throw new Error(`Echeancier not found: ${echeanceId}`);
  }

  logger.info(`[payments.receipt] Fetching order ${echeancier.order_id}`);
  const order = await pb.collection('orders').getOne(echeancier.order_id);

  if (!order) {
    logger.warn(`[payments.receipt] Order not found: ${echeancier.order_id}`);
    throw new Error(`Order not found: ${echeancier.order_id}`);
  }

  logger.info(`[payments.receipt] Fetching client data`);
  const client = await pb.collection('users').getOne(order.client_id);

  if (!client) {
    logger.warn(`[payments.receipt] Client not found: ${order.client_id}`);
    throw new Error(`Client not found: ${order.client_id}`);
  }

  logger.info(`[payments.receipt] Generating receipt number`);
  const numeroRecu = await generateReceiptNumber();

  const orderDataForPDF = {
    ...order,
    client_name: `${client.firstName || ''} ${client.lastName || ''}`.trim(),
    client_email: client.email,
    client_phone: client.phone || '',
  };

  logger.info(`[payments.receipt] Generating receipt PDF`);
  const pdfBuffer = await generateReceiptPDF(echeancier, orderDataForPDF, montantPaye, referencePaiement, numeroRecu);

  logger.info(`[payments.receipt] Creating payment_receipts record`);
  const paymentReceiptData = {
    numero_recu: numeroRecu,
    echeance_id: echeanceId,
    order_id: echeancier.order_id,
    client_id: order.client_id,
    montant_paye: montantPaye,
    reference_paiement: referencePaiement,
    date_paiement: new Date().toISOString().split('T')[0],
  };

  const paymentReceipt = await pb.collection('payment_receipts').create(paymentReceiptData);
  logger.info(`[payments.receipt] Payment receipt created: ${paymentReceipt.id}`);

  logger.info(`[payments.receipt] Uploading PDF file`);
  const formData = new FormData();
  const blob = new Blob([pdfBuffer], { type: 'application/pdf' });
  formData.append('pdf_file', blob, `${numeroRecu}.pdf`);

  const updatedReceipt = await pb.collection('payment_receipts').update(paymentReceipt.id, formData);
  logger.info(`[payments.receipt] PDF file uploaded`);

  logger.info(`[payments.receipt] Updating echeancier status`);
  await pb.collection('echeancier').update(echeanceId, {
    statut: 'Payé',
    date_paiement_effectif: new Date().toISOString().split('T')[0],
    montant_recu: montantPaye,
    reference_paiement: referencePaiement,
  });

  logger.info(`[payments.receipt] ✅ Receipt generated and uploaded successfully`);
  res.json({
    success: true,
    numero_recu: numeroRecu,
    pdf_url: `/hcgi/api/payments/receipt/${paymentReceipt.id}`,
  });
});

/**
 * GET /payments/receipt/:receiptId
 * Download payment receipt PDF
 */
router.get('/receipt/:receiptId', async (req, res) => {
  const { receiptId } = req.params;

  logger.info(`[payments.receipt.download] Fetching receipt ${receiptId}`);

  if (!receiptId || typeof receiptId !== 'string') {
    logger.warn('[payments.receipt.download] receiptId is missing or invalid');
    return res.status(400).json({ error: 'receiptId is required' });
  }

  const paymentReceipt = await pb.collection('payment_receipts').getOne(receiptId);

  if (!paymentReceipt) {
    logger.warn(`[payments.receipt.download] Receipt not found: ${receiptId}`);
    throw new Error(`Receipt not found: ${receiptId}`);
  }

  if (!paymentReceipt.pdf_file) {
    logger.warn(`[payments.receipt.download] PDF file not found for receipt: ${receiptId}`);
    throw new Error(`PDF file not found for receipt: ${receiptId}`);
  }

  const pdfUrl = pb.getFileUrl(paymentReceipt, paymentReceipt.pdf_file);

  logger.info(`[payments.receipt.download] Downloading PDF from ${pdfUrl}`);

  const response = await fetch(pdfUrl);
  if (!response.ok) {
    logger.error(`[payments.receipt.download] Failed to fetch PDF: ${response.statusText}`);
    throw new Error(`Failed to fetch PDF file`);
  }

  const pdfBuffer = await response.arrayBuffer();

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="RCP-${paymentReceipt.numero_recu}.pdf"`);
  res.setHeader('Content-Length', pdfBuffer.byteLength);

  logger.info(`[payments.receipt.download] ✅ PDF downloaded successfully`);
  res.send(Buffer.from(pdfBuffer));
});

/**
 * GET /payments/orders/:orderId/summary-pdf
 * Generate order summary PDF
 */
router.get('/orders/:orderId/summary-pdf', async (req, res) => {
  const { orderId } = req.params;

  logger.info(`[payments.orders.summary-pdf] Generating summary PDF for order ${orderId}`);

  if (!orderId || typeof orderId !== 'string') {
    logger.warn('[payments.orders.summary-pdf] orderId is missing or invalid');
    return res.status(400).json({ error: 'orderId is required' });
  }

  const order = await pb.collection('orders').getOne(orderId);

  if (!order) {
    logger.warn(`[payments.orders.summary-pdf] Order not found: ${orderId}`);
    throw new Error(`Order not found: ${orderId}`);
  }

  const registration = await pb.collection('registrations').getOne(order.registration_id);

  if (!registration) {
    logger.warn(`[payments.orders.summary-pdf] Registration not found: ${order.registration_id}`);
    throw new Error(`Registration not found: ${order.registration_id}`);
  }

  const echeancierRecords = await pb.collection('echeancier').getFullList({
    filter: `order_id = "${orderId}"`,
    sort: 'numero_echeance',
  });

  logger.info(`[payments.orders.summary-pdf] Generating PDF`);
  const pdfBuffer = await generateOrderSummaryPDF(order, registration, echeancierRecords);

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${orderId}-summary.pdf"`);
  res.setHeader('Content-Length', pdfBuffer.byteLength);

  logger.info(`[payments.orders.summary-pdf] ✅ Summary PDF generated successfully`);
  res.send(pdfBuffer);
});

export default router;
