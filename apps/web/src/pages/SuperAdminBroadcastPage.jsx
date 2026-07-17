import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Helmet } from 'react-helmet';
import {
  Send,
  Users,
  MessageSquare,
  CheckCircle2,
  Clock,
  AlertCircle,
  RefreshCw,
  Inbox,
} from 'lucide-react';
import { toast } from 'sonner';
import pb from '@/lib/pocketbaseClient.js';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';

// ─── Constants ────────────────────────────────────────────────────────────────

const STATUS_OPTIONS = [
  { value: 'Nouveau', label: 'Nouveau' },
  { value: 'En traitement', label: 'En traitement' },
  { value: 'Pré-approuvé', label: 'Pré-approuvé' },
  { value: 'Accord CBAO', label: 'Accord CBAO' },
  { value: 'Contrat signé — documents déposés', label: 'Contrat signé — documents déposés' },
  { value: 'Commande créée', label: 'Commande créée' },
];

const MESSAGE_TYPES = [
  { value: 'Information', label: 'Information' },
  { value: 'Alerte', label: 'Alerte' },
  { value: 'Rappel', label: 'Rappel' },
];

const MAX_CHARS = 2000;
const BATCH_SIZE = 200;

// ─── Type badge ────────────────────────────────────────────────────────────────

function TypeBadge({ type }) {
  const map = {
    Information: 'bg-blue-100 text-blue-800 border-blue-200',
    Alerte: 'bg-red-100 text-red-800 border-red-200',
    Rappel: 'bg-amber-100 text-amber-800 border-amber-200',
  };
  return (
    <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${map[type] || 'bg-gray-100 text-gray-700'}`}>
      {type}
    </span>
  );
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function SuperAdminBroadcastPage() {
  // ── Filter state ───────────────────────────────────────────────────────────
  const [allClients, setAllClients] = useState(true);
  const [selectedStatuses, setSelectedStatuses] = useState([]);
  const [recipientCount, setRecipientCount] = useState(null);
  const [countLoading, setCountLoading] = useState(false);

  // ── Message state ──────────────────────────────────────────────────────────
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [messageType, setMessageType] = useState('Information');

  // ── Send state ─────────────────────────────────────────────────────────────
  const [sending, setSending] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });

  // ── Broadcast history (local state) ───────────────────────────────────────
  const [history, setHistory] = useState([]);

  // ── Debounce timer ref ─────────────────────────────────────────────────────
  const countTimer = useRef(null);

  // ── Build PocketBase filter for statuses ──────────────────────────────────

  const buildStatusFilter = useCallback(() => {
    if (allClients || selectedStatuses.length === 0) return '';
    return selectedStatuses
      .map((s) => `status = '${s.replace(/'/g, "\\'")}'`)
      .join(' || ');
  }, [allClients, selectedStatuses]);

  // ── Fetch recipient count ──────────────────────────────────────────────────

  const fetchCount = useCallback(async () => {
    setCountLoading(true);
    try {
      const filter = buildStatusFilter();
      const result = await pb.collection('registrations').getList(1, 1, {
        filter,
        $autoCancel: false,
      });
      setRecipientCount(result.totalItems);
    } catch (e) {
      setRecipientCount(null);
      console.warn('[Broadcast] count fetch error:', e);
    } finally {
      setCountLoading(false);
    }
  }, [buildStatusFilter]);

  // Debounced re-count when filters change
  useEffect(() => {
    clearTimeout(countTimer.current);
    countTimer.current = setTimeout(() => {
      fetchCount();
    }, 400);
    return () => clearTimeout(countTimer.current);
  }, [fetchCount]);

  // ── Toggle status checkbox ─────────────────────────────────────────────────

  const toggleStatus = (value) => {
    setSelectedStatuses((prev) =>
      prev.includes(value) ? prev.filter((s) => s !== value) : [...prev, value]
    );
  };

  // ── Send broadcast ─────────────────────────────────────────────────────────

  const handleSend = async () => {
    if (!subject.trim()) {
      toast.error('Veuillez saisir un objet.');
      return;
    }
    if (!body.trim()) {
      toast.error('Veuillez saisir un message.');
      return;
    }
    if (!allClients && selectedStatuses.length === 0) {
      toast.error('Veuillez sélectionner au moins un statut ou activer "Tous les clients".');
      return;
    }

    setSending(true);
    setProgress({ current: 0, total: 0 });

    try {
      // 1. Fetch matching registrations (up to BATCH_SIZE)
      const filter = buildStatusFilter();
      const result = await pb.collection('registrations').getList(1, BATCH_SIZE, {
        filter,
        $autoCancel: false,
      });

      const registrations = result.items;
      if (registrations.length === 0) {
        toast.info('Aucun destinataire trouvé avec ces critères.');
        setSending(false);
        return;
      }

      // 2. Deduplicate by userId
      const seen = new Set();
      const uniqueUsers = registrations.reduce((acc, reg) => {
        const uid = reg.userId || reg.user;
        if (uid && !seen.has(uid)) {
          seen.add(uid);
          acc.push(uid);
        }
        return acc;
      }, []);

      const total = uniqueUsers.length;
      setProgress({ current: 0, total });

      let successCount = 0;
      let errorCount = 0;

      // 3. Send message + notification per user
      for (let i = 0; i < uniqueUsers.length; i++) {
        const userId = uniqueUsers[i];
        setProgress({ current: i + 1, total });

        try {
          // Create message
          await pb.collection('messages').create(
            {
              client_id: userId,
              sender: 'admin',
              contenu: `${subject}\n\n${body}`,
              read: false,
            },
            { $autoCancel: false }
          );

          // Create notification
          await pb.collection('notifications').create(
            {
              userId,
              title: subject,
              message: body,
              type: messageType,
              isRead: false,
            },
            { $autoCancel: false }
          );

          successCount++;
        } catch (err) {
          errorCount++;
          console.warn(`[Broadcast] Failed for user ${userId}:`, err);
        }
      }

      // 4. Add to local history
      const historyEntry = {
        id: Date.now(),
        subject,
        body,
        type: messageType,
        recipientCount: successCount,
        errorCount,
        sentAt: new Date(),
        statuses: allClients ? ['Tous'] : [...selectedStatuses],
      };
      setHistory((prev) => [historyEntry, ...prev].slice(0, 10));

      // 5. Success feedback
      if (errorCount === 0) {
        toast.success(`Message envoyé à ${successCount} client(s) avec succès.`);
      } else {
        toast.warning(
          `Envoyé à ${successCount} client(s). ${errorCount} erreur(s) ignorée(s).`
        );
      }

      // 6. Reset form
      setSubject('');
      setBody('');
      setMessageType('Information');
      setSelectedStatuses([]);
      setAllClients(true);
    } catch (e) {
      toast.error("Erreur lors de l'envoi du message groupé.");
      console.error('[Broadcast] send error:', e);
    } finally {
      setSending(false);
      setProgress({ current: 0, total: 0 });
    }
  };

  // ── Render ─────────────────────────────────────────────────────────────────

  const charsLeft = MAX_CHARS - body.length;
  const isFormValid =
    subject.trim() &&
    body.trim() &&
    (allClients || selectedStatuses.length > 0);

  return (
    <>
      <Helmet>
        <title>Messagerie groupée | SuperAdmin</title>
      </Helmet>

      <div className="p-6 space-y-6 max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg" style={{ backgroundColor: '#3A0E14' }}>
            <MessageSquare className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold" style={{ color: '#3A0E14' }}>
              Messagerie groupée
            </h1>
            <p className="text-sm text-gray-500">
              Envoyez un message à un groupe de clients en une seule action
            </p>
          </div>
        </div>

        {/* Main form */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Recipients */}
          <Card className="border-gray-200 lg:col-span-1">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2" style={{ color: '#3A0E14' }}>
                <Users className="w-4 h-4" />
                Filtrer les destinataires
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* All clients toggle */}
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-gray-700">
                  Tous les clients
                </label>
                <Switch
                  checked={allClients}
                  onCheckedChange={(v) => {
                    setAllClients(v);
                    if (v) setSelectedStatuses([]);
                  }}
                  style={allClients ? { backgroundColor: '#8B1A1A' } : {}}
                />
              </div>

              {/* Status checkboxes */}
              {!allClients && (
                <div className="space-y-2 pt-2 border-t border-gray-100">
                  <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">
                    Filtrer par statut
                  </p>
                  {STATUS_OPTIONS.map((opt) => (
                    <label
                      key={opt.value}
                      className="flex items-center gap-2 cursor-pointer group"
                    >
                      <Checkbox
                        checked={selectedStatuses.includes(opt.value)}
                        onCheckedChange={() => toggleStatus(opt.value)}
                        className="border-gray-300 data-[state=checked]:bg-[#8B1A1A] data-[state=checked]:border-[#8B1A1A]"
                      />
                      <span className="text-sm text-gray-700 group-hover:text-gray-900">
                        {opt.label}
                      </span>
                    </label>
                  ))}
                </div>
              )}

              {/* Recipient count preview */}
              <div
                className="rounded-lg p-3 text-center border"
                style={{ backgroundColor: '#3A0E14' + '10', borderColor: '#3A0E14' + '30' }}
              >
                {countLoading ? (
                  <div className="flex items-center justify-center gap-2 text-gray-500">
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span className="text-sm">Calcul…</span>
                  </div>
                ) : (
                  <>
                    <p className="text-2xl font-bold" style={{ color: '#3A0E14' }}>
                      {recipientCount ?? '–'}
                    </p>
                    <p className="text-xs text-gray-500 mt-0.5">client(s) sélectionné(s)</p>
                  </>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Right: Message composer */}
          <Card className="border-gray-200 lg:col-span-2">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2" style={{ color: '#3A0E14' }}>
                <Send className="w-4 h-4" />
                Composer le message
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Type */}
              <div>
                <label className="text-sm font-medium text-gray-700 mb-1.5 block">
                  Type de message
                </label>
                <Select value={messageType} onValueChange={setMessageType}>
                  <SelectTrigger className="h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {MESSAGE_TYPES.map((t) => (
                      <SelectItem key={t.value} value={t.value}>
                        {t.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Subject */}
              <div>
                <label className="text-sm font-medium text-gray-700 mb-1.5 block">
                  Objet <span className="text-red-500">*</span>
                </label>
                <Input
                  placeholder="Objet du message…"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  maxLength={200}
                  className="h-9"
                />
              </div>

              {/* Body */}
              <div>
                <label className="text-sm font-medium text-gray-700 mb-1.5 block">
                  Message <span className="text-red-500">*</span>
                </label>
                <Textarea
                  placeholder="Rédigez votre message ici…"
                  value={body}
                  onChange={(e) => {
                    if (e.target.value.length <= MAX_CHARS) setBody(e.target.value);
                  }}
                  rows={7}
                  className="resize-none"
                />
                <p className={`text-xs mt-1 text-right ${charsLeft < 100 ? 'text-red-500' : 'text-gray-400'}`}>
                  {charsLeft} caractère(s) restant(s)
                </p>
              </div>

              {/* Progress bar */}
              {sending && progress.total > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm text-gray-600">
                    <span className="flex items-center gap-2">
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      Envoi en cours…
                    </span>
                    <span className="font-medium">
                      {progress.current} / {progress.total}
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="h-2 rounded-full transition-all duration-300"
                      style={{
                        width: `${(progress.current / progress.total) * 100}%`,
                        backgroundColor: '#8B1A1A',
                      }}
                    />
                  </div>
                </div>
              )}

              {/* Send button */}
              <Button
                onClick={handleSend}
                disabled={sending || !isFormValid}
                className="w-full text-white font-semibold"
                style={{ backgroundColor: sending || !isFormValid ? undefined : '#8B1A1A' }}
              >
                {sending ? (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                    Envoi en cours…
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-2" />
                    Envoyer à {recipientCount ?? '…'} client(s)
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Broadcast history */}
        <Card className="border-gray-200">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2" style={{ color: '#3A0E14' }}>
              <Clock className="w-4 h-4" />
              Historique des envois récents
            </CardTitle>
            <CardDescription className="text-xs text-gray-400">
              Les 10 derniers envois de cette session
            </CardDescription>
          </CardHeader>
          <CardContent>
            {history.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-gray-400 gap-2">
                <Inbox className="w-8 h-8 opacity-40" />
                <p className="text-sm">Aucun envoi effectué dans cette session</p>
              </div>
            ) : (
              <div className="space-y-3">
                {history.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-start justify-between gap-4 p-3 rounded-lg border border-gray-100 bg-gray-50/50"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-medium text-sm text-gray-800 truncate">
                          {entry.subject}
                        </p>
                        <TypeBadge type={entry.type} />
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5 truncate">
                        {entry.statuses.join(', ')}
                      </p>
                      <p className="text-xs text-gray-400 mt-1 line-clamp-1">
                        {entry.body}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="flex items-center gap-1 text-green-700 justify-end">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span className="text-xs font-medium">{entry.recipientCount} envoyés</span>
                      </div>
                      {entry.errorCount > 0 && (
                        <div className="flex items-center gap-1 text-red-500 justify-end mt-0.5">
                          <AlertCircle className="w-3.5 h-3.5" />
                          <span className="text-xs">{entry.errorCount} erreur(s)</span>
                        </div>
                      )}
                      <p className="text-xs text-gray-400 mt-1">
                        {entry.sentAt.toLocaleTimeString('fr-FR', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
