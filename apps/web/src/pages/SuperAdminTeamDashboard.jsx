/**
 * SuperAdminTeamDashboard
 * Centre de supervision global — Équipe interne + Clients
 * Data: /hcgi/api/auth/team-stats  (admin PocketBase access)
 */
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Helmet } from 'react-helmet';
import {
  Users, Zap, Activity, Download, RefreshCw, Loader2,
  Wifi, WifiOff, Clock, Shield, UserCheck, Mail,
  Search, Filter, ChevronLeft, ChevronRight, Eye,
  MapPin, Phone, Building2, FileText, CheckCircle2,
  AlertCircle, TrendingUp, BarChart2, Circle,
} from 'lucide-react';
import { format, differenceInMinutes, differenceInSeconds } from 'date-fns';
import { fr } from 'date-fns/locale';
import { toast } from 'sonner';
import pb from '@/lib/pocketbaseClient.js';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

// ── Constants ──────────────────────────────────────────────────────────────────
const PRIMARY = '#8B1A1A';
const GOLD    = '#C8A96E';
const DARK    = '#3A0E14';
const REFRESH = 30_000; // 30s

const ROLE_CFG = {
  superadmin:       { label: 'Super Admin',       color: '#7C3AED', bg: '#7C3AED15', icon: '👑' },
  admin:            { label: 'Administrateur',    color: '#3b82f6', bg: '#3b82f615', icon: '🛡️' },
  agent_commercial: { label: 'Agent Commercial',  color: '#f97316', bg: '#f9731615', icon: '💼' },
  chues:            { label: 'CHUES',             color: '#059669', bg: '#05966915', icon: '🏛️' },
  partenaire_chues: { label: 'Partenaire CHUES',  color: '#0d9488', bg: '#0d948815', icon: '🤝' },
  superviseur_chues:{ label: 'Superviseur CHUES', color: '#0891b2', bg: '#0891b215', icon: '👁️' },
  user:             { label: 'Client',            color: '#6b7280', bg: '#6b728015', icon: '👤' },
};

const STATUS_CFG = {
  online:  { dot: 'bg-green-500',  label: '🟢 En ligne',      textColor: 'text-green-600' },
  recent:  { dot: 'bg-yellow-400', label: '🟡 Actif récent',  textColor: 'text-yellow-600' },
  offline: { dot: 'bg-gray-300',   label: '⚪ Hors ligne',    textColor: 'text-gray-400'  },
};

const DOSSIER_STATUS = {
  en_attente:        { label: 'En attente',      color: '#f59e0b' },
  en_cours:          { label: 'En cours',        color: '#3b82f6' },
  valide:            { label: 'Validé',          color: '#22c55e' },
  refuse:            { label: 'Refusé',          color: '#ef4444' },
  incomplet:         { label: 'Incomplet',       color: '#f97316' },
  soumis:            { label: 'Soumis',          color: '#6366f1' },
  signe:             { label: 'Signé',           color: '#059669' },
  accorde:           { label: 'Accordé CBAO',    color: '#0891b2' },
};

const INTERNAL_ROLES = ['superadmin','admin','agent_commercial','chues','partenaire_chues','superviseur_chues'];

// ── Helpers ────────────────────────────────────────────────────────────────────
const onlineStatus = (u) => {
  const ts = u.last_seen_at || u.updated;
  if (!ts) return 'offline';
  const mins = differenceInMinutes(new Date(), new Date(ts.replace(' ','T')));
  if (mins < 5)  return 'online';
  if (mins < 30) return 'recent';
  return 'offline';
};

const relTime = (ts) => {
  if (!ts) return 'Jamais';
  try {
    const d = new Date(ts.replace(' ','T'));
    const mins = differenceInMinutes(new Date(), d);
    if (mins < 1)  return 'À l\'instant';
    if (mins < 60) return `Il y a ${mins} min`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24)  return `Il y a ${hrs}h`;
    return format(d, 'd MMM à HH:mm', { locale: fr });
  } catch { return '—'; }
};

const initials = (name, email) => {
  if (name?.trim()) return name.trim().split(/\s+/).map(w=>w[0]).join('').toUpperCase().slice(0,2);
  if (email) return email[0].toUpperCase();
  return '?';
};

