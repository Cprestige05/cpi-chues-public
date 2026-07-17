import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Lock,
  Pin,
  Trash2,
  Plus,
  Download,
  AlertTriangle,
  StickyNote,
  Loader2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';

import pb from '@/lib/pocketbaseClient.js';
import { useAuth } from '@/contexts/AuthContext.jsx';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';

// ── Helpers ────────────────────────────────────────────────────────────────────

function getInitials(name) {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function relativeDate(dateStr) {
  try {
    return formatDistanceToNow(new Date(dateStr), { addSuffix: true, locale: fr });
  } catch {
    return dateStr;
  }
}

function absoluteDate(dateStr) {
  try {
    return new Date(dateStr).toLocaleString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return dateStr;
  }
}

const AVATAR_COLORS = [
  '#8B1A1A',
  '#1A5C8B',
  '#1A8B4E',
  '#8B6B1A',
  '#6B1A8B',
  '#1A7A8B',
  '#8B3D1A',
];

function avatarColor(str) {
  if (!str) return AVATAR_COLORS[0];
  let hash = 0;
  for (let i = 0; i < str.length; i++) hash = str.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

// ── NoteCard ───────────────────────────────────────────────────────────────────

function NoteCard({ note, currentUser, isSuperAdmin, onPin, onDelete }) {
  const isPinned = note.isPinned;
  const canDelete =
    isSuperAdmin || note.authorEmail === currentUser?.email;

  return (
    <div
      className={`rounded-xl border p-4 transition-all duration-200 ${
        isPinned
          ? 'bg-amber-50 border-amber-300 shadow-sm'
          : 'bg-white border-gray-200 hover:border-gray-300'
      }`}
    >
      {/* Header row */}
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center gap-2.5 min-w-0">
          {/* Avatar */}
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0 shadow-sm"
            style={{ backgroundColor: avatarColor(note.author || note.authorEmail) }}
            title={note.author || note.authorEmail}
          >
            {getInitials(note.author || note.authorEmail)}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-gray-800 truncate">
              {note.author || note.authorEmail || 'Inconnu'}
            </p>
            <p
              className="text-xs text-gray-500 cursor-default"
              title={absoluteDate(note.created)}
            >
              {relativeDate(note.created)}
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1 shrink-0">
          {isPinned && (
            <span className="text-amber-600 text-xs font-semibold flex items-center gap-0.5 mr-1">
              <Pin className="w-3 h-3 fill-amber-500" />
              Épinglée
            </span>
          )}
          <button
            onClick={() => onPin(note)}
            title={isPinned ? 'Désépingler' : 'Épingler'}
            className={`p-1.5 rounded-lg transition-colors ${
              isPinned
                ? 'text-amber-600 hover:bg-amber-100'
                : 'text-gray-400 hover:text-amber-500 hover:bg-amber-50'
            }`}
          >
            <Pin className={`w-4 h-4 ${isPinned ? 'fill-amber-500' : ''}`} />
          </button>
          {canDelete && (
            <button
              onClick={() => onDelete(note)}
              title="Supprimer"
              className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="pl-10">
        <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">
          {note.content}
        </p>
      </div>
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────

export default function InternalNotesPanel({ registrationId, registrationName }) {
  const { currentUser, isSuperAdmin } = useAuth();

  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [content, setContent] = useState('');
  const textareaRef = useRef(null);
  const unsubscribeRef = useRef(null);

  // ── Fetch ────────────────────────────────────────────────────────────────────

  const fetchNotes = useCallback(async () => {
    if (!registrationId) return;
    setLoading(true);
    try {
      const items = await pb.collection('internal_notes').getFullList({
        filter: `registration_id = "${registrationId}"`,
        sort: '-created',
        $autoCancel: false,
      });
      // Pinned first, then by date desc
      items.sort((a, b) => {
        if (a.isPinned && !b.isPinned) return -1;
        if (!a.isPinned && b.isPinned) return 1;
        return new Date(b.created) - new Date(a.created);
      });
      setNotes(items);
    } catch (err) {
      if (err?.status !== 0) {
        toast.error('Impossible de charger les notes internes.');
        console.error('[InternalNotesPanel] fetch error:', err);
      }
    } finally {
      setLoading(false);
    }
  }, [registrationId]);

  // ── Real-time subscription ───────────────────────────────────────────────────

  useEffect(() => {
    if (!registrationId) return;

    fetchNotes();

    let active = true;

    pb.collection('internal_notes')
      .subscribe('*', (e) => {
        if (!active) return;
        // Only handle notes belonging to this registration
        if (e.record?.registration_id !== registrationId) return;

        if (e.action === 'create') {
          setNotes((prev) => {
            const updated = [e.record, ...prev.filter((n) => n.id !== e.record.id)];
            updated.sort((a, b) => {
              if (a.isPinned && !b.isPinned) return -1;
              if (!a.isPinned && b.isPinned) return 1;
              return new Date(b.created) - new Date(a.created);
            });
            return updated;
          });
        } else if (e.action === 'update') {
          setNotes((prev) => {
            const updated = prev.map((n) => (n.id === e.record.id ? e.record : n));
            updated.sort((a, b) => {
              if (a.isPinned && !b.isPinned) return -1;
              if (!a.isPinned && b.isPinned) return 1;
              return new Date(b.created) - new Date(a.created);
            });
            return updated;
          });
        } else if (e.action === 'delete') {
          setNotes((prev) => prev.filter((n) => n.id !== e.record.id));
        }
      })
      .then((unsub) => {
        if (active) unsubscribeRef.current = unsub;
        else unsub();
      })
      .catch(() => {});

    return () => {
      active = false;
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
        unsubscribeRef.current = null;
      }
    };
  }, [registrationId, fetchNotes]);

  // ── Auto-resize textarea ─────────────────────────────────────────────────────

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [content]);

  // ── Submit ───────────────────────────────────────────────────────────────────

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!content.trim()) return;
    if (!currentUser) {
      toast.error('Vous devez être connecté.');
      return;
    }

    setSubmitting(true);
    try {
      await pb.collection('internal_notes').create({
        registration_id: registrationId,
        content: content.trim(),
        author: currentUser.name || currentUser.email,
        authorEmail: currentUser.email,
        isPinned: false,
      });
      setContent('');
      toast.success('Note ajoutée.');
    } catch (err) {
      toast.error("Erreur lors de l'ajout de la note.");
      console.error('[InternalNotesPanel] create error:', err);
    } finally {
      setSubmitting(false);
    }
  };

  // ── Pin / Unpin ──────────────────────────────────────────────────────────────

  const handlePin = async (note) => {
    try {
      await pb.collection('internal_notes').update(note.id, {
        isPinned: !note.isPinned,
      });
      toast.success(note.isPinned ? 'Note désépinglée.' : 'Note épinglée en haut.');
    } catch (err) {
      toast.error("Erreur lors de la mise à jour de la note.");
      console.error('[InternalNotesPanel] pin error:', err);
    }
  };

  // ── Delete ───────────────────────────────────────────────────────────────────

  const handleDelete = async (note) => {
    if (!window.confirm('Supprimer cette note définitivement ?')) return;
    try {
      await pb.collection('internal_notes').delete(note.id);
      toast.success('Note supprimée.');
    } catch (err) {
      toast.error('Erreur lors de la suppression.');
      console.error('[InternalNotesPanel] delete error:', err);
    }
  };

  // ── Export ───────────────────────────────────────────────────────────────────

  const handleExport = () => {
    if (notes.length === 0) return;
    const lines = [
      `Notes internes — ${registrationName || registrationId}`,
      `Exportées le ${new Date().toLocaleString('fr-FR')}`,
      '='.repeat(60),
      '',
      ...notes.map((n) => [
        `[${absoluteDate(n.created)}] ${n.author || n.authorEmail}${n.isPinned ? ' 📌' : ''}`,
        n.content,
        '-'.repeat(40),
      ].join('\n')),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `notes_internes_${registrationId}_${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // ── Render ───────────────────────────────────────────────────────────────────

  return (
    <Card className="border-gray-200 shadow-sm">
      {/* Panel Header */}
      <CardHeader className="pb-3 border-b border-gray-100">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <div
              className="p-1.5 rounded-lg"
              style={{ backgroundColor: '#3A0E14' }}
            >
              <Lock className="w-4 h-4 text-white" />
            </div>
            <CardTitle className="text-base font-bold" style={{ color: '#3A0E14' }}>
              Notes internes 🔒
            </CardTitle>
            {!loading && (
              <Badge
                variant="secondary"
                className="ml-1 text-xs font-bold"
                style={{ backgroundColor: '#8B1A1A', color: '#fff' }}
              >
                {notes.length}
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Warning badge */}
            <span className="flex items-center gap-1 text-xs font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded-full px-2.5 py-1">
              <AlertTriangle className="w-3.5 h-3.5" />
              Visible uniquement par l'équipe CPI
            </span>

            {/* Export button */}
            <Button
              variant="outline"
              size="sm"
              onClick={handleExport}
              disabled={notes.length === 0}
              className="h-8 text-xs border-gray-300 text-gray-600"
            >
              <Download className="w-3.5 h-3.5 mr-1" />
              Exporter
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-4 space-y-4">
        {/* Add note form */}
        <form onSubmit={handleSubmit} className="space-y-2">
          <textarea
            ref={textareaRef}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Rédigez une note interne… (Shift+Enter pour saut de ligne)"
            rows={2}
            disabled={submitting}
            className="w-full resize-none overflow-hidden rounded-xl border border-gray-200 px-3 py-2.5 text-sm
              focus:outline-none focus:ring-2 focus:ring-[#8B1A1A]/30 focus:border-[#8B1A1A]
              placeholder:text-gray-400 transition-all duration-150 disabled:opacity-60"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                if (content.trim()) handleSubmit(e);
              }
            }}
          />
          <div className="flex justify-end">
            <Button
              type="submit"
              disabled={!content.trim() || submitting}
              size="sm"
              className="h-8 text-sm text-white gap-1.5"
              style={{ backgroundColor: '#8B1A1A' }}
            >
              {submitting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Plus className="w-3.5 h-3.5" />
              )}
              Ajouter
            </Button>
          </div>
        </form>

        {/* Notes list */}
        {loading ? (
          <div className="space-y-3">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="rounded-xl border border-gray-100 p-4 animate-pulse"
              >
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-8 h-8 rounded-full bg-gray-200" />
                  <div className="space-y-1">
                    <div className="h-3 w-28 bg-gray-200 rounded" />
                    <div className="h-2.5 w-16 bg-gray-100 rounded" />
                  </div>
                </div>
                <div className="pl-10 space-y-1.5">
                  <div className="h-3 bg-gray-100 rounded w-full" />
                  <div className="h-3 bg-gray-100 rounded w-3/4" />
                </div>
              </div>
            ))}
          </div>
        ) : notes.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-gray-400 gap-2">
            <StickyNote className="w-8 h-8 opacity-30" />
            <p className="text-sm">Aucune note. Ajoutez la première note interne.</p>
          </div>
        ) : (
          <div className="space-y-3 max-h-[520px] overflow-y-auto pr-0.5">
            {notes.map((note) => (
              <NoteCard
                key={note.id}
                note={note}
                currentUser={currentUser}
                isSuperAdmin={isSuperAdmin}
                onPin={handlePin}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
