
import React, { useState, useEffect, useCallback } from 'react';
import { Helmet } from 'react-helmet';
import {
  CreditCard, Search, Plus, Download, Loader2, Edit2, Trash2,
  CheckCircle2, Clock, XCircle, TrendingUp, RefreshCw, FileSpreadsheet
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from '@/components/ui/table';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose
} from '@/components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import { toast } from 'sonner';
import { usePayments } from '@/hooks/usePayments.js';

const STATUSES = ['Tous', 'Validé', 'En attente', 'Rejete'];
const PERIODS  = ['Tous', 'Ce mois', 'Mois précédent', 'Cette année'];
const MODES    = ['Virement', 'Chèque', 'Espèces', 'Mobile Money'];

const statusConfig = {
  'Validé':     { label: 'Validé',     icon: CheckCircle2, className: 'bg-green-100 text-green-700 border-green-200' },
  'En attente': { label: 'En attente', icon: Clock,         className: 'bg-amber-100 text-amber-700 border-amber-200' },
  'Rejete':     { label: 'Rejeté',     icon: XCircle,       className: 'bg-red-100 text-red-700 border-red-200' },
};

const emptyForm = {
  clientName: '',
  programName: '',
  amount: '',
  paymentDate: new Date().toISOString().split('T')[0],
  paymentMode: 'Virement',
  reference: '',
  receiptNumber: '',
  status: 'Validé',
  notes: '',
};

const formatCurrency = (amount) =>
  new Intl.NumberFormat('fr-SN', { style: 'currency', currency: 'XOF', maximumFractionDigits: 0 }).format(amount || 0);

const formatDate = (dateStr) => {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('fr-FR');
};

const StatusBadge = ({ status }) => {
  const cfg = statusConfig[status] || { label: status, className: 'bg-gray-100 text-gray-700 border-gray-200' };
  return (
    <Badge variant="outline" className={`font-medium text-xs ${cfg.className}`}>
      {cfg.label}
    </Badge>
  );
};

