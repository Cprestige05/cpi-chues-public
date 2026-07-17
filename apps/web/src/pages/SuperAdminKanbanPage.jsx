/**
 * SuperAdminKanbanPage — Vue Kanban opérationnelle du workflow dossier CPI/CHUES
 *
 * Chaque colonne correspond à une étape officielle du pipeline.
 * Le drag & drop appelle le MÊME endpoint backend que les boutons de validation
 * dans la page détail dossier (/superadmin/inscriptions/:id).
 *
 * Pipeline officiel (11 colonnes) :
 *  1. Nouveau dossier   2. Dossier étudié   3. Dossier accordé
 *  4. Accord CBAO       5. Virement reçu    6. Contrat signé
 *  7. Convention signée 8. Commande créée   9. Bien affecté
 * 10. Construction      11. Dossier rejeté
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Helmet } from 'react-helmet';
import { useNavigate } from 'react-router-dom';
import {
  RefreshCw, Search, Loader2, GripVertical, Inbox, Phone, Mail,
  Home, User, Calendar, AlertTriangle, CheckCircle2, FileText,
  MessageSquare, ChevronDown, ChevronRight, X, ShieldCheck,
  AlertCircle, Clock, Eye,
} from 'lucide-react';
import { toast } from 'sonner';
import { format, parseISO, formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';

import pb from '@/lib/pocketbaseClient.js';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';

// ── Couleurs brand ─────────────────────────────────────────────────────────────
const PRIMARY = '#8B1A1A';
const GOLD    = '#C8A96E';

// ── Pipeline officiel CPI — 11 étapes ─────────────────────────────────────────
// Chaque colonne est une étape. `statuses` = tous les statuts DB qui appartiennent
// à cette étape. `primaryStatus` = statut DB cible lors d'un drop.
const COLUMNS = [
  {
    id: 'nouveau',
    label: 'Nouveau dossier',
    statuses: ['Prospect', 'Nouveau', 'Réservation initiée', 'Documents manquants', 'Dossier complet', 'En traitement'],
    primaryStatus: 'Prospect',
    borderColor: '#6b7280', bgHeader: '#f9fafb', textColor: '#374151',
    badgeCls: 'bg-gray-100 text-gray-700 border-gray-300',
    icon: '📁',
    description: 'Dossiers en cours de constitution',
    requiresConfirm: false,
  },
  {
    id: 'etudie',
    label: 'Dossier étudié',
    statuses: ['Dossier vérifié par CPI', 'Dossier déposé à la CBAO', 'En analyse bancaire', 'Pré-approuvé'],
    primaryStatus: 'Dossier vérifié par CPI',
    borderColor: '#3b82f6', bgHeader: '#eff6ff', textColor: '#1d4ed8',
    badgeCls: 'bg-blue-100 text-blue-700 border-blue-300',
    icon: '🔍',
    description: 'Étudié et validé par CPI',
    requiresConfirm: true,
    confirmMessage: 'Confirmer que le dossier a été étudié et tous les documents vérifiés ?',
    blockedMessage: 'Documents manquants ou non validés. Vérifier les pièces du dossier.',
  },
  {
    id: 'accorde',
    label: 'Dossier accordé',
    statuses: ['Financement validé'],
    primaryStatus: 'Financement validé',
    borderColor: '#10b981', bgHeader: '#ecfdf5', textColor: '#065f46',
    badgeCls: 'bg-emerald-100 text-emerald-700 border-emerald-300',
    icon: '✅',
    description: 'Financement accordé par CPI',
    requiresConfirm: true,
    confirmMessage: 'Confirmer que le financement est accordé par CPI/CBAO ?',
    blockedMessage: 'Le dossier doit être déposé à la CBAO et en analyse avant accord.',
  },
  {
    id: 'accord_cbao',
    label: 'Accord CBAO',
    statuses: ['Accord CBAO', 'Premier décaissement reçu'],
    primaryStatus: 'Accord CBAO',
    borderColor: '#0891b2', bgHeader: '#ecfeff', textColor: '#164e63',
    badgeCls: 'bg-cyan-100 text-cyan-700 border-cyan-300',
    icon: '🏦',
    description: 'Accord officiel de la CBAO',
    requiresConfirm: true,
    confirmMessage: 'Confirmer la réception de l\'accord formel de la CBAO ?',
    blockedMessage: 'Le dossier doit être accordé par CPI avant l\'accord CBAO.',
  },
  {
    id: 'virement',
    label: 'Virement reçu',
    statuses: ['Virement reçu — en vérification', 'Deuxième décaissement reçu', 'Troisième décaissement reçu', 'Paiement complet reçu'],
    primaryStatus: 'Virement reçu — en vérification',
    borderColor: '#7c3aed', bgHeader: '#f5f3ff', textColor: '#5b21b6',
    badgeCls: 'bg-violet-100 text-violet-700 border-violet-300',
    icon: '💸',
    description: 'Virement CBAO reçu et en vérification',
    requiresConfirm: true,
    confirmMessage: 'Confirmer la réception du virement CBAO ?',
    blockedMessage: 'L\'accord CBAO doit être confirmé avant le virement.',
  },
  {
    id: 'contrat',
    label: 'Contrat signé',
    statuses: ['Contrat signé — documents déposés'],
    primaryStatus: 'Contrat signé — documents déposés',
    borderColor: '#d946ef', bgHeader: '#fdf4ff', textColor: '#86198f',
    badgeCls: 'bg-fuchsia-100 text-fuchsia-700 border-fuchsia-300',
    icon: '📝',
    description: 'Contrat signé, documents déposés',
    requiresConfirm: true,
    confirmMessage: 'Confirmer la signature du contrat et le dépôt des documents ?',
    blockedMessage: 'Le virement doit être reçu avant la signature du contrat.',
  },
  {
    id: 'convention',
    label: 'Convention signée',
    statuses: ['Signé'],
    primaryStatus: 'Signé',
    borderColor: '#ea580c', bgHeader: '#fff7ed', textColor: '#9a3412',
    badgeCls: 'bg-orange-100 text-orange-700 border-orange-300',
    icon: '🤝',
    description: 'Convention CPI-CHUES signée',
    requiresConfirm: true,
    confirmMessage: 'Confirmer la signature de la convention CPI-CHUES ? Un dossier complet et une commande seront générés.',
    blockedMessage: 'Le contrat doit être signé avant la convention.',
  },
  {
    id: 'commande',
    label: 'Commande créée',
    statuses: ['Commande créée'],
    primaryStatus: 'Commande créée',
    borderColor: '#ca8a04', bgHeader: '#fefce8', textColor: '#854d0e',
    badgeCls: 'bg-yellow-100 text-yellow-700 border-yellow-300',
    icon: '🗂️',
    description: 'Commande + échéancier créés',
    requiresConfirm: true,
    confirmMessage: 'Créer la commande ? L\'échéancier CBAO sera généré automatiquement.',
    blockedMessage: 'La convention doit être signée avant la création de la commande.',
  },
  {
    id: 'bien',
    label: 'Bien affecté',
    statuses: ['Terrain attribué'],
    primaryStatus: 'Terrain attribué',
    borderColor: '#16a34a', bgHeader: '#f0fdf4', textColor: '#14532d',
    badgeCls: 'bg-green-100 text-green-700 border-green-300',
    icon: '🏠',
    description: 'Bien/terrain attribué au client',
    requiresConfirm: true,
    confirmMessage: 'Confirmer l\'attribution du bien/terrain à ce client ?',
    blockedMessage: 'La commande doit être créée avant l\'attribution du bien.',
  },
  {
    id: 'construction',
    label: 'Construction',
    statuses: ['Chantier démarré', 'Gros œuvre terminé', 'Second œuvre terminé', 'Livraison programmée', 'Livré', 'Construction en cours'],
    primaryStatus: 'Chantier démarré',
    borderColor: '#b45309', bgHeader: '#fffbeb', textColor: '#78350f',
    badgeCls: 'bg-amber-100 text-amber-700 border-amber-300',
    icon: '🏗️',
    description: 'Construction en cours ou livrée',
    requiresConfirm: true,
    confirmMessage: 'Confirmer le démarrage de la construction ?',
    blockedMessage: 'Le bien doit être attribué avant le démarrage de la construction.',
  },
  {
    id: 'rejete',
    label: 'Dossier rejeté',
    statuses: ['Rejeté'],
    primaryStatus: 'Rejeté',
    borderColor: '#dc2626', bgHeader: '#fef2f2', textColor: '#991b1b',
    badgeCls: 'bg-red-100 text-red-700 border-red-300',
    icon: '❌',
    description: 'Dossier refusé',
    requiresConfirm: true,
    confirmMessage: '⚠️ Rejeter définitivement ce dossier ? L\'historique sera conservé.',
    blockedMessage: null,
    isDanger: true,
  },
];

// Lookup rapide : statut DB → colonne
const STATUS_TO_COL = {};
COLUMNS.forEach(col => {
  col.statuses.forEach(s => { STATUS_TO_COL[s] = col; });
});

// ── Helpers ────────────────────────────────────────────────────────────────────
function fullName(reg) {
  const first = reg.firstName || reg.prenom || '';
  const last  = reg.lastName  || reg.nom    || '';
  return [first, last].filter(Boolean).join(' ') || reg.nomComplet || reg.email || 'Sans nom';
}

function fmtDate(d) {
  if (!d) return '—';
  try { return format(parseISO(d), 'd MMM yyyy', { locale: fr }); }
  catch { return d?.slice?.(0, 10) || '—'; }
}

function relTime(d) {
  if (!d) return null;
  try { return formatDistanceToNow(parseISO(d), { addSuffix: true, locale: fr }); }
  catch { return null; }
}

function getCol(status) {
  return STATUS_TO_COL[status] || COLUMNS[0];
}

// ── Dialog de confirmation (modal inline) ─────────────────────────────────────
function ConfirmDialog({ col, reg, onConfirm, onCancel, notes, onNotes }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.55)' }}
      onClick={onCancel}>
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-4"
        onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-start gap-3">
          <span className="text-2xl">{col.icon}</span>
          <div className="flex-1">
            <h3 className="font-bold text-gray-900 text-lg leading-tight">
              {col.isDanger ? '⚠️ Confirmation de rejet' : `Passer à "${col.label}"`}
            </h3>
            <p className="text-sm text-gray-500 mt-1">{fullName(reg)}</p>
          </div>
          <button onClick={onCancel} className="text-gray-400 hover:text-gray-600">
            <X size={18} />
          </button>
        </div>

        {/* Message */}
        <p className="text-sm text-gray-700 bg-gray-50 rounded-xl p-3">{col.confirmMessage}</p>

        {/* Note optionnelle */}
        <div>
          <label className="text-xs text-gray-500 font-medium block mb-1">
            Note / commentaire (optionnel)
          </label>
          <textarea
            value={notes}
            onChange={e => onNotes(e.target.value)}
            placeholder="Ex: Documents vérifiés le 26/04/2026..."
            rows={2}
            className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-blue-400"
          />
        </div>

        {/* Actions */}
        <div className="flex gap-2 justify-end pt-1">
          <Button variant="outline" size="sm" onClick={onCancel}>Annuler</Button>
          <Button
            size="sm"
            onClick={onConfirm}
            style={col.isDanger
              ? { background: '#dc2626', color: '#fff' }
              : { background: PRIMARY, color: '#fff' }}
          >
            {col.isDanger ? '❌ Rejeter le dossier' : '✅ Confirmer'}
          </Button>
        </div>
      </div>
    </div>
  );
}

