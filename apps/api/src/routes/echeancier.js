import express from 'express';
import logger from '../utils/logger.js';
import pb from '../utils/pocketbaseClient.js';
import { generateReceiptNumber } from '../utils/receiptNumberGenerator.js';

const router = express.Router();

/**
 * GET /echeancier/{orderId}
 * Fetch all installments for an order with summary stats
 */
router.get('/:orderId', async (req, res) => {
  const { orderId } = req.params;

  logger.info(`[echeancier.get] Fetching installments for order ${orderId}`);

  // Validate orderId
  if (!orderId || typeof orderId !== 'string') {
    logger.warn('[echeancier.get] orderId is missing or invalid');
    return res.status(400).json({ error: 'orderId is required' });
  }

  // Fetch all echeancier records for this order
  const installments = await pb.collection('echeancier').getFullList({
    filter: `order_id = "${orderId}"`,
    sort: 'numero_echeance',
  });

  logger.info(`[echeancier.get] Fetched ${installments.length} installments for order ${orderId}`);

  // Calculate summary statistics
  let totalCapitalPaid = 0;
  let totalInterestPaid = 0;
  let totalInsurancePaid = 0;
  let lateCount = 0;
  let totalCapitalDue = 0;
  let totalInterestDue = 0;
  let totalInsuranceDue = 0;

  for (const installment of installments) {
    if (installment.statut === 'Payé') {
      totalCapitalPaid += installment.montant_principal || 0;
      totalInterestPaid += installment.montant_interet || 0;
      totalInsurancePaid += installment.montant_assurance || 0;
    } else if (installment.statut === 'En retard') {
      lateCount++;
      totalCapitalDue += installment.montant_principal || 0;
      totalInterestDue += installment.montant_interet || 0;
      totalInsuranceDue += installment.montant_assurance || 0;
    } else {
      totalCapitalDue += installment.montant_principal || 0;
      totalInterestDue += installment.montant_interet || 0;
      totalInsuranceDue += installment.montant_assurance || 0;
    }
  }

  const totalCapital = totalCapitalPaid + totalCapitalDue;
  const paymentRatePercent = totalCapital > 0 ? ((totalCapitalPaid / totalCapital) * 100).toFixed(2) : 0;

  const summary = {
    total_installments: installments.length,
    total_capital_paid: parseFloat(totalCapitalPaid.toFixed(2)),
    total_interest_paid: parseFloat(totalInterestPaid.toFixed(2)),
    total_insurance_paid: parseFloat(totalInsurancePaid.toFixed(2)),
    remaining_capital_due: parseFloat(totalCapitalDue.toFixed(2)),
    remaining_interest_due: parseFloat(totalInterestDue.toFixed(2)),
    remaining_insurance_due: parseFloat(totalInsuranceDue.toFixed(2)),
    remaining_total_due: parseFloat((totalCapitalDue + totalInterestDue + totalInsuranceDue).toFixed(2)),
    payment_rate_percent: parseFloat(paymentRatePercent),
    late_count: lateCount,
  };

  logger.info(`[echeancier.get] ✅ Fetched ${installments.length} installments with summary stats`);
  res.json({
    installments,
    summary,
  });
});

/**
 * PATCH /echeancier/{echeanceId}
 * Update installment payment status
 */
router.patch('/:echeanceId', async (req, res) => {
  const { echeanceId } = req.params;
  const { statut, date_paiement_effectif, reference_paiement } = req.body;

  logger.info(`[echeancier.update] Received update request for installment ${echeanceId}`);

  // Validate echeanceId
  if (!echeanceId || typeof echeanceId !== 'string') {
    logger.warn('[echeancier.update] echeanceId is missing or invalid');
    return res.status(400).json({ error: 'echeanceId is required' });
  }

  // Fetch echeancier record
  logger.info(`[echeancier.update] Fetching echeancier record ${echeanceId}`);
  const echeancier = await pb.collection('echeancier').getOne(echeanceId);

  if (!echeancier) {
    logger.warn(`[echeancier.update] Echeancier record not found: ${echeanceId}`);
    throw new Error(`Echeancier record not found: ${echeanceId}`);
  }

  // Prepare update data
  const updateData = {};

  if (statut !== undefined && typeof statut === 'string') {
    updateData.statut = statut;
  }

  if (date_paiement_effectif !== undefined && date_paiement_effectif !== null) {
    updateData.date_paiement_effectif = date_paiement_effectif;
  }

  if (reference_paiement !== undefined && reference_paiement !== null) {
    updateData.reference_paiement = reference_paiement;
  }

  logger.info(`[echeancier.update] Updating echeancier record with data:`, updateData);
  const updatedEcheancier = await pb.collection('echeancier').update(echeanceId, updateData);

  // If status is 'Payé', create payment_receipts entry
  if (statut === 'Payé') {
    logger.info(`[echeancier.update] Creating payment receipt for installment ${echeanceId}`);

    const numeroRecu = await generateReceiptNumber();
    logger.info(`[echeancier.update] Generated receipt number: ${numeroRecu}`);

    const paymentReceiptData = {
      numero_recu: numeroRecu,
      echeance_id: echeanceId,
      order_id: echeancier.order_id,
      montant_paye: echeancier.montant_echeance || 0,
      reference_paiement: reference_paiement || '',
      date_paiement: date_paiement_effectif || new Date().toISOString().split('T')[0],
    };

    await pb.collection('payment_receipts').create(paymentReceiptData);
    logger.info(`[echeancier.update] Payment receipt created: ${numeroRecu}`);
  }

  logger.info(`[echeancier.update] ✅ Echeancier record updated`);
  res.json({
    success: true,
    echeancier: updatedEcheancier,
  });
});

export default router;
