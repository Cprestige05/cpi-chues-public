
import React, { useState, useEffect, useCallback } from 'react';
import { Helmet } from 'react-helmet';
import { Link, useOutletContext } from 'react-router-dom';
import { MapPin, HardHat, FileCheck, AlertCircle, RefreshCw, ShieldAlert, CheckCircle2, CalendarDays, FolderOpen, Building2, TrendingDown, Calendar, ChevronRight, Sparkles, Phone, Home, Layers } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import pb from '@/lib/pocketbaseClient.js';
import { useAuth } from '@/contexts/AuthContext.jsx';
import { logDebug, logError, logDataFetch, logPermissionError } from '@/lib/debugUtils.js';
import { toast } from 'sonner';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import DossierTimeline from '@/components/DossierTimeline.jsx';
import ContextualFAQ from '@/components/ContextualFAQ.jsx';
import MonAgent from '@/components/MonAgent.jsx';
import DiasporaInfo from '@/components/DiasporaInfo.jsx';
import { Skeleton } from '@/components/ui/skeleton';
import ClientOnboarding from '@/components/ClientOnboarding.jsx';
import AchievementBadges from '@/components/AchievementBadges.jsx';
import VideoConsultationModal from '@/components/VideoConsultationModal.jsx';

/* ──────────────────────────────────────────────────────────────────
   FINANCIAL SUMMARY CARD
   Shown below the dossier stepper in the client dashboard.
   Fetches orders + echeancier then displays:
   - Total paid vs remaining (progress bar)
   - Donut chart (recharts) paid / remaining
   - Projected end-of-payment date (last unpaid echeance)
────────────────────────────────────────────────────────────────── */
const FinancialSummaryCard = ({ registration, sharedOrders, sharedEcheancier }) => {
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);

  const formatCurrency = (v) =>
    new Intl.NumberFormat('fr-SN', { style: 'currency', currency: 'XOF', maximumFractionDigits: 0 }).format(v || 0);
  const formatDate = (d) => d ? new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' }) : '—';

  useEffect(() => {
    if (!registration?.id) { setLoading(false); return; }

    const compute = (orders, echs) => {
      if (!echs.length) { setData(null); setLoading(false); return; }
      const total = echs.reduce((s, e) => s + (e.mensualite_totale || 0), 0);
      const paid  = echs.filter(e => e.statut === 'Payé').reduce((s, e) => s + (e.mensualite_totale || 0), 0);
      const lastEch = echs[echs.length - 1];
      setData({ total, paid, remaining: total - paid, count: echs.length, paidCount: echs.filter(e => e.statut === 'Payé').length, projectedEnd: lastEch?.date_echeance || null });
      setLoading(false);
    };

    // Use pre-fetched data if parent already loaded it
    if (sharedOrders !== undefined && sharedEcheancier !== undefined) {
      if (!sharedOrders.length) { setData(null); setLoading(false); return; }
      compute(sharedOrders, sharedEcheancier);
      return;
    }

    // Fallback: fetch independently
    const load = async () => {
      try {
        const orders = await pb.collection('orders').getFullList({
          filter: `registrationId="${registration.id}"`,
          $autoCancel: false,
        }).catch(() => []);

        if (!orders.length) { setData(null); setLoading(false); return; }

        const filterParts = orders.map(o => `order_id="${o.id}"`).join(' || ');
        const echs = await pb.collection('echeancier').getFullList({
          filter: filterParts,
          sort: 'date_echeance',
          $autoCancel: false,
        }).catch(() => []);

        compute(orders, echs);
      } catch (e) {
        console.error('[FinancialSummaryCard]', e);
        setLoading(false);
      }
    };

    load();
  }, [registration?.id, sharedOrders, sharedEcheancier]);

  if (loading) {
    return (
      <Card className="shadow-sm">
        <CardContent className="p-5">
          <Skeleton className="h-4 w-40 mb-4" />
          <Skeleton className="h-3 w-full mb-2" />
          <Skeleton className="h-32 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (!data) return null;

  const paidPct      = data.total > 0 ? Math.round((data.paid / data.total) * 100) : 0;
  const pieData      = [
    { name: 'Payé',    value: data.paid      },
    { name: 'Restant', value: data.remaining },
  ];
  const PIE_COLORS   = ['#22c55e', '#e5e7eb'];

  const CustomTooltip = ({ active, payload }) => {
    if (!active || !payload?.length) return null;
    return (
      <div className="bg-white border border-border rounded-lg px-3 py-2 shadow text-xs">
        <p className="font-semibold">{payload[0].name}</p>
        <p>{formatCurrency(payload[0].value)}</p>
      </div>
    );
  };

  return (
    <Card className="shadow-sm border-border">
      <CardHeader className="p-5 pb-3 border-b border-border">
        <CardTitle className="text-base font-semibold flex items-center gap-2">
          <TrendingDown size={18} className="text-primary" />
          Résumé financier
        </CardTitle>
      </CardHeader>
      <CardContent className="p-5 space-y-5">
        {/* Donut + legend side-by-side */}
        <div className="flex items-center gap-6 flex-wrap">
          <div className="w-40 h-40 shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={42}
                  outerRadius={62}
                  paddingAngle={2}
                  dataKey="value"
                  strokeWidth={0}
                >
                  {pieData.map((_, index) => (
                    <Cell key={index} fill={PIE_COLORS[index]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex-1 space-y-3 min-w-[160px]">
            <div>
              <p className="text-xs text-muted-foreground">Total du crédit</p>
              <p className="font-bold text-foreground">{formatCurrency(data.total)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm bg-green-400 inline-block" /> Payé ({paidPct}%)
              </p>
              <p className="font-semibold text-green-700">{formatCurrency(data.paid)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm bg-gray-200 inline-block" /> Restant
              </p>
              <p className="font-semibold text-foreground">{formatCurrency(data.remaining)}</p>
            </div>
          </div>
        </div>

        {/* Progress bar */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs text-muted-foreground">Progression</span>
            <span className="text-xs font-bold text-primary">{paidPct}%</span>
          </div>
          <div className="h-2.5 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-green-500 rounded-full transition-all duration-700"
              style={{ width: `${paidPct}%` }}
            />
          </div>
          <p className="text-xs text-muted-foreground mt-1.5">
            {data.paidCount}/{data.count} échéances payées
          </p>
        </div>

        {/* Projected end */}
        {data.projectedEnd && (
          <div className="flex items-center gap-3 bg-blue-50 rounded-xl p-3 border border-blue-100">
            <CalendarDays size={18} className="text-blue-500 shrink-0" />
            <div>
              <p className="text-xs text-muted-foreground">Fin de remboursement prévue</p>
              <p className="text-sm font-semibold text-foreground">{formatDate(data.projectedEnd)}</p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

/* ──────────────────────────────────────────────────────────────────
   DELIVERY COUNTDOWN CARD
   Reads date_livraison from registration or program record and
   displays an animated countdown, or a past/undefined state.
────────────────────────────────────────────────────────────────── */
const DeliveryCountdown = ({ registration }) => {
  const [days, setDays] = useState(null);    // null = loading, undefined = no date
  const [dateStr, setDateStr] = useState('');
  const [isPast, setIsPast] = useState(false);

  useEffect(() => {
    if (!registration?.id) { setDays(undefined); return; }

    const resolve = async () => {
      // 1. Try direct field on registration
      let rawDate =
        registration.date_livraison ||
        registration.date_livraison_estimee ||
        null;

      // 2. If not found and there is a program id, look up the program record
      if (!rawDate && registration.program_id) {
        try {
          const prog = await pb.collection('programs').getOne(registration.program_id, {
            $autoCancel: false,
          });
          rawDate = prog.date_livraison || prog.date_livraison_estimee || null;
        } catch {
          // program not found or no access — ignore
        }
      }

      if (!rawDate) {
        setDays(undefined);
        return;
      }

      const target = new Date(rawDate);
      const now    = new Date();
      // Strip time for clean day comparison
      target.setHours(0, 0, 0, 0);
      now.setHours(0, 0, 0, 0);

      const diff = Math.round((target - now) / (1000 * 60 * 60 * 24));
      setIsPast(diff < 0);
      setDays(diff);
      setDateStr(target.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }));
    };

    resolve();
  }, [registration?.id]);

  // Still resolving
  if (days === null) {
    return (
      <Card className="shadow-sm">
        <CardContent className="p-5">
          <Skeleton className="h-4 w-48 mb-3" />
          <Skeleton className="h-16 w-full" />
        </CardContent>
      </Card>
    );
  }

  // No date configured
  if (days === undefined) {
    return (
      <Card className="shadow-sm border-dashed border-border">
        <CardContent className="p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center shrink-0">
            <Calendar size={22} className="text-muted-foreground" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wide font-semibold">
              Date de livraison estimée
            </p>
            <p className="font-semibold text-muted-foreground mt-0.5">
              Date de livraison à confirmer
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Date is in the past
  if (isPast) {
    return (
      <Card className="shadow-sm border-green-200 bg-green-50">
        <CardContent className="p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center shrink-0">
            <CheckCircle2 size={24} className="text-green-600" />
          </div>
          <div>
            <p className="text-xs text-green-700 uppercase tracking-wide font-semibold">
              Date de livraison estimée
            </p>
            <p className="font-bold text-green-800 text-lg mt-0.5">Livraison effectuée</p>
            <p className="text-xs text-green-600 mt-0.5">{dateStr}</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Countdown — animate the number with a CSS keyframe via inline style
  return (
    <Card className="shadow-sm border-[#C8A96E]/30 bg-gradient-to-br from-[#8B1A1A]/5 to-[#C8A96E]/10">
      <CardContent className="p-5">
        <p className="text-xs text-muted-foreground uppercase tracking-wide font-semibold mb-3 flex items-center gap-1.5">
          <CalendarDays size={14} className="text-[#C8A96E]" />
          Date de livraison estimée
        </p>
        <div className="flex items-center gap-5">
          <div
            className="flex flex-col items-center justify-center w-24 h-24 rounded-2xl bg-[#8B1A1A] text-white shrink-0 shadow-lg"
            style={{ animation: 'cpi-pulse 2s ease-in-out infinite' }}
          >
            <span className="text-4xl font-black leading-none">{days}</span>
            <span className="text-[11px] font-semibold mt-1 opacity-80">jours</span>
          </div>
          <div>
            <p className="text-2xl font-bold text-foreground leading-tight">
              {days} jour{days > 1 ? 's' : ''} restant{days > 1 ? 's' : ''}
            </p>
            <p className="text-sm text-muted-foreground mt-1">
              Livraison prévue le <span className="font-semibold text-foreground">{dateStr}</span>
            </p>
          </div>
        </div>
      </CardContent>
      {/* Inline keyframe — injected once */}
      <style>{`
        @keyframes cpi-pulse {
          0%, 100% { transform: scale(1); box-shadow: 0 4px 20px rgba(139,26,26,0.3); }
          50%       { transform: scale(1.04); box-shadow: 0 6px 28px rgba(139,26,26,0.45); }
        }
      `}</style>
    </Card>
  );
};

/* ──────────────────────────────────────────────────────────────────
   COMPLETER DOSSIER BANNER + MODAL
   Shown when registration.program or registration.typologie_choisie
   is missing — lets the client fill in skipped fields.
────────────────────────────────────────────────────────────────── */
const BIENS_TYPES = [
  { value: 'PARCELLE', label: 'Parcelle viabilisée (225 m²)' },
  { value: 'F3', label: 'Villa F3 (84 m²)' },
  { value: 'F4', label: 'Villa F4 (99 m²)' },
  { value: 'F4_R1', label: 'Villa F4 R+1 (135 m²)' },
  { value: 'F3_RDC', label: 'Villa F3 RDC (84 m²)' },
  { value: 'F4_RDC', label: 'Villa F4 RDC (99 m²)' },
];

const CompleterDossierBanner = ({ registration, onUpdated }) => {
  const missingProgram = !registration?.program;
  const missingType    = !registration?.typologie_choisie;
  const missingPhone   = !registration?.phone;

  const [open, setOpen]           = useState(false);
  const [programs, setPrograms]   = useState([]);
  const [saving, setSaving]       = useState(false);
  const [form, setForm]           = useState({
    program: registration?.program || '',
    programId: registration?.programId || '',
    typologie_choisie: registration?.typologie_choisie || '',
    zone_preference: registration?.zone_preference || '',
    phone: registration?.phone || '',
  });

  const incompleteFields = [
    missingProgram && 'Programme',
    missingType    && 'Type de bien',
    missingPhone   && 'Téléphone',
  ].filter(Boolean);

  if (!incompleteFields.length) return null;

  const loadPrograms = async () => {
    try {
      const res = await pb.collection('programs').getFullList({ sort: 'titre', $autoCancel: false });
      setPrograms(res);
    } catch { /* ignore */ }
  };

  const handleOpen = () => { loadPrograms(); setOpen(true); };

  const handleSave = async () => {
    setSaving(true);
    try {
      const selectedProg = programs.find(p => p.id === form.programId);
      const payload = {};
      if (form.program || selectedProg)            payload.program           = selectedProg?.titre || form.program;
      if (form.programId)                          payload.programId         = form.programId;
      if (form.typologie_choisie)                  payload.typologie_choisie = form.typologie_choisie;
      if (form.zone_preference)                    payload.zone_preference   = form.zone_preference;
      if (form.phone)                              payload.phone             = form.phone;

      await pb.collection('registrations').update(registration.id, payload, { $autoCancel: false });

      // Notify admin
      await pb.collection('notifications').create({
        userId: 'broadcast',
        title: '📋 Dossier complété par le client',
        message: `${registration.firstName} ${registration.lastName} a mis à jour son dossier (programme & type de bien).`,
        type: 'info',
        isRead: false,
      }, { $autoCancel: false }).catch(() => {});

      toast.success('Votre dossier a été mis à jour !');
      setOpen(false);
      onUpdated?.();
    } catch (err) {
      console.error('[CompleterDossier] handleSave error:', err);
      const detail = err?.data?.message || err?.message || '';
      toast.error(detail ? `Erreur : ${detail}` : "Erreur lors de la mise à jour. Veuillez réessayer.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      {/* Banner */}
      <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-300 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-full bg-amber-100 flex items-center justify-center shrink-0">
            <Sparkles size={22} className="text-amber-600" />
          </div>
          <div>
            <h3 className="font-bold text-amber-900 text-base">Complétez votre dossier</h3>
            <p className="text-amber-700 text-sm mt-0.5">
              Informations manquantes : <span className="font-semibold">{incompleteFields.join(' · ')}</span>
            </p>
            <p className="text-amber-600 text-xs mt-1">
              Ces informations nous aident à attribuer le bon bien à votre dossier.
            </p>
          </div>
        </div>
        <button
          onClick={handleOpen}
          className="shrink-0 flex items-center gap-2 bg-amber-600 hover:bg-amber-700 text-white px-5 py-2.5 rounded-xl font-semibold text-sm transition-colors"
        >
          Compléter maintenant <ChevronRight size={16} />
        </button>
      </div>

      {/* Modal */}
      {open && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center bg-black/50 p-4"
             onClick={e => { if (e.target === e.currentTarget) setOpen(false); }}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
            {/* Header */}
            <div className="bg-gradient-to-r from-[#8B1A1A] to-[#a02020] px-6 py-5">
              <h2 className="text-white font-bold text-xl">Compléter mon dossier</h2>
              <p className="text-white/70 text-sm mt-0.5">Ces informations seront transmises à votre conseiller CPI.</p>
            </div>

            <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">

              {/* Programme */}
              <div>
                <label className="text-sm font-semibold text-gray-700 flex items-center gap-1.5 mb-2">
                  <Building2 size={14} className="text-[#8B1A1A]" /> Programme souhaité
                </label>
                <select
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#8B1A1A]/30"
                  value={form.programId}
                  onChange={e => {
                    const prog = programs.find(p => p.id === e.target.value);
                    setForm(f => ({ ...f, programId: e.target.value, program: prog?.titre || '' }));
                  }}
                >
                  <option value="">— Choisir un programme —</option>
                  {programs.map(p => (
                    <option key={p.id} value={p.id}>{p.titre}</option>
                  ))}
                </select>
              </div>

              {/* Type de bien */}
              <div>
                <label className="text-sm font-semibold text-gray-700 flex items-center gap-1.5 mb-2">
                  <Home size={14} className="text-[#8B1A1A]" /> Type de bien souhaité
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {BIENS_TYPES.map(bt => (
                    <label key={bt.value}
                      className={`flex items-center gap-2 border rounded-xl px-3 py-2.5 cursor-pointer transition-all text-sm ${
                        form.typologie_choisie === bt.value
                          ? 'border-[#8B1A1A] bg-[#8B1A1A]/5 text-[#8B1A1A] font-semibold'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <input
                        type="radio"
                        name="typologie"
                        value={bt.value}
                        checked={form.typologie_choisie === bt.value}
                        onChange={() => setForm(f => ({ ...f, typologie_choisie: bt.value }))}
                        className="hidden"
                      />
                      <span className={`w-3 h-3 rounded-full border-2 shrink-0 ${form.typologie_choisie === bt.value ? 'bg-[#8B1A1A] border-[#8B1A1A]' : 'border-gray-300'}`} />
                      {bt.label}
                    </label>
                  ))}
                </div>
              </div>

              {/* Zone preference */}
              <div>
                <label className="text-sm font-semibold text-gray-700 flex items-center gap-1.5 mb-2">
                  <Layers size={14} className="text-[#8B1A1A]" /> Zone préférée <span className="font-normal text-gray-400">(optionnel)</span>
                </label>
                <div className="flex gap-2 flex-wrap">
                  {['A', 'B', 'C', 'D', 'E', 'Aucune préférence'].map(z => (
                    <button key={z} type="button"
                      onClick={() => setForm(f => ({ ...f, zone_preference: z === 'Aucune préférence' ? '' : z }))}
                      className={`px-4 py-1.5 rounded-full border text-sm font-medium transition-all ${
                        (z === 'Aucune préférence' && !form.zone_preference) || form.zone_preference === z
                          ? 'bg-[#8B1A1A] text-white border-[#8B1A1A]'
                          : 'border-gray-200 text-gray-600 hover:border-gray-400'
                      }`}
                    >{z}</button>
                  ))}
                </div>
              </div>

              {/* Phone */}
              {missingPhone && (
                <div>
                  <label className="text-sm font-semibold text-gray-700 flex items-center gap-1.5 mb-2">
                    <Phone size={14} className="text-[#8B1A1A]" /> Téléphone principal
                  </label>
                  <input
                    type="tel"
                    className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#8B1A1A]/30"
                    placeholder="+221 77 000 00 00"
                    value={form.phone}
                    onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                  />
                </div>
              )}

              {/* Info note */}
              <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 text-xs text-blue-700">
                <strong>📞 Note :</strong> Un conseiller CPI vous contactera pour confirmer ces informations avant l'attribution définitive de votre bien.
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-gray-100 flex gap-3">
              <button
                onClick={() => setOpen(false)}
                className="flex-1 border border-gray-200 rounded-xl py-2.5 text-sm font-medium hover:bg-gray-50 transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={handleSave}
                disabled={saving || (!form.programId && !form.program && !form.typologie_choisie && !form.phone)}
                className="flex-1 bg-[#8B1A1A] hover:bg-[#a02020] text-white rounded-xl py-2.5 text-sm font-bold disabled:opacity-50 transition-colors"
              >
                {saving ? 'Enregistrement…' : 'Enregistrer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

const DOSSIER_STEPS = [
  'Nouveau',
  'En traitement',
  'Pré-approuvé',
  'Accord CBAO',
  'Virement reçu — en vérification',
  'Contrat signé — documents déposés',
  'Signé',
  'Commande créée',
  'Construction en cours',
  'Rejeté',          // terminal — filtré du stepper visuel
];

const DossierProgressStepper = ({ status }) => {
  const isRejected = status === 'Rejeté';
  const activeIndex = DOSSIER_STEPS.indexOf(status);

  return (
    <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
      {/* Scrollable stepper */}
      <div className="overflow-x-auto pb-2">
        <div className="flex items-center min-w-max gap-0">
          {DOSSIER_STEPS.filter(s => s !== 'Rejeté').map((step, idx) => {
            const stepIndex = DOSSIER_STEPS.indexOf(step);
            const isActive = stepIndex === activeIndex && !isRejected;
            const isCompleted = stepIndex < activeIndex && !isRejected;
            const isLast = idx === DOSSIER_STEPS.filter(s => s !== 'Rejeté').length - 1;

            return (
              <React.Fragment key={step}>
                <div className="flex flex-col items-center gap-1.5">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all ${
                      isCompleted
                        ? 'bg-green-500 border-green-500 text-white'
                        : isActive
                        ? 'bg-[#8B1A1A] border-[#8B1A1A] text-white scale-110'
                        : 'bg-muted border-border text-muted-foreground'
                    }`}
                  >
                    {isCompleted ? <CheckCircle2 size={14} /> : idx + 1}
                  </div>
                  <span
                    className={`text-[10px] text-center max-w-[72px] leading-tight ${
                      isActive ? 'font-bold text-[#8B1A1A]' : isCompleted ? 'text-green-600 font-medium' : 'text-muted-foreground'
                    }`}
                  >
                    {step}
                  </span>
                </div>
                {!isLast && (
                  <div className={`h-0.5 w-8 mb-5 ${isCompleted ? 'bg-green-400' : 'bg-border'}`} />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Status label */}
      <div className="mt-3 pt-3 border-t border-border">
        <p className="text-sm text-muted-foreground">
          Statut actuel :{' '}
          <span className={`font-bold ${isRejected ? 'text-red-600' : 'text-foreground'}`}>
            {status || 'Nouveau'}
          </span>
        </p>
      </div>
    </div>
  );
};

const MiniKPIBar = ({ registration, sharedOrders, sharedEcheancier }) => {
  const [kpi, setKpi] = useState({ nextEch: null, docs: null, chantier: null });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!registration?.id) { setLoading(false); return; }

    const fetchNextEch = async () => {
      // Use shared data if available (avoids duplicate network calls)
      if (sharedOrders !== undefined && sharedEcheancier !== undefined) {
        if (!sharedOrders.length) return null;
        const unpaid = sharedEcheancier
          .filter(e => e.statut !== 'Payé')
          .sort((a, b) => new Date(a.date_echeance) - new Date(b.date_echeance));
        return unpaid[0] || null;
      }
      // Fallback fetch
      try {
        const orders = await pb.collection('orders').getFullList({
          filter: `registrationId="${registration.id}"`,
          $autoCancel: false,
        }).catch(() => []);
        if (!orders.length) return null;
        const filterParts = orders.map(o => `order_id="${o.id}"`).join(' || ');
        const echs = await pb.collection('echeancier').getFullList({
          filter: `(${filterParts}) && statut != "Payé"`,
          sort: 'date_echeance',
          $autoCancel: false,
        }).catch(() => []);
        return echs[0] || null;
      } catch { return null; }
    };

    const fetchDocs = async () => {
      try {
        const res = await pb.collection('documents_client').getList(1, 200, {
          filter: `registration_id="${registration.id}"`,
          $autoCancel: false,
        }).catch(() => null);
        return res ? res.totalItems : null;
      } catch { return null; }
    };

    const fetchChantier = async () => {
      try {
        const res = await pb.collection('chantier_updates').getList(1, 1, {
          filter: `registration_id="${registration.id}"`,
          sort: '-created',
          $autoCancel: false,
        }).catch(() => null);
        return res?.items?.[0]?.phase || null;
      } catch { return null; }
    };

    Promise.all([fetchNextEch(), fetchDocs(), fetchChantier()])
      .then(([nextEch, docs, chantier]) => {
        setKpi({ nextEch, docs, chantier });
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [registration?.id, sharedOrders, sharedEcheancier]);

  const formatCurrency = (v) =>
    new Intl.NumberFormat('fr-SN', { style: 'currency', currency: 'XOF', maximumFractionDigits: 0 }).format(v || 0);
  const formatDate = (d) => d ? new Date(d).toLocaleDateString('fr-FR') : '—';

  const cards = [
    {
      icon: CalendarDays,
      color: 'text-blue-600',
      bg: 'bg-blue-50',
      label: 'Prochaine échéance',
      value: loading ? '…' : kpi.nextEch
        ? `${formatDate(kpi.nextEch.date_echeance)}`
        : '—',
      sub: loading ? '' : kpi.nextEch ? formatCurrency(kpi.nextEch.mensualite_totale) : 'À jour',
    },
    {
      icon: FolderOpen,
      color: 'text-amber-600',
      bg: 'bg-amber-50',
      label: 'Documents',
      value: loading ? '…' : kpi.docs !== null ? `${kpi.docs}/6 envoyés` : '—',
      sub: loading ? '' : kpi.docs !== null ? (kpi.docs >= 6 ? 'Complet ✓' : `${6 - kpi.docs} manquant${6 - kpi.docs > 1 ? 's' : ''}`) : '',
    },
    {
      icon: Building2,
      color: 'text-green-600',
      bg: 'bg-green-50',
      label: 'Chantier',
      value: loading ? '…' : kpi.chantier || 'Pas encore démarré',
      sub: '',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      {cards.map(({ icon: Icon, color, bg, label, value, sub }) => (
        <Card key={label} className="shadow-sm">
          <CardContent className="p-4 flex items-center gap-3">
            <div className={`w-10 h-10 rounded-lg ${bg} flex items-center justify-center shrink-0`}>
              <Icon className={color} size={20} />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">{label}</p>
              <p className="font-bold text-foreground text-sm truncate">{value}</p>
              {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

const ClientDashboardPage = () => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const context = useOutletContext() || {};
  const [registration, setRegistration] = useState(null);
  const [sharedOrders, setSharedOrders] = useState([]);
  const [sharedEcheancier, setSharedEcheancier] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchRegistration = async () => {
    // TEST POINT: Client Dashboard - currentUser.id is available before fetching
    if (!currentUser?.id) {
      logDebug('ClientDashboardPage', 'No currentUser.id available');
      setLoading(false);
      return;
    }

    logDataFetch('ClientDashboardPage', 'registrations', { filter: `userId="${currentUser.id}"` });
    setLoading(true);
    setError(null);

    try {
      // TEST POINT: Client Dashboard - Fetch registrations with filter: userId = @request.auth.id
      const reg = await pb.collection('registrations').getFirstListItem(`userId="${currentUser.id}"`, {
        expand: 'agent_id',
        $autoCancel: false
      });

      // TEST POINT: Client Dashboard - Log userId, fetched data
      logDebug('ClientDashboardPage', 'Registration fetched successfully', reg);
      setRegistration(reg);

      // Pre-fetch orders + echeancier once to share across child components
      // (avoids duplicate fetches in FinancialSummaryCard + MiniKPIBar)
      try {
        const orders = await pb.collection('orders').getFullList({
          filter: `registrationId="${reg.id}"`,
          $autoCancel: false,
        }).catch(() => []);
        setSharedOrders(orders);

        if (orders.length) {
          const filterParts = orders.map(o => `order_id="${o.id}"`).join(' || ');
          const echs = await pb.collection('echeancier').getFullList({
            filter: filterParts,
            sort: 'date_echeance',
            $autoCancel: false,
          }).catch(() => []);
          setSharedEcheancier(echs);
        }
      } catch { /* non-critical: child components will fallback */ }

    } catch (e) {
      if (e.status === 404) {
        // 404 = aucune inscription → état vide normal, pas une erreur
        logDebug('ClientDashboardPage', 'No registration found (404) - normal for new users');
        console.warn(`[ClientDashboardPage] No registration found for userId: ${currentUser?.id} — check PocketBase listRule on "registrations" collection`);
        setRegistration(null);
      } else if (e.status === 403) {
        // 403 = listRule PocketBase trop restrictive ou mal configurée
        // Ne PAS bloquer le rendu — afficher l'état vide avec un avertissement
        logPermissionError('ClientDashboardPage', e);
        console.warn(`[ClientDashboardPage] Permission denied (403) for userId: ${currentUser?.id} — check PocketBase listRule for "registrations" collection. Expected: userId = @request.auth.id || @request.auth.role = "admin" || @request.auth.role = "superadmin"`);
        toast.warning('Erreur de configuration — contactez le support', {
          description: 'Vos données sont temporairement inaccessibles. Notre équipe a été notifiée.',
        });
        setRegistration(null);
      } else {
        // Autre erreur réseau/serveur → page d'erreur avec bouton réessayer
        logPermissionError('ClientDashboardPage', e);
        console.warn(`[ClientDashboardPage] No registration found for userId: ${currentUser?.id} — check PocketBase listRule`);
        setError("Erreur lors de la récupération de votre dossier.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRegistration();

    if (!currentUser?.id) return;

    let unsubscribe;
    pb.collection('registrations').subscribe('*', (e) => {
      if (e.record.userId === currentUser.id) {
        fetchRegistration();
      }
    }).then(unsub => { unsubscribe = unsub; }).catch(console.error);

    return () => {
      if (unsubscribe) unsubscribe();
      else pb.collection('registrations').unsubscribe('*');
    };
  }, [currentUser]);

  // TEST POINT: Client Dashboard - Add loading skeleton while fetching
  if (loading) {
    return (
      <div className="space-y-8 max-w-7xl mx-auto pb-12 p-4">
        <Skeleton className="h-10 w-64 rounded-lg" />
        <Skeleton className="h-32 w-full rounded-2xl" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-6">
            <Skeleton className="h-64 w-full rounded-2xl" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Skeleton className="h-24 w-full rounded-2xl" />
              <Skeleton className="h-24 w-full rounded-2xl" />
            </div>
          </div>
          <div className="lg:col-span-4 space-y-6">
            <Skeleton className="h-64 w-full rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  // TEST POINT: Client Dashboard - Add error state with retry button
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center">
        <AlertCircle className="w-12 h-12 text-destructive mb-4" />
        <h2 className="text-2xl font-bold mb-2">Impossible de charger le tableau de bord</h2>
        <p className="text-muted-foreground mb-6">{error}</p>
        <Button onClick={fetchRegistration} className="gap-2">
          <RefreshCw size={16} /> Réessayer
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12 animate-in fade-in duration-500">
      <Helmet><title>Mon Espace | CPI Immobilier</title></Helmet>

      {(currentUser?.needs_password_change || (currentUser?.created && currentUser.created === currentUser.updated)) && (
        <div className="bg-amber-50 border border-amber-300 text-amber-900 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <ShieldAlert className="shrink-0 mt-0.5 text-amber-600" size={20} />
            <p className="text-sm font-medium leading-snug">
              Votre compte utilise un mot de passe temporaire. Changez-le dès maintenant pour sécuriser votre espace.
            </p>
          </div>
          <Button
            size="sm"
            className="shrink-0 bg-amber-600 hover:bg-amber-700 text-white border-0"
            onClick={() => navigate('/dashboard/profil')}
          >
            Changer mon mot de passe
          </Button>
        </div>
      )}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">Bonjour, {currentUser?.name?.split(' ')[0] || 'Client'}</h1>
          <p className="text-muted-foreground mt-1">Suivez l'avancement de votre projet immobilier en temps réel.</p>
        </div>
        <VideoConsultationModal />
      </div>

      {/* Complete dossier banner — shown when key fields are missing */}
      {registration && (
        <CompleterDossierBanner
          registration={registration}
          onUpdated={fetchRegistration}
        />
      )}

      {/* Dossier stepper */}
      {registration && (
        <DossierProgressStepper status={registration.status || 'Nouveau'} />
      )}

      {/* Delivery countdown card */}
      {registration && <DeliveryCountdown registration={registration} />}

      {/* Financial summary card (below stepper) */}
      {registration && <FinancialSummaryCard registration={registration} sharedOrders={sharedOrders} sharedEcheancier={sharedEcheancier} />}

      {/* Mini KPI bar */}
      {registration && <MiniKPIBar registration={registration} sharedOrders={sharedOrders} sharedEcheancier={sharedEcheancier} />}

      <DiasporaInfo />

      {/* TEST POINT: Client Dashboard - Display user's registration data correctly */}
      {registration && <DossierTimeline registration={registration} loading={loading} />}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-8">
          <Card className="overflow-hidden shadow-sm border-border">
            <CardHeader className="bg-primary/5 p-6 border-b border-border">
              <CardTitle className="text-xl font-bold flex items-center gap-2 text-primary">
                <MapPin size={20} /> Mon bien réservé
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              {registration?.program ? (
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wide font-semibold mb-1">Programme</p>
                      <p className="font-bold text-xl text-foreground">{registration.program}</p>
                    </div>
                    <span className={`shrink-0 px-3 py-1 rounded-full text-xs font-bold ${
                      registration.status === 'Accord CBAO' ? 'bg-green-100 text-green-700' :
                      registration.status === 'Rejeté' ? 'bg-red-100 text-red-700' :
                      'bg-primary/10 text-primary'
                    }`}>{registration.status || 'Nouveau'}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-4 pt-4 border-t border-border">
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wide font-semibold mb-1">Type de bien</p>
                      {registration.typologie_choisie ? (
                        <p className="font-semibold text-foreground capitalize">
                          {registration.typologie_choisie.replace(/_/g, ' ')}
                        </p>
                      ) : (
                        <div className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                          <span className="text-amber-600 font-medium text-sm">En attente d'attribution</span>
                        </div>
                      )}
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wide font-semibold mb-1">Zone</p>
                      <p className="font-semibold text-foreground">{registration.zone_preference || '—'}</p>
                    </div>
                  </div>
                  {/* Order details: lot reference, surface, prix if available */}
                  {sharedOrders?.length > 0 && (() => {
                    const order = sharedOrders[0];
                    return (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-4 border-t border-border">
                        {order.lotReference && (
                          <div>
                            <p className="text-xs text-muted-foreground uppercase tracking-wide font-semibold mb-1">Référence lot</p>
                            <p className="font-semibold text-foreground">{order.lotReference}</p>
                          </div>
                        )}
                        {(order.surface || order.superficie) && (
                          <div>
                            <p className="text-xs text-muted-foreground uppercase tracking-wide font-semibold mb-1">Surface</p>
                            <p className="font-semibold text-foreground">{order.surface || order.superficie} m²</p>
                          </div>
                        )}
                        {order.prix_total && (
                          <div>
                            <p className="text-xs text-muted-foreground uppercase tracking-wide font-semibold mb-1">Prix total</p>
                            <p className="font-semibold text-foreground">
                              {new Intl.NumberFormat('fr-SN', { style: 'currency', currency: 'XOF', maximumFractionDigits: 0 }).format(order.prix_total)}
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                  {!registration.typologie_choisie && (
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-sm text-amber-700 flex items-center gap-2">
                      <AlertCircle size={16} className="shrink-0 text-amber-500" />
                      Un conseiller CPI va vous contacter pour finaliser l'attribution de votre bien.
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-8">
                  <div className="w-16 h-16 rounded-full bg-muted mx-auto flex items-center justify-center mb-4">
                    <Home size={28} className="text-muted-foreground" />
                  </div>
                  <p className="text-muted-foreground font-medium mb-1">Aucun programme sélectionné</p>
                  <p className="text-sm text-muted-foreground mb-4">
                    Choisissez un programme ou contactez votre conseiller.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2 justify-center">
                    <Button variant="outline" asChild>
                      <Link to="/programmes">Découvrir nos programmes</Link>
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Quick Actions / Links */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Link to="/dashboard/suivi" className="bg-card border border-border rounded-2xl p-6 hover:border-primary/50 transition-all flex items-center gap-4 shadow-sm group">
              <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center group-hover:scale-110 transition-transform"><HardHat size={24} /></div>
              <div>
                <h4 className="font-bold text-foreground">Suivi de chantier</h4>
                <p className="text-sm text-muted-foreground">Voir les mises à jour</p>
              </div>
            </Link>
            <Link to="/dashboard/documents" className="bg-card border border-border rounded-2xl p-6 hover:border-primary/50 transition-all flex items-center gap-4 shadow-sm group">
              <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center group-hover:scale-110 transition-transform"><FileCheck size={24} /></div>
              <div>
                <h4 className="font-bold text-foreground">Mes documents</h4>
                <p className="text-sm text-muted-foreground">Contrats & factures</p>
              </div>
            </Link>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-8">
          {registration && <MonAgent />}
          <ContextualFAQ page="dashboard" />
        </div>
      </div>

      {/* Achievement badges */}
      {registration && <AchievementBadges registration={registration} />}

      <ClientOnboarding />
    </div>
  );
};

export default ClientDashboardPage;