const escapeCsv = (v) => {
  const s = v == null ? '' : String(v);
  return s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s.replace(/"/g,'""')}"` : s;
};

// ── Sub-components ─────────────────────────────────────────────────────────────
function KpiCard({ icon: Icon, label, value, sub, color, loading }) {
  return (
    <Card className="border-gray-200 shadow-sm">
      <CardContent className="pt-5 pb-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] text-gray-500 font-semibold uppercase tracking-wide mb-1 truncate">{label}</p>
            <p className="text-2xl font-bold" style={{ color: DARK }}>
              {loading ? <span className="animate-pulse">…</span> : value}
            </p>
            {sub && <p className="text-xs text-gray-400 mt-0.5 truncate">{sub}</p>}
          </div>
          <div className="p-2.5 rounded-xl flex-shrink-0" style={{ background: color + '22' }}>
            <Icon size={18} style={{ color }} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function OnlinePulse({ status }) {
  const cfg = STATUS_CFG[status];
  return (
    <span className="flex items-center gap-1.5">
      <span className={`relative inline-block w-2.5 h-2.5 rounded-full flex-shrink-0 ${cfg.dot} ${status === 'online' ? 'after:absolute after:inset-0 after:rounded-full after:animate-ping' : ''}`}
        style={status === 'online' ? { '--tw-shadow': 'none' } : {}}/>
      <span className={`text-xs font-medium ${cfg.textColor}`}>{cfg.label}</span>
    </span>
  );
}

function RoleBadge({ role }) {
  const cfg = ROLE_CFG[role] || { label: role, color: '#6b7280', bg: '#6b728015', icon: '?' };
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full border"
      style={{ color: cfg.color, background: cfg.bg, borderColor: cfg.color + '40' }}>
      {cfg.icon} {cfg.label}
    </span>
  );
}

function DossierBadge({ status }) {
  const cfg = DOSSIER_STATUS[status] || { label: status || 'Non soumis', color: '#6b7280' };
  return (
    <span className="text-xs font-semibold px-2 py-0.5 rounded-full"
      style={{ background: cfg.color + '18', color: cfg.color, border: `1px solid ${cfg.color}40` }}>
      {cfg.label}
    </span>
  );
}

// ── Member Card (internal team) ────────────────────────────────────────────────
function MemberCard({ u }) {
  const status = onlineStatus(u);
  const cfg    = ROLE_CFG[u.role] || ROLE_CFG.user;
  const ini    = initials(u.name || ((u.firstName || '') + ' ' + (u.lastName || '')).trim(), u.email);

  return (
    <div className="rounded-2xl border p-5 space-y-3 transition-all duration-200 hover:shadow-md"
      style={{
        borderColor: status === 'online' ? '#22c55340' : status === 'recent' ? '#fbbf2440' : '#e5e7eb',
        background:  status === 'online' ? '#f0fdf450' : status === 'recent' ? '#fffbeb50' : 'white',
      }}>

      {/* Avatar + header */}
      <div className="flex items-start gap-3">
        <div className="relative flex-shrink-0">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-sm"
            style={{ background: `linear-gradient(135deg, ${cfg.color}, ${cfg.color}99)` }}>
            {ini}
          </div>
          <span className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white ${STATUS_CFG[status].dot}`}/>
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-bold text-gray-900 text-sm truncate">
            {u.name || ((u.firstName||'') + ' ' + (u.lastName||'')).trim() || u.email?.split('@')[0] || 'Sans nom'}
          </p>
          <p className="text-xs text-gray-500 truncate">{u.email}</p>
        </div>
        {u.verified && <CheckCircle2 size={14} className="text-green-500 flex-shrink-0 mt-0.5"/>}
      </div>

      {/* Role + online */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <RoleBadge role={u.role}/>
        <OnlinePulse status={status}/>
      </div>

      {/* Details */}
      <div className="space-y-1 pt-1 border-t border-gray-50 text-xs text-gray-500">
        <div className="flex items-center gap-1.5">
          <Clock size={10} className="flex-shrink-0"/>
          <span>Vu : <strong className="text-gray-700">{relTime(u.last_seen_at || u.updated)}</strong></span>
        </div>
        {u.phone && (
          <div className="flex items-center gap-1.5">
            <Phone size={10} className="flex-shrink-0"/>
            <span>{u.phone}</span>
          </div>
        )}
        {u.pays_residence && (
          <div className="flex items-center gap-1.5">
            <MapPin size={10} className="flex-shrink-0"/>
            <span>{u.pays_residence}</span>
          </div>
        )}
        <div className="flex items-center gap-1.5">
          <Activity size={10} className="flex-shrink-0"/>
          <span>Depuis {format(new Date((u.created||'').replace(' ','T')), 'd MMM yyyy', { locale: fr })}</span>
        </div>
      </div>
    </div>
  );
}

