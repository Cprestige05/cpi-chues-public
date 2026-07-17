import React, { useState, useEffect, useCallback } from 'react';
import { Helmet } from 'react-helmet';
import {
  Download, BarChart3, CalendarDays, FileText, RefreshCw,
  Loader2, CheckSquare, Square, History, FileSpreadsheet,
} from 'lucide-react';
import { toast } from 'sonner';
import * as XLSX from 'xlsx';

import pb from '@/lib/pocketbaseClient.js';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

// ─── Constants ────────────────────────────────────────────────────────────────

const PRIMARY = '#8B1A1A';
const GOLD = '#C8A96E';

const MONTHS = [
  { value: '01', label: 'Janvier' },
  { value: '02', label: 'Février' },
  { value: '03', label: 'Mars' },
  { value: '04', label: 'Avril' },
  { value: '05', label: 'Mai' },
  { value: '06', label: 'Juin' },
  { value: '07', label: 'Juillet' },
  { value: '08', label: 'Août' },
  { value: '09', label: 'Septembre' },
  { value: '10', label: 'Octobre' },
  { value: '11', label: 'Novembre' },
  { value: '12', label: 'Décembre' },
];

const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 5 }, (_, i) => CURRENT_YEAR - i);

const SECTIONS = [
  {
    id: 'paiements',
    label: 'Paiements',
    description: 'Transactions depuis la collection orders',
    color: 'bg-green-100 text-green-800',
  },
  {
    id: 'inscriptions',
    label: 'Inscriptions',
    description: 'Dossiers clients depuis registrations',
    color: 'bg-blue-100 text-blue-800',
  },
  {
    id: 'commissions',
    label: 'Commissions parrainage',
    description: 'Commissions depuis parrainage_commissions',
    color: 'bg-amber-100 text-amber-800',
  },
];

const EXPORT_HISTORY_KEY = 'cpi_export_history';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatMontant(n) {
  if (!n && n !== 0) return '0';
  return Number(n).toLocaleString('fr-FR');
}

function fmtDate(str) {
  if (!str) return '—';
  try {
    return new Date(str).toLocaleDateString('fr-FR');
  } catch {
    return str;
  }
}

function buildDateFilter(fromMonth, fromYear, toMonth, toYear) {
  const fromDate = `${fromYear}-${fromMonth}-01`;
  const toDateObj = new Date(Number(toYear), Number(toMonth), 0); // last day of toMonth
  const toDate = toDateObj.toISOString().slice(0, 10);
  return `created >= "${fromDate}" && created <= "${toDate}"`;
}

