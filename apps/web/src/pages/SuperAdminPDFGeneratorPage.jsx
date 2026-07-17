import React, { useState, useRef, useCallback } from 'react';
import { Helmet } from 'react-helmet';
import {
  FileText, FileCheck, Receipt, User, Search, ChevronRight,
  Download, Eye, Loader2, CheckCircle2, ArrowLeft, StickyNote,
  CreditCard, Hash, Building2,
} from 'lucide-react';
import { toast } from 'sonner';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

import pb from '@/lib/pocketbaseClient.js';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

// ─── Constants ────────────────────────────────────────────────────────────────

const PRIMARY = '#8B1A1A';
const GOLD = '#C8A96E';

const BIENS_OFFICIELS = {
  PARCELLE: { label: 'Parcelle 225m²', surface: 225, prix: 7500000 },
  F3:       { label: 'Villa F3 84m²',  surface: 84,  prix: 25000000 },
  F4:       { label: 'Villa F4 99m²',  surface: 99,  prix: 30000000 },
  F4_R1:    { label: 'Villa F4 R+1 135m²', surface: 135, prix: 38000000 },
};

const PAYMENT_METHODS = ['Virement bancaire', 'Chèque', 'Espèces', 'Mobile Money', 'Autre'];

const DOC_TYPES = [
  {
    id: 'attestation',
    label: "Attestation d'inscription",
    description: 'Certifie qu\'un client est bien inscrit au programme.',
    icon: FileCheck,
    requiresStatus: null,
  },
  {
    id: 'contrat',
    label: 'Contrat de réservation',
    description: 'Disponible pour les dossiers avec accord CBAO ou statut avancé.',
    icon: FileText,
    requiresStatus: ['Accord CBAO', 'Contrat signé — documents déposés', 'Commande créée'],
  },
  {
    id: 'recu',
    label: 'Reçu de paiement',
    description: 'Reçu officiel pour un paiement reçu.',
    icon: Receipt,
    requiresStatus: null,
  },
  {
    id: 'fiche',
    label: 'Fiche client complète',
    description: 'Récapitulatif complet du dossier client.',
    icon: User,
    requiresStatus: null,
  },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function genRef() {
  const year = new Date().getFullYear();
  const rand = Math.floor(10000 + Math.random() * 90000);
  return `REF-${year}-${rand}`;
}

function formatMontant(n) {
  if (!n && n !== 0) return '—';
  return Number(n).toLocaleString('fr-FR') + ' FCFA';
}

function fmtDate(str) {
  if (!str) return '—';
  try {
    return new Date(str).toLocaleDateString('fr-FR', {
      day: '2-digit', month: 'long', year: 'numeric',
    });
  } catch {
    return str;
  }
}

// ─── PDF builder ──────────────────────────────────────────────────────────────

function buildBasePDF(docTitle, refNum) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();

  // Header background
  doc.setFillColor(139, 26, 26);
  doc.rect(0, 0, W, 38, 'F');

  // Logo text
  doc.setTextColor(200, 169, 110);
  doc.setFontSize(20);
  doc.setFont('helvetica', 'bold');
  doc.text('CPI IMMOBILIER', 14, 16);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.text('Ngor, Lot N°8 à côté de la station Shell, Dakar', 14, 23);
  doc.text('Tél: +221 33 XXX XX XX  |  contact@cpi-immobilier.sn', 14, 29);
  doc.text('www.cpi-immobilier.sn', 14, 35);

  // Ref number top-right
  doc.setTextColor(200, 169, 110);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.text(refNum, W - 14, 16, { align: 'right' });

  // Document title bar
  doc.setFillColor(200, 169, 110);
  doc.rect(0, 42, W, 10, 'F');
  doc.setTextColor(139, 26, 26);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text(docTitle.toUpperCase(), W / 2, 49, { align: 'center' });

  // Reset text colour for body
  doc.setTextColor(40, 40, 40);

  return doc;
}

