
import React, { useState, useEffect, useCallback } from 'react';
import { Helmet } from 'react-helmet';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ClipboardList, Search, Download, Eye, Plus, RefreshCw, Filter,
  CheckCircle2, Clock, XCircle, AlertTriangle, MoreHorizontal,
  Calendar, User, Building2, MapPin, CreditCard, FileText,
  ArrowUpRight, TrendingUp, Home, Layers, ChevronDown
} from 'lucide-react';
import pb from '@/lib/pocketbaseClient.js';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Link } from 'react-router-dom';

const BURGUNDY = '#8B1A1A';
const GOLD = '#C8A96E';

const ALL_STATUSES = [
  { key: 'Prospect',                        label: 'Prospect',                  color: '#6366f1', bg: '#eef2ff' },
  { key: 'Réservation initiée',             label: 'Réservation initiée',       color: '#f59e0b', bg: '#fffbeb' },
  { key: 'Documents manquants',             label: 'Docs manquants',            color: '#ef4444', bg: '#fef2f2' },
  { key: 'Dossier complet',                 label: 'Dossier complet',           color: '#3b82f6', bg: '#eff6ff' },
  { key: 'Dossier vérifié par CPI',         label: 'Vérifié CPI',               color: '#8b5cf6', bg: '#f5f3ff' },
  { key: 'Dossier déposé à la CBAO',        label: 'Déposé CBAO',               color: '#f59e0b', bg: '#fffbeb' },
  { key: 'En analyse bancaire',             label: 'En analyse',                color: '#f97316', bg: '#fff7ed' },
  { key: 'Financement validé',              label: 'Financement OK',            color: '#10b981', bg: '#f0fdf4' },
  { key: 'Premier décaissement reçu',       label: '1er décaissement',          color: '#059669', bg: '#ecfdf5' },
  { key: 'Deuxième décaissement reçu',      label: '2ème décaissement',         color: '#0d9488', bg: '#f0fdfa' },
  { key: 'Troisième décaissement reçu',     label: '3ème décaissement',         color: '#0284c7', bg: '#eff6ff' },
  { key: 'Paiement complet reçu',           label: 'Paiement complet',          color: '#16a34a', bg: '#f0fdf4' },
  { key: 'Terrain attribué',                label: 'Terrain attribué',          color: '#ca8a04', bg: '#fefce8' },
  { key: 'Chantier démarré',                label: 'Chantier démarré',          color: '#b45309', bg: '#fefce8' },
  { key: 'Gros œuvre terminé',              label: 'Gros œuvre OK',             color: '#92400e', bg: '#fef3c7' },
  { key: 'Second œuvre terminé',            label: 'Second œuvre OK',           color: '#78350f', bg: '#fef3c7' },
  { key: 'Livraison programmée',            label: 'Livraison prévue',          color: '#15803d', bg: '#dcfce7' },
  { key: 'Livré',                           label: 'Livré',                     color: '#166534', bg: '#bbf7d0' },
  { key: 'Rejeté',                          label: 'Rejeté',                    color: '#dc2626', bg: '#fee2e2' },
];
const STATUS_MAP = Object.fromEntries(ALL_STATUSES.map(s => [s.key, s]));

function StatusBadge({ status }) {
  const cfg = STATUS_MAP[status] || { color: '#6b7280', bg: '#f9fafb', label: status };
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium whitespace-nowrap"
      style={{ color: cfg.color, background: cfg.bg }}>
      {cfg.label}
    </span>
  );
}

function KpiCard({ icon: Icon, label, value, sub, color, loading, to }) {
  const content = (
    <Card className="shadow-sm border-gray-100 hover:shadow-md transition-shadow">
      <CardContent className="p-5">
        <div className="flex items-start justify-between mb-3">
          <div className="p-2.5 rounded-xl" style={{ background: `${color}15` }}>
            <Icon size={18} style={{ color }} />
          </div>
        </div>
        {loading ? (
          <Skeleton className="h-8 w-16 mb-1" />
        ) : (
          <div className="text-2xl font-bold text-gray-900">{value}</div>
        )}
        <div className="text-xs text-gray-500 mt-1">{label}</div>
        {sub && <div className="text-xs text-gray-400 mt-0.5">{sub}</div>}
      </CardContent>
    </Card>
  );
  return to ? <Link to={to}>{content}</Link> : content;
}

