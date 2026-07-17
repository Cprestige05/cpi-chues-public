
import React, { useState, useEffect, useCallback } from 'react';
import { Helmet } from 'react-helmet';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Award, Search, Download, Eye, Plus, RefreshCw, FileSignature,
  CheckCircle2, Clock, XCircle, AlertTriangle, MoreHorizontal,
  Calendar, User, Building2, FileText, Printer, Share2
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

const BURGUNDY = '#8B1A1A';
const GOLD = '#C8A96E';

const CONTRACT_STATUSES = [
  { key: 'brouillon',  label: 'Brouillon',  color: '#6b7280', bg: '#f9fafb' },
  { key: 'en_attente', label: 'En attente', color: '#f59e0b', bg: '#fffbeb' },
  { key: 'signe',      label: 'Signé',      color: '#10b981', bg: '#f0fdf4' },
  { key: 'annule',     label: 'Annulé',     color: '#ef4444', bg: '#fef2f2' },
];
const STATUS_MAP = Object.fromEntries(CONTRACT_STATUSES.map(s => [s.key, s]));

const CONTRACT_TYPES = [
  { key: 'reservation',  label: 'Contrat de réservation' },
  { key: 'vente',        label: 'Contrat de vente' },
  { key: 'financement',  label: 'Convention de financement' },
  { key: 'livraison',    label: 'PV de livraison' },
];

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
            {loading ? <Skeleton className="h-7 w-12 mb-1" /> : <div className="text-2xl font-bold text-gray-900">{value}</div>}
            <div className="text-xs text-gray-500">{label}</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// Build mock/empty contracts from signed registrations
