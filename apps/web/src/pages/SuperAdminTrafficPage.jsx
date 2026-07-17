import React, { useState, useEffect, useCallback } from 'react';
import { Helmet } from 'react-helmet';
import {
  Users, Eye, MousePointerClick, Timer, TrendingUp, TrendingDown,
  Globe, Monitor, Smartphone, RefreshCw, Loader2, Radio, FileText, Compass, AlertTriangle,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import { format, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';

import apiServerClient from '@/lib/apiServerClient.js';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';

const PRIMARY = '#8B1A1A';
const GOLD = '#C8A96E';

const PERIODS = [
  { label: '7 derniers jours', value: '7d' },
  { label: '30 derniers jours', value: '30d' },
  { label: '6 derniers mois', value: '6mo' },
  { label: '12 derniers mois', value: '12mo' },
];

// ── helpers ────────────────────────────────────────────────────────────────
const nf = new Intl.NumberFormat('fr-FR');
const fmt = (n) => (n == null ? '—' : nf.format(Math.round(n)));
function fmtDuration(sec) {
  if (sec == null) return '—';
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return `${m}m ${String(s).padStart(2, '0')}s`;
}
function flagEmoji(code) {
  if (!code || code.length !== 2) return '🏳️';
  return code.toUpperCase().replace(/./g, (c) => String.fromCodePoint(127397 + c.charCodeAt(0)));
}
const EVENT_LABELS = {
  pageview: 'Pages vues',
};

async function getJSON(url) {
  const r = await apiServerClient.fetch(url);
  const body = await r.json().catch(() => ({}));
  if (!r.ok) {
    const err = new Error(body.message || `HTTP ${r.status}`);
    err.code = body.error;
    err.status = r.status;
    throw err;
  }
  return body;
}

// ── KPI card ───────────────────────────────────────────────────────────────
function Kpi({ icon: Icon, label, value, change, invert, loading }) {
  const up = change != null && change > 0;
  const down = change != null && change < 0;
  // Pour le taux de rebond, une hausse est "mauvaise" (invert).
  const good = invert ? down : up;
  const bad = invert ? up : down;
  return (
    <Card className="overflow-hidden">
      <CardContent className="p-4">
        <div className="flex items-center gap-2 text-slate-500 mb-2">
          <Icon className="w-4 h-4" />
          <span className="text-xs font-medium">{label}</span>
        </div>
        {loading ? (
          <Skeleton className="h-8 w-24" />
        ) : (
          <div className="flex items-end justify-between gap-2">
            <span className="text-2xl font-bold text-slate-900 tabular-nums">{value}</span>
            {change != null && change !== 0 && (
              <span className={`inline-flex items-center gap-0.5 text-xs font-semibold ${good ? 'text-emerald-600' : bad ? 'text-red-500' : 'text-slate-400'}`}>
                {up ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                {Math.abs(change)}%
              </span>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ── Breakdown list ─────────────────────────────────────────────────────────
function BreakdownCard({ title, icon: Icon, rows, dimKey, metric, format: fmtItem, loading, empty }) {
  const max = rows && rows.length ? Math.max(...rows.map((r) => r[metric] || 0)) : 0;
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold text-slate-700 flex items-center gap-2">
          <Icon className="w-4 h-4 text-[#8B1A1A]" /> {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        {loading ? (
          <div className="space-y-2">{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-6 w-full" />)}</div>
        ) : !rows || rows.length === 0 ? (
          <p className="text-xs text-slate-400 italic py-4 text-center">{empty || 'Aucune donnée sur la période.'}</p>
        ) : (
          <div className="space-y-1.5">
            {rows.map((r, i) => {
              const val = r[metric] || 0;
              const pct = max ? (val / max) * 100 : 0;
              return (
                <div key={i} className="relative flex items-center justify-between text-xs py-1.5 px-2 rounded overflow-hidden">
                  <div className="absolute inset-0 bg-[#8B1A1A]/8 rounded" style={{ width: `${pct}%` }} />
                  <span className="relative truncate pr-2 text-slate-700">{fmtItem ? fmtItem(r[dimKey]) : (r[dimKey] || '—')}</span>
                  <span className="relative font-semibold text-slate-900 tabular-nums shrink-0">{fmt(val)}</span>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ── main page ──────────────────────────────────────────────────────────────
export default function SuperAdminTrafficPage() {
  const [period, setPeriod] = useState('30d');
  const [loading, setLoading] = useState(true);
  const [notConfigured, setNotConfigured] = useState(false);
  const [summary, setSummary] = useState(null);
  const [series, setSeries] = useState([]);
  const [realtime, setRealtime] = useState(null);
  const [pages, setPages] = useState([]);
  const [sources, setSources] = useState([]);
  const [countries, setCountries] = useState([]);
  const [devices, setDevices] = useState([]);
  const [browsers, setBrowsers] = useState([]);
  const [events, setEvents] = useState([]);

  const fetchAll = useCallback(async (p) => {
    setLoading(true);
    setNotConfigured(false);
    try {
      const [sum, ts, rt, pg, src, ctry, dev, brw, ev] = await Promise.all([
        getJSON(`/analytics/summary?period=${p}`),
        getJSON(`/analytics/timeseries?period=${p}`),
        getJSON(`/analytics/realtime`).catch(() => ({ visitors: null })),
        getJSON(`/analytics/breakdown?property=event:page&period=${p}&limit=8`),
        getJSON(`/analytics/breakdown?property=visit:source&period=${p}&limit=8`),
        getJSON(`/analytics/breakdown?property=visit:country&period=${p}&limit=8`),
        getJSON(`/analytics/breakdown?property=visit:device&period=${p}&limit=5`),
        getJSON(`/analytics/breakdown?property=visit:browser&period=${p}&limit=5`),
        getJSON(`/analytics/breakdown?property=event:name&period=${p}&limit=8`),
      ]);
      setSummary(sum.results || null);
      setSeries((ts.results || []).map((d) => ({ ...d, label: d.date })));
      setRealtime(rt.visitors);
      setPages(pg.results || []);
      setSources(src.results || []);
      setCountries(ctry.results || []);
      setDevices(dev.results || []);
      setBrowsers(brw.results || []);
      setEvents(ev.results || []);
    } catch (e) {
      if (e.code === 'analytics_not_configured' || e.status === 503) {
        setNotConfigured(true);
      } else {
        toast.error(`Erreur analytics : ${e.message}`);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(period); }, [period, fetchAll]);

  const s = summary || {};
  const monthly = period === '6mo' || period === '12mo';
  const tickFmt = (v) => {
    try { return format(parseISO(v), monthly ? 'MMM' : 'd MMM', { locale: fr }); }
    catch { return v; }
  };

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto">
      <Helmet><title>Trafic du site | SuperAdmin CPI</title></Helmet>

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900 flex items-center gap-3">
            <Globe className="w-7 h-7 text-[#8B1A1A]" /> Trafic du site
          </h1>
          <p className="text-slate-500 text-sm mt-1">Statistiques de fréquentation réelles — source Plausible Analytics.</p>
        </div>
        <div className="flex items-center gap-2">
          {realtime != null && (
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
              <Radio className="w-4 h-4 animate-pulse" /> {fmt(realtime)} en ligne
            </span>
          )}
          <Select value={period} onValueChange={setPeriod}>
            <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
            <SelectContent>
              {PERIODS.map((p) => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button variant="outline" size="icon" onClick={() => fetchAll(period)} disabled={loading} title="Rafraîchir">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          </Button>
        </div>
      </div>

      {notConfigured ? (
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="p-6 flex items-start gap-4">
            <AlertTriangle className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="font-bold text-amber-900 mb-1">Analytics pas encore configuré</h3>
              <p className="text-sm text-amber-800">La clé API Plausible n'est pas encore renseignée côté serveur. Une fois la clé ajoutée, cette page affichera automatiquement le trafic réel.</p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-6">
            <Kpi icon={Users} label="Visiteurs uniques" value={fmt(s.visitors?.value)} change={s.visitors?.change} loading={loading} />
            <Kpi icon={MousePointerClick} label="Visites" value={fmt(s.visits?.value)} change={s.visits?.change} loading={loading} />
            <Kpi icon={Eye} label="Pages vues" value={fmt(s.pageviews?.value)} change={s.pageviews?.change} loading={loading} />
            <Kpi icon={TrendingDown} label="Taux de rebond" value={s.bounce_rate?.value != null ? `${s.bounce_rate.value}%` : '—'} change={s.bounce_rate?.change} invert loading={loading} />
            <Kpi icon={Timer} label="Durée moyenne" value={fmtDuration(s.visit_duration?.value)} change={s.visit_duration?.change} loading={loading} />
          </div>

          {/* Visitors over time */}
          <Card className="mb-6">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#8B1A1A]" /> Visiteurs & pages vues
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <Skeleton className="h-64 w-full" />
              ) : (
                <ResponsiveContainer width="100%" height={280}>
                  <AreaChart data={series} margin={{ top: 6, right: 10, left: -10, bottom: 0 }}>
                    <defs>
                      <linearGradient id="gV" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={PRIMARY} stopOpacity={0.35} />
                        <stop offset="100%" stopColor={PRIMARY} stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="gP" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={GOLD} stopOpacity={0.3} />
                        <stop offset="100%" stopColor={GOLD} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#eee" vertical={false} />
                    <XAxis dataKey="date" tickFormatter={tickFmt} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} minTickGap={24} />
                    <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} width={40} />
                    <Tooltip
                      labelFormatter={(v) => tickFmt(v)}
                      formatter={(val, name) => [fmt(val), name === 'visitors' ? 'Visiteurs' : 'Pages vues']}
                      contentStyle={{ borderRadius: 10, border: '1px solid #eee', fontSize: 12 }}
                    />
                    <Area type="monotone" dataKey="pageviews" stroke={GOLD} strokeWidth={1.5} fill="url(#gP)" />
                    <Area type="monotone" dataKey="visitors" stroke={PRIMARY} strokeWidth={2} fill="url(#gV)" />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          {/* Breakdowns */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <BreakdownCard title="Pages les plus vues" icon={FileText} rows={pages} dimKey="page" metric="pageviews" loading={loading} />
            <BreakdownCard title="Sources d'acquisition" icon={Compass} rows={sources} dimKey="source" metric="visitors" loading={loading} />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <BreakdownCard title="Pays" icon={Globe} rows={countries} dimKey="country" metric="visitors" loading={loading}
              format={(c) => `${flagEmoji(c)}  ${c || '—'}`} />
            <BreakdownCard title="Appareils" icon={Smartphone} rows={devices} dimKey="device" metric="visitors" loading={loading} />
            <BreakdownCard title="Navigateurs" icon={Monitor} rows={browsers} dimKey="browser" metric="visitors" loading={loading} />
          </div>

          {/* Conversions */}
          <BreakdownCard
            title="Conversions & événements"
            icon={MousePointerClick}
            rows={events.filter((e) => e.name && e.name !== 'pageview')}
            dimKey="name"
            metric="visitors"
            loading={loading}
            format={(n) => EVENT_LABELS[n] || n}
            empty="Aucun événement de conversion sur la période (inscriptions, newsletter, simulateur…)."
          />
        </>
      )}
    </div>
  );
}
