
import jsPDF from 'jspdf';
import 'jspdf-autotable';

export async function generateDossierPDF(registration, client, order, documents) {
  // Initialize document (A4 portrait)
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 210
  const pageHeight = doc.internal.pageSize.getHeight(); // 297
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;

  // Colors
  const colors = {
    red: [139, 26, 26],      // #1400FF
    gold: [200, 169, 110],   // #D38918
    green: [29, 158, 117],   // #1D9E75
    darkRed: [163, 45, 45],  // #A32D2D
    gray: [128, 128, 128],
    darkGray: [80, 80, 80],
    text: [50, 50, 50]
  };

  const dateStr = new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

  // Helper to draw section headers
  const drawSectionTitle = (title, yPos) => {
    // Check if we need a page break
    if (yPos > pageHeight - 40) {
      doc.addPage();
      yPos = 20;
    }
    doc.setFillColor(...colors.red);
    doc.rect(margin, yPos, contentWidth, 8, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.text(title, margin + 4, yPos + 5.5);
    return yPos + 12;
  };

  // --- HEADER (Page 1) ---
  doc.setFontSize(16);
  doc.setTextColor(...colors.red);
  doc.setFont("helvetica", "bold");
  doc.text('COMPAGNIE PRESTIGE IMMOBILIER', margin, 20);

  doc.setFontSize(10);
  doc.setTextColor(...colors.gray);
  doc.setFont("helvetica", "normal");
  doc.text('Programme CHUES — Enseignants du Sénégal', margin, 26);

  doc.setFontSize(8);
  doc.text('RC N° SN DKR 2003 B 11334 — NINEA 23051012 R2', margin, 31);

  doc.setFontSize(14);
  doc.setTextColor(...colors.red);
  doc.setFont("helvetica", "bold");
  doc.text('DOSSIER CLIENT', pageWidth - margin, 20, { align: 'right' });

  doc.setFontSize(10);
  doc.setTextColor(...colors.gray);
  doc.setFont("helvetica", "normal");
  doc.text(`N° ${registration.id || 'Non défini'}`, pageWidth - margin, 26, { align: 'right' });
  doc.text(dateStr, pageWidth - margin, 31, { align: 'right' });

  // Gold Separator Line
  doc.setDrawColor(...colors.gold);
  doc.setLineWidth(0.5); // ~1.5pt
  doc.line(margin, 35, pageWidth - margin, 35);

  let startY = 45;

  // --- SECTION 1: INFORMATIONS PERSONNELLES ---
  startY = drawSectionTitle('INFORMATIONS PERSONNELLES', startY);

  const clientName = client?.name || `${registration.firstName || ''} ${registration.lastName || ''}`.trim() || 'Non renseigné';

  doc.autoTable({
    startY: startY,
    margin: { left: margin, right: margin },
    theme: 'plain',
    styles: { fontSize: 10, cellPadding: 2, textColor: colors.text },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 40 },
      1: { cellWidth: 50 },
      2: { fontStyle: 'bold', cellWidth: 40 },
      3: { cellWidth: 52 }
    },
    body: [
      ['Nom complet', clientName, 'Email', client?.email || registration.email || 'Non renseigné'],
      ['Téléphone', client?.phone || registration.phone || 'Non renseigné', 'Matricule IPES', registration.ipn || registration.matricule_ipes || 'Non renseigné'],
      ['N° Accréditif CHUES', registration.matricule_chues || 'Non renseigné', 'Région', registration.region || 'Non renseignée'],
      ['Académie', registration.academy || registration.academie || 'Non renseignée', 'Établissement', registration.etablissement || 'Non renseigné']
    ]
  });
  startY = doc.lastAutoTable.finalY + 12;

  // --- SECTION 2: BIEN IMMOBILIER CHOISI ---
  startY = drawSectionTitle('BIEN IMMOBILIER CHOISI', startY);

  const typeBien = registration.typologie_choisie || order?.type_bien || registration.propertyType || 'Non renseigné';
  let surface = 'Non renseignée';
  if (typeBien.includes('F3')) surface = '84m²';
  else if (typeBien.includes('F4_R1')) surface = '135m²';
  else if (typeBien.includes('F4')) surface = '99m²';
  else if (typeBien.toLowerCase().includes('parcelle')) surface = '225m²';

  const regDate = registration.created ? new Date(registration.created).toLocaleDateString('fr-FR') : 'Non renseignée';

  const s2Body = [
    ['Programme', 'Ngolfagnick Tassette — Commune Notto Diobass, Thiès'],
    ['Type de bien', typeBien],
    ['Surface', surface],
    ['Statut dossier', registration.status || 'Nouveau'],
    ['Date inscription', regDate]
  ];

  if (order) {
    s2Body.push(['Numéro de commande', order.id || 'Non défini']);
    s2Body.push(['Date commande', order.created ? new Date(order.created).toLocaleDateString('fr-FR') : 'Non renseignée']);
  }

  doc.autoTable({
    startY: startY,
    margin: { left: margin, right: margin },
    theme: 'plain',
    styles: { fontSize: 10, cellPadding: 2, textColor: colors.text },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 60 },
      1: { cellWidth: 120 }
    },
    body: s2Body
  });
  startY = doc.lastAutoTable.finalY + 12;

  // --- SECTION 3: PIÈCES JUSTIFICATIVES ---
  startY = drawSectionTitle('PIÈCES JUSTIFICATIVES', startY);

  doc.setFontSize(9);
  doc.setTextColor(...colors.darkGray);
  doc.setFont("helvetica", "italic");
  doc.text('Pièces requises pour la demande de financement bancaire — Offre AM SA KER', margin, startY);
  startY += 6;

  const requiredDocs = [
    { name: 'CNI valide ou Passeport valide', keys: ['cni', 'passeport', 'identite', 'id', 'carte'] },
    { name: 'Justificatif de domicile < 3 mois', keys: ['domicile', 'residence', 'facture', 'senelec', 'sde', 'certificat'] },
    { name: '3 derniers bulletins de salaire', keys: ['bulletin', 'salaire', 'bulletins', 'slip', 'paie'] },
    { name: 'Accréditif CHUES', keys: ['accreditif', 'attestation', 'chues', 'membre'] }
  ];

  let docsProvidedCount = 0;
  const docsBody = requiredDocs.map(req => {
    const isProvided = documents && documents.some(d => {
      const title = (d.title || d.fileName || d.filename || d.name || '').toLowerCase();
      return req.keys.some(k => title.includes(k));
    });
    
    if (isProvided) docsProvidedCount++;
    
    return [
      req.name,
      isProvided ? 'Fourni' : 'Manquant',
      isProvided ? 'Vérifié (Généré par le système)' : 'À compléter par le client'
    ];
  });

  // Total row
  docsBody.push([
    { 
      content: `${docsProvidedCount} / 5 pièces fournies`, 
      colSpan: 3, 
      styles: { halign: 'right', fontStyle: 'bold', textColor: colors.text } 
    }
  ]);

  doc.autoTable({
    startY: startY,
    margin: { left: margin, right: margin },
    theme: 'grid',
    head: [['Document', 'Statut', 'Observations']],
    headStyles: { fillColor: [245, 245, 245], textColor: colors.text, fontStyle: 'bold', lineColor: [220, 220, 220] },
    styles: { fontSize: 10, cellPadding: 4, lineColor: [220, 220, 220] },
    columnStyles: {
      0: { cellWidth: 90 },
      1: { cellWidth: 35, fontStyle: 'bold' },
      2: { cellWidth: 57 }
    },
    body: docsBody,
    didParseCell: function(data) {
      if (data.section === 'body' && data.column.index === 1) {
        if (data.cell.raw === 'Fourni') {
          data.cell.styles.textColor = colors.green;
        } else if (data.cell.raw === 'Manquant') {
          data.cell.styles.textColor = colors.darkRed;
        }
      }
    }
  });
  startY = doc.lastAutoTable.finalY + 12;

  // --- SECTION 4: CONDITIONS DE FINANCEMENT BANCAIRE ---
  startY = drawSectionTitle('CONDITIONS DE FINANCEMENT BANCAIRE', startY);

  doc.setFontSize(9);
  doc.setTextColor(...colors.text);
  doc.setFont("helvetica", "normal");
  const introText = "Convention signée entre CHUES et CBAO Groupe Attijariwafa Bank le 07 janvier 2026 — Offre AM SA KER réservée aux fonctionnaires de l'éducation nationale.";
  const splitIntro = doc.splitTextToSize(introText, contentWidth);
  doc.text(splitIntro, margin, startY);
  startY += (splitIntro.length * 5) + 4;

  doc.autoTable({
    startY: startY,
    margin: { left: margin, right: margin },
    theme: 'plain',
    styles: { fontSize: 10, cellPadding: 2, textColor: colors.text },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 60 },
      1: { cellWidth: 120 }
    },
    body: [
      ["Taux d'intérêt", "6,8% (durée ≤ 15 ans) — 8% (15 à 25 ans)"],
      ["Financement", "Jusqu'à 100% du prix du bien"],
      ["Frais de dossier", "1% du montant financé"],
      ["Durée max terrain", "25 ans (300 mois)"],
      ["Durée max villa", "25 ans (300 mois)"]
    ]
  });
  startY = doc.lastAutoTable.finalY + 8;

  doc.setFontSize(8);
  doc.setTextColor(...colors.gray);
  doc.setFont("helvetica", "italic");
  const noteText = "Les mensualités et l'échéancier de remboursement sont gérés directement par la banque partenaire. CPI Immobilier ne perçoit pas les remboursements bancaires.";
  const splitNote = doc.splitTextToSize(noteText, contentWidth);
  doc.text(splitNote, margin, startY);

  // --- FOOTER (Applied to all pages) ---
  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    
    const footerY = pageHeight - 15;
    
    // Gold line above footer
    doc.setDrawColor(...colors.gold);
    doc.setLineWidth(0.5);
    doc.line(margin, footerY - 3, pageWidth - margin, footerY - 3);
    
    doc.setFontSize(8);
    doc.setTextColor(...colors.gray);
    doc.setFont("helvetica", "normal");
    
    // Left
    doc.text('CPI Immobilier — cpi@cpi-immobilier.com — +221 33 820 25 07', margin, footerY);
    // Center
    doc.text(`Page ${i} / ${pageCount}`, pageWidth / 2, footerY, { align: 'center' });
    // Right
    doc.text(`Document généré le ${dateStr} — Confidentiel`, pageWidth - margin, footerY, { align: 'right' });
  }

  // Format filename and save
  const safeName = clientName.replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_]/g, '');
  const yyyymmdd = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const filename = `Dossier_CPI_${safeName}_${yyyymmdd}.pdf`;
  
  doc.save(filename);
}
