
import React, { useState, useEffect, useCallback } from 'react';
import { Helmet } from 'react-helmet';
import { useParams, useNavigate } from 'react-router-dom';
import {
  CalendarDays, ArrowLeft, CheckCircle2, Clock, AlertTriangle,
  Download, Loader2, RefreshCw, CreditCard, TrendingDown, ChevronLeft, ChevronRight
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from '@/components/ui/table';
import pb from '@/lib/pocketbaseClient.js';
import { useAuth } from '@/contexts/AuthContext.jsx';
import { toast } from 'sonner';

/* ──────────────────────────────────────────────
   INTERACTIVE PAYMENT CALENDAR
   Shows upcoming payment due dates in a month grid.
   J-7 = orange, overdue = red, paid = green.
────────────────────────────────────────────── */
const PaymentCalendar = ({ echeances }) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [viewYear, setViewYear]   = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth()); // 0-indexed

  const prevMonth = () => {
    if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1); }
    else setViewMonth(m => m - 1);
  };
  const nextMonth = () => {
    if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1); }
    else setViewMonth(m => m + 1);
  };

  // Build a map: "YYYY-MM-DD" → [echeance, ...]
  const echeancesByDate = {};
  echeances.forEach(e => {
    if (!e.date_echeance) return;
    const key = e.date_echeance.slice(0, 10); // "YYYY-MM-DD"
    if (!echeancesByDate[key]) echeancesByDate[key] = [];
    echeancesByDate[key].push(e);
  });

  // Days grid for current view month
  const firstDay = new Date(viewYear, viewMonth, 1).getDay(); // 0=Sun
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  // Adjust so week starts Monday (0=Mon ... 6=Sun)
  const startOffset = (firstDay + 6) % 7;

  const cells = [];
  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const MONTH_NAMES_FR = [
    'Janvier','Février','Mars','Avril','Mai','Juin',
    'Juillet','Août','Septembre','Octobre','Novembre','Décembre'
  ];
  const DAY_NAMES_FR = ['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'];

  const formatCurrencyShort = (v) =>
    new Intl.NumberFormat('fr-SN', { notation: 'compact', maximumFractionDigits: 0 }).format(v || 0);

  return (
    <Card className="shadow-sm">
      <CardHeader className="p-4 border-b border-border">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <CalendarDays size={18} className="text-primary" />
            Calendrier des échéances
          </CardTitle>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={prevMonth}>
              <ChevronLeft size={16} />
            </Button>
            <span className="text-sm font-medium min-w-[130px] text-center">
              {MONTH_NAMES_FR[viewMonth]} {viewYear}
            </span>
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={nextMonth}>
              <ChevronRight size={16} />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-4">
        {/* Legend */}
        <div className="flex items-center gap-4 text-xs text-muted-foreground mb-4 flex-wrap">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-red-400 inline-block" /> En retard
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-orange-300 inline-block" /> Moins de 7 jours
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-blue-300 inline-block" /> À venir
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-green-300 inline-block" /> Payé
          </span>
        </div>
        {/* Header row */}
        <div className="grid grid-cols-7 gap-1 mb-1">
          {DAY_NAMES_FR.map(d => (
            <div key={d} className="text-center text-xs font-medium text-muted-foreground py-1">{d}</div>
          ))}
        </div>
        {/* Day cells */}
        <div className="grid grid-cols-7 gap-1">
          {cells.map((day, idx) => {
            if (!day) return <div key={`empty-${idx}`} />;

            const dateStr = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const dayDate = new Date(viewYear, viewMonth, day);
            dayDate.setHours(0, 0, 0, 0);
            const isToday = dayDate.getTime() === today.getTime();
            const entries = echeancesByDate[dateStr] || [];

            // Determine cell color based on worst-case entry
            let cellClass = 'bg-muted/30 hover:bg-muted/60';
            let dotClass  = '';
            let tooltipLines = [];

            if (entries.length > 0) {
              const hasOverdue = entries.some(e => e.statut === 'Retard');
              const hasPaid    = entries.every(e => e.statut === 'Payé');
              const daysUntil  = Math.ceil((dayDate - today) / 86400000);

              if (hasPaid) {
                cellClass = 'bg-green-100 border border-green-300';
                dotClass  = 'bg-green-500';
              } else if (hasOverdue || dayDate < today) {
                cellClass = 'bg-red-100 border border-red-300';
                dotClass  = 'bg-red-500';
              } else if (daysUntil <= 7) {
                cellClass = 'bg-orange-100 border border-orange-300';
                dotClass  = 'bg-orange-500';
              } else {
                cellClass = 'bg-blue-50 border border-blue-200';
                dotClass  = 'bg-blue-400';
              }

              entries.forEach(e => {
                tooltipLines.push(`Éch.#${e.numero_echeance} — ${formatCurrencyShort(e.mensualite_totale)} XOF`);
              });
            }

            return (
              <div
                key={dateStr}
                title={tooltipLines.join('\n') || undefined}
                className={`relative rounded-md p-1 min-h-[48px] flex flex-col items-center cursor-default transition-colors ${cellClass} ${isToday ? 'ring-2 ring-primary ring-offset-1' : ''}`}
              >
                <span className={`text-xs font-medium ${isToday ? 'text-primary font-bold' : ''}`}>{day}</span>
                {entries.length > 0 && (
                  <div className="mt-1 flex flex-col items-center gap-0.5 w-full">
                    <span className={`w-1.5 h-1.5 rounded-full ${dotClass}`} />
                    <span className="text-[9px] leading-tight text-center font-medium truncate w-full text-center">
                      {formatCurrencyShort(entries.reduce((s, e) => s + (e.mensualite_totale || 0), 0))}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
};

const formatCurrency = (amount) =>
  new Intl.NumberFormat('fr-SN', { style: 'currency', currency: 'XOF', maximumFractionDigits: 0 }).format(amount || 0);

const formatDate = (dateStr) => {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
};

const statutConfig = {
  'Payé':    { label: 'Payé',      icon: CheckCircle2,  className: 'bg-green-100 text-green-700 border-green-200' },
  'À payer': { label: 'À venir',   icon: Clock,         className: 'bg-blue-100 text-blue-700 border-blue-200' },
  'Retard':  { label: 'En retard', icon: AlertTriangle, className: 'bg-red-100 text-red-700 border-red-200' },
};

const StatutBadge = ({ statut }) => {
  const cfg = statutConfig[statut] || { label: statut, className: 'bg-gray-100 text-gray-700' };
  const Icon = cfg.icon;
  return (
    <Badge variant="outline" className={`font-medium text-xs gap-1 ${cfg.className}`}>
      {Icon && <Icon size={12} />}
      {cfg.label}
    </Badge>
  );
};

const ClientEcheancierPage = () => {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const { currentUser } = useAuth();

  const [order, setOrder]           = useState(null);
  const [echeances, setEcheances]   = useState([]);
  const [receipts, setReceipts]     = useState({});  // keyed by echeancier_id
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState(null);
  const [downloading, setDownloading] = useState(null);

  const load = useCallback(async () => {
    if (!orderId) {
      setError("Identifiant de commande manquant.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Fetch the order — PocketBase rules enforce access
      const orderRecord = await pb.collection('orders').getOne(orderId, { $autoCancel: false })
        .catch(async () => {
          // Try finding via registration ownership
          const reg = await pb.collection('registrations').getFirstListItem(
            `userId="${currentUser?.id}"`, { $autoCancel: false }
          ).catch(() => null);
          if (!reg) throw { status: 403 };
          return pb.collection('orders').getFirstListItem(
            `registrationId="${reg.id}"`, { $autoCancel: false }
          );
        });

      setOrder(orderRecord);

      // Fetch echéancier entries for this order
      const echeanceRecords = await pb.collection('echeancier').getFullList({
        filter: `order_id="${orderId}"`,
        sort:   'numero_echeance',
        $autoCancel: false,
      });

      // Auto-compute statut if missing (fallback)
      const today = new Date();
      const enriched = echeanceRecords.map(e => {
        let statut = e.statut;
        if (!statut) {
          const due = new Date(e.date_echeance);
          statut = due < today ? 'Retard' : 'À payer';
        }
        return { ...e, statut };
      });
      setEcheances(enriched);

      // Fetch payment receipts for all these echeancier IDs
      if (echeanceRecords.length > 0) {
        const ids = echeanceRecords.map(e => `echeancier_id="${e.id}"`).join(' || ');
        const receiptRecords = await pb.collection('payment_receipts').getFullList({
          filter: ids,
          $autoCancel: false,
        }).catch(() => []);

        const receiptMap = {};
        receiptRecords.forEach(r => { receiptMap[r.echeancier_id] = r; });
        setReceipts(receiptMap);
      }

    } catch (e) {
      console.error('[ClientEcheancierPage] error:', e);
      if (e.status === 404) {
        setError("Échéancier introuvable pour cette commande.");
      } else {
        setError("Impossible de charger l'échéancier. Veuillez réessayer.");
      }
    } finally {
      setLoading(false);
    }
  }, [orderId, currentUser?.id]);

  useEffect(() => { load(); }, [load]);

  const handleDownload = async (receipt) => {
    if (!receipt?.pdf_url) {
      toast.info("Le reçu PDF n'est pas encore disponible pour cette échéance.");
      return;
    }
    setDownloading(receipt.id);
    try {
      const url = pb.files.getUrl(receipt, receipt.pdf_url);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Recu_${receipt.numero_recu || receipt.id}.pdf`;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      requestAnimationFrame(() => {
        if (document.body.contains(link)) document.body.removeChild(link);
      });
      toast.success("Reçu téléchargé");
    } catch (e) {
      console.error(e);
      toast.error("Erreur lors du téléchargement");
    } finally {
      setDownloading(null);
    }
  };

  // Stats
  const paidCount   = echeances.filter(e => e.statut === 'Payé').length;
  const lateCount   = echeances.filter(e => e.statut === 'Retard').length;
  const totalAmount = echeances.reduce((s, e) => s + (e.mensualite_totale || 0), 0);
  const paidAmount  = echeances
    .filter(e => e.statut === 'Payé')
    .reduce((s, e) => s + (receipts[e.id]?.montant_paye || e.mensualite_totale || 0), 0);
  const remainingAmount = totalAmount - paidAmount;

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <Loader2 className="animate-spin text-primary" size={36} />
        <p className="text-muted-foreground font-medium">Chargement de votre échéancier...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center gap-4 max-w-md mx-auto">
        <AlertTriangle className="text-destructive" size={40} />
        <p className="text-foreground font-semibold text-lg">{error}</p>
        <div className="flex gap-3">
          <Button variant="outline" onClick={load} className="gap-2">
            <RefreshCw size={16} /> Réessayer
          </Button>
          <Button onClick={() => navigate('/dashboard')} className="gap-2">
            <ArrowLeft size={16} /> Tableau de bord
          </Button>
        </div>
      </div>
    );
  }

  if (echeances.length === 0) {
    return (
      <div className="space-y-8 animate-in fade-in duration-500 max-w-3xl mx-auto">
        <Helmet><title>Mon Échéancier | CPI Immobilier</title></Helmet>
        <div className="flex items-center gap-3 mb-6">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft size={20} />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Mon Échéancier</h1>
            {order && <p className="text-muted-foreground text-sm mt-0.5">{order.programName || order.clientName}</p>}
          </div>
        </div>
        <Card className="shadow-sm">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <CalendarDays className="text-muted-foreground opacity-30 mb-4" size={48} />
            <p className="font-semibold text-foreground mb-2">Aucun échéancier disponible</p>
            <p className="text-muted-foreground text-sm max-w-sm">
              Votre plan de remboursement n'a pas encore été généré. L'échéancier sera disponible après la signature de votre contrat de crédit avec la CBAO.
            </p>
            <Button className="mt-6 gap-2" onClick={() => navigate('/dashboard')}>
              <ArrowLeft size={16} /> Retour au tableau de bord
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-5xl mx-auto pb-16">
      <Helmet><title>Mon Échéancier | CPI Immobilier</title></Helmet>

      {/* Back + Title */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft size={20} />
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Mon Échéancier</h1>
          {order && (
            <p className="text-muted-foreground text-sm mt-0.5">
              {order.programName || 'Commande'} — {order.type_bien || ''}
            </p>
          )}
        </div>
        <Button variant="ghost" size="icon" className="ml-auto" onClick={load} title="Rafraîchir">
          <RefreshCw size={16} />
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Échéances totales',   value: echeances.length,               color: 'blue',   icon: CalendarDays },
          { label: 'Payées',              value: `${paidCount}/${echeances.length}`, color: 'green', icon: CheckCircle2 },
          { label: 'En retard',           value: lateCount,                       color: lateCount > 0 ? 'red' : 'gray', icon: AlertTriangle },
          { label: 'Reste à payer',       value: formatCurrency(remainingAmount), color: 'purple', icon: TrendingDown },
        ].map(({ label, value, color, icon: Icon }) => (
          <Card key={label} className="shadow-sm">
            <CardContent className="p-4 flex items-center gap-3">
              <div className={`w-10 h-10 rounded-lg bg-${color}-100 flex items-center justify-center shrink-0`}>
                <Icon className={`text-${color}-600`} size={20} />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground leading-tight">{label}</p>
                <p className="text-base font-bold text-foreground truncate">{value}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Progress bar */}
      {echeances.length > 0 && (
        <Card className="shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-foreground">Progression du remboursement</span>
              <span className="text-sm font-bold text-primary">
                {Math.round((paidCount / echeances.length) * 100)}%
              </span>
            </div>
            <div className="h-3 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-primary rounded-full transition-all duration-500"
                style={{ width: `${(paidCount / echeances.length) * 100}%` }}
              />
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              {paidCount} échéance{paidCount !== 1 ? 's' : ''} payée{paidCount !== 1 ? 's' : ''} sur {echeances.length} au total
              {' · '}Total : {formatCurrency(totalAmount)}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Interactive Payment Calendar */}
      <PaymentCalendar echeances={echeances} />

      {/* Table */}
      <Card className="shadow-sm overflow-hidden">
        <CardHeader className="p-4 border-b border-border bg-muted/20">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <CreditCard size={18} className="text-primary" />
            Tableau des échéances
          </CardTitle>
        </CardHeader>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-14">N°</TableHead>
                <TableHead>Date échéance</TableHead>
                <TableHead>Capital</TableHead>
                <TableHead>Intérêts</TableHead>
                <TableHead>Assurance</TableHead>
                <TableHead>Mensualité</TableHead>
                <TableHead>Date paiement</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead className="text-right">Reçu</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {echeances.map(ech => {
                const receipt = receipts[ech.id];
                const isLate  = ech.statut === 'Retard';
                const paidDate = ech.date_paiement_effectif || receipt?.date_paiement;
                return (
                  <TableRow
                    key={ech.id}
                    className={`hover:bg-muted/30 ${isLate ? 'bg-red-50/40' : ''} ${ech.statut === 'Payé' ? 'bg-green-50/20' : ''}`}
                  >
                    <TableCell className="font-bold text-foreground text-sm">
                      #{String(ech.numero_echeance).padStart(2, '0')}
                    </TableCell>
                    <TableCell className="text-sm">{formatDate(ech.date_echeance)}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{formatCurrency(ech.capital_du)}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{formatCurrency(ech.interet)}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{formatCurrency(ech.assurance)}</TableCell>
                    <TableCell className="font-semibold text-sm">{formatCurrency(ech.mensualite_totale)}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {paidDate ? formatDate(paidDate) : '-'}
                    </TableCell>
                    <TableCell>
                      <StatutBadge statut={ech.statut} />
                    </TableCell>
                    <TableCell className="text-right">
                      {receipt ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 gap-1 text-xs text-primary hover:text-primary"
                          disabled={downloading === receipt.id}
                          onClick={() => handleDownload(receipt)}
                        >
                          {downloading === receipt.id
                            ? <Loader2 size={12} className="animate-spin" />
                            : <Download size={12} />
                          }
                          Reçu
                        </Button>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </Card>

      {/* Late notice */}
      {lateCount > 0 && (
        <Card className="shadow-sm border-red-200 bg-red-50/50">
          <CardContent className="p-4 flex items-start gap-3">
            <AlertTriangle className="text-red-600 shrink-0 mt-0.5" size={20} />
            <div>
              <p className="font-semibold text-red-800 text-sm">
                {lateCount} échéance{lateCount > 1 ? 's en retard' : ' en retard'}
              </p>
              <p className="text-red-700 text-sm mt-0.5">
                Veuillez régulariser votre situation auprès de la CBAO le plus tôt possible pour éviter des pénalités.
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default ClientEcheancierPage;
