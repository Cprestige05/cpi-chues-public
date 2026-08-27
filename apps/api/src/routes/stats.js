import express from 'express';
import logger from '../utils/logger.js';
import pb from '../utils/pocketbaseClient.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

/**
 * GET /stats
 * Fetch comprehensive statistics with KPIs, evolution data, and alerts
 * Données financières sensibles → réservé aux administrateurs.
 */
router.get('/stats', requireAuth, requireAdmin, async (req, res) => {
  logger.info('[stats.get] Fetching comprehensive statistics');

  // Fetch all registrations
  logger.info('[stats.get] Fetching all registrations from PocketBase');
  const registrations = await pb.collection('registrations').getFullList();
  logger.info(`[stats.get] Fetched ${registrations.length} registrations`);

  // Fetch all orders
  logger.info('[stats.get] Fetching all orders from PocketBase');
  const orders = await pb.collection('orders').getFullList();
  logger.info(`[stats.get] Fetched ${orders.length} orders`);

  // Fetch all echeancier records
  logger.info('[stats.get] Fetching all echeancier records from PocketBase');
  const echeanciers = await pb.collection('echeancier').getFullList();
  logger.info(`[stats.get] Fetched ${echeanciers.length} echeancier records`);

  // ============================================
  // OPERATIONAL KPIs
  // ============================================
  logger.info('[stats.get] Calculating operational KPIs');

  const totalInscrits = registrations.length;
  logger.info(`[stats.get] Total inscriptions: ${totalInscrits}`);

  // Inscriptions this month
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();
  const inscriptionsThisMonth = registrations.filter(reg => {
    const regDate = new Date(reg.created);
    return regDate.getMonth() === currentMonth && regDate.getFullYear() === currentYear;
  }).length;
  logger.info(`[stats.get] Inscriptions this month: ${inscriptionsThisMonth}`);

  // Active orders (Commande créée status)
  const commandesActives = orders.filter(order => order.statut === 'Commande créée').length;
  logger.info(`[stats.get] Active orders: ${commandesActives}`);

  // Overdue payments
  const paiementsEnRetardCount = echeanciers.filter(ech => ech.statut === 'En retard').length;
  logger.info(`[stats.get] Overdue payments count: ${paiementsEnRetardCount}`);

  // Amount overdue
  let montantEnRetard = 0;
  for (const ech of echeanciers) {
    if (ech.statut === 'En retard') {
      montantEnRetard += ech.montant_echeance || 0;
    }
  }
  montantEnRetard = parseFloat(montantEnRetard.toFixed(2));
  logger.info(`[stats.get] Amount overdue: ${montantEnRetard}`);

  // Conversion rate (orders / registrations)
  const tauxConversion = totalInscrits > 0 ? ((commandesActives / totalInscrits) * 100).toFixed(2) : 0;
  logger.info(`[stats.get] Conversion rate: ${tauxConversion}%`);

  const kpisOperationnels = {
    totalInscrits,
    inscriptionsThisMonth,
    commandesActives,
    paiementsEnRetardCount,
    montantEnRetard,
    tauxConversion: parseFloat(tauxConversion),
  };

  // ============================================
  // FINANCIAL KPIs
  // ============================================
  logger.info('[stats.get] Calculating financial KPIs');

  // Revenues this month
  let revenusThisMonth = 0;
  for (const order of orders) {
    const orderDate = new Date(order.created);
    if (orderDate.getMonth() === currentMonth && orderDate.getFullYear() === currentYear) {
      revenusThisMonth += order.prix_total || 0;
    }
  }
  revenusThisMonth = parseFloat(revenusThisMonth.toFixed(2));
  logger.info(`[stats.get] Revenues this month: ${revenusThisMonth}`);

  // Revenues this year
  let revenusThisYear = 0;
  for (const order of orders) {
    const orderDate = new Date(order.created);
    if (orderDate.getFullYear() === currentYear) {
      revenusThisYear += order.prix_total || 0;
    }
  }
  revenusThisYear = parseFloat(revenusThisYear.toFixed(2));
  logger.info(`[stats.get] Revenues this year: ${revenusThisYear}`);

  // Expected revenues this month (from active orders)
  let revenusAttendusThisMonth = 0;
  for (const order of orders) {
    if (order.statut === 'Commande créée') {
      revenusAttendusThisMonth += order.prix_total || 0;
    }
  }
  revenusAttendusThisMonth = parseFloat(revenusAttendusThisMonth.toFixed(2));
  logger.info(`[stats.get] Expected revenues this month: ${revenusAttendusThisMonth}`);

  // Recovery rate (paid / total due)
  let totalPaid = 0;
  let totalDue = 0;
  for (const ech of echeanciers) {
    if (ech.statut === 'Payé') {
      totalPaid += ech.montant_echeance || 0;
    } else {
      totalDue += ech.montant_echeance || 0;
    }
  }
  const tauxRecouvrement = (totalPaid + totalDue) > 0 ? ((totalPaid / (totalPaid + totalDue)) * 100).toFixed(2) : 0;
  logger.info(`[stats.get] Recovery rate: ${tauxRecouvrement}%`);

  const kpisFinanciers = {
    revenusThisMonth,
    revenusThisYear,
    revenusAttendusThisMonth,
    tauxRecouvrement: parseFloat(tauxRecouvrement),
  };

  // ============================================
  // 6-MONTH EVOLUTION DATA
  // ============================================
  logger.info('[stats.get] Calculating 6-month evolution data');

  const evolutionInscriptions = [];
  const evolutionRevenus = [];

  for (let i = 5; i >= 0; i--) {
    const monthDate = new Date(currentYear, currentMonth - i, 1);
    const monthYear = monthDate.toISOString().substring(0, 7); // YYYY-MM
    const monthLabel = monthDate.toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' });

    // Count inscriptions for this month
    const monthInscriptions = registrations.filter(reg => {
      const regDate = new Date(reg.created).toISOString().substring(0, 7);
      return regDate === monthYear;
    }).length;

    // Sum revenues for this month
    let monthRevenues = 0;
    for (const order of orders) {
      const orderDate = new Date(order.created).toISOString().substring(0, 7);
      if (orderDate === monthYear) {
        monthRevenues += order.prix_total || 0;
      }
    }

    evolutionInscriptions.push({
      mois: monthLabel,
      count: monthInscriptions,
    });

    evolutionRevenus.push({
      mois: monthLabel,
      montant: parseFloat(monthRevenues.toFixed(2)),
    });
  }

  logger.info('[stats.get] 6-month evolution data calculated');

  // ============================================
  // PIPELINE DISTRIBUTION
  // ============================================
  logger.info('[stats.get] Calculating pipeline distribution');

  const pipelineStats = {};
  const validStatuses = ['Nouveau', 'En traitement', 'Pré-approuvé', 'Dossier CBAO', 'Signé', 'Commande créée'];

  for (const status of validStatuses) {
    pipelineStats[status] = registrations.filter(reg => reg.status === status).length;
  }

  logger.info('[stats.get] Pipeline stats calculated:', pipelineStats);

  // ============================================
  // ACADEMIE DISTRIBUTION (TOP 8)
  // ============================================
  logger.info('[stats.get] Calculating academie distribution');

  const academieStats = {};
  for (const registration of registrations) {
    const academie = registration.academie || 'Unknown';
    academieStats[academie] = (academieStats[academie] || 0) + 1;
  }

  // Sort by count and get top 8
  const topAcademies = Object.entries(academieStats)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .reduce((acc, [key, value]) => {
      acc[key] = value;
      return acc;
    }, {});

  logger.info('[stats.get] Top 8 academies calculated');

  // ============================================
  // PROPERTY TYPE DISTRIBUTION
  // ============================================
  logger.info('[stats.get] Calculating property type distribution');

  const typeBienStats = {};
  for (const registration of registrations) {
    const typeBien = registration.type_bien || 'Unknown';
    typeBienStats[typeBien] = (typeBienStats[typeBien] || 0) + 1;
  }

  logger.info('[stats.get] Property type stats calculated:', typeBienStats);

  // ============================================
  // ALERTS
  // ============================================
  logger.info('[stats.get] Generating alerts');

  const alerts = [];

  // Alert: Inscriptions < 20
  if (inscriptionsThisMonth < 20) {
    alerts.push({
      type: 'warning',
      message: `Inscriptions faibles ce mois-ci: ${inscriptionsThisMonth} (seuil: 20)`,
      metric: 'inscriptionsThisMonth',
      value: inscriptionsThisMonth,
    });
    logger.warn(`[stats.get] Alert: Low inscriptions this month (${inscriptionsThisMonth})`);
  }

  // Alert: Conversion < 30%
  if (parseFloat(tauxConversion) < 30) {
    alerts.push({
      type: 'warning',
      message: `Taux de conversion faible: ${tauxConversion}% (seuil: 30%)`,
      metric: 'tauxConversion',
      value: parseFloat(tauxConversion),
    });
    logger.warn(`[stats.get] Alert: Low conversion rate (${tauxConversion}%)`);
  }

  // Alert: Overdue payments > 0
  if (paiementsEnRetardCount > 0) {
    alerts.push({
      type: 'error',
      message: `Paiements en retard détectés: ${paiementsEnRetardCount} échéances (${montantEnRetard.toLocaleString('fr-FR')} FCFA)`,
      metric: 'paiementsEnRetardCount',
      value: paiementsEnRetardCount,
      montantEnRetard,
    });
    logger.error(`[stats.get] Alert: Overdue payments detected (${paiementsEnRetardCount})`);
  }

  logger.info(`[stats.get] Generated ${alerts.length} alerts`);

  // ============================================
  // COMPILE RESPONSE
  // ============================================
  const stats = {
    kpisOperationnels,
    kpisFinanciers,
    graphiques: {
      evolutionInscriptions,
      evolutionRevenus,
      pipelineStats,
      academieStats: topAcademies,
      typeBienStats,
    },
    alerts,
  };

  logger.info('[stats.get] ✅ Statistics compiled successfully');
  res.json(stats);
});

export default router;