const AdminPaiementsPage = () => {
  const { payments, loading, totalItems, totals, fetchPayments, createPayment, updatePayment, deletePayment, exportToExcel } = usePayments();

  const [page, setPage]       = useState(1);
  const [search, setSearch]   = useState('');
  const [status, setStatus]   = useState('Tous');
  const [period, setPeriod]   = useState('Tous');

  const [dialogOpen, setDialogOpen]     = useState(false);
  const [editTarget, setEditTarget]     = useState(null);
  const [formData, setFormData]         = useState(emptyForm);
  const [submitting, setSubmitting]     = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteOpen, setDeleteOpen]     = useState(false);
  const [exporting, setExporting]       = useState(false);

  const handleExportExcel = async () => {
    setExporting(true);
    try {
      await exportToExcel({ search, status, period });
    } finally {
      setExporting(false);
    }
  };

  const load = useCallback(() => {
    fetchPayments(page, { search, status, period });
  }, [fetchPayments, page, search, status, period]);

  useEffect(() => {
    load();
  }, [load]);

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => {
      setPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [search]);

  const openCreate = () => {
    setEditTarget(null);
    setFormData(emptyForm);
    setDialogOpen(true);
  };

  const openEdit = (payment) => {
    setEditTarget(payment);
    setFormData({
      clientName:    payment.clientName    || '',
      programName:   payment.programName   || '',
      amount:        String(payment.amount || ''),
      paymentDate:   payment.paymentDate   ? payment.paymentDate.split('T')[0] : '',
      paymentMode:   payment.paymentMode   || 'Virement',
      reference:     payment.reference     || '',
      receiptNumber: payment.receiptNumber || '',
      status:        payment.status        || 'Validé',
      notes:         payment.notes         || '',
    });
    setDialogOpen(true);
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.clientName || !formData.amount || !formData.paymentDate) {
      toast.error('Veuillez remplir les champs obligatoires');
      return;
    }
    setSubmitting(true);
    try {
      const payload = { ...formData, amount: parseFloat(formData.amount) || 0 };
      if (editTarget) {
        await updatePayment(editTarget.id, payload);
      } else {
        await createPayment(payload);
      }
      setDialogOpen(false);
      load();
    } catch (_) {
      // error toast handled in hook
    } finally {
      setSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deletePayment(deleteTarget.id);
      setDeleteOpen(false);
      setDeleteTarget(null);
      load();
    } catch (_) {}
  };

  const totalPages = Math.ceil(totalItems / 20) || 1;

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-7xl mx-auto pb-16">
      <Helmet><title>Gestion des Paiements | Admin CPI</title></Helmet>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">Paiements</h1>
          <p className="text-muted-foreground mt-1">Enregistrement et suivi des versements clients</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportExcel}
            disabled={exporting || loading}
            className="gap-2 border-green-300 text-green-700 hover:bg-green-50"
          >
            {exporting
              ? <Loader2 size={16} className="animate-spin" />
              : <FileSpreadsheet size={16} />
            }
            Export Excel
          </Button>
          <Button size="sm" onClick={openCreate} className="gap-2">
            <Plus size={16} /> Nouveau paiement
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: 'Affiché (filtré)', value: formatCurrency(totals.displayed), icon: CreditCard,   color: 'blue' },
          { label: 'Ce mois',          value: formatCurrency(totals.thisMonth),  icon: TrendingUp,  color: 'green' },
          { label: 'Cette année',       value: formatCurrency(totals.thisYear),   icon: CheckCircle2, color: 'purple' },
        ].map(({ label, value, icon: Icon, color }) => (
          <Card key={label} className="shadow-sm">
            <CardContent className="p-5 flex items-center gap-4">
              <div className={`w-12 h-12 rounded-xl bg-${color}-100 flex items-center justify-center shrink-0`}>
                <Icon className={`text-${color}-600`} size={24} />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">{label}</p>
                <p className="text-xl font-bold text-foreground">{value}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <Card className="shadow-sm">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
              <Input
                placeholder="Rechercher client, référence, reçu..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={status} onValueChange={v => { setStatus(v); setPage(1); }}>
              <SelectTrigger className="w-full sm:w-40">
                <SelectValue placeholder="Statut" />
              </SelectTrigger>
              <SelectContent>
                {STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={period} onValueChange={v => { setPeriod(v); setPage(1); }}>
              <SelectTrigger className="w-full sm:w-44">
                <SelectValue placeholder="Période" />
              </SelectTrigger>
              <SelectContent>
                {PERIODS.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button variant="ghost" size="icon" onClick={load} title="Rafraîchir">
              <RefreshCw size={16} />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card className="shadow-sm overflow-hidden">
        <CardHeader className="p-4 border-b border-border bg-muted/20">
          <CardTitle className="text-base font-semibold">
            {totalItems} paiement{totalItems !== 1 ? 's' : ''}
          </CardTitle>
        </CardHeader>
        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex items-center justify-center py-16 gap-3">
              <Loader2 className="animate-spin text-primary" size={28} />
              <span className="text-muted-foreground font-medium">Chargement...</span>
            </div>
          ) : payments.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
              <CreditCard size={40} className="mb-3 opacity-30" />
              <p className="font-medium">Aucun paiement trouvé</p>
              <p className="text-sm mt-1">Essayez de modifier les filtres ou d'ajouter un paiement.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Programme</TableHead>
                  <TableHead>Montant</TableHead>
                  <TableHead>Mode</TableHead>
                  <TableHead>Référence</TableHead>
                  <TableHead>N° Reçu</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.map(p => (
                  <TableRow key={p.id} className="hover:bg-muted/30">
                    <TableCell className="text-sm">{formatDate(p.paymentDate)}</TableCell>
                    <TableCell className="font-medium text-sm">{p.clientName || '-'}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{p.programName || '-'}</TableCell>
                    <TableCell className="font-semibold text-sm">{formatCurrency(p.amount)}</TableCell>
                    <TableCell className="text-sm">{p.paymentMode || '-'}</TableCell>
                    <TableCell className="text-sm font-mono text-muted-foreground">{p.reference || '-'}</TableCell>
                    <TableCell className="text-sm font-mono">{p.receiptNumber || '-'}</TableCell>
                    <TableCell><StatusBadge status={p.status} /></TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(p)}>
                          <Edit2 size={14} />
                        </Button>
                        <Button
                          variant="ghost" size="icon"
                          className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                          onClick={() => { setDeleteTarget(p); setDeleteOpen(true); }}
                        >
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-border">
            <p className="text-sm text-muted-foreground">
              Page {page} / {totalPages}
            </p>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>
                Précédent
              </Button>
              <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>
                Suivant
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Create / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editTarget ? 'Modifier le paiement' : 'Nouveau paiement'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 py-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1 sm:col-span-2">
                <label className="text-sm font-medium">Nom du client <span className="text-destructive">*</span></label>
                <Input value={formData.clientName} onChange={e => handleChange('clientName', e.target.value)} placeholder="Prénom Nom" required />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Programme</label>
                <Input value={formData.programName} onChange={e => handleChange('programName', e.target.value)} placeholder="Ex: CHUES Dakar" />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Montant (XOF) <span className="text-destructive">*</span></label>
                <Input type="number" min="0" step="1" value={formData.amount} onChange={e => handleChange('amount', e.target.value)} placeholder="0" required />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Date de paiement <span className="text-destructive">*</span></label>
                <Input type="date" value={formData.paymentDate} onChange={e => handleChange('paymentDate', e.target.value)} required />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Mode de paiement</label>
                <Select value={formData.paymentMode} onValueChange={v => handleChange('paymentMode', v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {MODES.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Référence</label>
                <Input value={formData.reference} onChange={e => handleChange('reference', e.target.value)} placeholder="Réf. bancaire" />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">N° Reçu</label>
                <Input value={formData.receiptNumber} onChange={e => handleChange('receiptNumber', e.target.value)} placeholder="REC-2025-001" />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Statut</label>
                <Select value={formData.status} onValueChange={v => handleChange('status', v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {['Validé', 'En attente', 'Rejete'].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label className="text-sm font-medium">Notes</label>
                <Input value={formData.notes} onChange={e => handleChange('notes', e.target.value)} placeholder="Observations..." />
              </div>
            </div>
            <DialogFooter className="pt-2">
              <DialogClose asChild>
                <Button type="button" variant="outline">Annuler</Button>
              </DialogClose>
              <Button type="submit" disabled={submitting} className="gap-2">
                {submitting && <Loader2 size={14} className="animate-spin" />}
                {editTarget ? 'Enregistrer' : 'Créer'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Supprimer ce paiement ?</DialogTitle>
          </DialogHeader>
          <p className="text-muted-foreground text-sm py-2">
            Cette action est irréversible. Le paiement de <strong>{deleteTarget ? formatCurrency(deleteTarget.amount) : ''}</strong> pour <strong>{deleteTarget?.clientName}</strong> sera définitivement supprimé.
          </p>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Annuler</Button>
            </DialogClose>
            <Button variant="destructive" onClick={confirmDelete} className="gap-2">
              <Trash2 size={14} /> Supprimer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminPaiementsPage;
