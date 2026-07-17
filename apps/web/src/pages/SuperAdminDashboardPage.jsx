import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Helmet } from 'react-helmet';
import { Link } from 'react-router-dom';
import { motion, useInView, AnimatePresence } from 'framer-motion';
import {
  Users, Building2, CreditCard, TrendingUp, FileText, Clock, AlertTriangle,
  CheckCircle2, ArrowUpRight, ArrowDownRight, BarChart3, RefreshCw, Loader2,
  Home, MapPin, Shield, Zap, Bell, ChevronRight, Plus, Star, Calendar,
  HardHat, ClipboardList, Package, FileCheck, Activity, Eye, Download,
  PieChart, Target, Award, Layers, BookOpen, MessageSquare, Settings,
  Wifi, WifiOff, Circle, TrendingDown, DollarSign, Percent, Hash, Info,
  Newspaper, UserCheck, FileWarning, MoreHorizontal, ArrowRight, Kanban,
  UserPlus, PenLine
} from 'lucide-react';
import {
  PieChart as RechartsPie, Pie, Cell, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Legend,
  Area, AreaChart, RadialBarChart, RadialBar
} from 'recharts';
import pb from '@/lib/pocketbaseClient.js';
import { useAuth } from '@/contexts/AuthContext.jsx';

// ── Constants ──────────────────────────────────────────────────────────────────
const GOLD     = '#C8A96E';
const BURGUNDY = '#8B1A1A';
const DARK_BG  = '#1C0A10';

const STATUS_COLORS = {
  'Prospect': '#6366f1', 'Réservation initiée': '#f59e0b', 'Documents manquants': '#ef4444',
  'Dossier complet': '#3b82f6', 'Dossier vérifié par CPI': '#8b5cf6',
  'Dossier déposé à la CBAO': '#06b6d4', 'En analyse bancaire': '#f97316',
  'Financement validé': '#10b981', 'Premier décaissement reçu': '#059669',
  'Deuxième décaissement reçu': '#0d9488', 'Troisième décaissement reçu': '#0284c7',
  'Paiement complet reçu': '#16a34a', 'Terrain attribué': '#ca8a04',
  'Chantier démarré': '#b45309', 'Livré': '#15803d', 'Rejeté': '#dc2626',
  'Nouveau': '#8b5cf6', 'En cours': '#3b82f6', 'Pré-approuvé': '#10b981',
  'En traitement': '#f59e0b', 'Accord CBAO': '#06b6d4',
  'Virement reçu — en vérification': '#8b5cf6', 'Construction en cours': '#b45309',
};

const PIE_COLORS = [BURGUNDY, GOLD, '#6366f1', '#10b981', '#f59e0b', '#06b6d4'];

// ── Animations ─────────────────────────────────────────────────────────────────
const fadeUp  = { hidden: { opacity: 0, y: 16 }, visible: (i = 0) => ({ opacity: 1, y: 0, transition: { delay: i * 0.055, duration: 0.4, ease: [0.22,1,0.36,1] } }) };
const stagger = { hidden: {}, visible: { transition: { staggerChildren: 0.05 } } };

// ── Animated counter ───────────────────────────────────────────────────────────
function useCounter(target, active) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!active || target === 0) { setV(target); return; }
    let cur = 0; const steps = 30; const inc = target / steps;
    const t = setInterval(() => { cur += inc; if (cur >= target) { setV(target); clearInterval(t); } else setV(Math.floor(cur)); }, 700 / steps);
    return () => clearInterval(t);
  }, [target, active]);
  return v;
}

// ── Custom Tooltip ─────────────────────────────────────────────────────────────
const ChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-gray-100 rounded-xl px-3 py-2 shadow-lg text-xs">
      {label && <div className="font-semibold text-gray-700 mb-1">{label}</div>}
      {payload.map((p, i) => (
        <div key={i} className="flex items-center gap-2 text-gray-600">
          <div className="w-2 h-2 rounded-full" style={{ background: p.fill || p.stroke }} />
          {p.name}: <strong className="text-gray-800">{p.value}</strong>
        </div>
      ))}
    </div>
  );
};