function useContracts(search, statusFilter, typeFilter, page) {
  const [contracts, setContracts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      // Load signed/advanced registrations and present them as contracts
      const signedStatuses = [
        'Financement validé', 'Premier décaissement reçu', 'Deuxième décaissement reçu',
        'Troisième décaissement reçu', 'Paiement complet reçu', 'Terrain attribué',
        'Chantier démarré', 'Gros œuvre terminé', 'Second œuvre terminé',
        'Livraison programmée', 'Livré', 'Signé', 'Contrat signé — documents déposés'
      ];
      const filter = signedStatuses.map(s => `status = "${s}"`).join(' || ');
      const result = await pb.collection('registrations').getList(page, 20, {
        filter,
        sort: '-created',
        expand: 'clientId',
        $autoCancel: false,
      });
      const mapped = result.items.map(r => ({
        id: r.id,
        ref: `CTR-${r.id.slice(0, 8).toUpperCase()}`,
        client: r.expand?.clientId?.name || r.clientName || 'N/A',
        clientEmail: r.expand?.clientId?.email || r.clientEmail || '',
        type: r.status === 'Livré' ? 'livraison' : r.status.includes('décaissement') ? 'financement' : 'vente',
        bien: r.bienType || 'N/A',
        region: r.region || '',
        status: r.status === 'Livré' ? 'signe' : r.status.includes('Livraison') ? 'en_attente' : 'signe',
        created: r.created,
        montant: r.montant || null,
      }));
      setContracts(mapped);
      setTotal(result.totalItems);
    } catch {
      setContracts([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { fetch(); }, [fetch]);
  return { contracts, loading, total, refresh: fetch };
}

export default function SuperAdminContratsPage() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const { contracts, loading, total, refresh } = useContracts(search, statusFilter, typeFilter, page);

  const filtered = contracts.filter(c => {
    const matchSearch = !search.trim() || c.client.toLowerCase().includes(search.toLowerCase()) || c.ref.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'all' || c.status === statusFilter;
    const matchType = typeFilter === 'all' || c.type === typeFilter;
    return matchSearch && matchStatus && matchType;
  });

  const kpis = {
    total,
    signes: contracts.filter(c => c.status === 'signe').length,
    attente: contracts.filter(c => c.status === 'en_attente').length,
    brouillons: contracts.filter(c => c.status === 'brouillon').length,
  };

  return (
    <div className="min-h-screen bg-gray-50/60 pb-12">
      <Helmet><title>Contrats | CPI SuperAdmin</title></Helmet>

      <div className="px-6 pt-6 pb-4">
        <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <div className="p-2 rounded-xl" style={{ background: `${BURGUNDY}15` }}>
                  <Award size={18} style={{ color: BURGUNDY }} />
                </div>
                <h1 className="text-xl font-bold text-gray-900">Contrats</h1>
              </div>
              <p className="text-sm text-gray-500">Gestion des contrats de réservation, vente et financement</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="gap-2">
                <Download size={14} /> Exporter
              </Button>
              <Button size="sm" className="gap-2 text-white" style={{ background: BURGUNDY }}>
                <Plus size={14} /> Nouveau contrat
              </Button>
            </div>
          </div>

          {/* KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
            <KpiCard icon={Award}         label="Total contrats"   value={total}            color={BURGUNDY} loading={loading} />
            <KpiCard icon={CheckCircle2}  label="Signés"           value={kpis.signes}      color="#10b981"  loading={loading} />
            <KpiCard icon={Clock}         label="En attente"       value={kpis.attente}     color="#f59e0b"  loading={loading} />
            <KpiCard icon={FileText}      label="Brouillons"       value={kpis.brouillons}  color="#6b7280"  loading={loading} />
          </div>

          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <Input placeholder="Rechercher un contrat, client..." value={search} onChange={e => setSearch(e.target.value)}
                className="pl-9 h-9 text-sm bg-white" />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-44 h-9 text-sm bg-white">
                <SelectValue placeholder="Statut" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les statuts</SelectItem>
                {CONTRACT_STATUSES.map(s => <SelectItem key={s.key} value={s.key}>{s.label}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-full sm:w-52 h-9 text-sm bg-white">
                <SelectValue placeholder="Type de contrat" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les types</SelectItem>
                {CONTRACT_TYPES.map(t => <SelectItem key={t.key} value={t.key}>{t.label}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button variant="outline" size="sm" onClick={refresh} className="h-9 gap-1.5">
              <RefreshCw size={13} />
            </Button>
          </div>
        </motion.div>
      </div>

      {/* Cards grid */}
      <div className="px-6">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-48 rounded-2xl" />)}
          </div>
        ) : filtered.length === 0 ? (
          <Card className="shadow-sm border-gray-100">
            <CardContent className="flex flex-col items-center justify-center py-16 text-gray-400">
              <Award size={40} className="mb-3 opacity-20" />
              <p className="text-sm">Aucun contrat trouvé</p>
              <p className="text-xs mt-1">Créez votre premier contrat ou modifiez les filtres</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((c, i) => {
              const typeCfg = CONTRACT_TYPES.find(t => t.key === c.type) || { label: c.type };
              return (
                <motion.div key={c.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04 }}
                >
                  <Card className="shadow-sm border-gray-100 hover:shadow-md transition-shadow cursor-pointer group"
                    onClick={() => setSelected(c)}>
                    <CardContent className="p-5">
                      <div className="flex items-start justify-between mb-4">
                        <div className="p-2 rounded-xl" style={{ background: `${BURGUNDY}10` }}>
                          <FileSignature size={16} style={{ color: BURGUNDY }} />
                        </div>
                        <StatusBadge status={c.status} />
                      </div>
                      <div className="text-xs text-gray-400 font-mono mb-1">{c.ref}</div>
                      <div className="font-semibold text-gray-800 mb-0.5">{c.client}</div>
                      <div className="text-xs text-gray-400 mb-3">{typeCfg.label}</div>
                      <div className="flex items-center gap-2 text-xs text-gray-500 mb-3">
                        <Building2 size={11} />
                        <span>{c.bien}</span>
                        {c.region && <><span>·</span><MapPinIcon size={11} /><span>{c.region}</span></>}
                      </div>
                      <div className="flex items-center justify-between pt-3 border-t border-gray-50">
                        <span className="text-xs text-gray-400">
                          {new Date(c.created).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: '2-digit' })}
                        </span>
                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                            <Eye size={12} />
                          </Button>
                          <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                            <Printer size={12} />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* Detail panel */}
      <AnimatePresence>
        {selected && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/30 z-40" onClick={() => setSelected(null)} />
            <motion.div
              initial={{ opacity: 0, x: 60 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 60 }}
              className="fixed inset-y-0 right-0 w-full sm:w-[420px] bg-white shadow-2xl z-50 flex flex-col"
            >
              <div className="flex items-center justify-between p-5 border-b">
                <h2 className="font-semibold text-gray-800">Contrat {selected.ref}</h2>
                <button onClick={() => setSelected(null)} className="p-1.5 rounded-lg hover:bg-gray-100">
                  <XCircle size={18} className="text-gray-400" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                <div className="p-4 rounded-xl bg-gray-50">
                  <StatusBadge status={selected.status} />
                  <div className="mt-3 font-semibold text-gray-800">{selected.client}</div>
                  <div className="text-xs text-gray-400">{selected.clientEmail}</div>
                </div>
                {[
                  ['Type', CONTRACT_TYPES.find(t => t.key === selected.type)?.label || selected.type],
                  ['Bien', selected.bien],
                  ['Région', selected.region || 'N/A'],
                  ['Date', new Date(selected.created).toLocaleDateString('fr-FR', { dateStyle: 'long' })],
                ].map(([l, v], i) => (
                  <div key={i} className="flex justify-between">
                    <span className="text-xs text-gray-400">{l}</span>
                    <span className="text-sm text-gray-700">{v}</span>
                  </div>
                ))}
              </div>
              <div className="p-5 border-t space-y-2">
                <Button className="w-full text-white h-9" style={{ background: BURGUNDY }}>
                  <Printer size={14} className="mr-2" /> Imprimer / PDF
                </Button>
                <Button variant="outline" className="w-full h-9 text-sm">
                  <Share2 size={14} className="mr-2" /> Partager
                </Button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

// Small icon helper (avoids import conflict)
function MapPinIcon({ size }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>
    </svg>
  );
}
