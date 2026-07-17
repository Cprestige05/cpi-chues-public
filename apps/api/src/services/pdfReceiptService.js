import 'dotenv/config';
import { PDFDocument, rgb } from 'pdf-lib';
import logger from '../utils/logger.js';

/**
 * Generate receipt PDF
 * @param {object} echeancierData - Echeancier record from PocketBase
 * @param {object} orderData - Order record from PocketBase
 * @param {number} montantPaye - Amount paid
 * @param {string} referencePaiement - Payment reference
 * @param {string} numeroRecu - Receipt number (RCP-YYYY-NNNNN)
 * @returns {Promise<Buffer>} - PDF as Buffer
 */
const generateReceiptPDF = async (echeancierData, orderData, montantPaye, referencePaiement, numeroRecu) => {
  logger.info(`[pdfReceiptService.generateReceiptPDF] Generating receipt PDF: ${numeroRecu}`);

  try {
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([595, 842]);
    const { width, height } = page.getSize();

    let yPosition = height - 50;
    const margin = 40;
    const lineHeight = 20;

    const drawText = (text, x, y, size = 12, color = rgb(0, 0, 0), bold = false) => {
      page.drawText(text, {
        x,
        y,
        size,
        color,
        font: bold ? pdfDoc.getFont('Helvetica-Bold') : pdfDoc.getFont('Helvetica'),
      });
    };

    const drawLine = (x1, y, x2) => {
      page.drawLine({
        start: { x: x1, y },
        end: { x: x2, y },
        thickness: 1,
        color: rgb(0.8, 0.8, 0.8),
      });
    };

    drawText('CPI IMMOBILIER', margin, yPosition, 16, rgb(0, 0, 0), true);
    yPosition -= lineHeight * 1.5;
    drawText('REÇU DE PAIEMENT', margin, yPosition, 14, rgb(0, 0, 0), true);
    yPosition -= lineHeight * 1.5;
    drawText(`Numéro: ${numeroRecu}`, margin, yPosition, 11);
    yPosition -= lineHeight;
    const generationDate = new Date().toLocaleDateString('fr-FR');
    drawText(`Date: ${generationDate}`, margin, yPosition, 11);
    yPosition -= lineHeight * 2;
    drawLine(margin, yPosition, width - margin);
    yPosition -= lineHeight;

    drawText('INFORMATIONS CLIENT', margin, yPosition, 12, rgb(0, 0, 0), true);
    yPosition -= lineHeight;
    drawText(`Nom: ${orderData.client_name || 'N/A'}`, margin, yPosition, 11);
    yPosition -= lineHeight;
    drawText(`Email: ${orderData.client_email || 'N/A'}`, margin, yPosition, 11);
    yPosition -= lineHeight;
    drawText(`Téléphone: ${orderData.client_phone || 'N/A'}`, margin, yPosition, 11);
    yPosition -= lineHeight;
    drawText(`Numéro de dossier: ${orderData.numero_dossier}`, margin, yPosition, 11);
    yPosition -= lineHeight * 2;

    drawText('INFORMATIONS BIEN', margin, yPosition, 12, rgb(0, 0, 0), true);
    yPosition -= lineHeight;
    drawText(`Type: ${orderData.type_bien || 'N/A'}`, margin, yPosition, 11);
    yPosition -= lineHeight;
    drawText(`Surface: ${orderData.surface || 'N/A'} m²`, margin, yPosition, 11);
    yPosition -= lineHeight;
    drawText(`Programme: ${orderData.programme || 'N/A'}`, margin, yPosition, 11);
    yPosition -= lineHeight;
    drawText(`Prix total: ${orderData.prix_total?.toLocaleString('fr-FR') || 'N/A'} FCFA`, margin, yPosition, 11);
    yPosition -= lineHeight * 2;

    drawText('DÉTAILS DE PAIEMENT', margin, yPosition, 12, rgb(0, 0, 0), true);
    yPosition -= lineHeight;
    drawText(`Échéance n°: ${echeancierData.numero_echeance}`, margin, yPosition, 11);
    yPosition -= lineHeight;
    drawText(`Date d'échéance: ${echeancierData.date_echeance}`, margin, yPosition, 11);
    yPosition -= lineHeight;
    drawText(`Capital: ${echeancierData.montant_principal?.toLocaleString('fr-FR') || 'N/A'} FCFA`, margin, yPosition, 11);
    yPosition -= lineHeight;
    drawText(`Intérêt: ${echeancierData.montant_interet?.toLocaleString('fr-FR') || 'N/A'} FCFA`, margin, yPosition, 11);
    yPosition -= lineHeight;
    drawText(`Assurance: ${(echeancierData.montant_assurance || 0).toLocaleString('fr-FR')} FCFA`, margin, yPosition, 11);
    yPosition -= lineHeight * 1.5;

    drawLine(margin, yPosition, width - margin);
    yPosition -= lineHeight;
    drawText(`Montant payé: ${montantPaye.toLocaleString('fr-FR')} FCFA`, margin, yPosition, 12, rgb(0, 0, 0), true);
    yPosition -= lineHeight;
    drawText(`Référence paiement: ${referencePaiement}`, margin, yPosition, 11);
    yPosition -= lineHeight;
    drawText(`Date de paiement: ${generationDate}`, margin, yPosition, 11);
    yPosition -= lineHeight * 2;

    drawText('RÉSUMÉ FINANCIER', margin, yPosition, 12, rgb(0, 0, 0), true);
    yPosition -= lineHeight;
    drawText(`Capital total remboursé: ${(echeancierData.montant_principal || 0).toLocaleString('fr-FR')} FCFA`, margin, yPosition, 11);
    yPosition -= lineHeight;
    const remainingBalance = (orderData.prix_total || 0) - (echeancierData.montant_principal || 0);
    drawText(`Solde restant: ${remainingBalance.toLocaleString('fr-FR')} FCFA`, margin, yPosition, 11);
    yPosition -= lineHeight;
    const paymentRate = ((echeancierData.montant_principal || 0) / (orderData.prix_total || 1) * 100).toFixed(2);
    drawText(`Taux de paiement: ${paymentRate}%`, margin, yPosition, 11);
    yPosition -= lineHeight * 2;

    drawLine(margin, yPosition, width - margin);
    yPosition -= lineHeight;
    drawText('CPI IMMOBILIER', margin, yPosition, 10, rgb(0.5, 0.5, 0.5), true);
    yPosition -= lineHeight;
    drawText('support@cpi-chues.com | +221 77 XXX XXXX', margin, yPosition, 9, rgb(0.5, 0.5, 0.5));
    yPosition -= lineHeight;
    drawText('Dakar, Sénégal', margin, yPosition, 9, rgb(0.5, 0.5, 0.5));
    yPosition -= lineHeight * 1.5;
    drawText('Ce reçu confirme le paiement de l\'échéance mentionnée ci-dessus.', margin, yPosition, 9, rgb(0.5, 0.5, 0.5));

    const pdfBytes = await pdfDoc.save();
    logger.info(`[pdfReceiptService.generateReceiptPDF] ✅ Receipt PDF generated successfully`);
    return Buffer.from(pdfBytes);
  } catch (error) {
    logger.error(`[pdfReceiptService.generateReceiptPDF] Error generating PDF: ${error.message}`);
    throw new Error(`Failed to generate receipt PDF: ${error.message}`);
  }
};