// ── KPI Card ──────────────────────────────────────────────────────────────────
function KpiCard({ icon: Icon, label, value, sub, color, index, to, loading, large }) {
  const ref    = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-20px' });
  const count  = useCounter(typeof value === 'number' ? value : 0, inView);
  const display = typeof value === 'string' ? value : count.toLocaleString('fr-FR');

  return (
    <motion.div ref={ref} custom={index} variants={fadeUp} initial="hidden" animate={inView ? 'visible' : 'hidden'}>
      <Link to={to || '#'} className="block group">
        <div className={`relative bg-white rounded-2xl border border-gray-100/80 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 overflow-hidden ${large ? 'p-5' : 'p-4'}`}>
          <div className="absolute top-0 left-0 right-0 h-0.5 rounded-t-2xl" style={{ background: `linear-gradient(90deg, ${color}, transparent)` }} />
          <div className="flex items-start justify-between mb-3">
            <div className="p-2 rounded-xl" style={{ background: `${color}14` }}>
              <Icon size={large ? 20 : 17} style={{ color }} />
            </div>
            <ChevronRight size={12} className="text-gray-200 group-hover:text-gray-400 mt-1 transition-colors" />
          </div>
          {loading ? (
            <div className="space-y-2">
              <div className={`bg-gray-100 rounded animate-pulse ${large ? 'h-9 w-24' : 'h-7 w-20'}`} />
              <div className="h-3 w-20 bg-gray-100 rounded animate-pulse" />
            </div>
          ) : (
            <>
              <div className={`font-bold text-gray-900 leading-none mb-1 ${large ? 'text-3xl' : 'text-2xl'}`}>{display}</div>
              <div className="text-xs text-gray-500 font-medium">{label}</div>
              {sub && <div className="text-[10px] text-gray-400 mt-0.5">{sub}</div>}
            </>
          )}
        </div>
      </Link>
    </motion.div>
  );
}

// ── Alert Banner ──────────────────────────────────────────────────────────────
function Alert({ type, msg, to }) {
  const styles = {
    warning: { bg: '#f59e0b20', border: '#f59e0b40', text: '#b45309', icon: AlertTriangle },
    info:    { bg: '#3b82f620', border: '#3b82f640', text: '#1d4ed8', icon: Info },
    success: { bg: '#10b98120', border: '#10b98140', text: '#065f46', icon: CheckCircle2 },
    error:   { bg: '#ef444420', border: '#ef444440', text: '#b91c1c', icon: AlertTriangle },
  };
  const s = styles[type] || styles.info;
  return (
    <Link to={to || '#'}
      className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium hover:scale-[1.02] transition-all"
      style={{ background: s.bg, border: `1px solid ${s.border}`, color: s.text }}>
      <s.icon size={11} />
      {msg}
      <ArrowRight size={10} className="ml-auto opacity-60" />
    </Link>
  );
}

// ── Recent Row ─────────────────────────────────────────────────────────────────
function RecentRow({ nom, statut, date, programme, index }) {
  const color = STATUS_COLORS[statut] || '#94a3b8';
  return (
    <motion.tr custom={index} variants={fadeUp} initial="hidden" animate="visible"
      className="hover:bg-gray-50/80 transition-colors">
      <td className="py-2.5 pl-4">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
            style={{ background: BURGUNDY }}>
            {(nom || '?').charAt(0).toUpperCase()}
          </div>
          <span className="text-sm font-medium text-gray-800 truncate max-w-[130px]">{nom}</span>
        </div>
      </td>
      <td className="py-2.5 px-2 text-xs text-gray-400 hidden sm:table-cell truncate max-w-[80px]">{programme || '—'}</td>
      <td className="py-2.5 px-2">
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium whitespace-nowrap"
          style={{ background: `${color}18`, color, border: `1px solid ${color}30` }}>
          {statut}
        </span>
      </td>
      <td className="py-2.5 pr-4 text-xs text-gray-400 text-right">{date}</td>
    </motion.tr>
  );
}

// ── Activity Item ──────────────────────────────────────────────────────────────
function ActivityItem({ action, user, resource, time, type, index }) {
  const cfg = {
    CREATE:        { color: '#10b981', label: 'Création',      bg: '#10b98115' },
    UPDATE:        { color: '#3b82f6', label: 'Modification',  bg: '#3b82f615' },
    UPDATE_STATUS: { color: '#8b5cf6', label: 'Statut',        bg: '#8b5cf615' },
    DELETE:        { color: '#ef4444', label: 'Suppression',   bg: '#ef444415' },
    LOGIN:         { color: '#6b7280', label: 'Connexion',     bg: '#6b728015' },
  }[type] || { color: '#6b7280', label: type, bg: '#6b728015' };

  return (
    <motion.div custom={index} variants={fadeUp} initial="hidden" animate="visible"
      className="flex items-start gap-2.5 py-2 border-b border-gray-50 last:border-0">
      <div className="mt-0.5 p-1.5 rounded-full shrink-0" style={{ background: cfg.bg }}>
        <Activity size={10} style={{ color: cfg.color }} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-xs text-gray-700 leading-snug">
          <span className="font-semibold">{user || 'Système'}</span>
          {' — '}
          <span className="font-medium" style={{ color: cfg.color }}>{cfg.label}</span>
          {resource && ` ${resource}`}
        </div>
        <div className="text-[10px] text-gray-400 mt-0.5">{time}</div>
      </div>
    </motion.div>
  );
}

