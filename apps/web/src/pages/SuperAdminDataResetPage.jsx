
import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import {
  Trash2, AlertTriangle, Download, RefreshCw, Loader2, ShieldCheck,
  CheckCircle2, ChevronDown, ChevronUp, Users, Home, FileText,
  CreditCard, MessageSquare, Bell, Database, BarChart3, Package,
  Lock, Unlock, Eye, EyeOff
} from 'lucide-react';
import { toast } from 'sonner';
import pb from '@/lib/pocketbaseClient.js';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

/* ── Collections to reset ──────────────────────────────────────────────────── */
const RESET_MODULES = [
  {
    id: 'users_clients',
    label: 'Clients & Utilisateurs',
    icon: Users,
    color: '#8B1A1A',
    collection: 'users',
    filter: 'role = "client"',
    description: 'Supprime tous les comptes clients (rôle = client). Les comptes admin et superadmin sont protégés.',
    danger: 'high',
  },
  {
    id: 'dossiers',
    label: 'Dossiers & Inscriptions',
    icon: FileText,
    color: '#1A3A5C',
    collection: 'registrations',
    filter: '',
    description: 'Supprime tous les dossiers d\'inscription soumis par les clients.',
    danger: 'high',
  },
  {
    id: 'reservations',
    label: 'Réservations',
    icon: Home,
    color: '#0d9488',
    collection: 'orders',
    filter: '',
    description: 'Supprime toutes les réservations de biens (villas et parcelles).',
    danger: 'high',
  },
  {
    id: 'paiements',
    label: 'Paiements & Écheances',
    icon: CreditCard,
    color: '#7C3AED',
    collection: 'payments',
    filter: '',
    description: 'Supprime tous les enregistrements de paiements et échéanciers.',
    danger: 'high',
  },
  {
    id: 'leads',
    label: 'Leads CRM',
    icon: BarChart3,
    color: '#92400e',
    collection: 'leads',
    filter: '',
    description: 'Supprime tous les leads et prospects du CRM.',
    danger: 'medium',
  },
  {
    id: 'temoignages',
    label: 'Témoignages',
    icon: MessageSquare,
    color: '#166534',
    collection: 'testimonials',
    filter: '',
    description: 'Supprime tous les témoignages clients.',
    danger: 'low',
  },
  {
    id: 'notifications',
    label: 'Notifications',
    icon: Bell,
    color: '#6366f1',
    collection: 'notifications',
    filter: '',
    description: 'Supprime toutes les notifications système.',
    danger: 'low',
  },
  {
    id: 'contenu',
    label: 'Contenu des pages',
    icon: Package,
    color: '#C8A96E',
    collection: 'pages_content',
    filter: '',
    description: 'Réinitialise tout le contenu de l\'éditeur de pages. Il sera rechargé automatiquement depuis les valeurs par défaut.',
    danger: 'medium',
  },
  {
    id: 'faq',
    label: 'FAQ personnalisées',
    icon: MessageSquare,
    color: '#0891b2',
    collection: 'faq_items',
    filter: '',
    description: 'Supprime toutes les entrées FAQ ajoutées manuellement.',
    danger: 'low',
  },
  {
    id: 'documents',
    label: 'Documents uploadés',
    icon: FileText,
    color: '#dc2626',
    collection: 'documents',
    filter: '',
    description: 'Supprime tous les documents téléversés (contrats, pièces, etc.).',
    danger: 'high',
  },
  {
    id: 'password_resets',
    label: 'Tokens de réinitialisation',
    icon: Lock,
    color: '#374151',
    collection: 'password_resets',
    filter: '',
    description: 'Supprime tous les tokens de réinitialisation de mot de passe.',
    danger: 'low',
  },
];

