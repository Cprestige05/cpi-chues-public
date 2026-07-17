import React, { useState, useEffect, useCallback } from 'react';
import { Helmet } from 'react-helmet';
import {
  ShieldCheck,
  RefreshCw,
  Download,
  ChevronLeft,
  ChevronRight,
  Search,
  AlertCircle,
  Inbox,
} from 'lucide-react';
import { toast } from 'sonner';
import pb from '@/lib/pocketbaseClient.js';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

// ─── Constants ────────────────────────────────────────────────────────────────

const PAGE_SIZE = 50;

const RESOURCE_OPTIONS = [
  { value: 'all', label: 'Toutes les ressources' },
  { value: 'registrations', label: 'Inscriptions' },
  { value: 'orders', label: 'Commandes' },
  { value: 'users', label: 'Utilisateurs' },
  { value: 'documents', label: 'Documents' },
];

const ACTION_COLORS = {
  CREATE: 'bg-green-100 text-green-800 border-green-200',
  UPDATE: 'bg-blue-100 text-blue-800 border-blue-200',
  UPDATE_STATUS: 'bg-blue-100 text-blue-800 border-blue-200',
  DELETE: 'bg-red-100 text-red-800 border-red-200',
  LOGIN: 'bg-gray-100 text-gray-700 border-gray-200',
};

function getActionClass(action) {
  return ACTION_COLORS[action] || 'bg-yellow-100 text-yellow-800 border-yellow-200';
}

// ─── CSV helpers ──────────────────────────────────────────────────────────────