/**
 * Generate order summary PDF
 * @param {object} orderData - Order record from PocketBase
 * @param {object} registrationData - Registration record from PocketBase
 * @param {array} echeancierData - Array of echeancier records
 * @returns {Promise<Buffer>} - PDF as Buffer
 */
const generateOrderSummaryPDF = async (orderData, registrationData, echeancierData) => {
  logger.info(`[pdfReceiptService.generateOrderSummaryPDF] Generating order summary PDF: ${orderData.id}`);

  try {
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([595, 842]);
    const { width, height } = page.getSize();

    let yPosition = height - 50;
    const margin = 40;
    const lineHeight = 18;

    const drawText = (text, x, y, size = 11, color = rgb(0, 0, 0), bold = false) => {
      page.drawText(text, {
        x,
        y,
        size,
        color,
        font: bold ? pdfDoc.getFont('Helvetica-Bold') : pdfDoc.getFont('Helvetica'),
      });
    };

    const drawLine = (x1, y, x2) => {
      page.drawLine({
        start: { x: x1, y },
        end: { x: x2, y },
        thickness: 1,
        color: rgb(0.8, 0.8, 0.8),
      });
    };

    drawText('RÉSUMÉ DE VOTRE COMMANDE', margin, yPosition, 16, rgb(0, 0, 0), true);
    yPosition -= lineHeight * 1.5;
    drawText(`Numéro de dossier: ${orderData.numero_dossier}`, margin, yPosition, 11);
    yPosition -= lineHeight * 2;

    drawText('BIEN IMMOBILIER', margin, yPosition, 12, rgb(0, 0, 0), true);
    yPosition -= lineHeight;
    drawText(`Type: ${orderData.type_bien || 'N/A'}`, margin, yPosition, 11);
    yPosition -= lineHeight;
    drawText(`Surface: ${orderData.surface || 'N/A'} m²`, margin, yPosition, 11);
    yPosition -= lineHeight;
    drawText(`Programme: ${orderData.programme || 'N/A'}`, margin, yPosition, 11);
    yPosition -= lineHeight;
    drawText(`Lot: ${orderData.lot_numero || 'N/A'}`, margin, yPosition, 11);
    yPosition -= lineHeight * 2;

    drawText('RÉSUMÉ FINANCIER', margin, yPosition, 12, rgb(0, 0, 0), true);
    yPosition -= lineHeight;
    drawText(`Prix total: ${orderData.prix_total?.toLocaleString('fr-FR') || 'N/A'} FCFA`, margin, yPosition, 11);
    yPosition -= lineHeight;
    const personalContribution = registrationData?.apport_personnel || 0;
    drawText(`Apport personnel: ${personalContribution.toLocaleString('fr-FR')} FCFA`, margin, yPosition, 11);
    yPosition -= lineHeight;
    const cbaoFinanced = (orderData.prix_total || 0) - personalContribution;
    drawText(`Montant financé CBAO: ${cbaoFinanced.toLocaleString('fr-FR')} FCFA`, margin, yPosition, 11);
    yPosition -= lineHeight;
    const interestRate = registrationData?.taux_interet || 8.5;
    drawText(`Taux d'intérêt: ${interestRate}%`, margin, yPosition, 11);
    yPosition -= lineHeight;
    const duration = registrationData?.duree_mois || 240;
    drawText(`Durée: ${duration} mois`, margin, yPosition, 11);
    yPosition -= lineHeight;
    const monthlyPayment = echeancierData[0]?.montant_echeance || 0;
    drawText(`Mensualité: ${monthlyPayment.toLocaleString('fr-FR')} FCFA`, margin, yPosition, 11);
    yPosition -= lineHeight;
    const insurance = registrationData?.montant_assurance || 0;
    drawText(`Assurance: ${insurance.toLocaleString('fr-FR')} FCFA`, margin, yPosition, 11);
    yPosition -= lineHeight * 2;

    drawText('PREMIERS PAIEMENTS (12 MOIS)', margin, yPosition, 12, rgb(0, 0, 0), true);
    yPosition -= lineHeight;

    const colWidths = [50, 80, 80, 80, 80, 80];
    let xPos = margin;
    drawText('N°', xPos, yPosition, 10, rgb(0, 0, 0), true);
    xPos += colWidths[0];
    drawText('Date', xPos, yPosition, 10, rgb(0, 0, 0), true);
    xPos += colWidths[1];
    drawText('Capital', xPos, yPosition, 10, rgb(0, 0, 0), true);
    xPos += colWidths[2];
    drawText('Intérêt', xPos, yPosition, 10, rgb(0, 0, 0), true);
    xPos += colWidths[3];
    drawText('Assurance', xPos, yPosition, 10, rgb(0, 0, 0), true);
    xPos += colWidths[4];
    drawText('Total', xPos, yPosition, 10, rgb(0, 0, 0), true);
    yPosition -= lineHeight;
    drawLine(margin, yPosition, width - margin);
    yPosition -= lineHeight * 0.7;

    const displayCount = Math.min(12, echeancierData.length);
    for (let i = 0; i < displayCount; i++) {
      const ech = echeancierData[i];
      xPos = margin;
      drawText(String(ech.numero_echeance), xPos, yPosition, 9);
      xPos += colWidths[0];
      drawText(ech.date_echeance || '', xPos, yPosition, 9);
      xPos += colWidths[1];
      drawText((ech.montant_principal || 0).toLocaleString('fr-FR'), xPos, yPosition, 9);
      xPos += colWidths[2];
      drawText((ech.montant_interet || 0).toLocaleString('fr-FR'), xPos, yPosition, 9);
      xPos += colWidths[3];
      drawText((ech.montant_assurance || 0).toLocaleString('fr-FR'), xPos, yPosition, 9);
      xPos += colWidths[4];
      drawText((ech.montant_echeance || 0).toLocaleString('fr-FR'), xPos, yPosition, 9);
      yPosition -= lineHeight;
    }

    yPosition -= lineHeight;
    drawLine(margin, yPosition, width - margin);
    yPosition -= lineHeight * 2;

    drawText('CLAUSE DE RÉSERVE', margin, yPosition, 11, rgb(0, 0, 0), true);
    yPosition -= lineHeight;
    const disclaimerText = 'Ce document est un résumé de votre commande. Les conditions complètes sont disponibles dans votre convention de financement. En cas de discordance, la convention prévaut.';
    const words = disclaimerText.split(' ');
    let currentLine = '';
    for (const word of words) {
      if ((currentLine + word).length > 80) {
        drawText(currentLine, margin, yPosition, 9, rgb(0.5, 0.5, 0.5));
        yPosition -= lineHeight * 0.8;
        currentLine = word;
      } else {
        currentLine += (currentLine ? ' ' : '') + word;
      }
    }
    if (currentLine) {
      drawText(currentLine, margin, yPosition, 9, rgb(0.5, 0.5, 0.5));
    }
    yPosition -= lineHeight * 2;

    drawLine(margin, yPosition, width - margin);
    yPosition -= lineHeight;
    drawText('CPI IMMOBILIER', margin, yPosition, 10, rgb(0.5, 0.5, 0.5), true);
    yPosition -= lineHeight;
    drawText('support@cpi-chues.com | +221 77 XXX XXXX', margin, yPosition, 9, rgb(0.5, 0.5, 0.5));
    yPosition -= lineHeight;
    drawText('Dakar, Sénégal', margin, yPosition, 9, rgb(0.5, 0.5, 0.5));

    const pdfBytes = await pdfDoc.save();
    logger.info(`[pdfReceiptService.generateOrderSummaryPDF] ✅ Order summary PDF generated successfully`);
    return Buffer.from(pdfBytes);
  } catch (error) {
    logger.error(`[pdfReceiptService.generateOrderSummaryPDF] Error generating PDF: ${error.message}`);
    throw new Error(`Failed to generate order summary PDF: ${error.message}`);
  }
};

export { generateReceiptPDF, generateOrderSummaryPDF };
