
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import ExcelJS from 'exceljs';

const formatCurrency = (amount) => {
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(amount || 0);
};

const formatDate = (dateString) => {
  if (!dateString) return '-';
  return new Date(dateString).toLocaleDateString('fr-FR');
};

export const downloadPDF = (doc, filename) => {
  doc.save(filename);
};

export const downloadExcel = async (workbook, filename) => {
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  requestAnimationFrame(() => {
    if (document.body.contains(link)) document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  });
};

export const generateMonthlyReportPDF = (stats, month) => {
  const doc = new jsPDF();
  
  doc.setFontSize(22);
  doc.setTextColor(59, 130, 246); // Blue
  doc.text(`Rapport Mensuel - ${month}`, 14, 20);
  
  doc.setFontSize(16);
  doc.setTextColor(0, 0, 0);
  doc.text('KPIs Opérationnels', 14, 35);
  
  const opsData = [
    ['Total Inscrits', stats?.kpisOperationnels?.totalInscrits || 0],
    ['Inscriptions ce mois', stats?.kpisOperationnels?.inscriptionsThisMonth || 0],
    ['Commandes Actives', stats?.kpisOperationnels?.commandesActives || 0],
    ['Paiements en retard', stats?.kpisOperationnels?.paiementsEnRetardCount || 0],
    ['Montant en retard', formatCurrency(stats?.kpisOperationnels?.montantEnRetard || 0)],
    ['Taux de conversion', `${(stats?.kpisOperationnels?.tauxConversion || 0).toFixed(1)}%`]
  ];

  doc.autoTable({
    startY: 40,
    body: opsData,
    theme: 'grid',
    headStyles: { fillColor: [59, 130, 246] }
  });

  const finalY = doc.lastAutoTable.finalY || 40;
  
  doc.setFontSize(16);
  doc.text('KPIs Financiers', 14, finalY + 15);
  
  const finData = [
    ['Revenus ce mois', formatCurrency(stats?.kpisFinanciers?.revenusThisMonth || 0)],
    ['Revenus attendus ce mois', formatCurrency(stats?.kpisFinanciers?.revenusAttendusThisMonth || 0)],
    ['Taux de recouvrement', `${(stats?.kpisFinanciers?.tauxRecouvrement || 0).toFixed(1)}%`]
  ];

  doc.autoTable({
    startY: finalY + 20,
    body: finData,
    theme: 'grid',
    headStyles: { fillColor: [16, 185, 129] }
  });

  return doc;
};

export const generateMonthlyReportExcel = (stats, month) => {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(`Rapport ${month}`);

  sheet.columns = [
    { header: 'Indicateur', key: 'indicateur', width: 30 },
    { header: 'Valeur', key: 'valeur', width: 20 }
  ];

  sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF3B82F6' } }; // Blue

  sheet.addRow(['KPIs Opérationnels', '']);
  sheet.lastRow.font = { bold: true };
  
  sheet.addRow(['Total Inscrits', stats?.kpisOperationnels?.totalInscrits || 0]);
  sheet.addRow(['Inscriptions ce mois', stats?.kpisOperationnels?.inscriptionsThisMonth || 0]);
  sheet.addRow(['Commandes Actives', stats?.kpisOperationnels?.commandesActives || 0]);
  sheet.addRow(['Paiements en retard', stats?.kpisOperationnels?.paiementsEnRetardCount || 0]);
  sheet.addRow(['Montant en retard', stats?.kpisOperationnels?.montantEnRetard || 0]);
  sheet.addRow(['Taux de conversion (%)', stats?.kpisOperationnels?.tauxConversion || 0]);

  sheet.addRow(['', '']);
  sheet.addRow(['KPIs Financiers', '']);
  sheet.lastRow.font = { bold: true };

  sheet.addRow(['Revenus ce mois', stats?.kpisFinanciers?.revenusThisMonth || 0]);
  sheet.addRow(['Revenus attendus ce mois', stats?.kpisFinanciers?.revenusAttendusThisMonth || 0]);
  sheet.addRow(['Taux de recouvrement (%)', stats?.kpisFinanciers?.tauxRecouvrement || 0]);

  return workbook;
};