export default function SuperAdminReservationsPage() {
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [selected, setSelected] = useState(null);
  const [view, setView] = useState('table'); // 'table' | 'cards'
  const PER_PAGE = 25;

  const fetchReservations = useCallback(async () => {
    setLoading(true);
    try {
      const filters = [];
      if (statusFilter !== 'all') filters.push(`status = "${statusFilter}"`);
      if (typeFilter !== 'all') filters.push(`bienType = "${typeFilter}"`);
      if (search.trim()) {
        filters.push(`(clientName ~ "${search}" || clientEmail ~ "${search}" || bienType ~ "${search}")`);
      }
      const result = await pb.collection('registrations').getList(page, PER_PAGE, {
        filter: filters.join(' && ') || '',
        sort: '-created',
        expand: 'clientId',
        $autoCancel: false,
      });
      setReservations(result.items);
      setTotalPages(result.totalPages);
      setTotalItems(result.totalItems);
    } catch {
      setReservations([]);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, typeFilter, page]);

  useEffect(() => { fetchReservations(); }, [fetchReservations]);

  const kpis = {
    total: totalItems,
    prospects: reservations.filter(r => r.status === 'Prospect' || r.status === 'Réservation initiée').length,
    enCours: reservations.filter(r => ['Dossier complet', 'Dossier vérifié par CPI', 'En analyse bancaire', 'Financement validé'].includes(r.status)).length,
    livres: reservations.filter(r => r.status === 'Livré').length,
    villas: reservations.filter(r => r.bienType && r.bienType !== 'PARCELLE').length,
    parcelles: reservations.filter(r => r.bienType === 'PARCELLE').length,
  };

  const exportCSV = () => {
    const rows = [['Réf', 'Client', 'Email', 'Bien', 'Région', 'Statut', 'Date']];
    reservations.forEach(r => rows.push([
      r.id.slice(0, 8), r.expand?.clientId?.name || r.clientName || '',
      r.expand?.clientId?.email || r.clientEmail || '',
      r.bienType || '', r.region || '', r.status || '',
      new Date(r.created).toLocaleDateString('fr-FR'),
    ]));
    const csv = rows.map(r => r.join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a = document.createElement('a'); a.href = url; a.download = 'reservations.csv'; a.click();
  };

  return (
    <div className="min-h-screen bg-gray-50/60 pb-12">
      <Helmet><title>Réservations | CPI SuperAdmin</title></Helmet>

      <div className="px-6 pt-6 pb-4">
        <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <div className="p-2 rounded-xl" style={{ background: `${BURGUNDY}15` }}>
                  <ClipboardList size={18} style={{ color: BURGUNDY }} />
                </div>
                <h1 className="text-xl font-bold text-gray-900">Réservations</h1>
              </div>
              <p className="text-sm text-gray-500">
                Toutes les réservations et inscriptions — {totalItems} au total
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="gap-2" onClick={exportCSV}>
                <Download size={14} /> Exporter CSV
              </Button>
              <Link to="/superadmin/inscriptions">
                <Button size="sm" className="gap-2 text-white" style={{ background: BURGUNDY }}>
                  <ArrowUpRight size={14} /> Vue détaillée
                </Button>
              </Link>
            </div>
          </div>

          {/* KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
            <KpiCard icon={ClipboardList} label="Total"       value={totalItems}      color={BURGUNDY} loading={loading} />
            <KpiCard icon={TrendingUp}    label="Prospects"   value={kpis.prospects}  color="#6366f1"  loading={loading} />
            <KpiCard icon={Clock}         label="En cours"    value={kpis.enCours}    color="#f59e0b"  loading={loading} />
            <KpiCard icon={CheckCircle2}  label="Livrés"      value={kpis.livres}     color="#10b981"  loading={loading} />
            <KpiCard icon={Home}          label="Villas"      value={kpis.villas}     color="#f97316"  loading={loading} />
            <KpiCard icon={MapPin}        label="Parcelles"   value={kpis.parcelles}  color="#06b6d4"  loading={loading} />
          </div>

          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <Input placeholder="Rechercher client, bien, région..." value={search}
                onChange={e => { setSearch(e.target.value); setPage(1); }}
                className="pl-9 h-9 text-sm bg-white" />
            </div>
            <Select value={statusFilter} onValueChange={v => { setStatusFilter(v); setPage(1); }}>
              <SelectTrigger className="w-full sm:w-52 h-9 text-sm bg-white">
                <SelectValue placeholder="Tous les statuts" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les statuts</SelectItem>
                {ALL_STATUSES.map(s => <SelectItem key={s.key} value={s.key}>{s.label}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={typeFilter} onValueChange={v => { setTypeFilter(v); setPage(1); }}>
              <SelectTrigger className="w-full sm:w-40 h-9 text-sm bg-white">
                <SelectValue placeholder="Type de bien" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les types</SelectItem>
                <SelectItem value="PARCELLE">Parcelles</SelectItem>
                <SelectItem value="F3">Villa F3</SelectItem>
                <SelectItem value="F4">Villa F4</SelectItem>
                <SelectItem value="F4_R1">Villa F4 R+1</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" size="sm" onClick={fetchReservations} className="h-9 gap-1.5">
              <RefreshCw size={13} />
            </Button>
          </div>
        </motion.div>
      </div>

      {/* Status quick filters */}
      <div className="px-6 mb-4">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {[{ key: 'all', label: `Tous (${totalItems})`, color: BURGUNDY },
            ...ALL_STATUSES.slice(0, 8).map(s => ({ ...s, label: s.label }))
          ].map(s => (
            <button key={s.key}
              onClick={() => { setStatusFilter(s.key); setPage(1); }}
              className="shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-all border"
              style={statusFilter === s.key
                ? { background: s.color, color: '#fff', borderColor: s.color }
                : { background: '#fff', color: '#6b7280', borderColor: '#e5e7eb' }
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
                  {['Réf', 'Client', 'Type de bien', 'Région', 'Statut', 'Date', 'Actions'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  [...Array(10)].map((_, i) => (
                    <tr key={i} className="border-b border-gray-50">
                      {[...Array(7)].map((__, j) => (
                        <td key={j} className="px-4 py-3.5"><Skeleton className="h-5 w-full" /></td>
                      ))}
                    </tr>
                  ))
                ) : reservations.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-16 text-gray-400">
                      <ClipboardList size={40} className="mx-auto mb-3 opacity-20" />
                      <p className="text-sm">Aucune réservation trouvée</p>
                    </td>
                  </tr>
                ) : reservations.map((r, i) => (
                  <motion.tr key={r.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.025 }}
                    className="hover:bg-gray-50 transition-colors border-b border-gray-50 last:border-0"
                  >
                    <td className="px-4 py-3.5">
                      <span className="font-mono text-xs text-gray-400">#{r.id.slice(0, 8)}</span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-semibold shrink-0"
                          style={{ background: BURGUNDY }}>
                          {(r.expand?.clientId?.name || r.clientName || '?').charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="text-sm font-medium text-gray-800">{r.expand?.clientId?.name || r.clientName || 'N/A'}</div>
                          <div className="text-xs text-gray-400">{r.expand?.clientId?.email || r.clientEmail || ''}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="text-sm text-gray-700">{r.bienType || '—'}</span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="text-sm text-gray-600">{r.region || '—'}</span>
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="text-xs text-gray-500">
                        {new Date(r.created).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: '2-digit' })}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex gap-1">
                        <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => setSelected(r)}>
                          <Eye size={12} className="mr-1" /> Voir
                        </Button>
                        <Link to={`/superadmin/inscriptions/${r.id}`}>
                          <Button variant="ghost" size="sm" className="h-7 px-2 text-xs">
                            <ArrowUpRight size={12} />
                          </Button>
                        </Link>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
              <span className="text-xs text-gray-500">{totalItems} réservations au total</span>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="h-7 text-xs">Précédent</Button>
                <span className="flex items-center text-xs text-gray-500 px-2">{page} / {totalPages}</span>
                <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)} className="h-7 text-xs">Suivant</Button>
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Detail panel */}
      <AnimatePresence>
        {selected && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/30 z-40" onClick={() => setSelected(null)} />
            <motion.div initial={{ opacity: 0, x: 60 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 60 }}
              className="fixed inset-y-0 right-0 w-full sm:w-96 bg-white shadow-2xl z-50 flex flex-col">
              <div className="flex items-center justify-between p-5 border-b">
                <h2 className="font-semibold text-gray-800">Réservation #{selected.id.slice(0, 8)}</h2>
                <button onClick={() => setSelected(null)} className="p-1.5 rounded-lg hover:bg-gray-100">
                  <XCircle size={18} className="text-gray-400" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                <div className="p-4 rounded-xl bg-gray-50">
                  <div className="font-medium text-gray-800">{selected.expand?.clientId?.name || selected.clientName || 'N/A'}</div>
                  <div className="text-xs text-gray-400 mt-0.5">{selected.expand?.clientId?.email || selected.clientEmail || ''}</div>
                </div>
                <div className="space-y-3">
                  <StatusBadge status={selected.status} />
                  {[
                    ['Bien', selected.bienType || 'N/A'],
                    ['Région', selected.region || 'N/A'],
                    ['Date inscription', new Date(selected.created).toLocaleDateString('fr-FR', { dateStyle: 'long' })],
                    ['Dernière MAJ', new Date(selected.updated).toLocaleDateString('fr-FR', { dateStyle: 'long' })],
                  ].map(([l, v], i) => (
                    <div key={i} className="flex justify-between">
                      <span className="text-xs text-gray-400">{l}</span>
                      <span className="text-sm text-gray-700">{v}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="p-5 border-t space-y-2">
                <Link to={`/superadmin/inscriptions/${selected.id}`} className="block">
                  <Button className="w-full text-white h-9" style={{ background: BURGUNDY }}>
                    Ouvrir le dossier complet
                  </Button>
                </Link>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
