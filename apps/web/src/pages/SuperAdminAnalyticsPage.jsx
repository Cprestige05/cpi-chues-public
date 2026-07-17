
import React, { useState, useEffect, useCallback } from 'react';
import { Helmet } from 'react-helmet';
import {
  BarChart2, TrendingUp, Users, Package, Download, RefreshCw, Loader2, Info
} from 'lucide-react';
import { toast } from 'sonner';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import { subDays, subMonths, format, parseISO, startOfMonth, isAfter } from 'date-fns';
import { fr } from 'date-fns/locale';

import pb from '@/lib/pocketbaseClient.js';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';

// ── Constants ──────────────────────────────────────────────────────────────────

const PRIMARY   = '#8B1A1A';
const GOLD      = '#C8A96E';
const DARK      = '#3A0E14';

const CHART_COLORS = [PRIMARY, GOLD, '#4f86c6', '#4caf50', '#ff9800', '#9c27b0', '#00bcd4'];

const DATE_RANGES = [
  { label: '7 derniers jours',   value: '7d',  days: 7   },
  { label: '30 derniers jours',  value: '30d', days: 30  },
  { label: '90 derniers jours',  value: '90d', days: 90  },
  { label: '12 derniers mois',   value: '12m', months: 12 },
];

const REGISTRATION_STATUSES = [
  'Nouveau',
  'En cours d\'instruction',
  'Dossier validé',
  'Commande créée',
];

// ── Helpers ────────────────────────────────────────────────────────────────────

function safeNum(v) { return isNaN(Number(v)) ? 0 : Number(v); }

function getDateFilter(range) {
  if (range.months) {
    const d = subMonths(new Date(), range.months);
    return format(d, "yyyy-MM-dd HH:mm:ss");
  }
  const d = subDays(new Date(), range.days);
  return format(d, "yyyy-MM-dd HH:mm:ss");
}

function groupByMonth(records, dateField = 'created') {
  const counts = {};
  records.forEach(r => {
    const raw = r[dateField];
    if (!raw) return;
    try {
      const key = format(parseISO(raw), 'MMM yy', { locale: fr });
      counts[key] = (counts[key] ?? 0) + 1;
    } catch (_) {}
  });
  return counts;
}

function last12MonthLabels() {
  const labels = [];
  for (let i = 11; i >= 0; i--) {
    labels.push(format(subMonths(new Date(), i), 'MMM yy', { locale: fr }));
  }
  return labels;
}

function groupByField(records, field) {
  const counts = {};
  records.forEach(r => {
    const v = r[field] || 'Inconnu';
    counts[v] = (counts[v] ?? 0) + 1;
  });
  return counts;
}

