
import React, { useState, useEffect, useCallback } from 'react';
import { Helmet } from 'react-helmet';
import { Link } from 'react-router-dom';
import {
  CreditCard, CheckCircle2, Clock, AlertTriangle, Loader2,
  ArrowRight, CalendarDays, TrendingDown, RefreshCw, Download
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import pb from '@/lib/pocketbaseClient.js';
import { useAuth } from '@/contexts/AuthContext.jsx';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

const formatCurrency = (amount) =>
  new Intl.NumberFormat('fr-SN', { style: 'currency', currency: 'XOF', maximumFractionDigits: 0 }).format(amount || 0);

const formatDate = (d) => d ? new Date(d).toLocaleDateString('fr-FR') : '-';

const generateReceiptPDF = (echeance, clientName, order) => {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const year = new Date().getFullYear();
  const ref = `REC-${year}-${Math.floor(10000 + Math.random() * 90000)}`;

  // Header background strip
  doc.setFillColor(139, 26, 26);
  doc.rect(0, 0, 210, 38, 'F');

  // Company name
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  doc.text('CPI IMMOBILIER', 14, 16);

  // Address
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text('Dakar, Sénégal  |  cpi-chues.com', 14, 24);

  // Gold separator line
  doc.setDrawColor(200, 169, 110);
  doc.setLineWidth(1);
  doc.line(14, 30, 196, 30);

  // Receipt title
  doc.setTextColor(139, 26, 26);
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('REÇU DE PAIEMENT', 105, 52, { align: 'center' });

  // Reference
  doc.setFontSize(10);
  doc.setTextColor(100, 100, 100);
  doc.setFont('helvetica', 'normal');
  doc.text(`Référence : ${ref}`, 105, 60, { align: 'center' });

  // Separator
  doc.setDrawColor(220, 220, 220);
  doc.setLineWidth(0.5);
  doc.line(14, 65, 196, 65);

  // Table
  doc.autoTable({
    startY: 70,
    head: [['Champ', 'Valeur']],
    body: [
      ['Client', clientName || '—'],
      ['Montant', formatCurrency(echeance.mensualite_totale)],
      ['Date de paiement', formatDate(echeance.date_paiement || echeance.date_echeance)],
      ['Numéro échéance', `N° ${echeance.numero_echeance || '—'}`],
      ['Programme', order?.programName || '—'],
      ['Ordre / Commande', order?.lotReference ? `Lot ${order.lotReference}` : (order?.id || '—')],
    ],
    headStyles: { fillColor: [139, 26, 26], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [252, 248, 244] },
    styles: { fontSize: 11, cellPadding: 5 },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 65 } },
    margin: { left: 14, right: 14 },
  });

  const finalY = doc.lastAutoTable.finalY || 140;

  // Signature block
  doc.setDrawColor(180, 180, 180);
  doc.line(14, finalY + 20, 80, finalY + 20);
  doc.setFontSize(9);
  doc.setTextColor(120, 120, 120);
  doc.text('Signature / Cachet CPI Immobilier', 14, finalY + 26);

  // Footer
  doc.setFillColor(245, 242, 238);
  doc.rect(0, 272, 210, 25, 'F');
  doc.setFontSize(8);
  doc.setTextColor(100, 100, 100);
  doc.text(
    'Document généré automatiquement par CPI Immobilier - cpi-chues.com',
    105, 282, { align: 'center' }
  );
  doc.text(`Généré le ${new Date().toLocaleDateString('fr-FR')}`, 105, 289, { align: 'center' });

  // Open in new tab
  const blob = doc.output('blob');
  const url = URL.createObjectURL(blob);
  window.open(url, '_blank');
};