const DANGER_COLORS = {
  high:   { bg: 'bg-red-50',    border: 'border-red-200',   text: 'text-red-700',   badge: 'bg-red-100 text-red-700',   label: 'Critique' },
  medium: { bg: 'bg-amber-50',  border: 'border-amber-200', text: 'text-amber-700', badge: 'bg-amber-100 text-amber-700', label: 'Modéré' },
  low:    { bg: 'bg-blue-50',   border: 'border-blue-200',  text: 'text-blue-700',  badge: 'bg-blue-100 text-blue-700',  label: 'Faible' },
};

/* ── Component ─────────────────────────────────────────────────────────────── */
const SuperAdminDataResetPage = () => {
  const [counts, setCounts]               = useState({});
  const [loadingCounts, setLoadingCounts] = useState(true);
  const [selected, setSelected]           = useState(new Set());
  const [confirmOpen, setConfirmOpen]     = useState(false);
  const [confirmPhrase, setConfirmPhrase] = useState('');
  const [isResetting, setIsResetting]     = useState(false);
  const [resetProgress, setResetProgress] = useState({ done: 0, total: 0, current: '' });
  const [isExporting, setIsExporting]     = useState(false);
  const [expandedModule, setExpandedModule] = useState(null);
  const [unlocked, setUnlocked]           = useState(false);

  const CONFIRM_PHRASE = 'SUPPRIMER';

  /* ── Load counts ── */
  useEffect(() => {
    const loadCounts = async () => {
      setLoadingCounts(true);
      const result = {};
      for (const mod of RESET_MODULES) {
        try {
          const filter = mod.filter || undefined;
          const list = await pb.collection(mod.collection).getList(1, 1,
            { filter: filter || undefined, $autoCancel: false }
          );
          result[mod.id] = list.totalItems;
        } catch (e) {
          result[mod.id] = '?';
        }
      }
      setCounts(result);
      setLoadingCounts(false);
    };
    loadCounts();
  }, []);

  const toggleSelect = (id) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const selectAll   = () => setSelected(new Set(RESET_MODULES.map(m => m.id)));
  const deselectAll = () => setSelected(new Set());

  /* ── Export before delete ── */
  const handleExport = async () => {
    setIsExporting(true);
    try {
      const exportData = {};
      for (const id of selected) {
        const mod = RESET_MODULES.find(m => m.id === id);
        if (!mod) continue;
        try {
          const records = await pb.collection(mod.collection).getFullList({
            filter: mod.filter || undefined,
            $autoCancel: false,
          });
          exportData[mod.collection] = records;
        } catch (e) {
          exportData[mod.collection] = [];
        }
      }
      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement('a');
      a.href     = url;
      a.download = `cpi_backup_${new Date().toISOString().slice(0,10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Sauvegarde exportée avec succès.');
    } catch (err) {
      toast.error('Erreur lors de l\'export : ' + err.message);
    } finally {
      setIsExporting(false);
    }
  };

  /* ── Reset ── */
  const handleReset = async () => {
    if (confirmPhrase !== CONFIRM_PHRASE) {
      toast.error(`Tapez exactement "${CONFIRM_PHRASE}" pour confirmer.`);
      return;
    }
    setIsResetting(true);
    setConfirmOpen(false);
    const modules = RESET_MODULES.filter(m => selected.has(m.id));
    setResetProgress({ done: 0, total: modules.length, current: '' });
    let totalDeleted = 0;

    for (let i = 0; i < modules.length; i++) {
      const mod = modules[i];
      setResetProgress({ done: i, total: modules.length, current: mod.label });
      try {
        const records = await pb.collection(mod.collection).getFullList({
          filter: mod.filter || undefined,
          $autoCancel: false,
        });
        for (const rec of records) {
          await pb.collection(mod.collection).delete(rec.id, { $autoCancel: false }).catch(() => {});
          totalDeleted++;
        }
      } catch (e) {
        console.warn(`Reset error for ${mod.collection}:`, e.message);
      }
    }

    setResetProgress({ done: modules.length, total: modules.length, current: 'Terminé' });
    toast.success(`Réinitialisation terminée — ${totalDeleted} enregistrement(s) supprimé(s).`);

    // Reload counts
    const result = {};
    for (const mod of RESET_MODULES) {
      try {
        const list = await pb.collection(mod.collection).getList(1, 1,
          { filter: mod.filter || undefined, $autoCancel: false }
        );
        result[mod.id] = list.totalItems;
      } catch (e) {
        result[mod.id] = 0;
      }
    }
    setCounts(result);
    setSelected(new Set());
    setIsResetting(false);
    setConfirmPhrase('');
    setResetProgress({ done: 0, total: 0, current: '' });
  };

  const selectedCount  = selected.size;
  const selectedModules = RESET_MODULES.filter(m => selected.has(m.id));
  const totalToDelete  = selectedModules.reduce((s, m) => s + (Number(counts[m.id]) || 0), 0);

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto space-y-8">
      <Helmet>
        <title>Réinitialisation des données | SuperAdmin CPI</title>
      </Helmet>

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[#280500] flex items-center gap-3">
            <Trash2 className="text-red-500" />
            Réinitialisation des données
          </h1>
          <p className="text-muted-foreground mt-1 max-w-2xl">
            Outil de nettoyage avant lancement officiel — supprimez les données de test module par module.
            <strong className="text-red-600"> Cette action est irréversible.</strong>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Déverrouiller</span>
          <Switch checked={unlocked} onCheckedChange={setUnlocked} />
          {unlocked
            ? <Unlock className="w-4 h-4 text-red-500" />
            : <Lock className="w-4 h-4 text-gray-400" />
          }
        </div>
      </div>

      {/* Warning banner */}
      <div className="flex items-start gap-3 p-4 rounded-xl bg-red-50 border border-red-200">
        <AlertTriangle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
        <div>
          <p className="font-bold text-red-700 text-sm">Attention — Zone de danger</p>
          <p className="text-red-600 text-sm mt-1">
            Cette page est réservée au Super Admin. Toutes les suppressions sont définitives.
            Utilisez <strong>Export sauvegarde</strong> avant toute réinitialisation.
            Les comptes Super Admin et Admin ne sont jamais supprimés.
          </p>
        </div>
      </div>

      {!unlocked && (
        <div className="flex flex-col items-center justify-center py-16 gap-4 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200">
          <Lock className="w-12 h-12 text-gray-300" />
          <p className="text-gray-400 font-medium">Activez le commutateur "Déverrouiller" pour accéder aux outils de réinitialisation.</p>
        </div>
      )}

      {unlocked && (
        <>
          {/* Actions bar */}
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="outline" onClick={selectAll} className="text-sm">Tout sélectionner</Button>
            <Button variant="outline" onClick={deselectAll} className="text-sm">Tout désélectionner</Button>
            <div className="flex-1" />
            {selectedCount > 0 && (
              <>
                <Button
                  variant="outline"
                  onClick={handleExport}
                  disabled={isExporting}
                  className="border-blue-300 text-blue-700 hover:bg-blue-50"
                >
                  {isExporting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
                  Exporter la sauvegarde ({selectedCount} module{selectedCount > 1 ? 's' : ''})
                </Button>
                <Button
                  onClick={() => { setConfirmPhrase(''); setConfirmOpen(true); }}
                  disabled={isResetting}
                  className="bg-red-600 hover:bg-red-700 text-white"
                >
                  {isResetting
                    ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />{resetProgress.current}…</>
                    : <><Trash2 className="mr-2 h-4 w-4" />Supprimer la sélection ({totalToDelete} enreg.)</>
                  }
                </Button>
              </>
            )}
          </div>

          {/* Progress bar */}
          {isResetting && resetProgress.total > 0 && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3">
              <div className="flex items-center justify-between text-sm mb-2">
                <span className="font-medium text-red-700">Suppression en cours…</span>
                <span className="text-red-500">{resetProgress.current}</span>
              </div>
              <div className="h-2 bg-red-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-red-500 rounded-full transition-all"
                  style={{ width: `${(resetProgress.done / resetProgress.total) * 100}%` }}
                />
              </div>
            </div>
          )}

          {/* Modules grid */}
          <div className="grid gap-3">
            {RESET_MODULES.map((mod) => {
              const Icon  = mod.icon;
              const dc    = DANGER_COLORS[mod.danger];
              const count = loadingCounts ? '…' : (counts[mod.id] ?? 0);
              const isSelected = selected.has(mod.id);
              const isOpen     = expandedModule === mod.id;

              return (
                <Card
                  key={mod.id}
                  className={`transition-all border-2 ${isSelected ? 'border-red-400 shadow-md' : 'border-transparent'} ${dc.bg}`}
                  onClick={() => toggleSelect(mod.id)}
                  style={{ cursor: 'pointer' }}
                >
                  <CardContent className="p-4">
                    <div className="flex items-center gap-4">
                      {/* Checkbox */}
                      <div className={`w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 transition-all ${isSelected ? 'bg-red-500 border-red-500' : 'border-gray-300 bg-white'}`}>
                        {isSelected && <CheckCircle2 className="w-4 h-4 text-white" />}
                      </div>

                      {/* Icon */}
                      <div className="p-2 rounded-lg shrink-0" style={{ background: `${mod.color}15` }}>
                        <Icon className="w-5 h-5" style={{ color: mod.color }} />
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-gray-900">{mod.label}</span>
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${dc.badge}`}>{dc.label}</span>
                          <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded font-mono">
                            {loadingCounts ? '…' : `${count} enreg.`}
                          </span>
                        </div>
                        {isOpen && (
                          <p className={`text-sm mt-1 ${dc.text}`}>{mod.description}</p>
                        )}
                      </div>

                      {/* Expand */}
                      <button
                        onClick={(e) => { e.stopPropagation(); setExpandedModule(isOpen ? null : mod.id); }}
                        className="text-gray-400 hover:text-gray-600 shrink-0 p-1"
                      >
                        {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Summary card */}
          {selectedCount > 0 && (
            <Card className="border-red-200 bg-red-50">
              <CardContent className="p-5">
                <h3 className="font-bold text-red-700 mb-3 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4" />
                  Récapitulatif de la suppression
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-4">
                  {selectedModules.map(mod => (
                    <div key={mod.id} className="text-sm bg-white rounded border border-red-100 px-3 py-2">
                      <span className="font-medium text-gray-700">{mod.label}</span>
                      <span className="block text-red-600 font-bold">{counts[mod.id] ?? 0} enreg.</span>
                    </div>
                  ))}
                </div>
                <p className="text-sm text-red-700 font-medium">
                  Total : <strong>{totalToDelete} enregistrement(s)</strong> seront supprimés définitivement.
                </p>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {/* Confirm dialog */}
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-red-700 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5" />
              Confirmer la suppression définitive
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3">
                <p>
                  Vous allez supprimer <strong>{totalToDelete} enregistrement(s)</strong> dans{' '}
                  <strong>{selectedCount} module(s)</strong>. Cette action est <strong className="text-red-600">irréversible</strong>.
                </p>
                <p className="text-sm text-muted-foreground">
                  Tapez <strong className="font-mono text-red-600 select-none">{CONFIRM_PHRASE}</strong> pour confirmer :
                </p>
                <input
                  type="text"
                  value={confirmPhrase}
                  onChange={e => setConfirmPhrase(e.target.value.toUpperCase())}
                  placeholder={CONFIRM_PHRASE}
                  className="w-full px-3 py-2 border-2 border-red-200 rounded-lg font-mono text-center text-lg tracking-widest focus:outline-none focus:border-red-500"
                  autoFocus
                />
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setConfirmPhrase('')}>Annuler</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleReset}
              disabled={confirmPhrase !== CONFIRM_PHRASE}
              className="bg-red-600 hover:bg-red-700 text-white disabled:opacity-50"
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Supprimer définitivement
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default SuperAdminDataResetPage;