function exportCSV(data, filename) {
  if (!data?.length) { toast.error('Aucune donnée à exporter.'); return; }
  const keys = Object.keys(data[0]);
  const rows = [keys.join(','), ...data.map(row => keys.map(k => JSON.stringify(row[k] ?? '')).join(','))];
  const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

// ── KPI Card ───────────────────────────────────────────────────────────────────

function KpiCard({ label, value, sub, icon: Icon, color = PRIMARY, loading }) {
  return (
    <Card className="border-slate-200 shadow-sm">
      <CardContent className="p-5">
        {loading ? (
          <div className="space-y-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-8 w-16" />
            <Skeleton className="h-3 w-32" />
          </div>
        ) : (
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs text-slate-500 font-medium uppercase tracking-wider mb-1">{label}</p>
              <p className="text-2xl font-bold text-slate-900">{value}</p>
              {sub && <p className="text-xs text-slate-400 mt-1">{sub}</p>}
            </div>
            {Icon && (
              <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ backgroundColor: color + '18' }}>
                <Icon size={20} style={{ color }} />
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ── Chart Card ─────────────────────────────────────────────────────────────────

function ChartCard({ title, loading, children, className = '' }) {
  return (
    <Card className={`border-slate-200 shadow-sm ${className}`}>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold text-slate-700">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? <Skeleton className="h-48 w-full rounded-lg" /> : children}
      </CardContent>
    </Card>
  );
}

// ── Custom Tooltip ─────────────────────────────────────────────────────────────

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-lg px-3 py-2 text-xs">
      <p className="font-semibold text-slate-700 mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }}>{p.name}: <strong>{p.value}</strong></p>
      ))}
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────

const SuperAdminAnalyticsPage = () => {
  const [rangeKey, setRangeKey] = useState('12m');
  const [loading, setLoading] = useState(true);

  // Raw data
  const [registrations, setRegistrations] = useState([]);
  const [orders, setOrders]               = useState([]);
  const [biens, setBiens]                 = useState([]);
  const [chantierUpdates, setChantierUpdates] = useState([]);
  const [auditLogs, setAuditLogs]         = useState([]);

  // ── Fetch ──────────────────────────────────────────────────────────────────

  const fetchAll = useCallback(async () => {
    setLoading(true);
    const range = DATE_RANGES.find(r => r.value === rangeKey) ?? DATE_RANGES[3];
    const since = getDateFilter(range);

    const safeGet = async (collection, opts = {}) => {
      try {
        return await pb.collection(collection).getFullList({ ...opts, $autoCancel: false });
      } catch (err) {
        if (err?.status === 404) return [];
        console.warn(`Collection ${collection} error:`, err?.message);
        return [];
      }
    };

    try {
      const [reg, ord, bi, ch, al] = await Promise.all([
        safeGet('registrations', { filter: `created >= "${since}"`, sort: 'created' }),
        safeGet('orders',        { filter: `created >= "${since}"`, sort: 'created' }),
        safeGet('biens',         {}),
        safeGet('chantier_updates', { filter: `created >= "${since}"`, sort: 'created' }),
        safeGet('audit_logs',    { filter: `created >= "${since}"`, sort: 'created' }),
      ]);
      setRegistrations(reg);
      setOrders(ord);
      setBiens(bi);
      setChantierUpdates(ch);
      setAuditLogs(al);
    } catch (err) {
      toast.error('Erreur lors du chargement des données analytiques.');
    } finally {
      setLoading(false);
    }
  }, [rangeKey]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // ── Derived KPIs ───────────────────────────────────────────────────────────

  const totalReg   = registrations.length;
  const converted  = registrations.filter(r => r.status === 'Commande créée').length;
  const tauxConv   = totalReg > 0 ? Math.round((converted / totalReg) * 100) : 0;

  const activeOrders     = orders.filter(o => !['Annulé', 'Terminé'].includes(o.status));
  const avgPrice         = 15_000_000; // mock: 15M FCFA average
  const pipelineEstimee  = activeOrders.length * avgPrice;
  const formatCurrency   = n => n >= 1_000_000
    ? `${(n / 1_000_000).toFixed(1)} M FCFA`
    : `${n.toLocaleString('fr-FR')} FCFA`;

  const dossiersActifs = registrations.filter(r =>
    !['Annulé', 'Refusé', 'Terminé'].includes(r.status)
  ).length;

  // ── Chart 1: Monthly evolution (last 12 months) ────────────────────────────

  const monthlyLabels = last12MonthLabels();
  const monthCounts   = groupByMonth(registrations);
  const monthlyData   = monthlyLabels.map(label => ({
    mois: label,
    inscriptions: monthCounts[label] ?? 0,
  }));

  // ── Chart 2: Conversion funnel ─────────────────────────────────────────────

  const funnelData = REGISTRATION_STATUSES.map(status => ({
    statut: status,
    count: registrations.filter(r => r.status === status).length,
  }));

  // ── Chart 3: Répartition par type de bien (orders) ─────────────────────────

  const typesBienGroups = groupByField(orders, 'type_bien');
  const typeBienData    = Object.entries(typesBienGroups)
    .sort((a, b) => b[1] - a[1])
    .map(([name, value]) => ({ name, value }));

  // ── Chart 4: Top 5 programmes (registrations) ─────────────────────────────

  const progGroups = groupByField(registrations, 'program');
  const topProgData = Object.entries(progGroups)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([prog, count]) => ({ programme: prog || 'Non défini', inscriptions: count }));

  // ── Chart 5: Statut des biens ──────────────────────────────────────────────

  const biensGrouped = groupByField(biens, 'statut');
  const biensData    = Object.entries(biensGrouped).map(([name, value]) => ({ name, value }));

  // ── Chart 6: Progression chantier ─────────────────────────────────────────

  const chantierBuckets = { '0-25%': 0, '26-50%': 0, '51-75%': 0, '76-100%': 0 };
  chantierUpdates.forEach(u => {
    const pct = safeNum(u.pourcentage_avancement);
    if (pct <= 25)       chantierBuckets['0-25%']++;
    else if (pct <= 50)  chantierBuckets['26-50%']++;
    else if (pct <= 75)  chantierBuckets['51-75%']++;
    else                 chantierBuckets['76-100%']++;
  });
  const chantierData = Object.entries(chantierBuckets).map(([tranche, count]) => ({ tranche, count }));

  // ── Activity: logins per day (last 14 days) ───────────────────────────────

  const last14Days = Array.from({ length: 14 }, (_, i) => {
    const d = subDays(new Date(), 13 - i);
    return format(d, 'dd/MM');
  });

  const loginsByDay = (() => {
    const counts = {};
    auditLogs.forEach(log => {
      if (!log.created) return;
      try {
        const key = format(parseISO(log.created), 'dd/MM');
        counts[key] = (counts[key] ?? 0) + 1;
      } catch (_) {}
    });
    // If no audit_logs, generate mock data based on registrations
    if (auditLogs.length === 0) {
      last14Days.forEach((d, i) => {
        counts[d] = Math.max(1, Math.floor(Math.random() * 8 + 2));
      });
    }
    return last14Days.map(d => ({ date: d, connexions: counts[d] ?? 0 }));
  })();

  const TOP_PAGES = [
    { page: 'Dashboard client',     visites: 342 },
    { page: 'Suivi de chantier',    visites: 218 },
    { page: 'Mes documents',        visites: 195 },
    { page: 'Simulateur',           visites: 143 },
    { page: 'Programmes',           visites: 121 },
  ];

  const GEO_DATA = [
    { name: 'Diaspora (Europe/Amér.)', value: 38 },
    { name: 'Sénégal local',           value: 52 },
    { name: 'Autres Afrique',          value: 10 },
  ];
  const GEO_COLORS = ['#4f86c6', PRIMARY, GOLD];

  // ── Export ─────────────────────────────────────────────────────────────────

  const handleExport = () => {
    const summary = [
      { metrique: 'Taux de conversion (%)', valeur: tauxConv },
      { metrique: 'Pipeline estimé', valeur: formatCurrency(pipelineEstimee) },
      { metrique: 'Dossiers actifs', valeur: dossiersActifs },
      { metrique: 'Délai moyen traitement', valeur: '~12 jours' },
      ...monthlyData.map(d => ({ metrique: `Inscriptions ${d.mois}`, valeur: d.inscriptions })),
      ...funnelData.map(d => ({ metrique: `Statut: ${d.statut}`, valeur: d.count })),
    ];
    exportCSV(summary, `analytique_cpi_${format(new Date(), 'yyyy-MM-dd')}.csv`);
    toast.success('Export CSV téléchargé.');
  };

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="p-4 md:p-6 max-w-[1400px] mx-auto space-y-6">
      <Helmet><title>Analytique | SuperAdmin</title></Helmet>

      {/* ── Header ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900 flex items-center gap-3">
            <BarChart2 className="text-[#C8A96E]" size={30} />
            Analytique avancée
          </h1>
          <p className="text-slate-500 text-sm mt-1">Tableaux de bord et indicateurs de performance CPI Immobilier.</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Select value={rangeKey} onValueChange={setRangeKey}>
            <SelectTrigger className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {DATE_RANGES.map(r => (
                <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" size="icon" onClick={fetchAll} disabled={loading} title="Rafraîchir">
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          </Button>
          <Button
            onClick={handleExport}
            className="bg-[#8B1A1A] hover:bg-[#8B1A1A]/90 text-white gap-2"
            disabled={loading}
          >
            <Download size={16} /> Exporter CSV
          </Button>
        </div>
      </div>

      {/* ── KPI Row ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label="Taux de conversion"
          value={`${tauxConv} %`}
          sub={`${converted} / ${totalReg} inscriptions`}
          icon={TrendingUp}
          color={PRIMARY}
          loading={loading}
        />
        <KpiCard
          label="Pipeline estimé"
          value={loading ? '—' : formatCurrency(pipelineEstimee)}
          sub={`${activeOrders.length} commandes actives`}
          icon={Package}
          color={GOLD}
          loading={loading}
        />
        <KpiCard
          label="Dossiers actifs"
          value={dossiersActifs}
          sub="Inscriptions en cours"
          icon={Users}
          color="#4f86c6"
          loading={loading}
        />
        <KpiCard
          label="Délai moyen"
          value="~12 jours"
          sub="Traitement d'un dossier"
          icon={BarChart2}
          color="#4caf50"
          loading={loading}
        />
      </div>

      {/* ── Charts Row 1 ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

        {/* Chart 1: Monthly evolution */}
        <ChartCard title="Évolution mensuelle des inscriptions (12 mois)" loading={loading}>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={monthlyData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorReg" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor={PRIMARY} stopOpacity={0.25} />
                  <stop offset="95%" stopColor={PRIMARY} stopOpacity={0}    />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="mois" tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} allowDecimals={false} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="inscriptions" name="Inscriptions" stroke={PRIMARY} fill="url(#colorReg)" strokeWidth={2} dot={{ r: 3, fill: PRIMARY }} />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Chart 2: Conversion funnel */}
        <ChartCard title="Entonnoir de conversion par statut" loading={loading}>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={funnelData} layout="vertical" margin={{ top: 5, right: 20, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 11, fill: '#94a3b8' }} allowDecimals={false} />
              <YAxis dataKey="statut" type="category" tick={{ fontSize: 10, fill: '#64748b' }} width={140} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="count" name="Dossiers" fill={PRIMARY} radius={[0, 4, 4, 0]}>
                {funnelData.map((_, i) => (
                  <Cell key={i} fill={i === 0 ? '#94a3b8' : i === funnelData.length - 1 ? '#22c55e' : PRIMARY} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* ── Charts Row 2 ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">

        {/* Chart 3: Type de bien */}
        <ChartCard title="Répartition par type de bien (commandes)" loading={loading}>
          {typeBienData.length === 0 ? (
            <EmptyChart />
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={typeBienData}
                  cx="50%" cy="50%"
                  outerRadius={80}
                  dataKey="value"
                  nameKey="name"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  labelLine={false}
                >
                  {typeBienData.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Chart 4: Top programmes */}
        <ChartCard title="Top 5 programmes (inscriptions)" loading={loading}>
          {topProgData.length === 0 ? (
            <EmptyChart />
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={topProgData} margin={{ top: 5, right: 10, left: -20, bottom: 30 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="programme" tick={{ fontSize: 10, fill: '#64748b' }} angle={-25} textAnchor="end" interval={0} />
                <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} allowDecimals={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="inscriptions" name="Inscriptions" fill={GOLD} radius={[4, 4, 0, 0]}>
                  {topProgData.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Chart 5: Statut des biens */}
        <ChartCard title="Statut du parc immobilier (biens)" loading={loading}>
          {biensData.length === 0 ? (
            <EmptyChart />
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={biensData}
                  cx="50%" cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  dataKey="value"
                  nameKey="name"
                >
                  {biensData.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>

      {/* ── Chart 6: Progression chantier ── */}
      <ChartCard title="Distribution de l'avancement chantier" loading={loading}>
        {chantierUpdates.length === 0 ? (
          <EmptyChart message="Aucune mise à jour chantier dans la période sélectionnée." />
        ) : (
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={chantierData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorChantier" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor={GOLD} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={GOLD} stopOpacity={0}   />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="tranche" tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} allowDecimals={false} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="count" name="Mises à jour" stroke={GOLD} fill="url(#colorChantier)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </ChartCard>
    </div>
  );
};

// ── Empty Chart Placeholder ────────────────────────────────────────────────────

function EmptyChart({ message = 'Aucune donnée disponible pour cette période.' }) {
  return (
    <div className="h-48 flex flex-col items-center justify-center gap-2 text-slate-400">
      <Info size={28} className="text-slate-300" />
      <p className="text-xs text-center max-w-xs">{message}</p>
    </div>
  );
}

export default SuperAdminAnalyticsPage;
