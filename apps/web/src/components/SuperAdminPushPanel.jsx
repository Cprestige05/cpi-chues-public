
import React, { useState, useEffect, useCallback } from 'react';
import {
  Bell, Send, Users, RefreshCw, Loader2, CheckCircle2, AlertTriangle
} from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import PushNotificationManager from '@/components/PushNotificationManager.jsx';

const API_BASE = '/hcgi/api';
const API_KEY = import.meta.env.VITE_API_SECRET_KEY || '';

// ─── Component ────────────────────────────────────────────────────────────────

const SuperAdminPushPanel = () => {
  // ── Subscriptions count state ─────────────────────────────────────────────
  const [subCount, setSubCount] = useState(null);
  const [countLoading, setCountLoading] = useState(false);

  // ── Send notification state ───────────────────────────────────────────────
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [targetUserId, setTargetUserId] = useState('all_admins');
  const [url, setUrl] = useState('/dashboard');
  const [sendLoading, setSendLoading] = useState(false);
  const [sendResult, setSendResult] = useState(null); // { sent, failed, message }

  // ── Fetch subscriptions count ─────────────────────────────────────────────

  const fetchCount = useCallback(async () => {
    setCountLoading(true);
    try {
      const res = await fetch(`${API_BASE}/push/subscriptions-count`, {
        headers: { 'x-api-key': API_KEY },
      });
      if (res.ok) {
        const data = await res.json();
        setSubCount(data.count ?? 0);
      } else {
        setSubCount(null);
      }
    } catch (err) {
      console.warn('[SuperAdminPushPanel] Failed to fetch subscription count:', err);
      setSubCount(null);
    } finally {
      setCountLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCount();
  }, [fetchCount]);

  // ── Send push notification ────────────────────────────────────────────────

  const handleSend = async (e) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) {
      toast.error('Le titre et le message sont requis');
      return;
    }

    setSendLoading(true);
    setSendResult(null);

    try {
      const res = await fetch(`${API_BASE}/push/send`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': API_KEY,
        },
        body: JSON.stringify({
          userId: targetUserId.trim() || 'all_admins',
          title: title.trim(),
          body: body.trim(),
          url: url.trim() || '/dashboard',
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Erreur lors de l\'envoi');
      }

      setSendResult(data);

      if (data.sent > 0) {
        toast.success(`Notification envoyée à ${data.sent} abonné${data.sent > 1 ? 's' : ''}`);
      } else {
        toast.info(data.message || 'Aucune notification envoyée');
      }

      // Reset form
      setTitle('');
      setBody('');
      setUrl('/dashboard');
      setTargetUserId('all_admins');
    } catch (err) {
      console.warn('[SuperAdminPushPanel] Send failed:', err);
      toast.error(err.message || 'Erreur lors de l\'envoi de la notification');
    } finally {
      setSendLoading(false);
    }
  };

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <Card className="border-[#C8A96E]/30 shadow-sm">
      {/* Header */}
      <CardHeader className="pb-4 border-b border-border/50">
        <CardTitle className="text-base font-bold text-foreground flex items-center gap-2">
          <div className="p-2 bg-[#C8A96E]/10 rounded-lg">
            <Bell size={16} className="text-[#C8A96E]" />
          </div>
          Notifications Push
        </CardTitle>
      </CardHeader>

      <CardContent className="pt-5 space-y-6">

        {/* ── Stats row ── */}
        <div className="grid grid-cols-2 gap-3">
          {/* Active subscriptions */}
          <div className="bg-muted/30 rounded-xl p-4 border border-border flex flex-col gap-1">
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <Users size={11} /> Abonnés actifs
            </p>
            <div className="flex items-end justify-between">
              <p className="text-3xl font-bold text-[#8B1A1A]">
                {countLoading ? (
                  <Loader2 size={22} className="animate-spin text-[#C8A96E]" />
                ) : subCount !== null ? subCount : '—'}
              </p>
              <button
                onClick={fetchCount}
                disabled={countLoading}
                className="text-xs text-[#C8A96E] hover:text-[#8B1A1A] transition-colors disabled:opacity-40"
                title="Rafraîchir"
              >
                <RefreshCw size={13} className={countLoading ? 'animate-spin' : ''} />
              </button>
            </div>
          </div>

          {/* Your own notifications */}
          <div className="bg-[#C8A96E]/5 rounded-xl p-4 border border-[#C8A96E]/20 flex flex-col gap-2">
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <Bell size={11} /> Vos notifications
            </p>
            <PushNotificationManager />
          </div>
        </div>

        {/* ── Send notification form ── */}
        <form onSubmit={handleSend} className="space-y-4">
          <p className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Send size={14} className="text-[#C8A96E]" />
            Envoyer une notification test
          </p>

          {/* Target */}
          <div>
            <label className="text-xs font-medium text-muted-foreground block mb-1">
              Destinataire (userId ou &quot;all_admins&quot;)
            </label>
            <input
              type="text"
              value={targetUserId}
              onChange={(e) => setTargetUserId(e.target.value)}
              placeholder="all_admins"
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#C8A96E]/50 focus:border-[#C8A96E]"
            />
            <p className="text-[11px] text-muted-foreground mt-1">
              Utilisez <code className="bg-muted px-1 rounded">all_admins</code> pour notifier tous les admins, ou collez un userId PocketBase.
            </p>
          </div>

          {/* Title */}
          <div>
            <label className="text-xs font-medium text-muted-foreground block mb-1">
              Titre <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Nouveau document disponible"
              required
              maxLength={100}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#C8A96E]/50 focus:border-[#C8A96E]"
            />
          </div>

          {/* Body */}
          <div>
            <label className="text-xs font-medium text-muted-foreground block mb-1">
              Message <span className="text-red-500">*</span>
            </label>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Ex: Votre dossier a été mis à jour"
              required
              maxLength={200}
              rows={2}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#C8A96E]/50 focus:border-[#C8A96E] resize-none"
            />
          </div>

          {/* URL */}
          <div>
            <label className="text-xs font-medium text-muted-foreground block mb-1">
              URL de destination
            </label>
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="/dashboard"
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#C8A96E]/50 focus:border-[#C8A96E]"
            />
          </div>

          {/* Result */}
          {sendResult && (
            <div className={`flex items-start gap-2 rounded-lg p-3 text-xs border ${
              sendResult.sent > 0
                ? 'bg-green-50 border-green-200 text-green-800'
                : 'bg-amber-50 border-amber-200 text-amber-800'
            }`}>
              {sendResult.sent > 0 ? (
                <CheckCircle2 size={14} className="shrink-0 mt-0.5 text-green-600" />
              ) : (
                <AlertTriangle size={14} className="shrink-0 mt-0.5 text-amber-600" />
              )}
              <span>
                {sendResult.sent > 0
                  ? `Envoyé à ${sendResult.sent} abonné${sendResult.sent > 1 ? 's' : ''}`
                  : sendResult.message || 'Aucune notification envoyée'}
                {sendResult.failed > 0 && ` · ${sendResult.failed} échec${sendResult.failed > 1 ? 's' : ''}`}
              </span>
            </div>
          )}

          {/* Submit */}
          <Button
            type="submit"
            disabled={sendLoading || !title.trim() || !body.trim()}
            className="gap-2 bg-[#8B1A1A] hover:bg-[#7a1515] text-white w-full sm:w-auto"
            size="sm"
          >
            {sendLoading ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Send size={14} />
            )}
            {sendLoading ? 'Envoi en cours…' : 'Envoyer la notification'}
          </Button>
        </form>

      </CardContent>
    </Card>
  );
};

export default SuperAdminPushPanel;
