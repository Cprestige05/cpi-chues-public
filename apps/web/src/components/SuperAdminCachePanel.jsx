
import React, { useState, useEffect, useCallback } from 'react';
import {
  HardDrive, RefreshCw, Trash2, ShieldAlert, CheckCircle2,
  Database, Clock, Loader2, ChevronDown, ChevronUp, AlertTriangle
} from 'lucide-react';
import { toast } from 'sonner';
import pb from '@/lib/pocketbaseClient.js';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Compute localStorage stats */
const getStorageStats = () => {
  try {
    let totalBytes = 0;
    const items = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      const val = localStorage.getItem(key) || '';
      const size = (key.length + val.length) * 2; // UTF-16
      totalBytes += size;
      items.push({ key, size });
    }
    items.sort((a, b) => b.size - a.size);
    return { count: items.length, totalBytes, items };
  } catch {
    return { count: 0, totalBytes: 0, items: [] };
  }
};

/** Format bytes to human-readable */
const fmtBytes = (bytes) => {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`;
  return `${(bytes / 1024 / 1024).toFixed(2)} Mo`;
};

/** Get browser storage quota */
const getStorageQuota = async () => {
  try {
    if (navigator.storage && navigator.storage.estimate) {
      const { usage, quota } = await navigator.storage.estimate();
      return { usage, quota };
    }
  } catch {}
  return null;
};

// PocketBase auth keys to preserve on cache clear
const PB_AUTH_KEYS = ['pocketbase_auth'];

// ─── Component ────────────────────────────────────────────────────────────────

const SuperAdminCachePanel = ({ onRefreshDashboard }) => {
  const [stats, setStats] = useState({ count: 0, totalBytes: 0, items: [] });
  const [quota, setQuota] = useState(null);
  const [lastCleared, setLastCleared] = useState(null);
  const [isClearingLocal, setIsClearingLocal] = useState(false);
  const [isClearingAll, setIsClearingAll] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isPbCaching, setIsPbCaching] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [showItems, setShowItems] = useState(false);

  const refreshStats = useCallback(async () => {
    setStats(getStorageStats());
    const q = await getStorageQuota();
    setQuota(q);
  }, []);

  useEffect(() => {
    refreshStats();
    const ts = localStorage.getItem('cpi_cache_last_cleared');
    if (ts) setLastCleared(new Date(parseInt(ts)));
  }, [refreshStats]);

  // ── Actions ────────────────────────────────────────────────────────────────

  /** Refresh dashboard data + PocketBase in-flight cache */
  const handleRefreshData = async () => {
    setIsRefreshing(true);
    try {
      // Cancel all pending PocketBase requests (resets internal autocancel map)
      pb.cancelAllRequests();
      if (onRefreshDashboard) await onRefreshDashboard();
      await refreshStats();
      toast.success('Données actualisées avec succès');
    } catch (err) {
      toast.error('Erreur lors de l\'actualisation');
    } finally {
      setIsRefreshing(false);
    }
  };

  /** Clear localStorage except PocketBase auth token */
  const handleClearLocal = async () => {
    if (!window.confirm('Vider le cache local ? (La session reste active)')) return;
    setIsClearingLocal(true);
    try {
      const preserved = {};
      PB_AUTH_KEYS.forEach(k => {
        const v = localStorage.getItem(k);
        if (v !== null) preserved[k] = v;
      });

      localStorage.clear();

      // Restore preserved keys
      Object.entries(preserved).forEach(([k, v]) => localStorage.setItem(k, v));

      const now = Date.now();
      localStorage.setItem('cpi_cache_last_cleared', String(now));
      setLastCleared(new Date(now));

      await refreshStats();
      toast.success('Cache local vidé (session conservée)');
    } catch (err) {
      toast.error('Erreur lors du nettoyage du cache');
    } finally {
      setIsClearingLocal(false);
    }
  };

  /** Clear everything and force page reload */
  const handleClearAll = async () => {
    if (!window.confirm(
      'Réinitialisation complète : cache local, session PocketBase et caches navigateur.\n\nVous serez déconnecté. Continuer ?'
    )) return;

    setIsClearingAll(true);
    try {
      // Clear PocketBase auth (logs out)
      pb.authStore.clear();
      localStorage.clear();
      sessionStorage.clear();

      // Try to clear browser caches (service workers)
      if ('caches' in window) {
        const keys = await window.caches.keys();
        await Promise.all(keys.map(k => window.caches.delete(k)));
      }

      toast.success('Réinitialisation terminée. Rechargement…');
      setTimeout(() => window.location.reload(), 1200);
    } catch (err) {
      toast.error('Erreur lors de la réinitialisation');
      setIsClearingAll(false);
    }
  };

  /** Reset PocketBase SDK in-memory request queue */
  const handleClearPbRequests = async () => {
    setIsPbCaching(true);
    try {
      pb.cancelAllRequests();
      toast.success('File de requêtes PocketBase réinitialisée');
    } finally {
      setTimeout(() => setIsPbCaching(false), 800);
    }
  };

  // ── Derived state ──────────────────────────────────────────────────────────
  const usagePercent = quota
    ? Math.min(100, Math.round((quota.usage / quota.quota) * 100))
    : null;

  const isHighUsage = usagePercent !== null && usagePercent > 70;

  return (
    <Card className="border-[#C8A96E]/30 shadow-sm">
      {/* Header */}
      <CardHeader className="pb-3 cursor-pointer" onClick={() => setExpanded(v => !v)}>
        <div className="flex items-center justify-between">
          <CardTitle className="text-base font-bold text-foreground flex items-center gap-2">
            <div className="p-2 bg-[#C8A96E]/10 rounded-lg">
              <HardDrive size={16} className="text-[#C8A96E]" />
            </div>
            Gestion du cache
            {isHighUsage && (
              <span className="ml-2 text-xs bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full flex items-center gap-1">
                <AlertTriangle size={11} /> Stockage élevé
              </span>
            )}
          </CardTitle>
          <button className="text-muted-foreground hover:text-foreground transition-colors p-1">
            {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
        </div>
        {!expanded && (
          <p className="text-xs text-muted-foreground mt-1 ml-10">
            {stats.count} clé{stats.count !== 1 ? 's' : ''} · {fmtBytes(stats.totalBytes)} utilisé{stats.count !== 1 ? 's' : ''}
            {lastCleared && (
              <span className="ml-2 opacity-70">
                · Dernier nettoyage : {lastCleared.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })} à {lastCleared.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
              </span>
            )}
          </p>
        )}
      </CardHeader>

      {expanded && (
        <CardContent className="space-y-5 pt-0">

          {/* ── Stats grid ── */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {/* localStorage items */}
            <div className="bg-muted/30 rounded-xl p-3 border border-border">
              <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
                <Database size={11} /> Clés localStorage
              </p>
              <p className="text-2xl font-bold text-foreground">{stats.count}</p>
            </div>

            {/* localStorage size */}
            <div className="bg-muted/30 rounded-xl p-3 border border-border">
              <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
                <HardDrive size={11} /> Taille locale
              </p>
              <p className="text-2xl font-bold text-foreground">{fmtBytes(stats.totalBytes)}</p>
            </div>

            {/* Browser quota */}
            <div className={`rounded-xl p-3 border ${isHighUsage ? 'bg-orange-50 border-orange-200' : 'bg-muted/30 border-border'}`}>
              <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
                <HardDrive size={11} /> Quota navigateur
              </p>
              {quota ? (
                <p className={`text-2xl font-bold ${isHighUsage ? 'text-orange-700' : 'text-foreground'}`}>
                  {usagePercent}%
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">N/A</p>
              )}
            </div>

            {/* Last cleared */}
            <div className="bg-muted/30 rounded-xl p-3 border border-border">
              <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
                <Clock size={11} /> Dernier nettoyage
              </p>
              {lastCleared ? (
                <p className="text-xs font-medium text-foreground leading-snug">
                  {lastCleared.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })}<br />
                  <span className="text-muted-foreground">{lastCleared.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</span>
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">Jamais</p>
              )}
            </div>
          </div>

          {/* ── Browser quota bar ── */}
          {quota && (
            <div>
              <div className="flex justify-between text-xs text-muted-foreground mb-1">
                <span>Utilisation stockage navigateur</span>
                <span>{fmtBytes(quota.usage)} / {fmtBytes(quota.quota)}</span>
              </div>
              <div className="w-full bg-muted rounded-full h-2">
                <div
                  className={`h-2 rounded-full transition-all ${isHighUsage ? 'bg-orange-500' : 'bg-[#C8A96E]'}`}
                  style={{ width: `${usagePercent}%` }}
                />
              </div>
            </div>
          )}

          {/* ── localStorage detail ── */}
          {stats.items.length > 0 && (
            <div>
              <button
                onClick={() => setShowItems(v => !v)}
                className="text-xs text-[#C8A96E] hover:underline flex items-center gap-1"
              >
                {showItems ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                {showItems ? 'Masquer' : 'Voir'} le détail des clés ({stats.items.length})
              </button>
              {showItems && (
                <div className="mt-2 max-h-40 overflow-y-auto rounded-lg border border-border bg-muted/20 divide-y divide-border">
                  {stats.items.map(({ key, size }) => (
                    <div key={key} className="flex justify-between items-center px-3 py-1.5 text-xs">
                      <span className="font-mono text-foreground truncate max-w-[200px]" title={key}>{key}</span>
                      <span className="text-muted-foreground ml-2 shrink-0">{fmtBytes(size)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ── Action buttons ── */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">

            {/* Refresh data */}
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefreshData}
              disabled={isRefreshing}
              className="gap-2 h-9 border-blue-200 text-blue-700 hover:bg-blue-50"
            >
              {isRefreshing
                ? <Loader2 size={14} className="animate-spin" />
                : <RefreshCw size={14} />
              }
              Actualiser les données
            </Button>

            {/* Clear PB requests */}
            <Button
              variant="outline"
              size="sm"
              onClick={handleClearPbRequests}
              disabled={isPbCaching}
              className="gap-2 h-9 border-[#C8A96E]/50 text-[#8B1A1A] hover:bg-[#C8A96E]/10"
            >
              {isPbCaching
                ? <><Loader2 size={14} className="animate-spin" /> Annulation...</>
                : <><Database size={14} /> Annuler requêtes PB</>
              }
            </Button>

            {/* Clear local cache */}
            <Button
              variant="outline"
              size="sm"
              onClick={handleClearLocal}
              disabled={isClearingLocal}
              className="gap-2 h-9 border-orange-200 text-orange-700 hover:bg-orange-50"
            >
              {isClearingLocal
                ? <Loader2 size={14} className="animate-spin" />
                : <Trash2 size={14} />
              }
              Vider cache local
            </Button>
          </div>

          {/* ── Danger zone ── */}
          <div className="border border-destructive/20 rounded-xl p-4 bg-destructive/5">
            <div className="flex items-start gap-3">
              <ShieldAlert size={18} className="text-destructive shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-semibold text-destructive">Zone de réinitialisation</p>
                <p className="text-xs text-muted-foreground mt-0.5 mb-3">
                  Vide <strong>tout</strong> : localStorage, sessionStorage, caches Service Worker et session PocketBase.
                  Vous serez déconnecté et la page rechargée.
                </p>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={handleClearAll}
                  disabled={isClearingAll}
                  className="gap-2 h-8 text-xs"
                >
                  {isClearingAll
                    ? <><Loader2 size={12} className="animate-spin" /> Réinitialisation...</>
                    : <><ShieldAlert size={12} /> Réinitialisation complète</>
                  }
                </Button>
              </div>
            </div>
          </div>

          {/* ── Refresh stats ── */}
          <div className="flex justify-end">
            <button
              onClick={refreshStats}
              className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors"
            >
              <RefreshCw size={11} /> Rafraîchir les stats
            </button>
          </div>

        </CardContent>
      )}
    </Card>
  );
};

export default SuperAdminCachePanel;