const ClientPaiementsPage = () => {
  const { currentUser } = useAuth();
  const [orders, setOrders]       = useState([]);
  const [echeances, setEcheances] = useState([]);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState(null);

  const load = useCallback(async () => {
    if (!currentUser?.id) { setLoading(false); return; }
    setLoading(true);
    setError(null);
    try {
      // Get user's registration
      const reg = await pb.collection('registrations')
        .getFirstListItem(`userId="${currentUser.id}"`, { $autoCancel: false })
        .catch(() => null);

      if (!reg) { setLoading(false); return; }

      // Get orders for this registration
      const orderRecords = await pb.collection('orders').getFullList({
        filter: `registrationId="${reg.id}"`,
        $autoCancel: false,
      }).catch(() => []);
      setOrders(orderRecords);

      // Get all echeancier entries for each order
      if (orderRecords.length > 0) {
        const filterParts = orderRecords.map(o => `order_id="${o.id}"`).join(' || ');
        const echRecords = await pb.collection('echeancier').getFullList({
          filter: filterParts,
          sort: 'date_echeance',
          $autoCancel: false,
        }).catch(() => []);
        setEcheances(echRecords);
      }
    } catch (e) {
      console.error('[ClientPaiementsPage]', e);
      setError("Impossible de charger vos informations de paiement.");
    } finally {
      setLoading(false);
    }
  }, [currentUser?.id]);

  useEffect(() => { load(); }, [load]);

  const paidEcheances   = echeances.filter(e => e.statut === 'Payé');
  const lateEcheances   = echeances.filter(e => e.statut === 'Retard');
  const pendingEcheances = echeances.filter(e => e.statut === 'À payer');

  const paidAmount    = paidEcheances.reduce((s, e) => s + (e.mensualite_totale || 0), 0);
  const remainingAmount = [...lateEcheances, ...pendingEcheances]
    .reduce((s, e) => s + (e.mensualite_totale || 0), 0);

  // Next echeance to pay
  const nextEcheance = [...lateEcheances, ...pendingEcheances]
    .sort((a, b) => new Date(a.date_echeance) - new Date(b.date_echeance))[0];

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 gap-3">
        <Loader2 className="animate-spin text-primary" size={28} />
        <span className="text-muted-foreground">Chargement...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center gap-4">
        <AlertTriangle className="text-destructive" size={36} />
        <p className="text-foreground font-semibold">{error}</p>
        <Button onClick={load} variant="outline" className="gap-2">
          <RefreshCw size={16} /> Réessayer
        </Button>
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="space-y-8 animate-in fade-in duration-500">
        <Helmet><title>Mes Paiements | CPI Immobilier</title></Helmet>
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Mes Paiements</h1>
          <p className="text-muted-foreground mt-2">Suivi de vos remboursements</p>
        </div>
        <Card className="border-dashed border-2">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <CreditCard className="text-muted-foreground opacity-30 mb-4" size={48} />
            <p className="font-semibold text-foreground mb-2">Aucune commande active</p>
            <p className="text-muted-foreground text-sm max-w-sm">
              Vos informations de paiement s'afficheront ici une fois votre commande validée et votre crédit accordé par la CBAO.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Overdue = statut Retard, OR date_echeance < today and not Payé
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const overdueEcheances = echeances.filter(e => {
    if (e.statut === 'Payé') return false;
    if (e.statut === 'Retard') return true;
    if (e.date_echeance) {
      const due = new Date(e.date_echeance);
      due.setHours(0, 0, 0, 0);
      return due < today;
    }
    return false;
  });
  const overdueTotal = overdueEcheances.reduce((s, e) => s + (e.mensualite_totale || 0), 0);

  return (
    <div className="space-y-8 animate-in fade-in duration-500 max-w-4xl mx-auto pb-16">
      <Helmet><title>Mes Paiements | CPI Immobilier</title></Helmet>

      {/* ── Overdue alert banner ── */}
      {overdueEcheances.length > 0 && (
        <div className="bg-red-50 border border-red-300 rounded-xl p-4 flex items-start gap-3 shadow-sm">
          <AlertTriangle className="text-red-600 shrink-0 mt-0.5" size={20} />
          <div className="flex-1">
            <p className="font-semibold text-red-800">
              {overdueEcheances.length} échéance{overdueEcheances.length > 1 ? 's' : ''} en retard
            </p>
            <p className="text-sm text-red-700 mt-0.5">
              Montant total en souffrance : <strong>{formatCurrency(overdueTotal)}</strong>
              {' '}— Régularisez votre situation auprès de la CBAO dès que possible pour éviter des pénalités.
            </p>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Mes Paiements</h1>
          <p className="text-muted-foreground mt-1">Suivi de vos remboursements CBAO</p>
        </div>
        <Button variant="ghost" size="icon" onClick={load}>
          <RefreshCw size={16} />
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Échéances payées', value: paidEcheances.length,   color: 'green',  icon: CheckCircle2 },
          { label: 'À venir',          value: pendingEcheances.length, color: 'blue',   icon: Clock },
          { label: 'En retard',        value: lateEcheances.length,    color: lateEcheances.length > 0 ? 'red' : 'gray', icon: AlertTriangle },
          { label: 'Reste à payer',    value: formatCurrency(remainingAmount), color: 'purple', icon: TrendingDown },
        ].map(({ label, value, color, icon: Icon }) => (
          <Card key={label} className="shadow-sm">
            <CardContent className="p-4 flex items-center gap-3">
              <div className={`w-10 h-10 rounded-lg bg-${color}-100 flex items-center justify-center shrink-0`}>
                <Icon className={`text-${color}-600`} size={20} />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className="font-bold text-foreground truncate">{value}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Next payment alert */}
      {nextEcheance && (
        <Card className={`shadow-sm border ${lateEcheances.length > 0 ? 'border-red-200 bg-red-50/40' : 'border-blue-200 bg-blue-50/40'}`}>
          <CardContent className="p-4 flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              <CalendarDays className={lateEcheances.length > 0 ? 'text-red-600' : 'text-blue-600'} size={20} />
              <div>
                <p className="text-sm font-semibold text-foreground">
                  {lateEcheances.length > 0 ? '⚠ Paiement en retard' : 'Prochaine échéance'}
                </p>
                <p className="text-sm text-muted-foreground">
                  Échéance n°{nextEcheance.numero_echeance} — {formatDate(nextEcheance.date_echeance)} — {formatCurrency(nextEcheance.mensualite_totale)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Progress */}
      {echeances.length > 0 && (
        <Card className="shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">Progression</span>
              <span className="text-sm font-bold text-primary">
                {Math.round((paidEcheances.length / echeances.length) * 100)}%
              </span>
            </div>
            <div className="h-2.5 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-primary rounded-full transition-all duration-500"
                style={{ width: `${(paidEcheances.length / echeances.length) * 100}%` }}
              />
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              {paidEcheances.length}/{echeances.length} échéances — Payé : {formatCurrency(paidAmount)}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Orders with links to echeancier */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-foreground">Mes commandes</h2>
        {orders.map(order => {
          const orderEch = echeances.filter(e => e.order_id === order.id);
          const orderPaid = orderEch.filter(e => e.statut === 'Payé').length;
          const orderLate = orderEch.filter(e => e.statut === 'Retard').length;
          return (
            <Card key={order.id} className="shadow-sm hover:shadow-md transition-shadow">
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div className="space-y-1">
                    <p className="font-bold text-foreground">{order.programName || 'Programme'}</p>
                    <p className="text-sm text-muted-foreground capitalize">
                      {order.type_bien?.replace('_', ' ')} {order.lotReference ? `· Lot ${order.lotReference}` : ''}
                    </p>
                    <div className="flex items-center gap-2 pt-1 flex-wrap">
                      <Badge variant="outline" className="text-xs">
                        {orderEch.length} échéances
                      </Badge>
                      {orderPaid > 0 && (
                        <Badge variant="outline" className="text-xs bg-green-100 text-green-700 border-green-200">
                          {orderPaid} payées
                        </Badge>
                      )}
                      {orderLate > 0 && (
                        <Badge variant="outline" className="text-xs bg-red-100 text-red-700 border-red-200">
                          {orderLate} en retard
                        </Badge>
                      )}
                    </div>
                  </div>
                  {orderEch.length > 0 && (
                    <Button asChild className="gap-2 shrink-0">
                      <Link to={`/dashboard/echeancier/${order.id}`}>
                        Voir l'échéancier <ArrowRight size={16} />
                      </Link>
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Paid echeances with receipt buttons */}
      {paidEcheances.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-foreground">Échéances payées — Reçus</h2>
          <Card className="shadow-sm">
            <CardContent className="p-0">
              <div className="divide-y divide-border">
                {paidEcheances.map(ech => {
                  const order = orders.find(o => o.id === ech.order_id);
                  return (
                    <div key={ech.id} className="flex items-center justify-between gap-4 px-5 py-3 flex-wrap">
                      <div className="flex items-center gap-3">
                        <CheckCircle2 className="text-green-500 shrink-0" size={18} />
                        <div>
                          <p className="text-sm font-semibold text-foreground">
                            Échéance n°{ech.numero_echeance} — {formatCurrency(ech.mensualite_totale)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {order?.programName || 'Programme'} · Payée le {formatDate(ech.date_paiement || ech.date_echeance)}
                          </p>
                        </div>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-2 shrink-0 text-xs"
                        onClick={() => generateReceiptPDF(ech, currentUser?.name, order)}
                      >
                        <Download size={14} /> Reçu PDF
                      </Button>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

export default ClientPaiementsPage;