// ── Kanban Card ────────────────────────────────────────────────────────────────
function KanbanCard({ reg, onDragStart, colConfig }) {
  const navigate = useNavigate();
  const col = colConfig;

  // Statuts documentaires
  const docsOk   = reg.documents_uploaded === true;
  const chuesOk  = reg.chues_valide === true || reg.adherent_chues === true;
  const phone    = reg.phone || reg.telephone || '';
  const email    = reg.email || '';
  const programme = reg.programme || '';
  const typeBien  = reg.typologieChoisie || reg.type_bien || reg.bienType || '';
  const commercial = reg.commercialNom || '';
  const lastActivity = relTime(reg.updated || reg.created);

  function handleClick(e) {
    if (e.defaultPrevented) return;
    navigate(`/superadmin/inscriptions/${reg.id}`);
  }

  return (
    <div
      draggable
      onDragStart={e => onDragStart(e, reg.id, reg.status)}
      onClick={handleClick}
      className="group rounded-xl border border-gray-200 bg-white p-3.5 shadow-sm
                 hover:shadow-md hover:border-gray-300 transition-all duration-150
                 cursor-grab active:cursor-grabbing active:opacity-60 active:scale-95 select-none"
      style={{ borderLeftWidth: 4, borderLeftColor: col.borderColor }}
      title="Glisser pour changer le statut • Cliquer pour ouvrir"
    >
      {/* En-tête : Nom + icône drag */}
      <div className="flex items-start justify-between gap-2 mb-2">
        <span className="font-semibold text-gray-900 text-sm leading-snug line-clamp-2 flex-1">
          {fullName(reg)}
        </span>
        <GripVertical size={14} className="text-gray-300 group-hover:text-gray-400 flex-shrink-0 mt-0.5 transition-colors" />
      </div>

      {/* Programme + type bien */}
      {(programme || typeBien) && (
        <div className="flex items-center gap-1.5 text-xs text-gray-600 mb-1">
          <Home size={11} className="flex-shrink-0 text-gray-400" />
          <span className="truncate">{[programme, typeBien].filter(Boolean).join(' · ')}</span>
        </div>
      )}

      {/* Téléphone */}
      {phone && (
        <div className="flex items-center gap-1.5 text-xs text-gray-500 mb-1">
          <Phone size={11} className="flex-shrink-0 text-gray-400" />
          <span>{phone}</span>
        </div>
      )}

      {/* Email (tronqué) */}
      {email && (
        <div className="flex items-center gap-1.5 text-xs text-gray-400 mb-2">
          <Mail size={11} className="flex-shrink-0" />
          <span className="truncate max-w-[160px]" title={email}>{email}</span>
        </div>
      )}

      {/* Badges : Docs + CHUES + Commercial */}
      <div className="flex flex-wrap gap-1 mb-2">
        <span className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-medium border ${
          docsOk
            ? 'bg-green-50 text-green-700 border-green-300'
            : 'bg-orange-50 text-orange-700 border-orange-300'
        }`}>
          <FileText size={9} />
          {docsOk ? 'Docs ✓' : 'Docs manquants'}
        </span>
        <span className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-medium border ${
          chuesOk
            ? 'bg-blue-50 text-blue-700 border-blue-300'
            : 'bg-gray-50 text-gray-500 border-gray-300'
        }`}>
          <ShieldCheck size={9} />
          {chuesOk ? 'CHUES ✓' : 'CHUES ?'}
        </span>
        {commercial && (
          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-medium border bg-purple-50 text-purple-700 border-purple-300">
            <User size={9} />
            {commercial}
          </span>
        )}
      </div>

      {/* Pied : date + statut réel */}
      <div className="flex items-center justify-between gap-2 pt-2 border-t border-gray-100">
        <div className="flex items-center gap-1 text-[10px] text-gray-400">
          <Clock size={10} />
          <span>{lastActivity || fmtDate(reg.created)}</span>
        </div>
        <span className={`inline-flex items-center rounded-full border px-1.5 py-0.5 text-[9px] font-medium leading-tight ${col.badgeCls}`}>
          {reg.status}
        </span>
      </div>
    </div>
  );
}