export const generateDossiersExcel = (registrations) => {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Dossiers');

  sheet.columns = [
    { header: 'N° Dossier', key: 'id', width: 15 },
    { header: 'Nom Complet', key: 'nom', width: 25 },
    { header: 'IPN', key: 'ipn', width: 15 },
    { header: 'Académie', key: 'academie', width: 20 },
    { header: 'Niveau', key: 'niveau', width: 20 },
    { header: 'Ancienneté', key: 'anciennete', width: 20 },
    { header: 'Téléphone', key: 'telephone', width: 15 },
    { header: 'Email', key: 'email', width: 25 },
    { header: 'Programme', key: 'programme', width: 20 },
    { header: 'Type de bien', key: 'type_bien', width: 20 },
    { header: 'Salaire net (€)', key: 'salaire', width: 15 },
    { header: 'Mensualité (€)', key: 'mensualite', width: 15 },
    { header: 'Taux endettement (%)', key: 'taux', width: 20 },
    { header: 'Statut', key: 'status', width: 15 },
    { header: 'Date création', key: 'created', width: 15 },
    { header: 'Commercial ID', key: 'commercial', width: 15 }
  ];

  sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF3B82F6' } }; // Blue

  registrations.forEach(reg => {
    sheet.addRow({
      id: reg.id.substring(0, 8).toUpperCase(),
      nom: `${reg.firstName} ${reg.lastName}`,
      ipn: reg.ipn,
      academie: reg.academy,
      niveau: reg.teachingLevel,
      anciennete: reg.seniority,
      telephone: reg.phone,
      email: reg.email,
      programme: reg.program,
      type_bien: reg.propertyType,
      salaire: reg.salaire_net || 0,
      mensualite: reg.monthlyBudget || 0,
      taux: reg.taux_endettement || 0,
      status: reg.status,
      created: formatDate(reg.created),
      commercial: reg.commercialId || '-'
    });
  });

  return workbook;
};

export const generateFinancialReportExcel = (paymentReceipts, echeanciers) => {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Rapport Financier');

  sheet.columns = [
    { header: 'N° reçu', key: 'recu', width: 15 },
    { header: 'Date', key: 'date', width: 15 },
    { header: 'Nom client', key: 'client', width: 25 },
    { header: 'N° dossier', key: 'dossier', width: 15 },
    { header: 'Programme', key: 'programme', width: 20 },
    { header: 'Montant payé (€)', key: 'montant', width: 15 },
    { header: 'Référence', key: 'reference', width: 20 },
    { header: 'Statut', key: 'statut', width: 15 }
  ];

  sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF10B981' } }; // Green

  paymentReceipts.forEach(receipt => {
    const ech = echeanciers.find(e => e.id === receipt.echeancier_id);
    sheet.addRow({
      recu: receipt.numero_recu,
      date: formatDate(receipt.date_paiement),
      client: receipt.expand?.order_id?.clientName || '-',
      dossier: receipt.order_id?.substring(0, 8).toUpperCase() || '-',
      programme: receipt.expand?.order_id?.programName || '-',
      montant: receipt.montant_paye,
      reference: receipt.reference_paiement || '-',
      statut: receipt.statut || 'Validé'
    });
  });

  return workbook;
};

export const generateOverdueReportExcel = (overdueEcheanciers) => {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Retards');

  sheet.columns = [
    { header: 'N° dossier', key: 'dossier', width: 15 },
    { header: 'Nom client', key: 'client', width: 25 },
    { header: 'Téléphone', key: 'telephone', width: 15 },
    { header: 'N° échéance', key: 'echeance', width: 15 },
    { header: 'Date échéance', key: 'date', width: 15 },
    { header: 'Montant dû (€)', key: 'montant', width: 15 },
    { header: 'Jours de retard', key: 'retard', width: 15 }
  ];

  sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEF4444' } }; // Red

  const today = new Date();

  overdueEcheanciers.forEach(ech => {
    const dueDate = new Date(ech.date_echeance);
    const daysLate = Math.floor((today - dueDate) / (1000 * 60 * 60 * 24));
    
    sheet.addRow({
      dossier: ech.order_id?.substring(0, 8).toUpperCase() || '-',
      client: ech.expand?.order_id?.clientName || '-',
      telephone: ech.expand?.order_id?.expand?.registrationId?.phone || '-',
      echeance: ech.numero_echeance,
      date: formatDate(ech.date_echeance),
      montant: ech.mensualite_totale,
      retard: daysLate > 0 ? daysLate : 0
    });
  });

  return workbook;
};