function escapeCsv(val) {
  const str = val == null ? '' : String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

// Helper: resolve a log field supporting both camelCase and snake_case
function logField(log, camel, snake) {
  return log[camel] ?? log[snake] ?? null;
}

function logDetails(log) {
  const d = log.details ?? log.data;
  if (!d) return null;
  if (typeof d === 'string') return d;
  try { return JSON.stringify(d).slice(0, 120); } catch { return null; }
}

function exportToCsv(rows) {
  const headers = ['Date/Heure', 'Acteur', 'Rôle', 'Action', 'Ressource', 'ID Ressource', 'Détails'];
  const lines = [
    headers.map(escapeCsv).join(','),
    ...rows.map((r) =>
      [
        new Date(r.created).toLocaleString('fr-FR'),
        logField(r, 'userEmail', 'user_email'),
        logField(r, 'userRole', 'user_name'),
        r.action,
        logField(r, 'resource', 'collection'),
        logField(r, 'resourceId', 'record_id'),
        logDetails(r),
      ]
        .map(escapeCsv)
        .join(',')
    ),
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `audit_logs_page_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function SuperAdminAuditLogPage() {
  const [logs, setLogs] = useState([]);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);

  const [loading, setLoading] = useState(false);
  const [collectionMissing, setCollectionMissing] = useState(false);

  // Filters
  const [search, setSearch] = useState('');
  const [resource, setResource] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // ── Build PocketBase filter string ────────────────────────────────────────

  const buildFilter = useCallback(() => {
    const parts = [];

    if (search.trim()) {
      const escaped = search.trim().replace(/'/g, "\\'");
      parts.push(`(action ~ '${escaped}' || data ~ '${escaped}' || user_email ~ '${escaped}')`);
    }

    if (resource && resource !== 'all') {
      parts.push(`collection = '${resource}'`);
    }

    if (dateFrom) {
      parts.push(`created >= '${dateFrom} 00:00:00'`);
    }

    if (dateTo) {
      parts.push(`created <= '${dateTo} 23:59:59'`);
    }

    return parts.join(' && ');
  }, [search, resource, dateFrom, dateTo]);

  // ── Fetch ──────────────────────────────────────────────────────────────────

  const fetchLogs = useCallback(
    async (page = 1) => {
      setLoading(true);
      setCollectionMissing(false);

      try {
        const filter = buildFilter();
        const result = await pb.collection('audit_logs').getList(page, PAGE_SIZE, {
          sort: '-created',
          filter,
          $autoCancel: false,
        });

        setLogs(result.items);
        setTotalItems(result.totalItems);
        setTotalPages(result.totalPages || 1);
        setCurrentPage(page);
      } catch (e) {
        // Only mark collection as missing for 404 (not created yet)
        // For other errors (403, network, etc.) show a toast instead
        if (e?.status === 404) {
          setCollectionMissing(true);
        } else {
          toast.error(`Erreur de chargement: ${e?.message || 'Erreur inconnue'}`);
        }
        setLogs([]);
        console.warn('[AuditLog] Error loading audit_logs:', e?.status, e?.message);
      } finally {
        setLoading(false);
      }
    },
    [buildFilter]
  );

  // Initial load + re-fetch when filters change (reset to page 1)
  useEffect(() => {
    fetchLogs(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resource, dateFrom, dateTo]);

  // Search triggers manually via Enter / button to avoid flooding
  const handleSearchSubmit = (e) => {
    e?.preventDefault();
    fetchLogs(1);
  };

  // ── Pagination ─────────────────────────────────────────────────────────────

  const goToPrev = () => {
    if (currentPage > 1) fetchLogs(currentPage - 1);
  };

  const goToNext = () => {
    if (currentPage < totalPages) fetchLogs(currentPage + 1);
  };

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <>
      <Helmet>
        <title>Journal d'audit | SuperAdmin</title>
      </Helmet>

      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div
              className="p-2 rounded-lg"
              style={{ backgroundColor: '#3A0E14' }}
            >
              <ShieldCheck className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold" style={{ color: '#3A0E14' }}>
                Journal d'audit
              </h1>
              <p className="text-sm text-gray-500">
                Historique complet des actions administratives
              </p>
            </div>
          </div>

          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => fetchLogs(currentPage)}
              disabled={loading}
              className="border-gray-300"
            >
              <RefreshCw className={`w-4 h-4 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
              Actualiser
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => logs.length > 0 && exportToCsv(logs)}
              disabled={logs.length === 0 || loading}
              className="border-gray-300"
            >
              <Download className="w-4 h-4 mr-1.5" />
              Exporter CSV
            </Button>
          </div>
        </div>

        {/* Collection missing warning */}
        {collectionMissing && (
          <Card className="border-amber-200 bg-amber-50">
            <CardContent className="flex items-start gap-3 pt-5">
              <AlertCircle className="w-5 h-5 text-amber-600 mt-0.5 shrink-0" />
              <div>
                <p className="font-semibold text-amber-800">
                  Collection introuvable
                </p>
                <p className="text-sm text-amber-700 mt-0.5">
                  La collection <code className="font-mono bg-amber-100 px-1 rounded">audit_logs</code> n'existe
                  pas encore. Les actions seront enregistrées dès qu'elle sera créée dans PocketBase.
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Filters */}
        <Card className="border-gray-200">
          <CardHeader className="pb-3">
            <CardTitle className="text-base" style={{ color: '#3A0E14' }}>
              Filtres
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleSearchSubmit}
              className="flex flex-wrap gap-3 items-end"
            >
              {/* Text search */}
              <div className="flex gap-1.5 flex-1 min-w-[220px]">
                <Input
                  placeholder="Rechercher action, détails…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="h-9"
                />
                <Button type="submit" size="sm" style={{ backgroundColor: '#8B1A1A' }} className="text-white h-9 px-3">
                  <Search className="w-4 h-4" />
                </Button>
              </div>

              {/* Resource filter */}
              <Select value={resource} onValueChange={setResource}>
                <SelectTrigger className="h-9 w-[200px]">
                  <SelectValue placeholder="Ressource" />
                </SelectTrigger>
                <SelectContent>
                  {RESOURCE_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Date from */}
              <div className="flex flex-col gap-1">
                <label className="text-xs text-gray-500">Du</label>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="h-9 border border-gray-200 rounded-md px-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#8B1A1A]/40"
                />
              </div>

              {/* Date to */}
              <div className="flex flex-col gap-1">
                <label className="text-xs text-gray-500">Au</label>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="h-9 border border-gray-200 rounded-md px-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#8B1A1A]/40"
                />
              </div>

              {/* Clear filters */}
              {(search || resource !== 'all' || dateFrom || dateTo) && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-9 text-gray-500 hover:text-gray-700"
                  onClick={() => {
                    setSearch('');
                    setResource('all');
                    setDateFrom('');
                    setDateTo('');
                  }}
                >
                  Effacer
                </Button>
              )}
            </form>
          </CardContent>
        </Card>

        {/* Table */}
        <Card className="border-gray-200">
          <CardContent className="p-0">
            {loading ? (
              <div className="flex items-center justify-center py-16 text-gray-400">
                <RefreshCw className="w-6 h-6 animate-spin mr-2" />
                Chargement…
              </div>
            ) : logs.length === 0 && !collectionMissing ? (
              <div className="flex flex-col items-center justify-center py-16 text-gray-400 gap-3">
                <Inbox className="w-10 h-10 opacity-40" />
                <p className="text-sm font-medium">Aucune action enregistrée</p>
                <p className="text-xs text-gray-400">
                  Les actions des administrateurs apparaîtront ici.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-100" style={{ backgroundColor: '#3A0E14' }}>
                      {[
                        'Date/Heure',
                        'Acteur',
                        'Rôle',
                        'Action',
                        'Ressource',
                        'ID Ressource',
                        'Détails',
                      ].map((col) => (
                        <th
                          key={col}
                          className="text-left px-4 py-3 text-xs font-semibold text-white/80 uppercase tracking-wide whitespace-nowrap"
                        >
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {logs.map((log, idx) => (
                      <tr
                        key={log.id}
                        className={`border-b border-gray-50 hover:bg-gray-50 transition-colors ${
                          idx % 2 === 0 ? 'bg-white' : 'bg-gray-50/40'
                        }`}
                      >
                        <td className="px-4 py-3 whitespace-nowrap text-gray-600">
                          {new Date(log.created).toLocaleString('fr-FR', {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>
                        <td className="px-4 py-3 text-gray-800 max-w-[180px] truncate">
                          {logField(log, 'userEmail', 'user_email') || <span className="text-gray-400 italic">–</span>}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          {logField(log, 'userRole', 'user_name') ? (
                            <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full border border-gray-200">
                              {logField(log, 'userRole', 'user_name')}
                            </span>
                          ) : (
                            <span className="text-gray-400 italic text-xs">–</span>
                          )}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span
                            className={`text-xs px-2 py-0.5 rounded-full border font-semibold ${getActionClass(
                              log.action
                            )}`}
                          >
                            {log.action}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-gray-700">
                          {logField(log, 'resource', 'collection') || <span className="text-gray-400 italic">–</span>}
                        </td>
                        <td className="px-4 py-3">
                          {logField(log, 'resourceId', 'record_id') ? (
                            <code className="text-xs bg-gray-100 px-1.5 py-0.5 rounded text-gray-600 font-mono">
                              {logField(log, 'resourceId', 'record_id').slice(0, 12)}…
                            </code>
                          ) : (
                            <span className="text-gray-400 italic text-xs">–</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-gray-600 max-w-[260px]">
                          <span className="block truncate" title={logDetails(log)}>
                            {logDetails(log) || <span className="text-gray-400 italic">–</span>}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>

          {/* Pagination footer */}
          {!collectionMissing && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 bg-gray-50/50">
              <p className="text-xs text-gray-500">
                {totalItems > 0
                  ? `${(currentPage - 1) * PAGE_SIZE + 1}–${Math.min(
                      currentPage * PAGE_SIZE,
                      totalItems
                    )} sur ${totalItems} entrées`
                  : '0 entrée'}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={goToPrev}
                  disabled={currentPage <= 1 || loading}
                  className="h-8 px-2"
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <span className="text-xs text-gray-600 font-medium">
                  Page {currentPage} / {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={goToNext}
                  disabled={currentPage >= totalPages || loading}
                  className="h-8 px-2"
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
