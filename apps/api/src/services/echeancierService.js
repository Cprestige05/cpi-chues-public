
import 'dotenv/config';
import logger from '../utils/logger.js';

/**
 * Calculate monthly installments using amortization formula
 * @param {number} capital - Total capital amount
 * @param {number} duree_mois - Duration in months (120 or 240)
 * @param {number} taux_annuel - Annual interest rate (default 0.085 for 8.5%)
 * @param {Date} date_debut - Start date for first installment
 * @returns {Promise<array>} - Array of installment objects
 */
const calculateEcheancier = async (capital, duree_mois, taux_annuel = 0.085, date_debut = new Date()) => {
  logger.info(`[echeancierService.calculateEcheancier] Calculating echeancier`);
  logger.info(`[echeancierService.calculateEcheancier] Capital: ${capital}, Duration: ${duree_mois} months, Rate: ${taux_annuel}`);

  try {
    // Calculate monthly rate and base monthly payment
    const taux_mensuel = taux_annuel / 12;
    const mensualite_base = capital * (taux_mensuel / (1 - Math.pow(1 + taux_mensuel, -duree_mois)));
    const assurance_mensuelle = (capital * 0.005) / 12;

    logger.info(`[echeancierService.calculateEcheancier] Monthly rate: ${taux_mensuel.toFixed(8)}`);
    logger.info(`[echeancierService.calculateEcheancier] Base monthly payment: ${mensualite_base.toFixed(2)}`);
    logger.info(`[echeancierService.calculateEcheancier] Monthly insurance: ${assurance_mensuelle.toFixed(2)}`);

    const echeanciers = [];
    let capital_restant = capital;
    let current_date = new Date(date_debut);

    for (let i = 1; i <= duree_mois; i++) {
      // Calculate interest for this month
      const interet_mois = capital_restant * taux_mensuel;
      const capital_du_mois = mensualite_base - interet_mois;
      const assurance_mois = assurance_mensuelle;
      const mensualite_totale_mois = capital_du_mois + interet_mois + assurance_mois;

      // Create echeancier record with ALL requested fields
      const echeancier = {
        numero_echeance: i,
        date_echeance: current_date.toISOString().split('T')[0],
        montant_echeance: parseFloat(mensualite_totale_mois.toFixed(2)),
        montant_principal: parseFloat(capital_du_mois.toFixed(2)),
        montant_interet: parseFloat(interet_mois.toFixed(2)),
        montant_assurance: parseFloat(assurance_mois.toFixed(2)),
        capital_restant_du: parseFloat(capital_restant.toFixed(2)),
        statut: 'En attente',
        date_paiement_effectif: null,
        montant_recu: 0,
        reference_paiement: null,
        
        // Also including the exact PocketBase schema fields to prevent insertion errors
        capital_du: parseFloat(capital_restant.toFixed(2)),
        interet: parseFloat(interet_mois.toFixed(2)),
        assurance: parseFloat(assurance_mois.toFixed(2)),
        mensualite_totale: parseFloat(mensualite_totale_mois.toFixed(2))
      };

      echeanciers.push(echeancier);
      capital_restant -= capital_du_mois;

      // Move to next month
      current_date.setMonth(current_date.getMonth() + 1);

      if (i % 50 === 0) {
        logger.debug(`[echeancierService.calculateEcheancier] Processed ${i}/${duree_mois} installments`);
      }
    }

    logger.info(`[echeancierService.calculateEcheancier] ✅ Calculated ${echeanciers.length} installments`);
    return echeanciers;
  } catch (error) {
    logger.error(`[echeancierService.calculateEcheancier] Error calculating echeancier: ${error.message}`);
    throw new Error(`Failed to calculate echeancier: ${error.message}`);
  }
};

export { calculateEcheancier };