// ── Funnel Row ─────────────────────────────────────────────────────────────────
function FunnelRow({ status, count, total, color, index }) {
  const pct = total > 0 ? (count / total) * 100 : 0;
  return (
    <motion.div custom={index} variants={fadeUp} initial="hidden" animate="visible"
      className="flex items-center gap-3">
      <div className="w-2 h-2 rounded-full shrink-0" style={{ background: color }} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs text-gray-600 truncate">{status}</span>
          <span className="text-xs font-bold text-gray-800 ml-2 tabular-nums">{count}</span>
        </div>
        <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
          <motion.div className="h-full rounded-full" style={{ background: color }}
            initial={{ width: 0 }} animate={{ width: `${pct}%` }}
            transition={{ delay: index * 0.04 + 0.2, duration: 0.5, ease: 'easeOut' }} />
        </div>
      </div>
      <span className="text-[10px] text-gray-400 tabular-nums w-8 text-right shrink-0">{Math.round(pct)}%</span>
    </motion.div>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────
export default function SuperAdminDashboardPage() {
  const { currentUser } = useAuth();
  const [loading,    setLoading]    = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(new Date());

  const [kpis,           setKpis]           = useState({ totalClients: 0, totalInscriptions: 0, dossiersActifs: 0, paiementsTotal: 0, tauxLivraison: 0, totalVillas: 0, totalParcelles: 0, chantiers: 0 });
  const [statusFunnel,   setStatusFunnel]   = useState([]);
  const [propertyDistrib,setPropertyDistrib]= useState([]);
  const [regionDistrib,  setRegionDistrib]  = useState([]);
  const [monthlyData,    setMonthlyData]    = useState([]);
  const [recentActivities, setRecentActivities] = useState([]);
  const [recentRegs,     setRecentRegs]     = useState([]);
  const [notifications,  setNotifications]  = useState([]);
  const [moduleStatus,   setModuleStatus]   = useState({});

  const safe = async (fn) => { try { return await fn(); } catch { return null; } };

  const fetchAll = useCallback(async (silent = false) => {
    if (!silent) setLoading(true); else setRefreshing(true);
    try {
      const [regs, users, payments, constructions, auditLogs, programmes, support] = await Promise.all([
        safe(() => pb.collection('registrations').getFullList({ $autoCancel: false, fields: 'id,status,program,created,region,firstName,lastName,nomComplet,clientName,montant,bienType' })),
        safe(() => pb.collection('users').getList(1, 1, { filter: 'role = "user"', $autoCancel: false })),
        safe(() => pb.collection('payments').getFullList({ $autoCancel: false, fields: 'amount,created,status' })),
        safe(() => pb.collection('construction_updates').getList(1, 1, { filter: 'progressPercent < 100', $autoCancel: false })),
        safe(() => pb.collection('audit_logs').getList(1, 20, { sort: '-created', expand: 'userId', $autoCancel: false })),
        safe(() => pb.collection('programs').getList(1, 1, { $autoCancel: false })),
        safe(() => pb.collection('messages').getList(1, 1, { filter: 'status = "ouvert"', $autoCancel: false })),
      ]);

      setModuleStatus({
        reservations: regs       ? 'ok' : 'error',
        clients:      users      ? 'ok' : 'error',
        paiements:    payments   ? 'ok' : 'warn',
        constructions:constructions ? 'ok' : 'warn',
        audit:        auditLogs  ? 'ok' : 'warn',
        programmes:   programmes ? 'ok' : 'warn',
        support:      support    ? 'ok' : 'warn',
      });

      const allRegs = regs || [];

      const actifs = allRegs.filter(r => ['Pré-approuvé','En traitement','Accord CBAO',
        'Contrat signé — documents déposés','Virement reçu — en vérification','Construction en cours',
        'Dossier complet','Dossier vérifié par CPI','Dossier déposé à la CBAO','En analyse bancaire',
        'Financement validé','Chantier démarré',
      ].includes(r.status)).length;
      const livres    = allRegs.filter(r => r.status === 'Livré').length;
      const totalPmt  = (payments || []).reduce((s, p) => s + (parseFloat(p.amount) || 0), 0);
      const taux      = allRegs.length > 0 ? Math.round((livres / allRegs.length) * 100) : 0;

      setKpis({
        totalClients:      users?.totalItems || 0,
        totalInscriptions: allRegs.length,
        dossiersActifs:    actifs,
        paiementsTotal:    totalPmt,
        tauxLivraison:     taux,
        totalVillas:       allRegs.filter(r => r.bienType && r.bienType !== 'PARCELLE').length,
        totalParcelles:    allRegs.filter(r => r.bienType === 'PARCELLE').length,
        chantiers:         constructions?.totalItems || 0,
      });

      const statusMap = {};
      allRegs.forEach(r => { statusMap[r.status] = (statusMap[r.status] || 0) + 1; });
      setStatusFunnel(
        Object.entries(statusMap).sort((a, b) => b[1] - a[1]).slice(0, 8)
          .map(([status, count]) => ({ status, count, color: STATUS_COLORS[status] || '#94a3b8' }))
      );

      const propMap = { 'F3': 0, 'F4': 0, 'F4 R+1': 0, 'Parcelles': 0 };
      allRegs.forEach(r => {
        if      (r.bienType === 'PARCELLE') propMap['Parcelles']++;
        else if (r.bienType === 'F3')       propMap['F3']++;
        else if (r.bienType === 'F4')       propMap['F4']++;
        else if (r.bienType === 'F4_R1')    propMap['F4 R+1']++;
        else                                propMap['F3']++;
      });
      setPropertyDistrib(Object.entries(propMap).filter(([,v]) => v > 0).map(([name, value]) => ({ name, value })));

      const regMap = {};
      allRegs.forEach(r => { const rg = r.region || 'Non défini'; regMap[rg] = (regMap[rg] || 0) + 1; });
      setRegionDistrib(
        Object.entries(regMap).sort((a,b) => b[1]-a[1]).slice(0,6)
          .map(([name, value]) => ({ name: name.length > 13 ? name.slice(0,13)+'…' : name, value }))
      );

      const now = new Date();
      const months = Array.from({ length: 6 }, (_, i) => {
        const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
        return { mois: d.toLocaleDateString('fr-FR', { month: 'short' }), year: d.getFullYear(), month: d.getMonth(), inscriptions: 0, livraisons: 0 };
      });
      allRegs.forEach(r => {
        const d = new Date(r.created);
        const slot = months.find(m => m.year === d.getFullYear() && m.month === d.getMonth());
        if (slot) { slot.inscriptions++; if (r.status === 'Livré') slot.livraisons++; }
      });
      setMonthlyData(months);

      const sorted = [...allRegs].sort((a, b) => new Date(b.created) - new Date(a.created)).slice(0, 10);
      setRecentRegs(sorted.map(r => ({
        id: r.id,
        nom: r.nomComplet || r.clientName || (r.firstName ? `${r.firstName} ${r.lastName || ''}`.trim() : `#${r.id?.slice(0,6)}`),
        programme: r.program || '—',
        statut: r.status || 'Nouveau',
        date: new Date(r.created).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' }),
      })));

      if (auditLogs?.items?.length) {
        setRecentActivities(auditLogs.items.slice(0, 12).map(log => ({
          id: log.id,
          action: log.action,
          user: log.expand?.userId?.name || log.expand?.userId?.email || 'Système',
          resource: [log.resource, log.resourceId ? `#${log.resourceId.slice(0,6)}` : ''].filter(Boolean).join(' '),
          time: relTime(log.created),
          type: log.action,
        })));
      }

      const alerts = [];
      const pending   = allRegs.filter(r => r.status === 'Virement reçu — en vérification').length;
      const nouveaux  = allRegs.filter(r => r.status === 'Nouveau').length;
      const livraison = allRegs.filter(r => r.status === 'Livraison programmée').length;
      if (nouveaux  > 0) alerts.push({ type: 'info',    msg: `${nouveaux} nouvelle(s) inscription(s) à traiter`,  to: '/superadmin/inscriptions' });
      if (pending   > 0) alerts.push({ type: 'warning', msg: `${pending} virement(s) en attente de vérification`, to: '/superadmin/paiements' });
      if (livraison > 0) alerts.push({ type: 'success', msg: `${livraison} livraison(s) programmée(s)`,           to: '/superadmin/inscriptions' });
      if (support?.totalItems > 0) alerts.push({ type: 'warning', msg: `${support.totalItems} ticket(s) support ouvert(s)`, to: '/superadmin/support' });
      setNotifications(alerts);

      setLastUpdate(new Date());
    } catch (err) {
      console.error('Dashboard:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);
  useEffect(() => {
    let unsub;
    pb.collection('registrations').subscribe('*', () => fetchAll(true)).then(u => { unsub = u; }).catch(() => {});
    return () => { if (unsub) unsub(); };
  }, [fetchAll]);

  function relTime(str) {
    const m = Math.floor((Date.now() - new Date(str)) / 60000);
    if (m < 1) return 'À l\'instant'; if (m < 60) return `${m} min`;
    const h = Math.floor(m / 60); if (h < 24) return `${h}h`; return `${Math.floor(h/24)}j`;
  }

  const currency = (n) => n > 0
    ? new Intl.NumberFormat('fr-FR', { notation: 'compact', maximumFractionDigits: 1 }).format(n) + ' XOF'
    : '0 XOF';

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Bonjour' : hour < 18 ? 'Bon après-midi' : 'Bonsoir';

  return (
    <div className="min-h-screen bg-[#F5F4F1] pb-16">
      <Helmet><title>Tableau de bord — SuperAdmin | CPI Immobilier</title></Helmet>

      {/* ── HERO ────────────────────────────────────────────────────────────── */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}
        className="relative overflow-hidden px-5 pt-5 pb-5"
        style={{ background: `linear-gradient(140deg, ${DARK_BG} 0%, ${BURGUNDY} 60%, #6a1111 100%)` }}>
        <div className="absolute inset-0 opacity-[0.04]"
          style={{ backgroundImage: 'radial-gradient(#fff 1px,transparent 1px)', backgroundSize: '22px 22px' }} />
        <div className="absolute -top-20 -right-20 w-64 h-64 rounded-full opacity-10"
          style={{ background: `radial-gradient(${GOLD}, transparent 70%)` }} />

        <div className="relative max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <motion.div initial={{ scale: 0.6, rotate: -10 }} animate={{ scale: 1, rotate: 0 }}
              transition={{ delay: 0.1, type: 'spring', stiffness: 280, damping: 18 }}
              className="p-3 rounded-2xl border shrink-0"
              style={{ background: `${GOLD}1A`, borderColor: `${GOLD}35` }}>
              <Shield size={22} style={{ color: GOLD }} />
            </motion.div>
            <div>
              <motion.h1 initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }}
                className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                {greeting}, {currentUser?.name?.split(' ')[0] || 'SuperAdmin'} 👋
              </motion.h1>
              <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}
                className="text-white/50 text-xs mt-0.5">
                CPI Immobilier · Programme CHUES · Dakar
              </motion.p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2 text-white/50 text-xs bg-white/[0.08] border border-white/[0.1] px-3 py-1.5 rounded-xl">
              <span className="relative flex h-1.5 w-1.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-400" />
              </span>
              <Clock size={10} />
              {lastUpdate.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
            </div>
            <button onClick={() => fetchAll(true)} disabled={refreshing}
              className="flex items-center gap-1.5 text-xs bg-white/[0.1] hover:bg-white/[0.18] border border-white/20 text-white/80 hover:text-white px-3 py-1.5 rounded-xl transition-all">
              <RefreshCw size={12} className={refreshing ? 'animate-spin' : ''} />
              Actualiser
            </button>
          </div>
        </div>

        {/* Alert bar */}
        <AnimatePresence>
          {notifications.length > 0 && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
              className="relative max-w-7xl mx-auto mt-3 flex flex-wrap gap-2">
              {notifications.map((n, i) => <Alert key={i} {...n} />)}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      <div className="max-w-7xl mx-auto px-5 space-y-5 mt-5">

        {/* ── KPI STRIP ──────────────────────────────────────────────────────── */}
        <motion.div variants={stagger} initial="hidden" animate="visible"
          className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <KpiCard index={0} icon={Users}        label="Clients inscrits"    value={kpis.totalClients}           color="#3b82f6"  to="/superadmin/clients"      loading={loading} large />
          <KpiCard index={1} icon={ClipboardList} label="Total inscriptions"  value={kpis.totalInscriptions}      color={BURGUNDY} to="/superadmin/inscriptions"  loading={loading} large />
          <KpiCard index={2} icon={Activity}      label="Dossiers actifs"     value={kpis.dossiersActifs}         color="#8b5cf6"  to="/superadmin/inscriptions"  loading={loading} large />
          <KpiCard index={3} icon={DollarSign}    label="Paiements reçus"     value={currency(kpis.paiementsTotal)} color="#10b981" to="/superadmin/paiements"    loading={loading} large />
        </motion.div>

        {/* ── INSCRIPTIONS + QUICK ACTIONS ───────────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

          {/* Recent inscriptions — takes 2/3 */}
          <motion.div className="lg:col-span-2" variants={fadeUp} initial="hidden" animate="visible" custom={0}>
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden h-full">
              <div className="flex items-center justify-between px-5 py-4 border-b border-gray-50">
                <div>
                  <h3 className="text-sm font-semibold text-gray-800">Dernières inscriptions</h3>
                  <p className="text-xs text-gray-400">Dossiers récents — mise à jour en temps réel</p>
                </div>
                <Link to="/superadmin/inscriptions"
                  className="flex items-center gap-1 text-xs font-medium px-3 py-1.5 rounded-lg border border-gray-100 text-gray-500 hover:bg-gray-50 transition-colors">
                  Tout voir <ArrowUpRight size={11} />
                </Link>
              </div>
              {loading ? (
                <div className="p-4 space-y-3">{[...Array(6)].map((_, i) => <div key={i} className="h-10 bg-gray-50 rounded animate-pulse" />)}</div>
              ) : recentRegs.length === 0 ? (
                <div className="py-14 text-center text-gray-400 text-sm">
                  <ClipboardList size={28} className="mx-auto mb-2 opacity-30" /> Aucune inscription
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-gray-50/60">
                        <th className="text-left text-[10px] font-semibold text-gray-400 uppercase tracking-wide pl-4 py-2">Client</th>
                        <th className="text-left text-[10px] font-semibold text-gray-400 uppercase tracking-wide px-2 py-2 hidden sm:table-cell">Programme</th>
                        <th className="text-left text-[10px] font-semibold text-gray-400 uppercase tracking-wide px-2 py-2">Statut</th>
                        <th className="text-right text-[10px] font-semibold text-gray-400 uppercase tracking-wide pr-4 py-2">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {recentRegs.map((r, i) => <RecentRow key={r.id || i} index={i} {...r} />)}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </motion.div>

          {/* Quick actions + secondary KPIs — takes 1/3 */}
          <motion.div className="space-y-4" variants={fadeUp} initial="hidden" animate="visible" custom={1}>

            {/* Actions rapides */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
              <h3 className="text-sm font-semibold text-gray-800 mb-3">Actions rapides</h3>
              <div className="space-y-1">
                {[
                  { icon: ClipboardList, label: 'Gérer les inscriptions', to: '/superadmin/inscriptions', color: BURGUNDY },
                  { icon: Users,         label: 'Clients',                to: '/superadmin/clients',      color: '#3b82f6' },
                  { icon: CreditCard,    label: 'Paiements',              to: '/superadmin/paiements',    color: '#10b981' },
                  { icon: Kanban,        label: 'Vue Kanban',             to: '/superadmin/kanban',       color: '#8b5cf6' },
                  { icon: FileCheck,     label: 'Contrats',               to: '/superadmin/contrats',     color: '#ec4899' },
                  { icon: UserPlus,      label: 'Leads CRM',              to: '/superadmin/leads',        color: '#f59e0b' },
                  { icon: HardHat,       label: 'Suivi chantier',         to: '/superadmin/suivi',        color: '#b45309' },
                  { icon: Newspaper,     label: 'Actualités',             to: '/superadmin/actualites',   color: '#84cc16' },
                  { icon: Settings,      label: 'Paramètres',             to: '/superadmin/parametres',   color: '#6b7280' },
                ].map((a, i) => (
                  <Link key={i} to={a.to}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-gray-50 transition-colors group">
                    <div className="p-1.5 rounded-lg shrink-0" style={{ background: `${a.color}14` }}>
                      <a.icon size={13} style={{ color: a.color }} />
                    </div>
                    <span className="text-xs font-medium text-gray-700 group-hover:text-gray-900 flex-1">{a.label}</span>
                    <ChevronRight size={11} className="text-gray-300 group-hover:text-gray-400" />
                  </Link>
                ))}
              </div>
            </div>

            {/* Secondary KPIs */}
            <div className="grid grid-cols-2 gap-2.5">
              <KpiCard index={4} icon={Home}    label="Villas"    value={kpis.totalVillas}    color="#f97316" to="/superadmin/biens"   loading={loading} />
              <KpiCard index={5} icon={MapPin}  label="Parcelles" value={kpis.totalParcelles} color="#06b6d4" to="/superadmin/terrain" loading={loading} />
              <KpiCard index={6} icon={HardHat} label="Chantiers" value={kpis.chantiers}      color="#f59e0b" to="/superadmin/suivi"   loading={loading} />
              <KpiCard index={7} icon={Percent} label="Livraisons" value={`${kpis.tauxLivraison}%`} color={GOLD} to="/superadmin/analytique" loading={loading} />
            </div>
          </motion.div>
        </div>

        {/* ── CHARTS ROW ─────────────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

          {/* Area chart — monthly activity */}
          <motion.div className="lg:col-span-2" variants={fadeUp} initial="hidden" animate="visible" custom={0}>
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-sm font-semibold text-gray-800">Activité mensuelle</h3>
                  <p className="text-xs text-gray-400">Inscriptions & livraisons sur 6 mois</p>
                </div>
                <Link to="/superadmin/analytique" className="text-xs text-gray-400 hover:text-gray-700 flex items-center gap-1">
                  Analytique <ArrowUpRight size={11} />
                </Link>
              </div>
              {loading ? (
                <div className="h-48 bg-gray-50 rounded-xl animate-pulse" />
              ) : (
                <ResponsiveContainer width="100%" height={200}>
                  <AreaChart data={monthlyData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                    <defs>
                      <linearGradient id="gIns" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%"  stopColor={BURGUNDY} stopOpacity={0.22} />
                        <stop offset="95%" stopColor={BURGUNDY} stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="gLiv" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%"  stopColor={GOLD} stopOpacity={0.22} />
                        <stop offset="95%" stopColor={GOLD} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                    <XAxis dataKey="mois" tick={{ fontSize: 10, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 10, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                    <Tooltip content={<ChartTooltip />} />
                    <Legend wrapperStyle={{ fontSize: 10, paddingTop: 6 }} />
                    <Area type="monotone" dataKey="inscriptions" name="Inscriptions" stroke={BURGUNDY} strokeWidth={2} fill="url(#gIns)" dot={{ fill: BURGUNDY, r: 2.5 }} activeDot={{ r: 4 }} />
                    <Area type="monotone" dataKey="livraisons"   name="Livraisons"   stroke={GOLD}     strokeWidth={2} fill="url(#gLiv)"  dot={{ fill: GOLD, r: 2.5 }}     activeDot={{ r: 4 }} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </motion.div>

          {/* Donut — property distribution */}
          <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={1}>
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 h-full">
              <h3 className="text-sm font-semibold text-gray-800 mb-1">Répartition des biens</h3>
              <p className="text-xs text-gray-400 mb-3">Villas vs Parcelles</p>
              {loading ? (
                <div className="h-48 bg-gray-50 rounded-xl animate-pulse" />
              ) : propertyDistrib.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-40 text-gray-300">
                  <PieChart size={28} className="mb-2" /> <span className="text-xs">Aucune donnée</span>
                </div>
              ) : (
                <>
                  <ResponsiveContainer width="100%" height={150}>
                    <RechartsPie>
                      <Pie data={propertyDistrib} cx="50%" cy="50%" innerRadius={40} outerRadius={62} paddingAngle={4} dataKey="value">
                        {propertyDistrib.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                      </Pie>
                      <Tooltip content={<ChartTooltip />} />
                    </RechartsPie>
                  </ResponsiveContainer>
                  <div className="space-y-2 mt-1">
                    {propertyDistrib.map((d, i) => (
                      <div key={i} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-2.5 h-2.5 rounded-full" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                          <span className="text-xs text-gray-500">{d.name}</span>
                        </div>
                        <span className="text-xs font-bold text-gray-700">{d.value}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </motion.div>
        </div>

        {/* ── PIPELINE + REGIONS ─────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

          {/* Pipeline des statuts */}
          <motion.div className="lg:col-span-2" variants={fadeUp} initial="hidden" animate="visible" custom={0}>
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-sm font-semibold text-gray-800">Pipeline des dossiers</h3>
                  <p className="text-xs text-gray-400">Répartition par statut</p>
                </div>
                <Link to="/superadmin/kanban" className="flex items-center gap-1 text-xs text-gray-400 hover:text-gray-700 transition-colors">
                  Vue Kanban <ArrowUpRight size={11} />
                </Link>
              </div>
              {loading ? (
                <div className="space-y-3">{[...Array(6)].map((_, i) => <div key={i} className="h-7 bg-gray-50 rounded animate-pulse" />)}</div>
              ) : statusFunnel.length === 0 ? (
                <div className="text-center text-gray-400 py-8 text-sm">Aucun dossier</div>
              ) : (
                <div className="space-y-3">
                  {statusFunnel.map((s, i) => <FunnelRow key={i} index={i} {...s} total={kpis.totalInscriptions} />)}
                </div>
              )}
            </div>
          </motion.div>

          {/* Region bar chart */}
          <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={1}>
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 h-full">
              <h3 className="text-sm font-semibold text-gray-800 mb-1">Régions</h3>
              <p className="text-xs text-gray-400 mb-3">Dossiers par région souhaitée</p>
              {loading ? (
                <div className="h-44 bg-gray-50 rounded-xl animate-pulse" />
              ) : regionDistrib.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-40 text-gray-300">
                  <MapPin size={28} className="mb-2" /> <span className="text-xs">Aucune donnée</span>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={185}>
                  <BarChart data={regionDistrib} layout="vertical" margin={{ left: 0, right: 8 }}>
                    <XAxis type="number" tick={{ fontSize: 9, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                    <YAxis type="category" dataKey="name" tick={{ fontSize: 9, fill: '#6b7280' }} axisLine={false} tickLine={false} width={66} />
                    <Tooltip content={<ChartTooltip />} />
                    <Bar dataKey="value" radius={[0, 4, 4, 0]} maxBarSize={16}>
                      {regionDistrib.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </motion.div>
        </div>

        {/* ── ACTIVITY + MODULE HEALTH ────────────────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

          {/* Activity log */}
          <motion.div className="lg:col-span-2" variants={fadeUp} initial="hidden" animate="visible" custom={0}>
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="text-sm font-semibold text-gray-800">Journal d'activité</h3>
                  <p className="text-xs text-gray-400">Dernières actions sur la plateforme</p>
                </div>
                <Link to="/superadmin/audit" className="text-xs text-gray-400 hover:text-gray-700 flex items-center gap-1">
                  Journal complet <ArrowUpRight size={11} />
                </Link>
              </div>
              {loading ? (
                <div className="space-y-2">{[...Array(7)].map((_, i) => <div key={i} className="h-9 bg-gray-50 rounded animate-pulse" />)}</div>
              ) : recentActivities.length === 0 ? (
                <div className="text-center py-10 text-gray-400 text-sm">
                  <Activity size={28} className="mx-auto mb-2 opacity-30" /> Aucune activité récente
                </div>
              ) : (
                <div>{recentActivities.map((a, i) => <ActivityItem key={a.id || i} index={i} {...a} />)}</div>
              )}
            </div>
          </motion.div>

          {/* Module health */}
          <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={1}>
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 h-full">
              <h3 className="text-sm font-semibold text-gray-800 mb-1">État des modules</h3>
              <p className="text-xs text-gray-400 mb-4">Connexion PocketBase</p>
              <div className="space-y-2">
                {[
                  { key: 'reservations', label: 'Inscriptions',  to: '/superadmin/inscriptions' },
                  { key: 'clients',      label: 'Clients',       to: '/superadmin/clients' },
                  { key: 'paiements',    label: 'Paiements',     to: '/superadmin/paiements' },
                  { key: 'constructions',label: 'Construction',  to: '/superadmin/suivi' },
                  { key: 'programmes',   label: 'Programmes',    to: '/superadmin/programmes' },
                  { key: 'support',      label: 'Support',       to: '/superadmin/support' },
                  { key: 'audit',        label: 'Journal audit', to: '/superadmin/audit' },
                ].map(m => {
                  const s   = moduleStatus[m.key] || 'off';
                  const dot = { ok: 'bg-emerald-400', warn: 'bg-amber-400', error: 'bg-red-400', off: 'bg-gray-300' }[s];
                  const txt = { ok: 'Connecté', warn: 'Partiel', error: 'Erreur', off: 'Non vérifié' }[s];
                  const col = { ok: 'text-emerald-600', warn: 'text-amber-600', error: 'text-red-500', off: 'text-gray-400' }[s];
                  return (
                    <Link key={m.key} to={m.to}
                      className="flex items-center justify-between py-1.5 px-2 rounded-lg hover:bg-gray-50 transition-colors">
                      <div className="flex items-center gap-2.5">
                        <div className={`w-2 h-2 rounded-full shrink-0 ${dot}`} />
                        <span className="text-xs text-gray-600">{m.label}</span>
                      </div>
                      <span className={`text-[10px] font-semibold ${col}`}>{txt}</span>
                    </Link>
                  );
                })}
              </div>

              {/* Quick links */}
              <div className="mt-5 pt-4 border-t border-gray-50">
                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-2">Accès directs</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    { label: 'Analytique',  to: '/superadmin/analytique',    color: '#6366f1' },
                    { label: 'Rapports',    to: '/superadmin/rapports',       color: BURGUNDY  },
                    { label: 'Signatures',  to: '/superadmin/signatures',     color: '#ec4899' },
                    { label: 'Export',      to: '/superadmin/export-comptable', color: '#10b981' },
                    { label: 'Utilisateurs',to: '/superadmin/utilisateurs',   color: '#f59e0b' },
                    { label: 'Guide',       to: '/superadmin/guide',          color: '#06b6d4' },
                  ].map((l, i) => (
                    <Link key={i} to={l.to}
                      className="text-[11px] font-medium px-2 py-1.5 rounded-lg hover:bg-gray-50 transition-colors flex items-center gap-1.5"
                      style={{ color: l.color }}>
                      <ChevronRight size={10} />
                      {l.label}
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </div>

      </div>
    </div>
  );
}
