
import jsPDF from 'jspdf';
import 'jspdf-autotable';

const formatCurrency = (amount) => {
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(amount || 0);
};

const formatDate = (dateString) => {
  if (!dateString) return '-';
  return new Date(dateString).toLocaleDateString('fr-FR');
};

const addFooter = (doc) => {
  const pageCount = doc.internal.getNumberOfPages();
  doc.setFontSize(10);
  doc.setTextColor(128, 128, 128);
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.text(
      'CPI Immobilier - Tous droits réservés',
      doc.internal.pageSize.width / 2,
      doc.internal.pageSize.height - 10,
      { align: 'center' }
    );
  }
};

export const downloadPDF = (doc, filename) => {
  doc.save(filename);
};

export const generateEcheancierPDF = (order, echeanciers) => {
  const doc = new jsPDF();
  
  // Header
  doc.setFontSize(22);
  doc.setTextColor(107, 30, 42); // Primary color #6B1E2A
  doc.text('Échéancier de Paiement', 14, 20);
  
  doc.setFontSize(12);
  doc.setTextColor(0, 0, 0);
  doc.text(`Dossier N°: ${order?.id?.substring(0, 8).toUpperCase() || '-'}`, 14, 30);
  doc.text(`Client: ${order?.clientName || '-'}`, 14, 36);
  doc.text(`Programme: ${order?.programName || '-'} - Lot ${order?.lotReference || '-'}`, 14, 42);
  
  // Table
  const tableColumn = ["N°", "Date", "Principal", "Intérêt", "Assurance", "Montant", "Statut"];
  const tableRows = [];

  if (echeanciers && echeanciers.length > 0) {
    echeanciers.forEach(ech => {
      const rowData = [
        ech.numero_echeance,
        formatDate(ech.date_echeance),
        formatCurrency(ech.capital_du),
        formatCurrency(ech.interet),
        formatCurrency(ech.assurance),
        formatCurrency(ech.mensualite_totale),
        ech.statut
      ];
      tableRows.push(rowData);
    });
  }

  doc.autoTable({
    head: [tableColumn],
    body: tableRows,
    startY: 50,
    theme: 'striped',
    headStyles: { fillColor: [107, 30, 42] },
    styles: { fontSize: 10, cellPadding: 4 },
    alternateRowStyles: { fillColor: [245, 245, 245] }
  });

  addFooter(doc);
  return doc;
};

export const generateBonDeCommandePDF = (order, registration) => {
  const doc = new jsPDF();
  
  // Header
  doc.setFontSize(22);
  doc.setTextColor(107, 30, 42);
  doc.text('Bon de Commande', 14, 20);
  
  doc.setFontSize(12);
  doc.setTextColor(0, 0, 0);
  doc.text(`Date: ${formatDate(order?.created)}`, 14, 30);
  doc.text(`Référence: CMD-${order?.id?.substring(0, 8).toUpperCase() || '-'}`, 14, 36);

  // Client Info
  doc.setFontSize(14);
  doc.setTextColor(107, 30, 42);
  doc.text('Informations Client', 14, 50);
  doc.setFontSize(11);
  doc.setTextColor(0, 0, 0);
  doc.text(`Nom complet: ${order?.clientName || '-'}`, 14, 58);
  doc.text(`Email: ${registration?.email || '-'}`, 14, 64);
  doc.text(`Téléphone: ${registration?.phone || '-'}`, 14, 70);
  doc.text(`IPN: ${registration?.ipn || '-'}`, 14, 76);

  // Property Details
  doc.setFontSize(14);
  doc.setTextColor(107, 30, 42);
  doc.text('Détails du Bien', 14, 90);
  doc.setFontSize(11);
  doc.setTextColor(0, 0, 0);
  doc.text(`Programme: ${order?.programName || '-'}`, 14, 98);
  doc.text(`Type de bien: ${order?.type_bien || '-'}`, 14, 104);
  doc.text(`Lot: ${order?.lotReference || '-'}`, 14, 110);
  doc.text(`Surface: ${order?.surface || 0} m²`, 14, 116);

  // Financial Conditions
  doc.setFontSize(14);
  doc.setTextColor(107, 30, 42);
  doc.text('Conditions Financières', 14, 130);
  doc.setFontSize(11);
  doc.setTextColor(0, 0, 0);
  doc.text(`Prix Total: ${formatCurrency(order?.totalPrice)}`, 14, 138);
  doc.text(`Apport Initial: ${formatCurrency(order?.paidAmount || 0)}`, 14, 144);
  doc.text(`Montant à financer: ${formatCurrency((order?.totalPrice || 0) - (order?.paidAmount || 0))}`, 14, 150);

  // Signatures
  doc.setFontSize(12);
  doc.text('Signature du Client', 14, 180);
  doc.text('(Précédée de la mention "Lu et approuvé")', 14, 186);
  
  doc.text('Signature CPI Immobilier', 120, 180);

  addFooter(doc);
  return doc;
};

export const generateReceiptPDF = (echeance, paymentReceipt, client, order) => {
  const doc = new jsPDF();
  
  // Header
  doc.setFontSize(22);
  doc.setTextColor(107, 30, 42);
  doc.text('REÇU DE PAIEMENT', doc.internal.pageSize.width / 2, 20, { align: 'center' });
  
  // Client Section
  doc.setFontSize(14);
  doc.setTextColor(0, 0, 0);
  doc.text('CLIENT', 14, 40);
  doc.setFontSize(11);
  const clientName = client?.name || (client?.firstName ? `${client.firstName} ${client.lastName}` : '-');
  doc.text(`Nom: ${clientName}`, 14, 48);
  doc.text(`Email: ${client?.email || '-'}`, 14, 54);

  // Details Section
  doc.setFontSize(14);
  doc.text('DÉTAILS DU PAIEMENT', 14, 70);
  
  doc.autoTable({
    startY: 75,
    body: [
      ['N° Dossier', order?.id?.substring(0, 8).toUpperCase() || '-'],
      ['N° Échéance', echeance?.numero_echeance?.toString() || '-'],
      ['Date d\'échéance prévue', formatDate(echeance?.date_echeance)],
      ['Montant dû', formatCurrency(echeance?.mensualite_totale)],
      ['Montant reçu', formatCurrency(paymentReceipt?.montant_paye)],
      ['Date de paiement', formatDate(paymentReceipt?.date_paiement)],
      ['Référence de paiement', paymentReceipt?.reference_paiement || paymentReceipt?.numero_recu || '-']
    ],
    theme: 'grid',
    headStyles: { fillColor: [107, 30, 42] },
    styles: { fontSize: 11, cellPadding: 6 }
  });

  // Signature Section
  const finalY = doc.lastAutoTable.finalY || 150;
  doc.setFontSize(12);
  doc.text('Signature du Client', 14, finalY + 30);
  doc.text('Signature CPI Immobilier', 120, finalY + 30);
  doc.text('Date: _________________', 14, finalY + 50);

  addFooter(doc);
  return doc;
};
