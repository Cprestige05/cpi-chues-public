import React, { useState, useEffect, useCallback } from 'react';
import {
  UserPlus,
  RefreshCw,
  FileText,
  MessageSquare,
  Bell,
  ShoppingCart,
  StickyNote,
  HardHat,
  ChevronDown,
  Loader2,
  Calendar,
} from 'lucide-react';
import { formatDistanceToNow, format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { toast } from 'sonner';

import pb from '@/lib/pocketbaseClient.js';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

// ── Event type definitions ─────────────────────────────────────────────────────

const EVENT_TYPES = {
  registration: {
    label: 'Inscription',
    icon: UserPlus,
    color: '#3b82f6',       // blue
    bg: '#eff6ff',
    border: '#bfdbfe',
    chip: 'bg-blue-100 text-blue-700 border-blue-200',
  },
  status_change: {
    label: 'Statut',
    icon: RefreshCw,
    color: '#6366f1',       // indigo
    bg: '#eef2ff',
    border: '#c7d2fe',
    chip: 'bg-indigo-100 text-indigo-700 border-indigo-200',
  },
  document: {
    label: 'Document',
    icon: FileText,
    color: '#22c55e',       // green
    bg: '#f0fdf4',
    border: '#bbf7d0',
    chip: 'bg-green-100 text-green-700 border-green-200',
  },
  message: {
    label: 'Message',
    icon: MessageSquare,
    color: '#6b7280',       // gray
    bg: '#f9fafb',
    border: '#e5e7eb',
    chip: 'bg-gray-100 text-gray-600 border-gray-200',
  },
  notification: {
    label: 'Notification',
    icon: Bell,
    color: '#a855f7',       // purple
    bg: '#faf5ff',
    border: '#e9d5ff',
    chip: 'bg-purple-100 text-purple-700 border-purple-200',
  },
  chantier: {
    label: 'Chantier',
    icon: HardHat,
    color: '#f97316',       // orange
    bg: '#fff7ed',
    border: '#fed7aa',
    chip: 'bg-orange-100 text-orange-700 border-orange-200',
  },
  order: {
    label: 'Commande',
    icon: ShoppingCart,
    color: '#14b8a6',       // teal
    bg: '#f0fdfa',
    border: '#99f6e4',
    chip: 'bg-teal-100 text-teal-700 border-teal-200',
  },
  note: {
    label: 'Note interne',
    icon: StickyNote,
    color: '#eab308',       // yellow
    bg: '#fefce8',
    border: '#fde047',
    chip: 'bg-yellow-100 text-yellow-700 border-yellow-200',
  },
};

const ALL_FILTER_TYPES = Object.keys(EVENT_TYPES);
const PAGE_SIZE = 20;

// ── Helpers ────────────────────────────────────────────────────────────────────

function relativeDate(dateStr) {
  try {
    return formatDistanceToNow(new Date(dateStr), { addSuffix: true, locale: fr });
  } catch {
    return dateStr;
  }
}

function absoluteDate(dateStr) {
  try {
    return format(new Date(dateStr), "d MMM yyyy 'à' HH:mm", { locale: fr });
  } catch {
    return dateStr;
  }
}

function safeDate(dateStr) {
  try {
    return new Date(dateStr);
  } catch {
    return new Date(0);
  }
}

// ── Event builders ─────────────────────────────────────────────────────────────

function buildRegistrationEvents(registration) {
  const events = [];
  if (!registration) return events;

  events.push({
    id: `reg-created-${registration.id}`,
    type: 'registration',
    description: 'Inscription créée',
    detail: registration.nom_complet || registration.email || '',
    date: registration.created,
    _sortDate: safeDate(registration.created),
  });

  if (registration.status && registration.status !== 'Nouveau') {
    events.push({
      id: `reg-status-${registration.id}`,
      type: 'status_change',
      description: `Statut : ${registration.status}`,
      detail: '',
      date: registration.updated || registration.created,
      _sortDate: safeDate(registration.updated || registration.created),
    });
  }

  return events;
}

function buildDocumentEvents(docs) {
  return (docs || []).map((doc) => {
    let desc = `Document "${doc.nom || doc.type || 'Fichier'}" soumis`;
    if (doc.status === 'validé' || doc.status === 'valide') {
      desc = `Document "${doc.nom || doc.type || 'Fichier'}" validé`;
    } else if (doc.status === 'rejeté' || doc.status === 'rejete') {
      desc = `Document "${doc.nom || doc.type || 'Fichier'}" rejeté`;
    }
    return {
      id: `doc-${doc.id}`,
      type: 'document',
      description: desc,
      detail: doc.type || '',
      date: doc.created,
      _sortDate: safeDate(doc.created),
    };
  });
}

function buildMessageEvents(messages) {
  return (messages || []).map((msg) => ({
    id: `msg-${msg.id}`,
    type: 'message',
    description: msg.sender === 'admin' ? 'Message envoyé' : 'Message reçu',
    detail: msg.content ? msg.content.slice(0, 80) : '',
    date: msg.created,
    _sortDate: safeDate(msg.created),
  }));
}

function buildNotificationEvents(notifications) {
  return (notifications || []).map((notif) => ({
    id: `notif-${notif.id}`,
    type: 'notification',
    description: notif.title || notif.message || 'Notification',
    detail: notif.message ? notif.message.slice(0, 80) : '',
    date: notif.created,
    _sortDate: safeDate(notif.created),
  }));
}

function buildChantierEvents(updates) {
  return (updates || []).map((u) => ({
    id: `chantier-${u.id}`,
    type: 'chantier',
    description: `Mise à jour chantier : ${u.title || u.titre || 'Mise à jour'}`,
    detail: u.description ? u.description.slice(0, 80) : '',
    date: u.created,
    _sortDate: safeDate(u.created),
  }));
}

function buildOrderEvents(orders) {
  return (orders || []).map((o) => ({
    id: `order-${o.id}`,
    type: 'order',
    description: `Commande créée${o.reference ? ` — ${o.reference}` : ''}`,
    detail: o.status || '',
    date: o.created,
    _sortDate: safeDate(o.created),
  }));
}

function buildNoteEvents(notes) {
  return (notes || []).map((n) => ({
    id: `note-${n.id}`,
    type: 'note',
    description: `Note interne ajoutée par ${n.author || n.authorEmail || 'équipe CPI'}`,
    detail: n.content ? n.content.slice(0, 80) : '',
    date: n.created,
    _sortDate: safeDate(n.created),
  }));
}

// ── EventDot ──────────────────────────────────────────────────────────────────

function EventDot({ type }) {
  const def = EVENT_TYPES[type] || EVENT_TYPES.registration;
  const Icon = def.icon;
  return (
    <div
      className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 shadow-sm border"
      style={{ backgroundColor: def.bg, borderColor: def.border }}
    >
      <Icon className="w-4 h-4" style={{ color: def.color }} />
    </div>
  );
}

// ── EventItem ─────────────────────────────────────────────────────────────────

function EventItem({ event, isLast }) {
  const [showAbsolute, setShowAbsolute] = useState(false);

  return (
    <div className="flex gap-4 relative">
      {/* Connecting line */}
      {!isLast && (
        <div
          className="absolute left-4 top-8 bottom-0 w-px"
          style={{ backgroundColor: '#e5e7eb', transform: 'translateX(-0.5px)' }}
        />
      )}

      {/* Dot */}
      <div className="relative z-10">
        <EventDot type={event.type} />
      </div>

      {/* Content */}
      <div className="pb-5 flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-800 leading-snug">
          {event.description}
        </p>
        {event.detail && (
          <p className="text-xs text-gray-500 mt-0.5 truncate max-w-xs">
            {event.detail}
          </p>
        )}
        <button
          className="text-xs text-gray-400 hover:text-gray-600 mt-1 transition-colors"
          onClick={() => setShowAbsolute((v) => !v)}
          title="Afficher/masquer la date complète"
        >
          {showAbsolute ? absoluteDate(event.date) : relativeDate(event.date)}
        </button>
      </div>
    </div>
  );
}

// ── FilterChip ─────────────────────────────────────────────────────────────────

function FilterChip({ type, active, count, onClick }) {
  const def = EVENT_TYPES[type];
  if (!def) return null;
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full border transition-all duration-150
        ${active ? def.chip + ' shadow-sm' : 'bg-white text-gray-500 border-gray-200 hover:border-gray-300'}`}
    >
      {def.label}
      {count > 0 && (
        <span
          className={`text-[10px] font-bold rounded-full px-1 min-w-[16px] text-center
            ${active ? '' : 'bg-gray-100 text-gray-500'}`}
        >
          {count}
        </span>
      )}
    </button>
  );
}

// ── Skeleton ──────────────────────────────────────────────────────────────────

function TimelineSkeleton() {
  return (
    <div className="space-y-0">
      {[1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="flex gap-4 pb-5">
          <div className="w-8 h-8 rounded-full bg-gray-200 animate-pulse shrink-0" />
          <div className="flex-1 space-y-1.5 pt-1">
            <div className="h-3.5 bg-gray-200 rounded w-56 animate-pulse" />
            <div className="h-3 bg-gray-100 rounded w-32 animate-pulse" />
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────

export default function ClientTimeline({ registration, registrationId, userId }) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeFilters, setActiveFilters] = useState(new Set(ALL_FILTER_TYPES));
  const [page, setPage] = useState(1);

  // ── Fetch all data sources in parallel ──────────────────────────────────────

  const fetchAll = useCallback(async () => {
    if (!registrationId) return;
    setLoading(true);

    const safeGet = async (collectionName, opts) => {
      try {
        return await pb.collection(collectionName).getFullList(opts);
      } catch (err) {
        if (err?.status === 404) return [];
        console.warn(`[ClientTimeline] ${collectionName} fetch failed:`, err);
        return [];
      }
    };

    const [docs, messages, notifications, chantierUpdates, orders, notes] =
      await Promise.all([
        safeGet('documents_client', {
          filter: `registration_id = "${registrationId}"`,
          $autoCancel: false,
        }),
        userId
          ? safeGet('messages', {
              filter: `client_id = "${userId}"`,
              sort: '-created',
              $autoCancel: false,
            })
          : Promise.resolve([]),
        userId
          ? safeGet('notifications', {
              filter: `userId = "${userId}"`,
              sort: '-created',
              $autoCancel: false,
            })
          : Promise.resolve([]),
        safeGet('chantier_updates', {
          filter: `registration_id = "${registrationId}"`,
          sort: '-created',
          $autoCancel: false,
        }),
        safeGet('orders', {
          filter: `registrationId = "${registrationId}"`,
          $autoCancel: false,
        }),
        safeGet('internal_notes', {
          filter: `registration_id = "${registrationId}"`,
          $autoCancel: false,
        }),
      ]);

    const all = [
      ...buildRegistrationEvents(registration),
      ...buildDocumentEvents(docs),
      ...buildMessageEvents(messages),
      ...buildNotificationEvents(notifications),
      ...buildChantierEvents(chantierUpdates),
      ...buildOrderEvents(orders),
      ...buildNoteEvents(notes),
    ];

    // Sort by date descending
    all.sort((a, b) => b._sortDate - a._sortDate);

    setEvents(all);
    setLoading(false);
  }, [registrationId, userId, registration]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  // ── Filter logic ─────────────────────────────────────────────────────────────

  const toggleFilter = (type) => {
    setActiveFilters((prev) => {
      const next = new Set(prev);
      if (next.has(type)) {
        if (next.size === 1) return next; // keep at least one
        next.delete(type);
      } else {
        next.add(type);
      }
      return next;
    });
    setPage(1);
  };

  const filteredEvents = events.filter((e) => activeFilters.has(e.type));

  const countByType = {};
  ALL_FILTER_TYPES.forEach((t) => {
    countByType[t] = events.filter((e) => e.type === t).length;
  });

  const visibleEvents = filteredEvents.slice(0, page * PAGE_SIZE);
  const hasMore = filteredEvents.length > visibleEvents.length;

  // ── Render ───────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center gap-2">
        <div
          className="p-1.5 rounded-lg"
          style={{ backgroundColor: '#3A0E14' }}
        >
          <Calendar className="w-4 h-4 text-white" />
        </div>
        <h2 className="text-base font-bold" style={{ color: '#3A0E14' }}>
          Chronologie du dossier
        </h2>
        {!loading && (
          <Badge
            className="text-xs font-bold text-white"
            style={{ backgroundColor: '#1400FF' }}
          >
            {filteredEvents.length}
          </Badge>
        )}
      </div>

      {/* Filter chips */}
      <div className="flex flex-wrap gap-1.5">
        {ALL_FILTER_TYPES.map((type) => (
          <FilterChip
            key={type}
            type={type}
            active={activeFilters.has(type)}
            count={countByType[type]}
            onClick={() => toggleFilter(type)}
          />
        ))}
      </div>

      {/* Timeline */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
        {loading ? (
          <TimelineSkeleton />
        ) : filteredEvents.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-gray-400 gap-2">
            <Calendar className="w-8 h-8 opacity-30" />
            <p className="text-sm">Aucun événement</p>
          </div>
        ) : (
          <>
            <div>
              {visibleEvents.map((event, idx) => (
                <EventItem
                  key={event.id}
                  event={event}
                  isLast={idx === visibleEvents.length - 1 && !hasMore}
                />
              ))}
            </div>

            {hasMore && (
              <div className="pt-2 text-center border-t border-gray-100">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setPage((p) => p + 1)}
                  className="text-sm text-gray-500 hover:text-gray-700 gap-1.5"
                >
                  <ChevronDown className="w-4 h-4" />
                  Voir plus ({filteredEvents.length - visibleEvents.length} restants)
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