function addFooter(doc, pageNum) {
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();

  doc.setDrawColor(200, 169, 110);
  doc.setLineWidth(0.3);
  doc.line(14, H - 22, W - 14, H - 22);

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(120, 120, 120);
  doc.text(
    `Document généré le ${new Date().toLocaleDateString('fr-FR')} par CPI Immobilier`,
    14,
    H - 15,
  );
  doc.text(`Page ${pageNum}`, W - 14, H - 15, { align: 'right' });

  // Signature line
  doc.setFontSize(9);
  doc.setTextColor(60, 60, 60);
  doc.text('Signature & Cachet CPI Immobilier :', 14, H - 8);
  doc.setDrawColor(80, 80, 80);
  doc.line(80, H - 8, W - 14, H - 8);
}

function generateAttestationPDF(reg, notes) {
  const ref = genRef();
  const doc = buildBasePDF("Attestation d'inscription", ref);

  const fullName = `${reg.firstName || ''} ${reg.lastName || ''}`.trim();
  const programme = reg.programme || 'Programme CPI';
  const typologie = reg.typologieChoisie || reg.typologie_choisie || 'Non précisé';

  let y = 62;

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(40, 40, 40);

  const text =
    `Nous certifions que ${fullName} est bien inscrit(e) au programme "${programme}" ` +
    `pour un bien de type ${BIENS_OFFICIELS[typologie]?.label || typologie}. ` +
    `Date d'inscription : ${fmtDate(reg.created)}. Statut actuel : ${reg.status || '—'}.`;

  const lines = doc.splitTextToSize(text, 180);
  doc.text(lines, 14, y);
  y += lines.length * 6 + 8;

  // Client table
  doc.autoTable({
    startY: y,
    head: [['Champ', 'Valeur']],
    body: [
      ['Nom complet', fullName],
      ['Email', reg.email || '—'],
      ['Téléphone', reg.phone || '—'],
      ['Programme', programme],
      ['Bien choisi', BIENS_OFFICIELS[typologie]?.label || typologie],
      ['Statut dossier', reg.status || '—'],
      ['Date inscription', fmtDate(reg.created)],
      ['Référence dossier', reg.id || '—'],
    ],
    theme: 'grid',
    headStyles: { fillColor: [139, 26, 26], textColor: [255, 255, 255] },
    alternateRowStyles: { fillColor: [253, 248, 245] },
    styles: { fontSize: 9 },
    margin: { left: 14, right: 14 },
  });

  y = doc.lastAutoTable.finalY + 10;

  if (notes && notes.trim()) {
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bolditalic');
    doc.text('Notes additionnelles :', 14, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    const noteLines = doc.splitTextToSize(notes, 180);
    doc.text(noteLines, 14, y);
  }

  addFooter(doc, 1);
  return doc;
}

function generateContratPDF(reg, notes) {
  const ref = genRef();
  const doc = buildBasePDF('Contrat de réservation', ref);

  const fullName = `${reg.firstName || ''} ${reg.lastName || ''}`.trim();
  const typologie = reg.typologieChoisie || reg.typologie_choisie || '';
  const bien = BIENS_OFFICIELS[typologie] || { label: typologie, surface: '—', prix: 0 };
  const programme = reg.programme || 'Programme CPI';

  let y = 62;

  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(139, 26, 26);
  doc.text('1. PARTIES DU CONTRAT', 14, y);
  y += 6;

  doc.autoTable({
    startY: y,
    head: [['Informations client', 'Détails']],
    body: [
      ['Nom complet', fullName],
      ['Email', reg.email || '—'],
      ['Téléphone', reg.phone || '—'],
      ['Adresse', reg.address || '—'],
      ['Pièce d\'identité', reg.cni || reg.passport || '—'],
    ],
    theme: 'grid',
    headStyles: { fillColor: [139, 26, 26], textColor: [255, 255, 255] },
    alternateRowStyles: { fillColor: [253, 248, 245] },
    styles: { fontSize: 9 },
    margin: { left: 14, right: 14 },
  });

  y = doc.lastAutoTable.finalY + 8;
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(139, 26, 26);
  doc.text('2. BIEN RÉSERVÉ', 14, y);
  y += 6;

  doc.autoTable({
    startY: y,
    head: [['Caractéristiques', 'Détails']],
    body: [
      ['Programme', programme],
      ['Type de bien', bien.label || '—'],
      ['Surface', bien.surface ? `${bien.surface} m²` : '—'],
      ['Prix de vente', formatMontant(bien.prix)],
      ['Référence interne', reg.id || '—'],
    ],
    theme: 'grid',
    headStyles: { fillColor: [200, 169, 110], textColor: [139, 26, 26] },
    alternateRowStyles: { fillColor: [253, 252, 248] },
    styles: { fontSize: 9 },
    margin: { left: 14, right: 14 },
  });

  y = doc.lastAutoTable.finalY + 8;
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(139, 26, 26);
  doc.text('3. MODALITÉS DE PAIEMENT', 14, y);
  y += 6;

  doc.autoTable({
    startY: y,
    body: [
      ['Prix total', formatMontant(bien.prix)],
      ['Apport initial (30%)', formatMontant(Math.round(bien.prix * 0.3))],
      ['Solde restant (70%)', formatMontant(Math.round(bien.prix * 0.7))],
      ['Financement', 'Crédit CBAO / Fonds propres'],
    ],
    theme: 'striped',
    styles: { fontSize: 9 },
    margin: { left: 14, right: 14 },
  });

  y = doc.lastAutoTable.finalY + 8;
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(139, 26, 26);
  doc.text('4. CLAUSES DE RÉSERVATION', 14, y);
  y += 6;

  const clauses = [
    '1. En cas d\'annulation par le client dans les 30 jours suivant la signature, l\'apport initial sera retenu à hauteur de 10% à titre d\'indemnité d\'immobilisation.',
    '2. Le paiement du solde doit intervenir conformément au calendrier de paiement établi conjointement. Tout retard entraînera des pénalités de 1,5% par mois.',
    '3. La livraison est estimée selon le calendrier du chantier. Des délais de grâce de 3 mois peuvent s\'appliquer sans que cela constitue une faute contractuelle.',
  ];

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(40, 40, 40);
  clauses.forEach((clause) => {
    const lines = doc.splitTextToSize(clause, 180);
    doc.text(lines, 14, y);
    y += lines.length * 5 + 3;
  });

  if (notes && notes.trim()) {
    y += 4;
    doc.setFont('helvetica', 'bolditalic');
    doc.text('Notes additionnelles :', 14, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    const noteLines = doc.splitTextToSize(notes, 180);
    doc.text(noteLines, 14, y);
  }

  addFooter(doc, 1);
  return doc;
}

function generateRecuPDF(reg, amount, paymentMethod, reference) {
  const ref = genRef();
  const doc = buildBasePDF('Reçu de paiement', ref);

  const fullName = `${reg.firstName || ''} ${reg.lastName || ''}`.trim();
  const programme = reg.programme || 'Programme CPI';
  const typologie = reg.typologieChoisie || reg.typologie_choisie || '';

  let y = 62;

  // Amount box
  doc.setFillColor(253, 248, 245);
  doc.setDrawColor(200, 169, 110);
  doc.setLineWidth(0.5);
  doc.roundedRect(14, y, 182, 24, 2, 2, 'FD');
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(139, 26, 26);
  doc.text('MONTANT REÇU', 105, y + 8, { align: 'center' });
  doc.setFontSize(18);
  doc.setTextColor(40, 40, 40);
  doc.text(formatMontant(amount), 105, y + 19, { align: 'center' });

  y += 32;

  doc.autoTable({
    startY: y,
    head: [['Détails du paiement', '']],
    body: [
      ['Payé par', fullName],
      ['Email', reg.email || '—'],
      ['Téléphone', reg.phone || '—'],
      ['Pour le programme', programme],
      ['Type de bien', BIENS_OFFICIELS[typologie]?.label || typologie || '—'],
      ['Mode de paiement', paymentMethod || '—'],
      ['Référence paiement', reference || '—'],
      ['Date du paiement', fmtDate(new Date().toISOString())],
      ['Référence dossier', reg.id || '—'],
    ],
    theme: 'grid',
    headStyles: { fillColor: [139, 26, 26], textColor: [255, 255, 255] },
    alternateRowStyles: { fillColor: [253, 248, 245] },
    styles: { fontSize: 9 },
    margin: { left: 14, right: 14 },
  });

  addFooter(doc, 1);
  return doc;
}

function generateFichePDF(reg) {
  const ref = genRef();
  const doc = buildBasePDF('Fiche client complète', ref);

  const fullName = `${reg.firstName || ''} ${reg.lastName || ''}`.trim();
  const typologie = reg.typologieChoisie || reg.typologie_choisie || '';

  let y = 62;

  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(139, 26, 26);
  doc.text('INFORMATIONS PERSONNELLES', 14, y);
  y += 6;

  doc.autoTable({
    startY: y,
    body: [
      ['Nom complet', fullName],
      ['Email', reg.email || '—'],
      ['Téléphone', reg.phone || '—'],
      ['Adresse', reg.address || '—'],
      ['Pièce d\'identité', reg.cni || reg.passport || '—'],
      ['Profession', reg.profession || '—'],
      ['Employeur', reg.employeur || '—'],
      ['Revenu mensuel', reg.revenuMensuel ? formatMontant(reg.revenuMensuel) : '—'],
    ],
    theme: 'grid',
    alternateRowStyles: { fillColor: [253, 248, 245] },
    styles: { fontSize: 9 },
    margin: { left: 14, right: 14 },
  });

  y = doc.lastAutoTable.finalY + 8;
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(139, 26, 26);
  doc.text('DOSSIER ET PROGRAMME', 14, y);
  y += 6;

  doc.autoTable({
    startY: y,
    body: [
      ['Programme', reg.programme || '—'],
      ['Bien choisi', BIENS_OFFICIELS[typologie]?.label || typologie || '—'],
      ['Prix du bien', BIENS_OFFICIELS[typologie]?.prix ? formatMontant(BIENS_OFFICIELS[typologie].prix) : '—'],
      ['Surface', BIENS_OFFICIELS[typologie]?.surface ? `${BIENS_OFFICIELS[typologie].surface} m²` : '—'],
      ['Statut dossier', reg.status || '—'],
      ['Date inscription', fmtDate(reg.created)],
      ['Dernière mise à jour', fmtDate(reg.updated)],
      ['ID dossier', reg.id || '—'],
    ],
    theme: 'grid',
    alternateRowStyles: { fillColor: [253, 252, 248] },
    styles: { fontSize: 9 },
    margin: { left: 14, right: 14 },
  });

  y = doc.lastAutoTable.finalY + 8;

  // Extra fields if present
  const extraFields = [];
  if (reg.parrain) extraFields.push(['Parrain', reg.parrain]);
  if (reg.apport) extraFields.push(['Apport initial', formatMontant(reg.apport)]);
  if (reg.banque) extraFields.push(['Banque', reg.banque]);
  if (reg.notes) extraFields.push(['Notes', reg.notes]);

  if (extraFields.length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(139, 26, 26);
    doc.text('INFORMATIONS COMPLÉMENTAIRES', 14, y);
    y += 6;

    doc.autoTable({
      startY: y,
      body: extraFields,
      theme: 'grid',
      alternateRowStyles: { fillColor: [253, 248, 245] },
      styles: { fontSize: 9 },
      margin: { left: 14, right: 14 },
    });
  }

  addFooter(doc, 1);
  return doc;
}

// ─── Step indicators ──────────────────────────────────────────────────────────

function StepIndicator({ step, current }) {
  const done = current > step;
  const active = current === step;
  return (
    <div className="flex items-center gap-1.5">
      <div
        className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold transition-colors ${
          done
            ? 'text-white'
            : active
            ? 'text-white'
            : 'bg-gray-100 text-gray-400'
        }`}
        style={done || active ? { backgroundColor: PRIMARY } : {}}
      >
        {done ? <CheckCircle2 className="w-4 h-4" /> : step}
      </div>
      <span
        className={`text-sm font-medium ${active ? 'text-gray-900' : done ? 'text-gray-500' : 'text-gray-400'}`}
      >
        {step === 1 && 'Type'}
        {step === 2 && 'Client'}
        {step === 3 && 'Détails'}
        {step === 4 && 'Générer'}
      </span>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function SuperAdminPDFGeneratorPage() {
  const [step, setStep] = useState(1);

  // Step 1
  const [selectedType, setSelectedType] = useState(null);

  // Step 2
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [selectedReg, setSelectedReg] = useState(null);

  // Step 3
  const [notes, setNotes] = useState('');
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [paymentRef, setPaymentRef] = useState('');

  // Step 4
  const [generating, setGenerating] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [pdfBlob, setPdfBlob] = useState(null);

  const searchTimer = useRef(null);

  // ── Search ──────────────────────────────────────────────────────────────────

  const handleSearch = useCallback(
    async (q) => {
      const query = q.trim();
      if (query.length < 2) {
        setSearchResults([]);
        return;
      }
      setSearching(true);
      try {
        const filter = `firstName ~ "${query}" || lastName ~ "${query}" || email ~ "${query}"`;
        const results = await pb.collection('registrations').getList(1, 15, {
          filter,
          sort: '-created',
          $autoCancel: false,
        });
        setSearchResults(results.items);
      } catch (e) {
        console.warn('[PDF] search error:', e);
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    },
    [],
  );

  const onSearchChange = (e) => {
    const val = e.target.value;
    setSearchQuery(val);
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => handleSearch(val), 350);
  };

  // ── Generate ────────────────────────────────────────────────────────────────

  const handleGenerate = async () => {
    if (!selectedReg || !selectedType) return;

    setGenerating(true);
    setPreviewUrl(null);
    setPdfBlob(null);

    try {
      let jsdoc;
      if (selectedType === 'attestation') {
        jsdoc = generateAttestationPDF(selectedReg, notes);
      } else if (selectedType === 'contrat') {
        jsdoc = generateContratPDF(selectedReg, notes);
      } else if (selectedType === 'recu') {
        if (!amount) {
          toast.error('Veuillez saisir le montant.');
          setGenerating(false);
          return;
        }
        jsdoc = generateRecuPDF(selectedReg, amount, paymentMethod, paymentRef);
      } else {
        jsdoc = generateFichePDF(selectedReg);
      }

      const blob = jsdoc.output('blob');
      const url = URL.createObjectURL(blob);
      setPreviewUrl(url);
      setPdfBlob(blob);

      // Store in documents_client
      const docTypeLabel = DOC_TYPES.find((d) => d.id === selectedType)?.label || selectedType;
      try {
        await pb.collection('documents_client').create(
          {
            client_id: selectedReg.userId || selectedReg.user,
            registration_id: selectedReg.id,
            nom: docTypeLabel,
            type: 'admin_generated',
            statut: 'valide',
          },
          { $autoCancel: false },
        );
      } catch (storeErr) {
        console.warn('[PDF] store record error:', storeErr);
      }

      toast.success('PDF généré avec succès.');
    } catch (e) {
      console.error('[PDF] generation error:', e);
      toast.error('Erreur lors de la génération du PDF.');
    } finally {
      setGenerating(false);
    }
  };

  const handleDownload = () => {
    if (!pdfBlob) return;
    const fullName = `${selectedReg?.firstName || ''}_${selectedReg?.lastName || ''}`.trim();
    const label = DOC_TYPES.find((d) => d.id === selectedType)?.label?.replace(/ /g, '_') || 'document';
    const filename = `CPI_${label}_${fullName}_${Date.now()}.pdf`;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(pdfBlob);
    a.download = filename;
    a.click();
  };

  const handlePreview = () => {
    if (previewUrl) window.open(previewUrl, '_blank');
  };

  const reset = () => {
    setStep(1);
    setSelectedType(null);
    setSelectedReg(null);
    setSearchQuery('');
    setSearchResults([]);
    setNotes('');
    setAmount('');
    setPaymentMethod('');
    setPaymentRef('');
    setPreviewUrl(null);
    setPdfBlob(null);
  };

  // ── Derived ──────────────────────────────────────────────────────────────────

  const selectedDocDef = DOC_TYPES.find((d) => d.id === selectedType);
  const canProceedStep1 = !!selectedType;
  const canProceedStep2 = !!selectedReg;
  const canProceedStep3 =
    selectedType !== 'recu' || (amount && paymentMethod);

  // ── Render ────────────────────────────────────────────────────────────────────

  return (
    <>
      <Helmet>
        <title>Générateur PDF | SuperAdmin</title>
      </Helmet>

      <div className="p-6 space-y-6 max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg" style={{ backgroundColor: PRIMARY }}>
            <FileText className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold" style={{ color: PRIMARY }}>
              Générateur de Documents PDF
            </h1>
            <p className="text-sm text-gray-500">
              Créez des documents officiels CPI Immobilier pour vos clients
            </p>
          </div>
        </div>

        {/* Step indicators */}
        <div className="flex items-center gap-4 py-3 px-4 bg-gray-50 rounded-xl border border-gray-200 flex-wrap">
          {[1, 2, 3, 4].map((s, idx) => (
            <React.Fragment key={s}>
              <StepIndicator step={s} current={step} />
              {idx < 3 && (
                <ChevronRight className="w-4 h-4 text-gray-300 hidden sm:block" />
              )}
            </React.Fragment>
          ))}
        </div>

        {/* ── Step 1: Document type ─────────────────────────────────────── */}
        {step === 1 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-800">
              Choisissez le type de document
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {DOC_TYPES.map((dt) => {
                const Icon = dt.icon;
                const active = selectedType === dt.id;
                return (
                  <button
                    key={dt.id}
                    onClick={() => setSelectedType(dt.id)}
                    className={`text-left p-5 rounded-xl border-2 transition-all flex gap-4 items-start ${
                      active
                        ? 'border-[#8B1A1A] bg-red-50'
                        : 'border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    <div
                      className="p-2.5 rounded-lg shrink-0"
                      style={{ backgroundColor: active ? PRIMARY : '#F3F4F6' }}
                    >
                      <Icon
                        className="w-5 h-5"
                        style={{ color: active ? '#fff' : '#6B7280' }}
                      />
                    </div>
                    <div>
                      <p
                        className={`font-semibold text-sm ${active ? 'text-[#8B1A1A]' : 'text-gray-800'}`}
                      >
                        {dt.label}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">{dt.description}</p>
                      {dt.requiresStatus && (
                        <Badge className="mt-2 text-xs bg-amber-100 text-amber-800 border-amber-200">
                          Accord CBAO requis
                        </Badge>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
            <div className="flex justify-end pt-2">
              <Button
                disabled={!canProceedStep1}
                onClick={() => setStep(2)}
                style={canProceedStep1 ? { backgroundColor: PRIMARY } : {}}
                className="text-white"
              >
                Suivant — Sélectionner un client
                <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </div>
        )}

        {/* ── Step 2: Client search ──────────────────────────────────────── */}
        {step === 2 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setStep(1)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <h2 className="text-lg font-semibold text-gray-800">
                Rechercher un client
              </h2>
            </div>

            {/* Selected doc badge */}
            {selectedDocDef && (
              <div className="flex items-center gap-2 px-3 py-2 bg-red-50 rounded-lg border border-red-100 w-fit">
                <selectedDocDef.icon className="w-4 h-4" style={{ color: PRIMARY }} />
                <span className="text-sm font-medium" style={{ color: PRIMARY }}>
                  {selectedDocDef.label}
                </span>
              </div>
            )}

            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                className="pl-9"
                placeholder="Rechercher par nom ou email…"
                value={searchQuery}
                onChange={onSearchChange}
              />
            </div>

            {searching && (
              <div className="flex items-center gap-2 text-gray-500 text-sm py-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                Recherche en cours…
              </div>
            )}

            {searchResults.length > 0 && (
              <div className="border border-gray-200 rounded-xl overflow-hidden divide-y divide-gray-100">
                {searchResults.map((reg) => {
                  const isEligible =
                    !selectedDocDef?.requiresStatus ||
                    selectedDocDef.requiresStatus.includes(reg.status);
                  const active = selectedReg?.id === reg.id;
                  return (
                    <button
                      key={reg.id}
                      disabled={!isEligible}
                      onClick={() => setSelectedReg(reg)}
                      className={`w-full text-left px-4 py-3 flex items-center justify-between gap-3 transition-colors ${
                        active
                          ? 'bg-red-50'
                          : isEligible
                          ? 'hover:bg-gray-50'
                          : 'opacity-50 cursor-not-allowed bg-gray-50'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0"
                          style={{ backgroundColor: active ? PRIMARY : '#9CA3AF' }}
                        >
                          {(reg.firstName?.[0] || '?').toUpperCase()}
                        </div>
                        <div>
                          <p className="font-medium text-sm text-gray-800">
                            {reg.firstName} {reg.lastName}
                          </p>
                          <p className="text-xs text-gray-500">{reg.email}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Badge className="text-xs bg-gray-100 text-gray-700 border-none">
                          {reg.status || 'N/A'}
                        </Badge>
                        {!isEligible && (
                          <span className="text-xs text-amber-600">Statut insuffisant</span>
                        )}
                        {active && <CheckCircle2 className="w-4 h-4 text-[#8B1A1A]" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {searchQuery.length >= 2 && !searching && searchResults.length === 0 && (
              <p className="text-sm text-gray-500 text-center py-4">
                Aucun client trouvé pour « {searchQuery} »
              </p>
            )}

            {selectedReg && (
              <Card className="border-green-200 bg-green-50">
                <CardContent className="py-3 px-4 flex items-center gap-3">
                  <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0" />
                  <div>
                    <p className="font-medium text-green-900 text-sm">
                      Client sélectionné : {selectedReg.firstName} {selectedReg.lastName}
                    </p>
                    <p className="text-xs text-green-700">{selectedReg.email}</p>
                  </div>
                </CardContent>
              </Card>
            )}

            <div className="flex justify-between pt-2">
              <Button variant="outline" onClick={() => setStep(1)}>
                <ArrowLeft className="w-4 h-4 mr-1" />
                Retour
              </Button>
              <Button
                disabled={!canProceedStep2}
                onClick={() => setStep(3)}
                style={canProceedStep2 ? { backgroundColor: PRIMARY } : {}}
                className="text-white"
              >
                Suivant — Informations complémentaires
                <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </div>
        )}

        {/* ── Step 3: Additional inputs ──────────────────────────────────── */}
        {step === 3 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setStep(2)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <h2 className="text-lg font-semibold text-gray-800">
                Informations complémentaires
              </h2>
            </div>

            {/* Summary */}
            <div className="flex flex-wrap gap-3 py-2">
              <div className="flex items-center gap-2 px-3 py-1.5 bg-red-50 rounded-lg border border-red-100">
                {selectedDocDef && <selectedDocDef.icon className="w-3.5 h-3.5" style={{ color: PRIMARY }} />}
                <span className="text-xs font-medium" style={{ color: PRIMARY }}>
                  {selectedDocDef?.label}
                </span>
              </div>
              <div className="flex items-center gap-2 px-3 py-1.5 bg-gray-50 rounded-lg border border-gray-200">
                <User className="w-3.5 h-3.5 text-gray-500" />
                <span className="text-xs text-gray-700">
                  {selectedReg?.firstName} {selectedReg?.lastName}
                </span>
              </div>
            </div>

            {/* Reçu-specific inputs */}
            {selectedType === 'recu' && (
              <div className="space-y-4 p-4 rounded-xl border border-gray-200 bg-gray-50">
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1.5 block">
                    Montant (FCFA) <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                      className="pl-9"
                      type="number"
                      placeholder="Ex: 7500000"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1.5 block">
                    Mode de paiement <span className="text-red-500">*</span>
                  </label>
                  <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                    <SelectTrigger>
                      <SelectValue placeholder="Sélectionner un mode…" />
                    </SelectTrigger>
                    <SelectContent>
                      {PAYMENT_METHODS.map((m) => (
                        <SelectItem key={m} value={m}>{m}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1.5 block">
                    Référence paiement
                  </label>
                  <div className="relative">
                    <Hash className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                      className="pl-9"
                      placeholder="Ex: VIR-2024-001"
                      value={paymentRef}
                      onChange={(e) => setPaymentRef(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Notes field (all types except recu, optional) */}
            {selectedType !== 'recu' && (
              <div>
                <label className="text-sm font-medium text-gray-700 mb-1.5 block">
                  <StickyNote className="w-4 h-4 inline mr-1" />
                  Notes additionnelles (optionnel)
                </label>
                <Textarea
                  placeholder="Ajoutez des notes ou précisions qui apparaîtront sur le document…"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={4}
                  className="resize-none"
                />
              </div>
            )}

            <div className="flex justify-between pt-2">
              <Button variant="outline" onClick={() => setStep(2)}>
                <ArrowLeft className="w-4 h-4 mr-1" />
                Retour
              </Button>
              <Button
                disabled={!canProceedStep3}
                onClick={() => setStep(4)}
                style={canProceedStep3 ? { backgroundColor: PRIMARY } : {}}
                className="text-white"
              >
                Suivant — Générer le PDF
                <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </div>
        )}

        {/* ── Step 4: Generate & download ────────────────────────────────── */}
        {step === 4 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setStep(3)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <h2 className="text-lg font-semibold text-gray-800">
                Aperçu &amp; téléchargement
              </h2>
            </div>

            {/* Summary card */}
            <Card className="border-gray-200">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold text-gray-700">
                  Récapitulatif
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
                <div>
                  <p className="text-xs text-gray-500">Type</p>
                  <p className="font-medium">{selectedDocDef?.label}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Client</p>
                  <p className="font-medium">
                    {selectedReg?.firstName} {selectedReg?.lastName}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Programme</p>
                  <p className="font-medium">{selectedReg?.programme || '—'}</p>
                </div>
                {selectedType === 'recu' && (
                  <div>
                    <p className="text-xs text-gray-500">Montant</p>
                    <p className="font-medium">{formatMontant(amount)}</p>
                  </div>
                )}
                <div>
                  <p className="text-xs text-gray-500">Statut dossier</p>
                  <p className="font-medium">{selectedReg?.status || '—'}</p>
                </div>
              </CardContent>
            </Card>

            {/* Action buttons */}
            <div className="flex flex-wrap gap-3">
              <Button
                onClick={handleGenerate}
                disabled={generating}
                className="text-white"
                style={{ backgroundColor: PRIMARY }}
              >
                {generating ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Génération…
                  </>
                ) : (
                  <>
                    <FileText className="w-4 h-4 mr-2" />
                    Générer le PDF
                  </>
                )}
              </Button>

              {previewUrl && (
                <>
                  <Button variant="outline" onClick={handlePreview}>
                    <Eye className="w-4 h-4 mr-2" />
                    Aperçu (nouvel onglet)
                  </Button>
                  <Button
                    variant="outline"
                    onClick={handleDownload}
                    className="border-[#C8A96E] text-[#8B1A1A] hover:bg-amber-50"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Télécharger
                  </Button>
                </>
              )}
            </div>

            {previewUrl && (
              <div
                className="rounded-xl p-4 border text-sm font-medium flex items-center gap-2"
                style={{ backgroundColor: '#f0fdf4', borderColor: '#86efac', color: '#166534' }}
              >
                <CheckCircle2 className="w-5 h-5" />
                PDF généré et enregistré dans le dossier client.
              </div>
            )}

            <div className="flex justify-between pt-2">
              <Button variant="outline" onClick={() => setStep(3)}>
                <ArrowLeft className="w-4 h-4 mr-1" />
                Retour
              </Button>
              <Button
                variant="outline"
                onClick={reset}
                className="border-gray-300"
              >
                Nouveau document
              </Button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