export const generateCBAOReportExcel = (cbaoDossiers) => {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Rapport CBAO');

  sheet.columns = [
    { header: 'N° dossier', key: 'dossier', width: 15 },
    { header: 'Nom', key: 'nom', width: 25 },
    { header: 'Statut', key: 'statut', width: 20 },
    { header: 'Salaire net (€)', key: 'salaire', width: 15 },
    { header: 'Mensualité (€)', key: 'mensualite', width: 15 },
    { header: 'Taux endettement (%)', key: 'taux', width: 20 },
    { header: 'Éligibilité', key: 'eligibilite', width: 15 }
  ];

  sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF8B5CF6' } }; // Purple

  cbaoDossiers.forEach(reg => {
    const taux = reg.taux_endettement || 0;
    sheet.addRow({
      dossier: reg.id.substring(0, 8).toUpperCase(),
      nom: `${reg.firstName} ${reg.lastName}`,
      statut: reg.status,
      salaire: reg.salaire_net || 0,
      mensualite: reg.monthlyBudget || 0,
      taux: taux,
      eligibilite: taux <= 40 ? 'Éligible' : 'Non éligible'
    });
  });

  return workbook;
};

export const generateClientSheetPDF = (client, registration, order, paymentHistory) => {
  const doc = new jsPDF();
  
  doc.setFontSize(22);
  doc.setTextColor(59, 130, 246);
  doc.text('Fiche Client', 14, 20);
  
  doc.setFontSize(14);
  doc.setTextColor(0, 0, 0);
  doc.text('PROFIL CLIENT', 14, 35);
  doc.setFontSize(11);
  doc.text(`Nom: ${registration?.firstName} ${registration?.lastName}`, 14, 43);
  doc.text(`Email: ${registration?.email}`, 14, 49);
  doc.text(`Téléphone: ${registration?.phone}`, 14, 55);
  doc.text(`Académie: ${registration?.academy}`, 14, 61);

  doc.setFontSize(14);
  doc.text('DOSSIER', 14, 75);
  doc.setFontSize(11);
  doc.text(`N° Dossier: ${registration?.id?.substring(0, 8).toUpperCase()}`, 14, 83);
  doc.text(`Statut: ${registration?.status}`, 14, 89);
  doc.text(`Date de création: ${formatDate(registration?.created)}`, 14, 95);

  if (order) {
    doc.setFontSize(14);
    doc.text('COMMANDE', 14, 110);
    doc.setFontSize(11);
    doc.text(`Prix Total: ${formatCurrency(order.totalPrice)}`, 14, 118);
    const dureeMois = order.type_bien?.toLowerCase().includes('villa') ? 240 : 120;
    const tauxMensuel = 0.085 / 12;
    const mensualite = order.totalPrice * tauxMensuel * Math.pow(1 + tauxMensuel, dureeMois) / (Math.pow(1 + tauxMensuel, dureeMois) - 1);
    doc.text(`Durée: ${dureeMois} mois`, 14, 124);
    doc.text(`Mensualité estimée: ${formatCurrency(mensualite)}`, 14, 130);
  }

  if (paymentHistory && paymentHistory.length > 0) {
    doc.setFontSize(14);
    doc.text('HISTORIQUE PAIEMENTS', 14, 145);
    
    const tableData = paymentHistory.map(p => [
      formatDate(p.date_paiement),
      p.numero_recu,
      formatCurrency(p.montant_paye),
      p.reference_paiement || '-'
    ]);

    doc.autoTable({
      startY: 150,
      head: [['Date', 'N° Reçu', 'Montant', 'Référence']],
      body: tableData,
      theme: 'grid',
      headStyles: { fillColor: [59, 130, 246] }
    });
  }

  return doc;
};