function getExportHistory() {
  try {
    return JSON.parse(localStorage.getItem(EXPORT_HISTORY_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveExportHistory(entry) {
  try {
    const prev = getExportHistory();
    const next = [entry, ...prev].slice(0, 5);
    localStorage.setItem(EXPORT_HISTORY_KEY, JSON.stringify(next));
  } catch {
    // noop
  }
}

// ─── Stat card component ──────────────────────────────────────────────────────

function StatCard({ label, value, sub, color }) {
  return (
    <div className={`rounded-xl border p-4 ${color}`}>
      <p className="text-xs font-semibold uppercase tracking-wide opacity-70 mb-1">{label}</p>
      <p className="text-2xl font-bold">{value}</p>
      {sub && <p className="text-xs mt-1 opacity-70">{sub}</p>}
    </div>
  );
}

// ─── Main component ────────────────────────────────────────────────────────────

export default function SuperAdminExportComptablePage() {
  // Date range
  const [fromMonth, setFromMonth] = useState(MONTHS[0].value);
  const [fromYear, setFromYear]   = useState(String(CURRENT_YEAR));
  const [toMonth, setToMonth]     = useState(MONTHS[new Date().getMonth()].value);
  const [toYear, setToYear]       = useState(String(CURRENT_YEAR));

  // Format
  const [format, setFormat] = useState('csv');

  // Sections to include
  const [sections, setSections] = useState(['paiements', 'inscriptions', 'commissions']);

  // Data
  const [paiements, setPaiements]     = useState([]);
  const [inscriptions, setInscriptions] = useState([]);
  const [commissions, setCommissions]   = useState([]);

  const [loading, setLoading] = useState(false);
  const [fetched, setFetched] = useState(false);
  const [exporting, setExporting] = useState(false);

  // History
  const [history, setHistory] = useState(getExportHistory());

  // ── Toggle section ──────────────────────────────────────────────────────────

  const toggleSection = (id) => {
    setSections((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id],
    );
  };

  // ── Fetch data ──────────────────────────────────────────────────────────────

  const fetchData = useCallback(async () => {
    setLoading(true);
    setFetched(false);
    const dateFilter = buildDateFilter(fromMonth, fromYear, toMonth, toYear);

    const fetchSection = async (id) => {
      if (!sections.includes(id)) return;
      try {
        if (id === 'paiements') {
          const res = await pb.collection('orders').getFullList({
            filter: dateFilter,
            sort: '-created',
            $autoCancel: false,
          });
          setPaiements(res);
        } else if (id === 'inscriptions') {
          const res = await pb.collection('registrations').getFullList({
            filter: dateFilter,
            sort: '-created',
            $autoCancel: false,
          });
          setInscriptions(res);
        } else if (id === 'commissions') {
          const res = await pb.collection('parrainage_commissions').getFullList({
            filter: dateFilter,
            sort: '-created',
            $autoCancel: false,
          });
          setCommissions(res);
        }
      } catch (e) {
        console.warn(`[Export] fetch ${id} error:`, e);
        if (id === 'paiements') setPaiements([]);
        if (id === 'inscriptions') setInscriptions([]);
        if (id === 'commissions') setCommissions([]);
      }
    };

    await Promise.all(SECTIONS.map((s) => fetchSection(s.id)));

    setLoading(false);
    setFetched(true);
  }, [fromMonth, fromYear, toMonth, toYear, sections]);

  // ── Statistics ──────────────────────────────────────────────────────────────

  const totalPaiements = paiements.reduce((acc, p) => acc + Number(p.totalPrice || p.amount || 0), 0);
  const totalCommissions = commissions.reduce((acc, c) => acc + Number(c.amount || 0), 0);
  const nbTransactions = paiements.length;

  // ── Preview rows ─────────────────────────────────────────────────────────────

  const previewSection = sections[0] || null;
  const getPreviewRows = () => {
    if (!previewSection) return { headers: [], rows: [] };
    if (previewSection === 'paiements') {
      return {
        headers: ['Date', 'Référence', 'Client', 'Programme', 'Type bien', 'Montant (FCFA)', 'Statut', 'Mode paiement'],
        rows: paiements.slice(0, 20).map((p) => [
          fmtDate(p.created),
          p.id,
          p.clientName || p.client_name || '—',
          p.programme || '—',
          p.typeBien || p.type_bien || '—',
          formatMontant(p.totalPrice || p.amount),
          p.status || p.statut || '—',
          p.modePaiement || p.mode_paiement || '—',
        ]),
      };
    }
    if (previewSection === 'inscriptions') {
      return {
        headers: ['Date', 'Nom', 'Prénom', 'Email', 'Programme', 'Bien', 'Statut'],
        rows: inscriptions.slice(0, 20).map((r) => [
          fmtDate(r.created),
          r.lastName || '—',
          r.firstName || '—',
          r.email || '—',
          r.programme || '—',
          r.typologieChoisie || r.typologie_choisie || '—',
          r.status || '—',
        ]),
      };
    }
    if (previewSection === 'commissions') {
      return {
        headers: ['Date', 'Parrain email', 'Montant (FCFA)', 'Statut'],
        rows: commissions.slice(0, 20).map((c) => [
          fmtDate(c.created),
          c.parrainEmail || c.parrain_email || '—',
          formatMontant(c.amount),
          c.status || c.statut || '—',
        ]),
      };
    }
    return { headers: [], rows: [] };
  };

  const { headers: previewHeaders, rows: previewRows } = getPreviewRows();

  // ── Export ───────────────────────────────────────────────────────────────────

  const buildWorkbookData = () => {
    const wb = XLSX.utils.book_new();

    if (sections.includes('paiements') && paiements.length > 0) {
      const ws = XLSX.utils.aoa_to_sheet([
        ['Date', 'Référence', 'Client', 'Programme', 'Type bien', 'Montant (FCFA)', 'Statut', 'Mode paiement'],
        ...paiements.map((p) => [
          fmtDate(p.created),
          p.id,
          p.clientName || p.client_name || '',
          p.programme || '',
          p.typeBien || p.type_bien || '',
          Number(p.totalPrice || p.amount || 0),
          p.status || p.statut || '',
          p.modePaiement || p.mode_paiement || '',
        ]),
      ]);
      XLSX.utils.book_append_sheet(wb, ws, 'Paiements');
    }

    if (sections.includes('inscriptions') && inscriptions.length > 0) {
      const ws = XLSX.utils.aoa_to_sheet([
        ['Date', 'Nom', 'Prénom', 'Email', 'Programme', 'Bien', 'Statut'],
        ...inscriptions.map((r) => [
          fmtDate(r.created),
          r.lastName || '',
          r.firstName || '',
          r.email || '',
          r.programme || '',
          r.typologieChoisie || r.typologie_choisie || '',
          r.status || '',
        ]),
      ]);
      XLSX.utils.book_append_sheet(wb, ws, 'Inscriptions');
    }

    if (sections.includes('commissions') && commissions.length > 0) {
      const ws = XLSX.utils.aoa_to_sheet([
        ['Date', 'Parrain email', 'Montant (FCFA)', 'Statut'],
        ...commissions.map((c) => [
          fmtDate(c.created),
          c.parrainEmail || c.parrain_email || '',
          Number(c.amount || 0),
          c.status || c.statut || '',
        ]),
      ]);
      XLSX.utils.book_append_sheet(wb, ws, 'Commissions');
    }

    return wb;
  };

  const buildCSV = () => {
    const lines = [];
    if (sections.includes('paiements') && paiements.length > 0) {
      lines.push('=== PAIEMENTS ===');
      lines.push('Date,Référence,Client,Programme,Type bien,Montant (FCFA),Statut,Mode paiement');
      paiements.forEach((p) => {
        lines.push([
          fmtDate(p.created),
          p.id,
          `"${p.clientName || p.client_name || ''}"`,
          `"${p.programme || ''}"`,
          `"${p.typeBien || p.type_bien || ''}"`,
          Number(p.totalPrice || p.amount || 0),
          `"${p.status || p.statut || ''}"`,
          `"${p.modePaiement || p.mode_paiement || ''}"`,
        ].join(','));
      });
      lines.push('');
    }

    if (sections.includes('inscriptions') && inscriptions.length > 0) {
      lines.push('=== INSCRIPTIONS ===');
      lines.push('Date,Nom,Prénom,Email,Programme,Bien,Statut');
      inscriptions.forEach((r) => {
        lines.push([
          fmtDate(r.created),
          `"${r.lastName || ''}"`,
          `"${r.firstName || ''}"`,
          `"${r.email || ''}"`,
          `"${r.programme || ''}"`,
          `"${r.typologieChoisie || r.typologie_choisie || ''}"`,
          `"${r.status || ''}"`,
        ].join(','));
      });
      lines.push('');
    }

    if (sections.includes('commissions') && commissions.length > 0) {
      lines.push('=== COMMISSIONS PARRAINAGE ===');
      lines.push('Date,Parrain email,Montant (FCFA),Statut');
      commissions.forEach((c) => {
        lines.push([
          fmtDate(c.created),
          `"${c.parrainEmail || c.parrain_email || ''}"`,
          Number(c.amount || 0),
          `"${c.status || c.statut || ''}"`,
        ].join(','));
      });
    }

    return lines.join('\n');
  };

  const handleExport = async () => {
    if (!fetched) {
      toast.error('Veuillez d\'abord charger les données.');
      return;
    }

    setExporting(true);
    try {
      const totalRows = paiements.length + inscriptions.length + commissions.length;
      const periodLabel = `${fromMonth}/${fromYear}–${toMonth}/${toYear}`;

      if (format === 'csv') {
        const csv = buildCSV();
        const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `CPI_Export_Comptable_${periodLabel.replace(/\//g, '-')}_${Date.now()}.csv`;
        a.click();
      } else {
        const wb = buildWorkbookData();
        if (wb.SheetNames.length === 0) {
          toast.info('Aucune donnée à exporter pour les sections sélectionnées.');
          setExporting(false);
          return;
        }
        XLSX.writeFile(wb, `CPI_Export_Comptable_${periodLabel.replace(/\//g, '-')}_${Date.now()}.xlsx`);
      }

      const entry = {
        date: new Date().toLocaleString('fr-FR'),
        type: format.toUpperCase(),
        rows: totalRows,
        period: periodLabel,
        sections: sections.join(', '),
      };
      saveExportHistory(entry);
      setHistory(getExportHistory());

      toast.success(`Export ${format.toUpperCase()} téléchargé (${totalRows} ligne(s)).`);
    } catch (e) {
      console.error('[Export] error:', e);
      toast.error("Erreur lors de l'export.");
    } finally {
      setExporting(false);
    }
  };

  // ── Render ────────────────────────────────────────────────────────────────────

  return (
    <>
      <Helmet>
        <title>Export Comptable | SuperAdmin</title>
      </Helmet>

      <div className="p-6 space-y-6 max-w-5xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg" style={{ backgroundColor: PRIMARY }}>
            <FileSpreadsheet className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold" style={{ color: PRIMARY }}>
              Export Comptable
            </h1>
            <p className="text-sm text-gray-500">
              Exportez vos données financières et opérationnelles en CSV ou Excel
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* ── Left: controls ───────────────────────────────────────────────── */}
          <div className="space-y-4 lg:col-span-1">
            {/* Date range */}
            <Card className="border-gray-200">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2" style={{ color: PRIMARY }}>
                  <CalendarDays className="w-4 h-4" />
                  Période
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase mb-1.5 block">
                    De
                  </label>
                  <div className="flex gap-2">
                    <Select value={fromMonth} onValueChange={setFromMonth}>
                      <SelectTrigger className="flex-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {MONTHS.map((m) => (
                          <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Select value={fromYear} onValueChange={setFromYear}>
                      <SelectTrigger className="w-24">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {YEARS.map((y) => (
                          <SelectItem key={y} value={String(y)}>{y}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase mb-1.5 block">
                    À
                  </label>
                  <div className="flex gap-2">
                    <Select value={toMonth} onValueChange={setToMonth}>
                      <SelectTrigger className="flex-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {MONTHS.map((m) => (
                          <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Select value={toYear} onValueChange={setToYear}>
                      <SelectTrigger className="w-24">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {YEARS.map((y) => (
                          <SelectItem key={y} value={String(y)}>{y}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Format */}
            <Card className="border-gray-200">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2" style={{ color: PRIMARY }}>
                  <FileText className="w-4 h-4" />
                  Format d'export
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {['csv', 'excel'].map((f) => (
                  <button
                    key={f}
                    onClick={() => setFormat(f)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg border-2 transition-colors text-left ${
                      format === f
                        ? 'border-[#8B1A1A] bg-red-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div
                      className="w-8 h-8 rounded flex items-center justify-center text-white font-bold text-xs shrink-0"
                      style={{ backgroundColor: format === f ? PRIMARY : '#9CA3AF' }}
                    >
                      {f === 'csv' ? 'CSV' : 'XLS'}
                    </div>
                    <div>
                      <p className={`text-sm font-medium ${format === f ? 'text-[#8B1A1A]' : 'text-gray-700'}`}>
                        {f === 'csv' ? 'CSV (.csv)' : 'Excel (.xlsx)'}
                      </p>
                      <p className="text-xs text-gray-500">
                        {f === 'csv' ? 'Universel, compatible tout logiciel' : 'Onglets par section'}
                      </p>
                    </div>
                  </button>
                ))}
              </CardContent>
            </Card>

            {/* Sections */}
            <Card className="border-gray-200">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2" style={{ color: PRIMARY }}>
                  <BarChart3 className="w-4 h-4" />
                  Sections à inclure
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {SECTIONS.map((s) => {
                  const checked = sections.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      onClick={() => toggleSection(s.id)}
                      className="w-full flex items-start gap-3 text-left group"
                    >
                      <div className="mt-0.5 shrink-0">
                        {checked ? (
                          <CheckSquare className="w-5 h-5" style={{ color: PRIMARY }} />
                        ) : (
                          <Square className="w-5 h-5 text-gray-300 group-hover:text-gray-400" />
                        )}
                      </div>
                      <div>
                        <p className={`text-sm font-medium ${checked ? 'text-gray-900' : 'text-gray-500'}`}>
                          {s.label}
                        </p>
                        <p className="text-xs text-gray-400">{s.description}</p>
                        {fetched && (
                          <Badge className={`mt-1 text-xs ${s.color} border-none`}>
                            {s.id === 'paiements' ? paiements.length
                              : s.id === 'inscriptions' ? inscriptions.length
                              : commissions.length}{' '}
                            ligne(s)
                          </Badge>
                        )}
                      </div>
                    </button>
                  );
                })}
              </CardContent>
            </Card>

            {/* Actions */}
            <div className="space-y-2">
              <Button
                onClick={fetchData}
                disabled={loading || sections.length === 0}
                variant="outline"
                className="w-full"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Chargement…
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Charger les données
                  </>
                )}
              </Button>

              <Button
                onClick={handleExport}
                disabled={exporting || !fetched}
                className="w-full text-white"
                style={fetched ? { backgroundColor: PRIMARY } : {}}
              >
                {exporting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Export en cours…
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4 mr-2" />
                    Générer l'export
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* ── Right: stats + preview ────────────────────────────────────────── */}
          <div className="space-y-5 lg:col-span-2">
            {/* Statistics */}
            {fetched && (
              <div className="grid grid-cols-3 gap-3">
                <StatCard
                  label="Total paiements"
                  value={`${formatMontant(totalPaiements)} FCFA`}
                  sub={`${nbTransactions} transaction(s)`}
                  color="bg-green-50 border-green-200 text-green-900"
                />
                <StatCard
                  label="Commissions"
                  value={`${formatMontant(totalCommissions)} FCFA`}
                  sub={`${commissions.length} commission(s)`}
                  color="bg-amber-50 border-amber-200 text-amber-900"
                />
                <StatCard
                  label="Inscriptions"
                  value={inscriptions.length}
                  sub="dossiers sur la période"
                  color="bg-blue-50 border-blue-200 text-blue-900"
                />
              </div>
            )}

            {/* Preview table */}
            {fetched && previewHeaders.length > 0 && (
              <Card className="border-gray-200">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2 justify-between" style={{ color: PRIMARY }}>
                    <span>
                      Aperçu — {SECTIONS.find((s) => s.id === previewSection)?.label}
                      {' '}(20 premières lignes)
                    </span>
                    {previewRows.length === 0 && (
                      <Badge className="bg-gray-100 text-gray-500 border-none text-xs">Aucune donnée</Badge>
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  {previewRows.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead className="bg-gray-50 border-b border-gray-200">
                          <tr>
                            {previewHeaders.map((h) => (
                              <th
                                key={h}
                                className="px-3 py-2 text-left font-semibold text-gray-600 whitespace-nowrap"
                              >
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {previewRows.map((row, idx) => (
                            <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}>
                              {row.map((cell, cidx) => (
                                <td
                                  key={cidx}
                                  className="px-3 py-2 text-gray-700 max-w-[120px] truncate"
                                >
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="text-sm text-gray-400 text-center py-8">
                      Aucune donnée pour cette section sur la période sélectionnée.
                    </p>
                  )}
                </CardContent>
              </Card>
            )}

            {!fetched && !loading && (
              <div className="flex flex-col items-center justify-center py-16 text-gray-400 gap-3 border-2 border-dashed border-gray-200 rounded-xl">
                <FileSpreadsheet className="w-12 h-12 opacity-30" />
                <p className="text-sm">Configurez les filtres et cliquez sur "Charger les données"</p>
              </div>
            )}

            {loading && (
              <div className="flex items-center justify-center py-16 text-gray-400 gap-2">
                <Loader2 className="w-5 h-5 animate-spin" />
                Chargement des données…
              </div>
            )}

            {/* Export history */}
            {history.length > 0 && (
              <Card className="border-gray-200">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2" style={{ color: PRIMARY }}>
                    <History className="w-4 h-4" />
                    Historique des 5 derniers exports
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {history.map((h, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-gray-50 border border-gray-100 text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <Badge className="bg-gray-100 text-gray-700 border-none font-mono">
                          {h.type}
                        </Badge>
                        <span className="text-gray-700 font-medium">{h.period}</span>
                        <span className="text-gray-500">{h.sections}</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-gray-500">{h.rows} ligne(s)</span>
                        <span className="text-gray-400">{h.date}</span>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
