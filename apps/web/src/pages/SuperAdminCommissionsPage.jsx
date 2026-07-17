
import React, { useState, useEffect, useCallback } from 'react';
import { Helmet } from 'react-helmet';
import {
  Gift, Plus, Download, Search, Loader2, Info, CheckCircle2,
  XCircle, Clock, DollarSign, ChevronDown, AlertTriangle, RefreshCw
} from 'lucide-react';
import { toast } from 'sonner';
import { format, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';

import pb from '@/lib/pocketbaseClient.js';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Separator } from '@/components/ui/separator';

// ── Constants ──────────────────────────────────────────────────────────────────

const COMMISSION_STATUSES = ['En attente', 'Validée', 'Payée', 'Annulée'];

const STATUS_CONFIG = {
  'En attente': { cls: 'bg-amber-100 text-amber-800 border-amber-200', icon: Clock },
  'Validée':    { cls: 'bg-blue-100 text-blue-800 border-blue-200',   icon: CheckCircle2 },
  'Payée':      { cls: 'bg-green-100 text-green-800 border-green-200', icon: DollarSign },
  'Annulée':    { cls: 'bg-red-100 text-red-800 border-red-200',      icon: XCircle },
};

const EMPTY_FORM = {
  parrainEmail:           '',
  parrainName:            '',
  filleulEmail:           '',
  filleulName:            '',
  filleulRegistrationId:  '',
  amount:                 '',
  status:                 'En attente',
  notes:                  '',
  paymentDate:            '',
};

// ── Helpers ────────────────────────────────────────────────────────────────────

function formatAmount(n) {
  const num = Number(n);
  if (isNaN(num)) return '—';
  return num.toLocaleString('fr-FR') + ' FCFA';
}

function formatDate(str) {
  if (!str) return '—';
  try { return format(parseISO(str), 'dd/MM/yyyy', { locale: fr }); }
  catch (_) { return str; }
}

function exportCSV(data, filename) {
  if (!data?.length) { toast.error('Aucune donnée à exporter.'); return; }
  const keys = Object.keys(data[0]);
  const rows = [keys.join(','), ...data.map(row => keys.map(k => JSON.stringify(row[k] ?? '')).join(','))];
  const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

// ── Status Badge ───────────────────────────────────────────────────────────────

function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG[status] ?? { cls: 'bg-slate-100 text-slate-600 border-slate-200' };
  return (
    <Badge variant="outline" className={`text-xs px-2 py-0.5 ${cfg.cls}`}>
      {status}
    </Badge>
  );
}

// ── Stat Card ──────────────────────────────────────────────────────────────────

