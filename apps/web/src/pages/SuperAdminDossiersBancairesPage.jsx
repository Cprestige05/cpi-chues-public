
import React, { useState, useEffect, useCallback } from 'react';
import { Helmet } from 'react-helmet';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileText, Search, Filter, Download, Eye, Clock, CheckCircle2,
  XCircle, AlertTriangle, ChevronRight, RefreshCw, Plus, Building,
  User, Calendar, CreditCard, ArrowUpRight, Loader2, MoreHorizontal,
  SortAsc, Banknote, FileCheck, TrendingUp
} from 'lucide-react';
import pb from '@/lib/pocketbaseClient.js';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';

const GOLD = '#C8A96E';
const BURGUNDY = '#8B1A1A';

const BANKING_STATUSES = [
  { key: 'Dossier complet',              label: 'Dossier complet',              color: '#3b82f6', bg: '#eff6ff' },
  { key: 'Dossier vérifié par CPI',      label: 'Vérifié par CPI',              color: '#8b5cf6', bg: '#f5f3ff' },
  { key: 'Dossier déposé à la CBAO',     label: 'Déposé à la CBAO',             color: '#f59e0b', bg: '#fffbeb' },
  { key: 'En analyse bancaire',          label: 'En analyse bancaire',          color: '#f97316', bg: '#fff7ed' },
  { key: 'Financement validé',           label: 'Financement validé',           color: '#10b981', bg: '#f0fdf4' },
  { key: 'Premier décaissement reçu',    label: '1er décaissement',             color: '#059669', bg: '#ecfdf5' },
  { key: 'Deuxième décaissement reçu',   label: '2ème décaissement',            color: '#0d9488', bg: '#f0fdfa' },
  { key: 'Troisième décaissement reçu',  label: '3ème décaissement',            color: '#0284c7', bg: '#eff6ff' },
  { key: 'Paiement complet reçu',        label: 'Paiement complet',             color: '#16a34a', bg: '#f0fdf4' },
];

const STATUS_MAP = Object.fromEntries(BANKING_STATUSES.map(s => [s.key, s]));

function StatusBadge({ status }) {
  const cfg = STATUS_MAP[status] || { color: '#6b7280', bg: '#f9fafb', label: status };
  return (
    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium" style={{ color: cfg.color, background: cfg.bg }}>
      {cfg.label}
    </span>
  );
}

function KpiCard({ icon: Icon, label, value, color, loading }) {
  return (
    <Card className="shadow-sm border-gray-100">
      <CardContent className="p-5">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl" style={{ background: `${color}15` }}>
            <Icon size={18} style={{ color }} />
          </div>
          <div>
            {loading ? <Skeleton className="h-7 w-14 mb-1" /> : <div className="text-2xl font-bold text-gray-900">{value}</div>}
            <div className="text-xs text-gray-500">{label}</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function DossierRow({ reg, index, onViewDetails }) {
  const cfg = STATUS_MAP[reg.status] || { color: '#6b7280' };
  return (
    <motion.tr
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.03, duration: 0.3 }}
      className="hover:bg-gray-50 transition-colors border-b border-gray-50 last:border-0"
    >
      <td className="px-4 py-3.5">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-semibold shrink-0"
            style={{ background: BURGUNDY }}>
            {(reg.expand?.clientId?.name || reg.clientName || '?').charAt(0).toUpperCase()}
          </div>
          <div>
            <div className="text-sm font-medium text-gray-800">{reg.expand?.clientId?.name || reg.clientName || 'N/A'}</div>
            <div className="text-xs text-gray-400">{reg.expand?.clientId?.email || reg.clientEmail || ''}</div>
          </div>
        </div>
      </td>
      <td className="px-4 py-3.5">
        <div className="text-sm text-gray-700">{reg.bienType || 'N/A'}</div>
        <div className="text-xs text-gray-400">{reg.region || ''}</div>
      </td>
      <td className="px-4 py-3.5">
        <StatusBadge status={reg.status} />
      </td>
      <td className="px-4 py-3.5">
        <div className="text-sm text-gray-700">{reg.bankName || 'CBAO'}</div>
      </td>
      <td className="px-4 py-3.5">
        <div className="text-xs text-gray-500">
          {new Date(reg.created).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: '2-digit' })}
        </div>
      </td>
      <td className="px-4 py-3.5">
        <div className="flex items-center gap-1.5">
          <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => onViewDetails(reg)}>
            <Eye size={13} className="mr-1" /> Voir
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="h-7 w-7 p-0">
                <MoreHorizontal size={13} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="text-sm">
              <DropdownMenuItem>Mettre à jour le statut</DropdownMenuItem>
              <DropdownMenuItem>Ajouter une note</DropdownMenuItem>
              <DropdownMenuItem>Générer document</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </td>
    </motion.tr>
  );
}