// ── Client Row ─────────────────────────────────────────────────────────────────
function ClientRow({ u, idx }) {
  const status = onlineStatus(u);
  const reg    = u._registration;
  const fullName = u.name || ((u.firstName||'') + ' ' + (u.lastName||'')).trim() || u.email?.split('@')[0] || '—';

  return (
    <tr className={`border-b border-gray-50 hover:bg-gray-50/80 transition-colors ${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50/30'}`}>
      {/* Nom */}
      <td className="px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="relative flex-shrink-0">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold"
              style={{ background: `linear-gradient(135deg, ${DARK}, ${PRIMARY})` }}>
              {initials(fullName, u.email)}
            </div>
            <span className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border border-white ${STATUS_CFG[status].dot}`}/>
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-gray-900 truncate max-w-[160px]">{fullName}</p>
            <p className="text-xs text-gray-400 truncate max-w-[160px]">{u.email}</p>
          </div>
        </div>
      </td>

      {/* Téléphone */}
      <td className="px-4 py-3 text-xs text-gray-600 whitespace-nowrap">
        {reg?.phone || reg?.whatsapp || u.phone || '—'}
      </td>

      {/* Type */}
      <td className="px-4 py-3 whitespace-nowrap">
        {u.est_diaspora || reg?.pays_residence !== 'Sénégal'
          ? <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">✈️ Diaspora</span>
          : <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-green-50 text-green-700 border border-green-200">🏠 Résident</span>
        }
      </td>

      {/* Statut dossier */}
      <td className="px-4 py-3 whitespace-nowrap">
        <DossierBadge status={reg?.status} />
      </td>

      {/* En ligne */}
      <td className="px-4 py-3 whitespace-nowrap">
        <OnlinePulse status={status}/>
      </td>

      {/* Dernière activité */}
      <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">
        {relTime(u.last_seen_at || u.updated)}
      </td>

      {/* Inscription */}
      <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">
        {u.created ? format(new Date(u.created.replace(' ','T')), 'd MMM yyyy', { locale: fr }) : '—'}
      </td>

      {/* Programme */}
      <td className="px-4 py-3 text-xs text-gray-600 max-w-[120px] truncate">
        {reg?.programId || reg?.program || '—'}
      </td>
    </tr>
  );
}

// ── Main ───────────────────────────────────────────────────────────────────────
export default function SuperAdminTeamDashboard() {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);

  // Filters
  const [roleFilter,    setRoleFilter]    = useState('');
  const [onlineFilter,  setOnlineFilter]  = useState('');
  const [searchQ,       setSearchQ]       = useState('');
  const [page,          setPage]          = useState(1);
  const [activeTab,     setActiveTab]     = useState('team'); // 'team' | 'clients' | 'logs'

  const timerRef  = useRef(null);
  const searchRef = useRef(null);

  // ── Fetch ────────────────────────────────────────────────────────────────────
  const fetchData = useCallback(async (opts = {}) => {
    if (!opts.silent) setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page:         String(opts.page         ?? page),
        perPage:      '20',
        roleFilter:   opts.roleFilter   ?? roleFilter,
        onlineFilter: opts.onlineFilter ?? onlineFilter,
        search:       opts.search       ?? searchQ,
      });
      const res = await fetch(`/hcgi/api/auth/team-stats?${params}`, {
        headers: { Authorization: `Bearer ${pb.authStore.token}` },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setData(await res.json());
    } catch (e) {
      setError(e.message);
      console.error('[TeamDashboard]', e);
    } finally {
      setLoading(false);
    }
  }, [page, roleFilter, onlineFilter, searchQ]);

  useEffect(() => { fetchData(); }, [page, roleFilter, onlineFilter]);
  useEffect(() => {
    timerRef.current = setInterval(() => fetchData({ silent: true }), REFRESH);
    return () => clearInterval(timerRef.current);
  }, [fetchData]);

  // Debounced search
  useEffect(() => {
    clearTimeout(searchRef.current);
    searchRef.current = setTimeout(() => {
      setPage(1);
      fetchData({ page: 1, search: searchQ });
    }, 400);
    return () => clearTimeout(searchRef.current);
  }, [searchQ]);

  // ── CSV Export ────────────────────────────────────────────────────────────────
  const exportTeamCsv = () => {
    if (!data?.team?.length) return;
    const rows = [
      ['Nom','Email','Téléphone','Rôle','Statut','Dernière activité','Vérifié','Créé le'],
      ...data.team.map(u => [
        u.name || '', u.email, u.phone || '', u.role,
        STATUS_CFG[onlineStatus(u)]?.label || '',
        relTime(u.last_seen_at || u.updated),
        u.verified ? 'Oui' : 'Non',
        u.created || '',
      ]),
    ];
    const blob = new Blob([rows.map(r => r.map(escapeCsv).join(',')).join('\n')], { type: 'text/csv' });
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `equipe_${format(new Date(),'yyyy-MM-dd')}.csv` });
    a.click(); URL.revokeObjectURL(a.href);
    toast.success('Export équipe téléchargé');
  };

  const exportClientsCsv = () => {
    if (!data?.clients?.items?.length) return;
    const rows = [
      ['Nom','Email','Téléphone','Type','Statut dossier','En ligne','Dernière activité','Inscription','Programme'],
      ...data.clients.items.map(u => {
        const r = u._registration;
        return [
          u.name || '', u.email, r?.phone || '', u.est_diaspora ? 'Diaspora' : 'Résident',
          r?.status || '', STATUS_CFG[onlineStatus(u)]?.label || '',
          relTime(u.last_seen_at || u.updated), u.created || '', r?.programId || '',
        ];
      }),
    ];
    const blob = new Blob([rows.map(r => r.map(escapeCsv).join(',')).join('\n')], { type: 'text/csv' });
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `clients_${format(new Date(),'yyyy-MM-dd')}.csv` });
    a.click(); URL.revokeObjectURL(a.href);
    toast.success('Export clients téléchargé');
  };

  // ── Derived ──────────────────────────────────────────────────────────────────
  const stats = data?.stats || {};
  const team  = (data?.team  || []).filter(u => !roleFilter || u.role === roleFilter);
  const clientItems = data?.clients?.items || [];
  const logs  = data?.auditLogs || [];

  const teamOnline  = team.filter(u => onlineStatus(u) === 'online').length;
  const teamRecent  = team.filter(u => onlineStatus(u) === 'recent').length;

  // ── Render ────────────────────────────────────────────────────────────────────
  return (
    <>
      <Helmet><title>Centre de supervision | SuperAdmin CPI</title></Helmet>

      <div className="p-4 sm:p-6 space-y-5 max-w-[1400px] mx-auto">

        {/* ── HEADER ─────────────────────────────────────────────────────── */}
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl" style={{ backgroundColor: DARK }}>
              <BarChart2 className="w-6 h-6 text-white"/>
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold" style={{ color: DARK }}>
                Centre de Supervision
              </h1>
              <p className="text-xs text-gray-500 mt-0.5">
                Équipe interne · Clients · Activité — actualisation auto 30s
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Button variant="outline" size="sm" onClick={() => fetchData()} disabled={loading}
              className="h-8 border-gray-300 text-gray-600">
              <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${loading ? 'animate-spin' : ''}`}/> Actualiser
            </Button>
            {activeTab === 'team' && (
              <Button variant="outline" size="sm" onClick={exportTeamCsv} disabled={!data?.team?.length}
                className="h-8 border-gray-300 text-gray-600">
                <Download className="w-3.5 h-3.5 mr-1.5"/> CSV Équipe
              </Button>
            )}
            {activeTab === 'clients' && (
              <Button variant="outline" size="sm" onClick={exportClientsCsv} disabled={!clientItems.length}
                className="h-8 border-gray-300 text-gray-600">
                <Download className="w-3.5 h-3.5 mr-1.5"/> CSV Clients
              </Button>
            )}
          </div>
        </div>

        {/* ── ERROR ──────────────────────────────────────────────────────── */}
        {error && (
          <Card className="border-red-200 bg-red-50">
            <CardContent className="p-4 flex items-center gap-3">
              <AlertCircle className="text-red-500 flex-shrink-0" size={18}/>
              <div>
                <p className="text-sm font-semibold text-red-800">Erreur de chargement</p>
                <p className="text-xs text-red-600">{error}</p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* ── KPI BAR ────────────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <KpiCard icon={Users}     label="Équipe totale"     value={data?.team?.length ?? '—'}     color={PRIMARY}   loading={loading}/>
          <KpiCard icon={Wifi}      label="Équipe en ligne"   value={teamOnline}                     color="#22c55e"   loading={loading}
            sub={teamRecent > 0 ? `+ ${teamRecent} récents` : undefined}/>
          <KpiCard icon={UserCheck} label="Total clients"     value={stats.totalClients ?? '—'}      color="#3b82f6"   loading={loading}/>
          <KpiCard icon={Activity}  label="Clients en ligne"  value={stats.clientsOnline ?? '—'}     color="#f97316"   loading={loading}/>
          <KpiCard icon={Zap}       label="Actions (logs)"    value={logs.length}                    color={GOLD}      loading={loading}
            sub="Dernières 100"/>
          <KpiCard icon={TrendingUp} label="Membres vérifiés" value={data?.team?.filter(u=>u.verified).length ?? '—'} color="#7C3AED" loading={loading}/>
        </div>

        {/* ── TABS ───────────────────────────────────────────────────────── */}
        <div className="flex gap-1 p-1 bg-gray-100 rounded-xl w-fit">
          {[
            { key: 'team',    label: '🛡️ Équipe interne',  count: data?.team?.length },
            { key: 'clients', label: '👥 Clients',          count: stats.totalClients },
            { key: 'logs',    label: '📋 Journal activité', count: logs.length },
          ].map(t => (
            <button key={t.key} onClick={() => setActiveTab(t.key)}
              className="px-4 py-2 rounded-lg text-sm font-medium transition-all"
              style={activeTab === t.key
                ? { background: 'white', color: DARK, boxShadow: '0 1px 4px rgba(0,0,0,0.1)' }
                : { color: '#6b7280' }}>
              {t.label}
              {t.count != null && <span className="ml-1.5 text-xs px-1.5 py-0.5 rounded-full bg-gray-200 text-gray-600">{t.count}</span>}
            </button>
          ))}
        </div>

        {/* ══════════════════════════════════════════════════════════════════
            TAB: ÉQUIPE INTERNE
        ══════════════════════════════════════════════════════════════════ */}
        {activeTab === 'team' && (
          <div className="space-y-4">
            {/* Filters */}
            <div className="flex items-center gap-3 flex-wrap">
              <Filter size={14} className="text-gray-400"/>
              <span className="text-xs text-gray-500 font-medium">Filtrer par rôle :</span>
              <div className="flex gap-1.5 flex-wrap">
                {[{ v: '', l: 'Tous' }, ...INTERNAL_ROLES.map(r => ({ v: r, l: ROLE_CFG[r]?.label || r }))].map(f => (
                  <button key={f.v} onClick={() => setRoleFilter(f.v)}
                    className="px-3 py-1 rounded-lg text-xs font-medium border transition-all"
                    style={roleFilter === f.v
                      ? { background: PRIMARY, color: 'white', borderColor: PRIMARY }
                      : { background: 'white', color: '#374151', borderColor: '#e5e7eb' }}>
                    {f.l}
                  </button>
                ))}
              </div>
              {/* Online filter */}
              <div className="ml-auto flex gap-1.5">
                {[{ v: '', l: 'Tous' }, { v: 'online', l: '🟢 En ligne' }, { v: 'recent', l: '🟡 Récents' }].map(f => (
                  <button key={f.v} onClick={() => { setOnlineFilter(f.v); fetchData({ onlineFilter: f.v }); }}
                    className="px-3 py-1 rounded-lg text-xs font-medium border transition-all"
                    style={onlineFilter === f.v
                      ? { background: '#1f2937', color: 'white', borderColor: '#1f2937' }
                      : { background: 'white', color: '#374151', borderColor: '#e5e7eb' }}>
                    {f.l}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {[1,2,3,4].map(i => (
                  <div key={i} className="rounded-2xl border p-5 space-y-3 animate-pulse">
                    <div className="flex gap-3"><div className="w-12 h-12 rounded-xl bg-gray-200"/><div className="flex-1 space-y-2 pt-1"><div className="h-3 bg-gray-200 rounded w-3/4"/><div className="h-2 bg-gray-100 rounded w-1/2"/></div></div>
                    <div className="h-5 bg-gray-100 rounded w-1/2"/>
                    <div className="space-y-1.5 pt-2 border-t border-gray-100"><div className="h-2.5 bg-gray-100 rounded"/><div className="h-2.5 bg-gray-100 rounded w-4/5"/></div>
                  </div>
                ))}
              </div>
            ) : team.length === 0 ? (
              <Card className="border-gray-200">
                <CardContent className="flex flex-col items-center justify-center py-16 gap-3 text-gray-400">
                  <Shield className="w-12 h-12 opacity-20"/>
                  <p className="text-sm font-medium">Aucun membre d'équipe trouvé</p>
                  <p className="text-xs text-center">Invitez des administrateurs, agents ou partenaires CHUES.</p>
                </CardContent>
              </Card>
            ) : (
              <>
                {/* Section: Admin/Commercial */}
                {team.filter(u => ['superadmin','admin','agent_commercial'].includes(u.role)).length > 0 && (
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3 flex items-center gap-2">
                      <Shield size={11}/> Administration & Commercial ({team.filter(u=>['superadmin','admin','agent_commercial'].includes(u.role)).length})
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                      {team.filter(u => ['superadmin','admin','agent_commercial'].includes(u.role)).map(u => (
                        <MemberCard key={u.id} u={u}/>
                      ))}
                    </div>
                  </div>
                )}

                {/* Section: CHUES */}
                {team.filter(u => ['chues','partenaire_chues','superviseur_chues'].includes(u.role)).length > 0 && (
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3 mt-4 flex items-center gap-2">
                      <Building2 size={11}/> Partenaires CHUES ({team.filter(u=>['chues','partenaire_chues','superviseur_chues'].includes(u.role)).length})
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                      {team.filter(u => ['chues','partenaire_chues','superviseur_chues'].includes(u.role)).map(u => (
                        <MemberCard key={u.id} u={u}/>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════════
            TAB: CLIENTS
        ══════════════════════════════════════════════════════════════════ */}
        {activeTab === 'clients' && (
          <div className="space-y-4">
            {/* Search + filters */}
            <div className="flex items-center gap-3 flex-wrap">
              <div className="relative flex-1 min-w-[200px] max-w-sm">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
                <input
                  value={searchQ}
                  onChange={e => setSearchQ(e.target.value)}
                  placeholder="Rechercher un client..."
                  className="w-full pl-9 pr-4 h-8 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#8B1A1A]/20 focus:border-[#8B1A1A]"
                />
              </div>
              <div className="flex gap-1.5 ml-auto">
                {[{ v: '', l: 'Tous' }, { v: 'online', l: '🟢 En ligne' }, { v: 'recent', l: '🟡 Actif récent' }].map(f => (
                  <button key={f.v} onClick={() => { setOnlineFilter(f.v); setPage(1); fetchData({ onlineFilter: f.v, page: 1 }); }}
                    className="px-3 py-1 rounded-lg text-xs font-medium border transition-all"
                    style={onlineFilter === f.v
                      ? { background: PRIMARY, color: 'white', borderColor: PRIMARY }
                      : { background: 'white', color: '#374151', borderColor: '#e5e7eb' }}>
                    {f.l}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <div className="text-center py-12"><Loader2 className="animate-spin mx-auto text-gray-400" size={28}/></div>
            ) : clientItems.length === 0 ? (
              <Card className="border-gray-200">
                <CardContent className="flex flex-col items-center py-16 gap-3 text-gray-400">
                  <Users className="w-12 h-12 opacity-20"/>
                  <p className="text-sm font-medium">Aucun client trouvé</p>
                </CardContent>
              </Card>
            ) : (
              <Card className="border-gray-200 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr style={{ background: DARK }}>
                        {['Client','Téléphone','Type','Statut dossier','En ligne','Dernière activité','Inscription','Programme'].map(h => (
                          <th key={h} className="px-4 py-3 text-left text-[10px] font-semibold text-white/70 uppercase tracking-wider whitespace-nowrap">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {clientItems.map((u, idx) => <ClientRow key={u.id} u={u} idx={idx}/>)}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                {data?.clients?.totalPages > 1 && (
                  <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 bg-gray-50">
                    <p className="text-xs text-gray-500">
                      {data.clients.totalItems} clients · Page {data.clients.page}/{data.clients.totalPages}
                    </p>
                    <div className="flex items-center gap-1">
                      <button onClick={() => { const p = page - 1; setPage(p); fetchData({ page: p }); }}
                        disabled={page <= 1}
                        className="p-1.5 rounded-lg border border-gray-200 disabled:opacity-40 hover:bg-gray-100 transition-colors">
                        <ChevronLeft size={14}/>
                      </button>
                      {Array.from({ length: Math.min(5, data.clients.totalPages) }, (_, i) => {
                        const p = page <= 3 ? i + 1 : page + i - 2;
                        if (p < 1 || p > data.clients.totalPages) return null;
                        return (
                          <button key={p} onClick={() => { setPage(p); fetchData({ page: p }); }}
                            className="w-7 h-7 rounded-lg text-xs font-medium transition-colors"
                            style={p === page ? { background: PRIMARY, color: 'white' } : { border: '1px solid #e5e7eb', color: '#374151' }}>
                            {p}
                          </button>
                        );
                      })}
                      <button onClick={() => { const p = page + 1; setPage(p); fetchData({ page: p }); }}
                        disabled={page >= data.clients.totalPages}
                        className="p-1.5 rounded-lg border border-gray-200 disabled:opacity-40 hover:bg-gray-100 transition-colors">
                        <ChevronRight size={14}/>
                      </button>
                    </div>
                  </div>
                )}
              </Card>
            )}
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════════
            TAB: JOURNAL D'ACTIVITÉ
        ══════════════════════════════════════════════════════════════════ */}
        {activeTab === 'logs' && (
          <div>
            {logs.length === 0 ? (
              <Card className="border-gray-200">
                <CardContent className="flex flex-col items-center py-16 gap-3 text-gray-400">
                  <FileText className="w-12 h-12 opacity-20"/>
                  <p className="text-sm font-medium">Aucune activité enregistrée</p>
                  <p className="text-xs text-center max-w-xs">
                    Les journaux d'activité se rempliront automatiquement au fil des actions des membres et clients.
                    Les connexions, inscriptions, uploads, validations seront tracés ici.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <Card className="border-gray-200 shadow-sm overflow-hidden">
                <CardHeader className="pb-2 pt-4">
                  <CardTitle className="text-sm font-semibold" style={{ color: DARK }}>
                    Journal d'activité — {logs.length} dernières entrées
                  </CardTitle>
                  <CardDescription className="text-xs text-gray-400">
                    Actions réelles enregistrées par l'API Express
                  </CardDescription>
                </CardHeader>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr style={{ background: DARK }}>
                        {['Date/Heure','Utilisateur','Rôle','Action','Collection','IP','Détails'].map(h => (
                          <th key={h} className="px-4 py-3 text-left text-[10px] font-semibold text-white/70 uppercase tracking-wider whitespace-nowrap">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {logs.map((log, idx) => (
                        <tr key={log.id} className={`border-b border-gray-50 hover:bg-gray-50/80 ${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50/30'}`}>
                          <td className="px-4 py-2.5 text-xs text-gray-500 whitespace-nowrap">
                            {new Date((log.created||'').replace(' ','T')).toLocaleString('fr-FR', { day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit' })}
                          </td>
                          <td className="px-4 py-2.5 text-xs text-gray-700 truncate max-w-[160px]">
                            {log.user_email || log.userEmail || log.user_name || '—'}
                          </td>
                          <td className="px-4 py-2.5 whitespace-nowrap">
                            {log.user_role || log.userRole
                              ? <RoleBadge role={log.user_role || log.userRole}/>
                              : <span className="text-xs text-gray-400">—</span>
                            }
                          </td>
                          <td className="px-4 py-2.5 whitespace-nowrap">
                            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-100">
                              {log.action || '—'}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 text-xs text-gray-500">{log.collection || '—'}</td>
                          <td className="px-4 py-2.5 text-xs text-gray-400 whitespace-nowrap">{log.ip || '—'}</td>
                          <td className="px-4 py-2.5 text-xs text-gray-500 max-w-[200px] truncate">
                            {log.data ? (typeof log.data === 'string' ? log.data : JSON.stringify(log.data)).slice(0, 80) : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}
          </div>
        )}

      </div>
    </>
  );
}