function StatCard({ label, value, sub, color = '#8B1A1A', loading }) {
  return (
    <Card className="border-slate-200 shadow-sm">
      <CardContent className="p-4">
        {loading ? (
          <div className="space-y-2"><Skeleton className="h-4 w-20" /><Skeleton className="h-7 w-24" /></div>
        ) : (
          <>
            <p className="text-xs text-slate-500 font-medium uppercase tracking-wider mb-1">{label}</p>
            <p className="text-xl font-bold" style={{ color }}>{value}</p>
            {sub && <p className="text-xs text-slate-400 mt-0.5">{sub}</p>}
          </>
        )}
      </CardContent>
    </Card>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────

const SuperAdminCommissionsPage = () => {
  const [commissions, setCommissions]       = useState([]);
  const [registrations, setRegistrations]   = useState([]);
  const [loading, setLoading]               = useState(true);
  const [collectionMissing, setCollectionMissing] = useState(false);

  // Filters
  const [filterStatus, setFilterStatus]     = useState('all');
  const [filterSearch, setFilterSearch]     = useState('');

  // Modal
  const [isFormOpen, setIsFormOpen]         = useState(false);
  const [formData, setFormData]             = useState(EMPTY_FORM);
  const [saving, setSaving]                 = useState(false);
  const [updatingId, setUpdatingId]         = useState(null);

  // Auto-detect modal
  const [isAutoDetectOpen, setIsAutoDetectOpen] = useState(false);
  const [autoDetecting, setAutoDetecting]   = useState(false);
  const [unprocessed, setUnprocessed]       = useState([]);
  const [creatingAutoId, setCreatingAutoId] = useState(null);

  // ── Fetch ──────────────────────────────────────────────────────────────────

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      // Fetch commissions
      let comms = [];
      try {
        comms = await pb.collection('parrainage_commissions').getFullList({
          sort: '-created',
          $autoCancel: false,
        });
        setCollectionMissing(false);
      } catch (err) {
        // Any error → show collection-missing UI, no error toast
        setCollectionMissing(true);
        console.warn('[Commissions] Collection unavailable or error:', err?.status, err?.message);
      }
      setCommissions(comms);

      // Fetch registrations (for form dropdown + auto-detect)
      try {
        const regs = await pb.collection('registrations').getFullList({
          sort: '-created',
          $autoCancel: false,
        });
        setRegistrations(regs);
      } catch (_) {}

    } catch (err) {
      console.error('Erreur chargement commissions:', err);
      toast.error('Impossible de charger les commissions.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  // ── Auto-detect unprocessed parrainages ────────────────────────────────────

  const detectUnprocessed = useCallback(() => {
    const existingFilleulIds = new Set(commissions.map(c => c.filleulRegistrationId).filter(Boolean));
    const existingFilleulEmails = new Set(commissions.map(c => c.filleulEmail?.toLowerCase()).filter(Boolean));

    const results = registrations.filter(r => {
      const hasParrain = r.parrain && r.parrain.trim() !== '';
      if (!hasParrain) return false;
      // Not already processed
      if (existingFilleulIds.has(r.id)) return false;
      if (r.email && existingFilleulEmails.has(r.email.toLowerCase())) return false;
      return true;
    });
    setUnprocessed(results);
    return results;
  }, [commissions, registrations]);

  const handleOpenAutoDetect = () => {
    setAutoDetecting(true);
    try {
      detectUnprocessed();
    } finally {
      setAutoDetecting(false);
      setIsAutoDetectOpen(true);
    }
  };

  const handleCreateAutoCommission = async (reg) => {
    setCreatingAutoId(reg.id);
    try {
      const payload = {
        parrainEmail:           reg.parrain ?? '',
        parrainName:            reg.parrain ?? '',
        filleulEmail:           reg.email ?? '',
        filleulName:            `${reg.firstName ?? ''} ${reg.lastName ?? ''}`.trim(),
        filleulRegistrationId:  reg.id,
        amount:                 0,
        status:                 'En attente',
        notes:                  `Créé automatiquement depuis l'inscription #${reg.id}`,
        paymentDate:            '',
      };
      await pb.collection('parrainage_commissions').create(payload, { $autoCancel: false });
      toast.success('Commission créée avec succès.');
      fetchData();
    } catch (err) {
      console.error('Erreur création commission auto:', err);
      if (err?.status === 404) {
        toast.error("La collection parrainage_commissions n'existe pas encore. Créez-la dans PocketBase.");
      } else {
        toast.error("Impossible de créer la commission.");
      }
    } finally {
      setCreatingAutoId(null);
    }
  };

  // ── Status update ──────────────────────────────────────────────────────────

  const handleStatusChange = async (comm, newStatus) => {
    setUpdatingId(comm.id);
    try {
      const payload = { status: newStatus };
      if (newStatus === 'Payée') {
        payload.paymentDate = format(new Date(), 'yyyy-MM-dd');
      }
      await pb.collection('parrainage_commissions').update(comm.id, payload, { $autoCancel: false });
      toast.success(`Statut mis à jour : ${newStatus}`);
      fetchData();
    } catch (err) {
      toast.error('Impossible de mettre à jour le statut.');
    } finally {
      setUpdatingId(null);
    }
  };

  // ── Form ───────────────────────────────────────────────────────────────────

  const openNewForm = () => {
    setFormData(EMPTY_FORM);
    setIsFormOpen(true);
  };

  const handleField = (key, value) => setFormData(p => ({ ...p, [key]: value }));

  const handleRegistrationSelect = (regId) => {
    const reg = registrations.find(r => r.id === regId);
    if (!reg) { handleField('filleulRegistrationId', regId); return; }
    setFormData(p => ({
      ...p,
      filleulRegistrationId: regId,
      filleulEmail:          reg.email ?? p.filleulEmail,
      filleulName:           `${reg.firstName ?? ''} ${reg.lastName ?? ''}`.trim() || p.filleulName,
      parrainEmail:          reg.parrain ?? p.parrainEmail,
      parrainName:           reg.parrain ?? p.parrainName,
    }));
  };

  const handleSave = async () => {
    if (!formData.parrainEmail.trim()) { toast.error('Email du parrain obligatoire.'); return; }
    if (!formData.filleulEmail.trim()) { toast.error('Email du filleul obligatoire.'); return; }
    if (!formData.amount || isNaN(Number(formData.amount))) { toast.error('Montant invalide.'); return; }

    setSaving(true);
    try {
      const payload = { ...formData, amount: Number(formData.amount) };
      await pb.collection('parrainage_commissions').create(payload, { $autoCancel: false });
      toast.success('Commission ajoutée avec succès.');
      setIsFormOpen(false);
      fetchData();
    } catch (err) {
      console.error('Erreur sauvegarde:', err);
      if (err?.status === 404) {
        toast.error("La collection parrainage_commissions n'existe pas encore dans PocketBase.");
      } else {
        toast.error("Erreur lors de la sauvegarde.");
      }
    } finally {
      setSaving(false);
    }
  };

  // ── Derived stats ──────────────────────────────────────────────────────────

  const totalAmount    = commissions.reduce((s, c) => s + (Number(c.amount) || 0), 0);
  const enAttente      = commissions.filter(c => c.status === 'En attente').length;
  const validees       = commissions.filter(c => c.status === 'Validée').length;
  const payees         = commissions.filter(c => c.status === 'Payée').length;

  // ── Filtered table data ────────────────────────────────────────────────────

  const filtered = commissions.filter(c => {
    if (filterStatus !== 'all' && c.status !== filterStatus) return false;
    if (filterSearch) {
      const q = filterSearch.toLowerCase();
      return (
        c.parrainEmail?.toLowerCase().includes(q) ||
        c.parrainName?.toLowerCase().includes(q)  ||
        c.filleulEmail?.toLowerCase().includes(q) ||
        c.filleulName?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  // ── Export ─────────────────────────────────────────────────────────────────

  const handleExport = () => {
    const rows = filtered.map(c => ({
      parrain_email:   c.parrainEmail,
      parrain_nom:     c.parrainName,
      filleul_email:   c.filleulEmail,
      filleul_nom:     c.filleulName,
      montant_fcfa:    c.amount,
      statut:          c.status,
      date_paiement:   c.paymentDate || '',
      date_creation:   c.created?.slice(0, 10) ?? '',
    }));
    exportCSV(rows, `commissions_parrainage_${format(new Date(), 'yyyy-MM-dd')}.csv`);
    toast.success('Export CSV téléchargé.');
  };

  // ── Render ─────────────────────────────────────────────────────────────────

  // Collection not yet created → show setup guide
  if (collectionMissing) {
    return (
      <div className="p-6 max-w-3xl mx-auto space-y-6">
        <Helmet><title>Commissions | SuperAdmin</title></Helmet>

        {/* Header */}
        <div className="flex items-center gap-3">
          <Gift className="text-[#C8A96E]" size={28} />
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Commissions de parrainage</h1>
            <p className="text-slate-500 text-sm">Configuration requise</p>
          </div>
        </div>

        <Card className="border-amber-300 bg-gradient-to-br from-amber-50 to-orange-50 shadow-md">
          <CardContent className="p-6 space-y-5">
            <div className="flex items-start gap-4">
              <div className="bg-amber-100 p-3 rounded-xl">
                <AlertTriangle className="text-amber-600" size={26} />
              </div>
              <div>
                <h2 className="text-lg font-bold text-amber-900">Collection non disponible</h2>
                <p className="text-amber-700 text-sm mt-1">
                  La collection <code className="bg-white border border-amber-200 px-1.5 py-0.5 rounded font-mono text-amber-800">parrainage_commissions</code> n'existe pas encore dans PocketBase.
                  Exécutez le script de configuration ou créez-la manuellement.
                </p>
              </div>
            </div>

            {/* Setup command */}
            <div className="bg-slate-900 rounded-xl p-4">
              <p className="text-slate-400 text-xs mb-2 font-medium">Terminal — depuis la racine du projet</p>
              <code className="text-green-400 text-sm font-mono break-all">
                PB_EMAIL=votre@email.com PB_PASS=motdepasse node create_pb_collections.mjs
              </code>
            </div>

            {/* Fields table */}
            <div>
              <p className="text-sm font-semibold text-slate-700 mb-3">
                Champs requis pour <code className="font-mono bg-slate-100 px-1 rounded">parrainage_commissions</code>
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {[
                  { name: 'parrainEmail',          type: 'email',  req: true },
                  { name: 'amount',                type: 'number', req: true },
                  { name: 'parrainName',           type: 'text',   req: false },
                  { name: 'filleulEmail',          type: 'email',  req: false },
                  { name: 'filleulName',           type: 'text',   req: false },
                  { name: 'filleulRegistrationId', type: 'text',   req: false },
                  { name: 'status',                type: 'select', req: false },
                  { name: 'notes',                 type: 'text',   req: false },
                  { name: 'paymentDate',           type: 'text',   req: false },
                ].map(f => (
                  <div key={f.name} className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2">
                    <code className="font-mono text-xs text-slate-800 font-semibold flex-1">{f.name}</code>
                    <span className="text-xs text-slate-400 bg-slate-100 px-1.5 rounded">{f.type}</span>
                    {f.req && <span className="text-xs text-red-600 font-medium">requis</span>}
                  </div>
                ))}
              </div>
            </div>

            <button
              onClick={() => window.location.reload()}
              className="w-full py-2.5 rounded-lg bg-[#8B1A1A] hover:bg-[#8B1A1A]/90 text-white text-sm font-medium transition-colors"
            >
              Réessayer après création de la collection
            </button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 max-w-[1400px] mx-auto space-y-6">
      <Helmet><title>Commissions | SuperAdmin</title></Helmet>

      {/* ── Header ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900 flex items-center gap-3">
            <Gift className="text-[#C8A96E]" size={30} />
            Commissions de parrainage
          </h1>
          <p className="text-slate-500 text-sm mt-1">Gérez les commissions des clients parrains.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={handleOpenAutoDetect} className="gap-2 text-sm">
            <RefreshCw size={15} /> Parrainages non traités
          </Button>
          <Button variant="outline" onClick={handleExport} className="gap-2 text-sm" disabled={loading}>
            <Download size={15} /> Exporter CSV
          </Button>
          <Button
            onClick={openNewForm}
            className="bg-[#8B1A1A] hover:bg-[#8B1A1A]/90 text-white gap-2"
          >
            <Plus size={16} /> Ajouter une commission
          </Button>
        </div>
      </div>

      {/* ── Stats row ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total commissions"
          value={loading ? '—' : `${totalAmount.toLocaleString('fr-FR')} FCFA`}
          sub={`${commissions.length} enregistrement(s)`}
          color="#8B1A1A"
          loading={loading}
        />
        <StatCard
          label="En attente"
          value={enAttente}
          sub="À valider"
          color="#d97706"
          loading={loading}
        />
        <StatCard
          label="Validées"
          value={validees}
          sub="À régler"
          color="#2563eb"
          loading={loading}
        />
        <StatCard
          label="Payées"
          value={payees}
          sub="Réglées"
          color="#16a34a"
          loading={loading}
        />
      </div>

      {/* ── Filter bar ── */}
      <div className="flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <Input
            className="pl-9 text-sm"
            placeholder="Rechercher parrain, filleul..."
            value={filterSearch}
            onChange={e => setFilterSearch(e.target.value)}
          />
        </div>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Tous les statuts" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous les statuts</SelectItem>
            {COMMISSION_STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* ── Table ── */}
      <Card className="border-slate-200 shadow-sm">
        <CardContent className="p-0">
          {loading ? (
            <div className="p-6 space-y-3">
              {[1,2,3,4,5].map(i => <Skeleton key={i} className="h-12 w-full rounded" />)}
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-14 text-center flex flex-col items-center gap-2">
              <Gift className="text-slate-300" size={40} />
              <p className="text-slate-400 text-sm">
                {commissions.length === 0
                  ? 'Aucune commission enregistrée.'
                  : 'Aucune commission ne correspond aux filtres.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-600 font-medium border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Parrain</th>
                    <th className="px-4 py-3">Filleul</th>
                    <th className="px-4 py-3 hidden md:table-cell">Dossier filleul</th>
                    <th className="px-4 py-3">Montant</th>
                    <th className="px-4 py-3">Statut</th>
                    <th className="px-4 py-3 hidden lg:table-cell">Date</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map(comm => {
                    const reg = registrations.find(r => r.id === comm.filleulRegistrationId);
                    const isUpdating = updatingId === comm.id;
                    return (
                      <tr key={comm.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-900 truncate max-w-[140px]">{comm.parrainName || '—'}</div>
                          <div className="text-xs text-slate-400 truncate max-w-[140px]">{comm.parrainEmail}</div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-900 truncate max-w-[140px]">{comm.filleulName || '—'}</div>
                          <div className="text-xs text-slate-400 truncate max-w-[140px]">{comm.filleulEmail}</div>
                        </td>
                        <td className="px-4 py-3 hidden md:table-cell">
                          {reg ? (
                            <div>
                              <div className="text-xs text-slate-600 font-medium">
                                {reg.firstName} {reg.lastName}
                              </div>
                              <div className="text-xs text-slate-400">Statut : {reg.status}</div>
                            </div>
                          ) : comm.filleulRegistrationId ? (
                            <span className="text-xs text-slate-400 font-mono">{comm.filleulRegistrationId.slice(0, 8)}…</span>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-semibold text-slate-800 whitespace-nowrap">
                          {formatAmount(comm.amount)}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={comm.status} />
                        </td>
                        <td className="px-4 py-3 hidden lg:table-cell text-xs text-slate-500 whitespace-nowrap">
                          {comm.paymentDate
                            ? formatDate(comm.paymentDate)
                            : formatDate(comm.created)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={isUpdating}
                                className="h-8 px-2 gap-1 text-xs"
                              >
                                {isUpdating ? <Loader2 size={12} className="animate-spin" /> : null}
                                Actions <ChevronDown size={12} />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-40">
                              {comm.status === 'En attente' && (
                                <DropdownMenuItem onClick={() => handleStatusChange(comm, 'Validée')}>
                                  <CheckCircle2 size={13} className="mr-2 text-blue-600" />
                                  Valider
                                </DropdownMenuItem>
                              )}
                              {comm.status === 'Validée' && (
                                <DropdownMenuItem onClick={() => handleStatusChange(comm, 'Payée')}>
                                  <DollarSign size={13} className="mr-2 text-green-600" />
                                  Marquer Payée
                                </DropdownMenuItem>
                              )}
                              {!['Annulée', 'Payée'].includes(comm.status) && (
                                <DropdownMenuItem
                                  onClick={() => handleStatusChange(comm, 'Annulée')}
                                  className="text-red-600 focus:text-red-700"
                                >
                                  <XCircle size={13} className="mr-2" />
                                  Annuler
                                </DropdownMenuItem>
                              )}
                              {['Annulée', 'Payée'].includes(comm.status) && (
                                <DropdownMenuItem
                                  onClick={() => handleStatusChange(comm, 'En attente')}
                                >
                                  <Clock size={13} className="mr-2 text-amber-600" />
                                  Remettre en attente
                                </DropdownMenuItem>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── Add Commission Modal ── */}
      <Dialog open={isFormOpen} onOpenChange={v => { if (!saving) setIsFormOpen(v); }}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Gift className="text-[#C8A96E]" size={20} />
              Ajouter une commission
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-3">
            {/* Registration selector */}
            <div className="space-y-1.5">
              <Label>Dossier d'inscription filleul (optionnel)</Label>
              <Select
                value={formData.filleulRegistrationId || 'none'}
                onValueChange={v => handleRegistrationSelect(v === 'none' ? '' : v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner une inscription…" />
                </SelectTrigger>
                <SelectContent className="max-h-52">
                  <SelectItem value="none">— Aucune inscription liée —</SelectItem>
                  {registrations.map(r => (
                    <SelectItem key={r.id} value={r.id}>
                      {r.firstName} {r.lastName} — {r.email} ({r.status})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-slate-400">La sélection pré-remplit les champs parrain/filleul.</p>
            </div>

            <Separator />

            {/* Parrain */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="parrain-name">Nom du parrain <span className="text-red-500">*</span></Label>
                <Input id="parrain-name" value={formData.parrainName} onChange={e => handleField('parrainName', e.target.value)} placeholder="Prénom Nom" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="parrain-email">Email du parrain <span className="text-red-500">*</span></Label>
                <Input id="parrain-email" type="email" value={formData.parrainEmail} onChange={e => handleField('parrainEmail', e.target.value)} placeholder="parrain@email.com" />
              </div>
            </div>

            {/* Filleul */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="filleul-name">Nom du filleul</Label>
                <Input id="filleul-name" value={formData.filleulName} onChange={e => handleField('filleulName', e.target.value)} placeholder="Prénom Nom" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="filleul-email">Email du filleul <span className="text-red-500">*</span></Label>
                <Input id="filleul-email" type="email" value={formData.filleulEmail} onChange={e => handleField('filleulEmail', e.target.value)} placeholder="filleul@email.com" />
              </div>
            </div>

            {/* Amount + Status */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="comm-amount">Montant (FCFA) <span className="text-red-500">*</span></Label>
                <Input
                  id="comm-amount"
                  type="number"
                  min="0"
                  value={formData.amount}
                  onChange={e => handleField('amount', e.target.value)}
                  placeholder="Ex: 150000"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Statut</Label>
                <Select value={formData.status} onValueChange={v => handleField('status', v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {COMMISSION_STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Notes */}
            <div className="space-y-1.5">
              <Label htmlFor="comm-notes">Notes</Label>
              <Textarea id="comm-notes" rows={2} value={formData.notes} onChange={e => handleField('notes', e.target.value)} placeholder="Observations internes…" />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setIsFormOpen(false)} disabled={saving}>Annuler</Button>
            <Button onClick={handleSave} disabled={saving} className="bg-[#8B1A1A] hover:bg-[#8B1A1A]/90 text-white">
              {saving ? <Loader2 size={15} className="animate-spin mr-2" /> : null}
              Enregistrer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Auto-detect Modal ── */}
      <Dialog open={isAutoDetectOpen} onOpenChange={setIsAutoDetectOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <AlertTriangle className="text-amber-500" size={20} />
              Parrainages non traités
            </DialogTitle>
          </DialogHeader>

          <p className="text-sm text-slate-500 pb-2">
            Ces inscriptions ont un champ <code className="bg-slate-100 px-1 rounded text-xs">parrain</code> renseigné
            mais n'ont pas encore de commission enregistrée.
          </p>

          {autoDetecting ? (
            <div className="flex items-center gap-2 py-6 justify-center text-slate-400">
              <Loader2 size={18} className="animate-spin" /> Analyse en cours…
            </div>
          ) : unprocessed.length === 0 ? (
            <div className="py-8 text-center flex flex-col items-center gap-2">
              <CheckCircle2 className="text-green-400" size={36} />
              <p className="text-slate-500 text-sm">Tous les parrainages ont été traités.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {unprocessed.map(reg => (
                <div key={reg.id} className="flex items-center justify-between gap-3 p-3 border border-amber-200 bg-amber-50 rounded-lg">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 text-sm truncate">
                      {reg.firstName} {reg.lastName}
                    </p>
                    <p className="text-xs text-slate-500 truncate">{reg.email}</p>
                    <div className="flex items-center gap-1 mt-1 text-xs text-amber-700">
                      <Gift size={11} />
                      <span>Parrain : <strong>{reg.parrain}</strong></span>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => handleCreateAutoCommission(reg)}
                    disabled={creatingAutoId === reg.id}
                    className="bg-[#8B1A1A] hover:bg-[#8B1A1A]/90 text-white shrink-0 text-xs h-8"
                  >
                    {creatingAutoId === reg.id
                      ? <Loader2 size={12} className="animate-spin mr-1" />
                      : <Plus size={12} className="mr-1" />}
                    Créer commission
                  </Button>
                </div>
              ))}
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAutoDetectOpen(false)}>Fermer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SuperAdminCommissionsPage;