export default function SuperAdminDossiersBancairesPage() {
  const [dossiers, setDossiers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('-created');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [selected, setSelected] = useState(null);
  const PER_PAGE = 20;

  const bankingStatusKeys = BANKING_STATUSES.map(s => s.key);

  const fetchDossiers = useCallback(async () => {
    setLoading(true);
    try {
      const filters = [
        `(${bankingStatusKeys.map(s => `status = "${s}"`).join(' || ')})`,
      ];
      if (statusFilter !== 'all') filters.push(`status = "${statusFilter}"`);
      if (search.trim()) {
        filters.push(`(clientName ~ "${search}" || clientEmail ~ "${search}" || bienType ~ "${search}")`);
      }

      const result = await pb.collection('registrations').getList(page, PER_PAGE, {
        filter: filters.length > 1 && statusFilter !== 'all'
          ? `(${bankingStatusKeys.map(s => `status = "${s}"`).join(' || ')}) && status = "${statusFilter}"`
          : filters.join(' && '),
        sort: sortBy,
        expand: 'clientId',
        $autoCancel: false,
      });
      setDossiers(result.items);
      setTotalPages(result.totalPages);
      setTotalItems(result.totalItems);
    } catch (err) {
      console.error('Dossiers bancaires fetch error:', err);
      // Fallback: load all registrations with banking statuses
      try {
        const result = await pb.collection('registrations').getList(page, PER_PAGE, {
          filter: bankingStatusKeys.map(s => `status = "${s}"`).join(' || '),
          sort: sortBy,
          $autoCancel: false,
        });
        setDossiers(result.items);
        setTotalPages(result.totalPages);
        setTotalItems(result.totalItems);
      } catch {
        setDossiers([]);
      }
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, sortBy, page]);

  useEffect(() => { fetchDossiers(); }, [fetchDossiers]);

  // KPIs
  const kpiData = {
    total: totalItems,
    enAnalyse: dossiers.filter(d => d.status === 'En analyse bancaire').length,
    valides: dossiers.filter(d => d.status === 'Financement validé' || d.status === 'Paiement complet reçu').length,
    attente: dossiers.filter(d => d.status === 'Dossier complet' || d.status === 'Dossier vérifié par CPI').length,
  };

  const exportCSV = () => {
    const rows = [['Nom', 'Email', 'Bien', 'Région', 'Statut', 'Banque', 'Date']];
    dossiers.forEach(d => {
      rows.push([
        d.expand?.clientId?.name || d.clientName || '',
        d.expand?.clientId?.email || d.clientEmail || '',
        d.bienType || '',
        d.region || '',
        d.status || '',
        d.bankName || 'CBAO',
        new Date(d.created).toLocaleDateString('fr-FR'),
      ]);
    });
    const csv = rows.map(r => r.join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a = document.createElement('a'); a.href = url; a.download = 'dossiers-bancaires.csv'; a.click();
  };

  return (
    <div className="min-h-screen bg-gray-50/60 pb-12">
      <Helmet><title>Dossiers Bancaires | CPI SuperAdmin</title></Helmet>

      {/* Header */}
      <div className="px-6 pt-6 pb-4">
        <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <div className="p-2 rounded-xl" style={{ background: `${BURGUNDY}15` }}>
                  <Banknote size={18} style={{ color: BURGUNDY }} />
                </div>
                <h1 className="text-xl font-bold text-gray-900">Dossiers Bancaires</h1>
              </div>
              <p className="text-sm text-gray-500">Suivi des dossiers de financement CBAO et partenaires</p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" className="gap-2" onClick={exportCSV}>
                <Download size={14} /> Exporter
              </Button>
              <Button size="sm" className="gap-2 text-white" style={{ background: BURGUNDY }}>
                <Plus size={14} /> Nouveau dossier
              </Button>
            </div>
          </div>

          {/* KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
            <KpiCard icon={FileText}    label="Total dossiers"    value={totalItems}       color={BURGUNDY} loading={loading} />
            <KpiCard icon={Clock}       label="En attente"        value={kpiData.attente}  color="#f59e0b"  loading={loading} />
            <KpiCard icon={TrendingUp}  label="En analyse banque" value={kpiData.enAnalyse}color="#f97316"  loading={loading} />
            <KpiCard icon={CheckCircle2}label="Financements OK"   value={kpiData.valides}  color="#10b981"  loading={loading} />
          </div>

          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <Input
                placeholder="Rechercher un client, dossier..."
                value={search}
                onChange={e => { setSearch(e.target.value); setPage(1); }}
                className="pl-9 h-9 text-sm bg-white"
              />
            </div>
            <Select value={statusFilter} onValueChange={v => { setStatusFilter(v); setPage(1); }}>
              <SelectTrigger className="w-full sm:w-52 h-9 text-sm bg-white">
                <SelectValue placeholder="Tous les statuts" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les statuts</SelectItem>
                {BANKING_STATUSES.map(s => <SelectItem key={s.key} value={s.key}>{s.label}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="w-full sm:w-44 h-9 text-sm bg-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="-created">Plus récent</SelectItem>
                <SelectItem value="created">Plus ancien</SelectItem>
                <SelectItem value="status">Par statut</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" size="sm" onClick={fetchDossiers} className="h-9 gap-1.5">
              <RefreshCw size={13} /> Actualiser
            </Button>
          </div>
        </motion.div>
      </div>

      {/* Status tabs */}
      <div className="px-6 mb-4">
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
          <button
            onClick={() => { setStatusFilter('all'); setPage(1); }}
            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${statusFilter === 'all' ? 'text-white' : 'bg-white text-gray-500 border border-gray-200 hover:bg-gray-50'}`}
            style={statusFilter === 'all' ? { background: BURGUNDY } : {}}
          >
            Tous ({totalItems})
          </button>
          {BANKING_STATUSES.map(s => (
            <button
              key={s.key}
              onClick={() => { setStatusFilter(s.key); setPage(1); }}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-all border`}
              style={statusFilter === s.key
                ? { background: s.color, color: '#fff', borderColor: s.color }
                : { background: s.bg, color: s.color, borderColor: `${s.color}30` }
              }
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="px-6">
        <Card className="shadow-sm border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50/80 border-b border-gray-100">
                  {['Client', 'Bien / Région', 'Statut', 'Banque', 'Date', 'Actions'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  [...Array(8)].map((_, i) => (
                    <tr key={i} className="border-b border-gray-50">
                      {[...Array(6)].map((__, j) => (
                        <td key={j} className="px-4 py-3.5"><Skeleton className="h-5 w-full" /></td>
                      ))}
                    </tr>
                  ))
                ) : dossiers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-16 text-gray-400">
                      <FileText size={40} className="mx-auto mb-3 opacity-20" />
                      <p className="text-sm">Aucun dossier bancaire trouvé</p>
                      <p className="text-xs mt-1">Modifiez vos filtres ou ajoutez un dossier</p>
                    </td>
                  </tr>
                ) : (
                  dossiers.map((reg, i) => (
                    <DossierRow key={reg.id} reg={reg} index={i} onViewDetails={setSelected} />
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
              <span className="text-xs text-gray-500">{totalItems} dossiers au total</span>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="h-7 text-xs">
                  Précédent
                </Button>
                <span className="flex items-center text-xs text-gray-500 px-2">{page} / {totalPages}</span>
                <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)} className="h-7 text-xs">
                  Suivant
                </Button>
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Detail panel */}
      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0, x: 60 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 60 }}
            className="fixed inset-y-0 right-0 w-full sm:w-96 bg-white shadow-2xl z-50 flex flex-col"
          >
            <div className="flex items-center justify-between p-5 border-b" style={{ borderColor: `${BURGUNDY}20` }}>
              <h2 className="font-semibold text-gray-800">Détail du dossier</h2>
              <button onClick={() => setSelected(null)} className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors">
                <XCircle size={18} className="text-gray-400" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              <div className="p-4 rounded-xl" style={{ background: `${BURGUNDY}08` }}>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold text-sm" style={{ background: BURGUNDY }}>
                    {(selected.expand?.clientId?.name || selected.clientName || '?').charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div className="font-medium text-gray-800">{selected.expand?.clientId?.name || selected.clientName || 'N/A'}</div>
                    <div className="text-xs text-gray-400">{selected.expand?.clientId?.email || selected.clientEmail || ''}</div>
                  </div>
                </div>
              </div>

              {[
                ['Bien', selected.bienType || 'N/A'],
                ['Région', selected.region || 'N/A'],
                ['Statut actuel', <StatusBadge key="s" status={selected.status} />],
                ['Banque partenaire', selected.bankName || 'CBAO'],
                ['Date création', new Date(selected.created).toLocaleDateString('fr-FR', { dateStyle: 'long' })],
                ['Dernière mise à jour', new Date(selected.updated).toLocaleDateString('fr-FR', { dateStyle: 'long' })],
              ].map(([label, value], i) => (
                <div key={i} className="flex items-start justify-between gap-3">
                  <span className="text-xs text-gray-400 shrink-0 pt-0.5">{label}</span>
                  <span className="text-sm text-gray-700 text-right">{value}</span>
                </div>
              ))}
            </div>
            <div className="p-5 border-t space-y-2">
              <Button className="w-full text-white h-9" style={{ background: BURGUNDY }}>
                Modifier le statut
              </Button>
              <Button variant="outline" className="w-full h-9 text-sm">
                Générer un document
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {selected && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/30 z-40" onClick={() => setSelected(null)} />
      )}
    </div>
  );
}