// ── Colonne Kanban ─────────────────────────────────────────────────────────────
function KanbanColumn({ col, cards, onDragStart, onDragOver, onDrop, isDragTarget, onDragEnter, onDragLeave, draggedId }) {
  return (
    <div
      className={`flex-shrink-0 w-72 rounded-2xl flex flex-col transition-all duration-150
        ${isDragTarget ? 'ring-2 ring-blue-400 bg-blue-50' : 'bg-gray-50 border border-gray-200'}`}
      style={{ borderLeftWidth: 4, borderLeftColor: col.borderColor, borderLeftStyle: 'solid' }}
      onDragEnter={onDragEnter}
      onDragLeave={onDragLeave}
      onDragOver={onDragOver}
      onDrop={e => onDrop(e, col.id)}
    >
      {/* En-tête colonne */}
      <div className="px-4 py-3 rounded-t-2xl border-b border-gray-200 flex items-center justify-between gap-2"
        style={{ backgroundColor: col.bgHeader }}>
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-base leading-none">{col.icon}</span>
          <div className="min-w-0">
            <span className="text-sm font-semibold truncate block" style={{ color: col.textColor }}>
              {col.label}
            </span>
            <span className="text-[10px] text-gray-400 truncate block">{col.description}</span>
          </div>
        </div>
        <span className={`flex-shrink-0 inline-flex items-center justify-center min-w-[1.5rem] h-6 rounded-full px-1.5 text-xs font-bold border ${col.badgeCls}`}>
          {cards.length}
        </span>
      </div>

      {/* Cartes */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 max-h-[calc(100vh-240px)]">
        {cards.length === 0 ? (
          <div className={`flex flex-col items-center justify-center py-8 border-2 border-dashed rounded-xl text-gray-400 transition-colors ${isDragTarget ? 'border-blue-300 text-blue-400' : 'border-gray-200'}`}>
            <Inbox size={24} className="mb-1.5 opacity-50" />
            <span className="text-xs">{isDragTarget ? 'Déposer ici' : 'Aucun dossier'}</span>
          </div>
        ) : (
          cards.map(reg => (
            <KanbanCard
              key={reg.id}
              reg={reg}
              colConfig={col}
              onDragStart={onDragStart}
            />
          ))
        )}
      </div>
    </div>
  );
}

// ── Section mobile (accordéon) ─────────────────────────────────────────────────
function MobileSection({ col, cards }) {
  const [open, setOpen] = useState(cards.length > 0);
  const navigate = useNavigate();

  return (
    <div className="rounded-2xl border border-gray-200 overflow-hidden"
      style={{ borderLeftWidth: 4, borderLeftColor: col.borderColor }}>
      <button
        className="w-full flex items-center justify-between px-4 py-3 text-left"
        style={{ backgroundColor: col.bgHeader }}
        onClick={() => setOpen(o => !o)}>
        <div className="flex items-center gap-2">
          <span>{col.icon}</span>
          <span className="font-semibold text-sm" style={{ color: col.textColor }}>{col.label}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className={`text-xs font-bold px-2 py-0.5 rounded-full border ${col.badgeCls}`}>{cards.length}</span>
          {open ? <ChevronDown size={16} className="text-gray-400" /> : <ChevronRight size={16} className="text-gray-400" />}
        </div>
      </button>

      {open && (
        <div className="p-3 bg-gray-50 space-y-2">
          {cards.length === 0 ? (
            <div className="flex items-center justify-center py-5 text-gray-400 border-2 border-dashed border-gray-200 rounded-xl">
              <Inbox size={18} className="mr-2 opacity-50" />
              <span className="text-xs">Aucun dossier</span>
            </div>
          ) : (
            cards.map(reg => (
              <button key={reg.id}
                className="w-full text-left rounded-xl border border-gray-200 bg-white p-3 shadow-sm hover:shadow-md transition-all"
                style={{ borderLeftWidth: 4, borderLeftColor: col.borderColor }}
                onClick={() => navigate(`/superadmin/inscriptions/${reg.id}`)}>
                <div className="font-semibold text-gray-900 text-sm mb-0.5">{fullName(reg)}</div>
                <div className="flex flex-wrap gap-x-3 text-xs text-gray-500">
                  {reg.programme && <span>{reg.programme}</span>}
                  {(reg.phone || reg.telephone) && <span>{reg.phone || reg.telephone}</span>}
                  <span className="text-gray-400">{fmtDate(reg.created)}</span>
                </div>
                <div className="mt-1">
                  <span className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-medium ${col.badgeCls}`}>
                    {reg.status}
                  </span>
                </div>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}

// ── Skeletons ─────────────────────────────────────────────────────────────────
function CardSkeleton() {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 space-y-2.5">
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="h-3 w-1/2" />
      <Skeleton className="h-3 w-2/3" />
      <div className="flex gap-2 pt-1">
        <Skeleton className="h-4 w-14 rounded-full" />
        <Skeleton className="h-4 w-16 rounded-full" />
      </div>
    </div>
  );
}

function ColumnSkeleton({ col }) {
  return (
    <div className="flex-shrink-0 w-72 rounded-2xl border border-gray-200 bg-gray-50 flex flex-col"
      style={{ borderLeftWidth: 4, borderLeftColor: col.borderColor }}>
      <div className="p-4 border-b border-gray-200 flex items-center justify-between">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-5 w-8 rounded-full" />
      </div>
      <div className="p-3 space-y-3">
        {[1,2].map(i => <CardSkeleton key={i} />)}
      </div>
    </div>
  );
}

// ── Page principale ────────────────────────────────────────────────────────────
export default function SuperAdminKanbanPage() {
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading]             = useState(true);
  const [refreshing, setRefreshing]       = useState(false);
  const [searchTerm, setSearchTerm]       = useState('');
  const [programmeFilter, setProgrammeFilter] = useState('all');
  const [colFilter, setColFilter]         = useState('all'); // filtrer par étape

  // Drag & Drop
  const [draggedId, setDraggedId]     = useState(null);
  const [sourceColId, setSourceColId] = useState(null);
  const [dragTarget, setDragTarget]   = useState(null);

  // Confirmation dialog
  const [confirmState, setConfirmState] = useState(null);
  // { col, reg, resolve }
  const [confirmNotes, setConfirmNotes] = useState('');

  const subscriptionRef = useRef(null);

  // ── Fetch ──────────────────────────────────────────────────────────────────
  const fetchData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true); else setRefreshing(true);
    try {
      const records = await pb.collection('registrations').getFullList({
        sort: '-updated,-created',
        $autoCancel: false,
      });
      setRegistrations(records);
    } catch (err) {
      if (!err?.isAbort) toast.error('Impossible de charger les dossiers');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // ── Realtime ───────────────────────────────────────────────────────────────
  useEffect(() => {
    fetchData();
    let sub;
    pb.collection('registrations').subscribe('*', e => {
      const { action, record } = e;
      if (action === 'create') {
        setRegistrations(prev => prev.some(r => r.id === record.id) ? prev : [record, ...prev]);
      } else if (action === 'update') {
        setRegistrations(prev => prev.map(r => r.id === record.id ? { ...r, ...record } : r));
      } else if (action === 'delete') {
        setRegistrations(prev => prev.filter(r => r.id !== record.id));
      }
    }).then(s => { sub = s; }).catch(() => {});
    return () => {
      pb.collection('registrations').unsubscribe('*').catch(() => {});
    };
  }, [fetchData]);

  // ── Confirmation helper ────────────────────────────────────────────────────
  function askConfirm(col, reg) {
    return new Promise(resolve => {
      setConfirmNotes('');
      setConfirmState({ col, reg, resolve });
    });
  }

  function handleConfirmOk() {
    confirmState?.resolve({ confirmed: true, notes: confirmNotes });
    setConfirmState(null);
  }

  function handleConfirmCancel() {
    confirmState?.resolve({ confirmed: false, notes: '' });
    setConfirmState(null);
  }

  // ── Transition via API ─────────────────────────────────────────────────────
  async function doTransition(regId, targetCol, notes = '') {
    const token = pb.authStore.token;
    const res = await fetch(`/hcgi/api/registrations/${regId}/transition`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({
        newStatus: targetCol.primaryStatus,
        notes: notes || `Transition depuis le Kanban vers "${targetCol.label}"`,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || `Transition vers "${targetCol.label}" refusée`);
    return data;
  }

  // ── Drag handlers ──────────────────────────────────────────────────────────
  function handleDragStart(e, id, status) {
    setDraggedId(id);
    setSourceColId(getCol(status).id);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', id);
  }

  function handleDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  }

  function handleDragEnter(colId) { setDragTarget(colId); }

  function handleDragLeave(e) {
    if (!e.currentTarget.contains(e.relatedTarget)) setDragTarget(null);
  }

  function handleDragEnd() {
    setDraggedId(null);
    setSourceColId(null);
    setDragTarget(null);
  }

  async function handleDrop(e, targetColId) {
    e.preventDefault();
    setDragTarget(null);

    const id = draggedId || e.dataTransfer.getData('text/plain');
    const srcColId = sourceColId;
    setDraggedId(null);
    setSourceColId(null);

    if (!id || targetColId === srcColId) return;

    const reg = registrations.find(r => r.id === id);
    if (!reg) return;

    const targetCol = COLUMNS.find(c => c.id === targetColId);
    if (!targetCol) return;

    // ── Confirmation si nécessaire ──
    let notes = '';
    if (targetCol.requiresConfirm) {
      const { confirmed, notes: n } = await askConfirm(targetCol, reg);
      if (!confirmed) return;
      notes = n;
    }

    // ── Mise à jour optimiste ──
    const prev = registrations.map(r => ({ ...r }));
    setRegistrations(old =>
      old.map(r => r.id === id ? { ...r, status: targetCol.primaryStatus } : r)
    );

    // ── Appel API (même endpoint que boutons de validation) ──
    try {
      const result = await doTransition(id, targetCol, notes);
      toast.success(`✅ "${fullName(reg)}" → ${targetCol.label}`, { duration: 4000 });
      if (result.order_id) {
        toast.info(`📋 Commande créée : ${result.numero_dossier}`, { duration: 7000 });
      }
      // Le realtime subscription va mettre à jour automatiquement
    } catch (err) {
      // Rollback visuel
      setRegistrations(prev);
      toast.error(
        `❌ ${err.message}`,
        { description: targetCol.blockedMessage || undefined, duration: 7000 }
      );
    }
  }

  // ── Filtrage ───────────────────────────────────────────────────────────────
  const uniqueProgrammes = Array.from(
    new Set(registrations.map(r => r.programme).filter(Boolean))
  ).sort();

  const filtered = registrations.filter(reg => {
    if (programmeFilter && programmeFilter !== 'all' && reg.programme !== programmeFilter) return false;
    if (colFilter && colFilter !== 'all') {
      const col = COLUMNS.find(c => c.id === colFilter);
      if (col && !col.statuses.includes(reg.status)) return false;
    }
    if (searchTerm.trim()) {
      const q = searchTerm.trim().toLowerCase();
      const name = fullName(reg).toLowerCase();
      const email = (reg.email || '').toLowerCase();
      const phone = (reg.phone || reg.telephone || '').toLowerCase();
      if (!name.includes(q) && !email.includes(q) && !phone.includes(q)) return false;
    }
    return true;
  });

  // Grouper par colonne
  const columnCards = {};
  COLUMNS.forEach(col => { columnCards[col.id] = []; });
  filtered.forEach(reg => {
    const col = getCol(reg.status);
    if (col) columnCards[col.id].push(reg);
  });

  // KPIs
  const total = registrations.length;
  const enCours = registrations.filter(r => !['Rejeté', 'Livré'].includes(r.status)).length;
  const rejetes = registrations.filter(r => r.status === 'Rejeté').length;
  const livres  = registrations.filter(r => r.status === 'Livré').length;

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <>
      <Helmet><title>Kanban Workflow | SuperAdmin CPI</title></Helmet>

      {/* Confirmation dialog */}
      {confirmState && (
        <ConfirmDialog
          col={confirmState.col}
          reg={confirmState.reg}
          notes={confirmNotes}
          onNotes={setConfirmNotes}
          onConfirm={handleConfirmOk}
          onCancel={handleConfirmCancel}
        />
      )}

      <div className="flex flex-col min-h-screen bg-gray-50">

        {/* ── Header ────────────────────────────────────────────────────────── */}
        <div className="bg-white border-b border-gray-200 px-4 sm:px-6 py-4 flex-shrink-0">

          {/* Titre + refresh */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold flex items-center gap-2" style={{ color: PRIMARY }}>
                🗂️ Vue Kanban — Pipeline Dossier Client
              </h1>
              <p className="text-xs text-gray-500 mt-0.5">
                Glisser une carte = appliquer le statut officiel · même règles que la page détail dossier
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={() => fetchData(true)} disabled={loading || refreshing} className="self-start sm:self-auto">
              {refreshing
                ? <Loader2 size={15} className="animate-spin mr-1.5" />
                : <RefreshCw size={15} className="mr-1.5" />}
              Actualiser
            </Button>
          </div>

          {/* KPIs rapides */}
          <div className="grid grid-cols-4 gap-3 mb-4">
            {[
              { label: 'Total dossiers', value: total, color: '#374151' },
              { label: 'En cours',       value: enCours, color: '#2563eb' },
              { label: 'Rejetés',        value: rejetes, color: '#dc2626' },
              { label: 'Livrés',         value: livres,  color: '#16a34a' },
            ].map(k => (
              <div key={k.label} className="bg-gray-50 rounded-xl px-3 py-2 border border-gray-200 text-center">
                <div className="text-xl font-bold" style={{ color: k.color }}>{k.value}</div>
                <div className="text-[10px] text-gray-400">{k.label}</div>
              </div>
            ))}
          </div>

          {/* Filtres */}
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1 max-w-xs">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
              <Input
                placeholder="Nom, email, téléphone…"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="pl-9 h-9 text-sm"
              />
            </div>
            <Select value={programmeFilter} onValueChange={setProgrammeFilter}>
              <SelectTrigger className="h-9 text-sm w-full sm:w-48">
                <SelectValue placeholder="Tous programmes" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les programmes</SelectItem>
                {uniqueProgrammes.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={colFilter} onValueChange={setColFilter}>
              <SelectTrigger className="h-9 text-sm w-full sm:w-52">
                <SelectValue placeholder="Toutes les étapes" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Toutes les étapes</SelectItem>
                {COLUMNS.map(c => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.icon} {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Info mode */}
          <div className="mt-3 flex items-center gap-2 text-xs text-gray-400">
            <AlertCircle size={12} />
            <span>
              {filtered.length !== total
                ? `${filtered.length} dossier${filtered.length > 1 ? 's' : ''} filtrés sur ${total} au total`
                : `${total} dossier${total > 1 ? 's' : ''} au total`}
              {' · '}Le drag & drop appelle les mêmes règles métier que les boutons de validation.
            </span>
          </div>
        </div>

        {/* ── Kanban Board (desktop) ─────────────────────────────────────────── */}
        <div className="hidden md:flex flex-1 overflow-x-auto p-4 gap-4 items-start">
          {loading
            ? COLUMNS.map(col => <ColumnSkeleton key={col.id} col={col} />)
            : COLUMNS.map(col => (
                <div key={col.id} className="flex-shrink-0 w-72"
                  onDragEnter={() => handleDragEnter(col.id)}
                  onDragLeave={handleDragLeave}
                  onDragEnd={handleDragEnd}>
                  <KanbanColumn
                    col={col}
                    cards={columnCards[col.id] || []}
                    onDragStart={handleDragStart}
                    onDragOver={handleDragOver}
                    onDrop={handleDrop}
                    isDragTarget={dragTarget === col.id && sourceColId !== col.id}
                    onDragEnter={() => handleDragEnter(col.id)}
                    onDragLeave={handleDragLeave}
                    draggedId={draggedId}
                  />
                </div>
              ))
          }
        </div>

        {/* ── Kanban Board (mobile) ──────────────────────────────────────────── */}
        <div className="flex md:hidden flex-col gap-3 p-4">
          {loading
            ? COLUMNS.map(col => (
                <div key={col.id} className="rounded-2xl border border-gray-200 overflow-hidden">
                  <div className="px-4 py-3 flex items-center justify-between" style={{ backgroundColor: col.bgHeader }}>
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-5 w-8 rounded-full" />
                  </div>
                  <div className="p-3 bg-gray-50 space-y-2">
                    <CardSkeleton />
                    <CardSkeleton />
                  </div>
                </div>
              ))
            : COLUMNS.map(col => (
                <MobileSection key={col.id} col={col} cards={columnCards[col.id] || []} />
              ))
          }
        </div>

      </div>
    </>
  );
}
