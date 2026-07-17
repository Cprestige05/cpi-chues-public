
import React, { useState, useEffect, useCallback } from 'react';
import { Helmet } from 'react-helmet';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MessageSquare, Search, Plus, RefreshCw, Clock, CheckCircle2,
  XCircle, AlertTriangle, Send, Paperclip, User, Filter,
  TrendingUp, Inbox, MoreHorizontal, Star, Tag, ArrowRight
} from 'lucide-react';
import pb from '@/lib/pocketbaseClient.js';
import { useAuth } from '@/contexts/AuthContext.jsx';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';

const BURGUNDY = '#8B1A1A';
const GOLD = '#C8A96E';

const TICKET_STATUSES = [
  { key: 'ouvert',       label: 'Ouvert',       color: '#3b82f6', bg: '#eff6ff' },
  { key: 'en_cours',     label: 'En cours',     color: '#f59e0b', bg: '#fffbeb' },
  { key: 'resolu',       label: 'Résolu',       color: '#10b981', bg: '#f0fdf4' },
  { key: 'ferme',        label: 'Fermé',        color: '#6b7280', bg: '#f9fafb' },
];
const TICKET_PRIORITIES = [
  { key: 'faible',  label: 'Faible',  color: '#6b7280' },
  { key: 'normal',  label: 'Normal',  color: '#3b82f6' },
  { key: 'urgent',  label: 'Urgent',  color: '#f59e0b' },
  { key: 'critique',label: 'Critique',color: '#ef4444' },
];
const STATUS_MAP = Object.fromEntries(TICKET_STATUSES.map(s => [s.key, s]));
const PRIORITY_MAP = Object.fromEntries(TICKET_PRIORITIES.map(p => [p.key, p]));

const MOCK_TICKETS = [];

function StatusBadge({ status }) {
  const cfg = STATUS_MAP[status] || { color: '#6b7280', bg: '#f9fafb', label: status };
  return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium" style={{ color: cfg.color, background: cfg.bg }}>{cfg.label}</span>;
}

function PriorityDot({ priority }) {
  const cfg = PRIORITY_MAP[priority] || { color: '#6b7280', label: priority };
  return <span className="inline-flex items-center gap-1 text-xs" style={{ color: cfg.color }}>
    <span className="w-2 h-2 rounded-full" style={{ background: cfg.color }} />{cfg.label}
  </span>;
}

function KpiCard({ icon: Icon, label, value, color, loading }) {
  return (
    <Card className="shadow-sm border-gray-100">
      <CardContent className="p-5">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl" style={{ background: `${color}15` }}>
            <Icon size={18} style={{ color }} />
          </div>
          <div>
            {loading ? <Skeleton className="h-7 w-10 mb-1" /> : <div className="text-2xl font-bold text-gray-900">{value}</div>}
            <div className="text-xs text-gray-500">{label}</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function SuperAdminSupportPage() {
  const { currentUser } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selected, setSelected] = useState(null);
  const [reply, setReply] = useState('');
  const [messages, setMessages] = useState([]);
  const [showNewTicket, setShowNewTicket] = useState(false);
  const [newTicket, setNewTicket] = useState({ subject: '', client: '', client_email: '', category: 'Général', priority: 'normal', description: '' });
  const [savingReply, setSavingReply] = useState(false);

  const mapTicket = (t) => ({
    id: t.id,
    subject: t.subject || 'Sans sujet',
    client: t.client_name || 'Inconnu',
    client_email: t.client_email || '',
    status: t.status || 'ouvert',
    priority: t.priority || 'normal',
    category: t.category || 'Général',
    description: t.description || '',
    responses: Array.isArray(t.responses) ? t.responses : [],
    created: t.created,
    messages: (Array.isArray(t.responses) ? t.responses.length : 0) + 1,
  });

  const loadTickets = useCallback(async () => {
    setLoading(true);
    try {
      const result = await pb.collection('support_tickets').getList(1, 100, {
        sort: '-created',
        $autoCancel: false,
      });
      setTickets(result.items.map(mapTicket));
    } catch {
      setTickets([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadTickets(); }, [loadTickets]);

  const filtered = tickets.filter(t => {
    const matchSearch = !search.trim() || t.subject.toLowerCase().includes(search.toLowerCase()) || t.client.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'all' || t.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const kpis = {
    total: tickets.length,
    ouverts: tickets.filter(t => t.status === 'ouvert').length,
    enCours: tickets.filter(t => t.status === 'en_cours').length,
    resolus: tickets.filter(t => t.status === 'resolu').length,
  };

  const openTicket = (t) => {
    setSelected(t);
    const initMsg = { id: 'init', author: t.client, text: (t.description || t.subject) + (t.description ? '' : '\n\nBonjour, j\'ai besoin d\'aide.'), time: new Date(t.created), isUser: true };
    setMessages([initMsg, ...(t.responses || []).map((r, i) => ({
      id: `r-${i}`, author: r.author || 'Support CPI', text: r.text,
      time: new Date(r.time || t.created), isUser: r.isUser ?? false,
    }))]);
  };

  const sendReply = useCallback(async () => {
    if (!reply.trim() || !selected) return;
    const newMsg = {
      author: currentUser?.name || currentUser?.email || 'Support CPI',
      text: reply,
      time: new Date().toISOString(),
      isUser: false,
    };
    const updatedResponses = [...(selected.responses || []), newMsg];
    setSavingReply(true);
    try {
      await pb.collection('support_tickets').update(selected.id, {
        responses: updatedResponses,
        messages_count: updatedResponses.length + 1,
      }, { $autoCancel: false });
      const updated = { ...selected, responses: updatedResponses, messages: updatedResponses.length + 1 };
      setSelected(updated);
      setTickets(prev => prev.map(t => t.id === selected.id ? updated : t));
      setMessages(prev => [...prev, { id: Date.now().toString(), ...newMsg, time: new Date(newMsg.time) }]);
    } catch {
      setMessages(prev => [...prev, { id: Date.now().toString(), ...newMsg, time: new Date(newMsg.time) }]);
    } finally {
      setSavingReply(false);
    }
    setReply('');
  }, [reply, selected, currentUser]);

  const updateTicketStatus = useCallback(async (id, status) => {
    try {
      await pb.collection('support_tickets').update(id, { status }, { $autoCancel: false });
    } catch { /* ignore */ }
    setTickets(prev => prev.map(t => t.id === id ? { ...t, status } : t));
    if (selected?.id === id) setSelected(prev => ({ ...prev, status }));
  }, [selected]);

  const submitNewTicket = useCallback(async () => {
    if (!newTicket.subject) return;
    const payload = {
      subject: newTicket.subject,
      client_name: newTicket.client,
      client_email: newTicket.client_email || '',
      status: 'ouvert',
      priority: newTicket.priority,
      category: newTicket.category,
      description: newTicket.description,
      responses: [],
      messages_count: 1,
    };
    try {
      await pb.collection('support_tickets').create(payload, { $autoCancel: false });
      await loadTickets();
    } catch {
      setTickets(prev => [{ id: Date.now().toString(), ...payload, client: payload.client_name, created: new Date().toISOString(), messages: 1 }, ...prev]);
    }
    setNewTicket({ subject: '', client: '', client_email: '', category: 'Général', priority: 'normal', description: '' });
    setShowNewTicket(false);
  }, [newTicket, loadTickets]);

  return (
    <div className="min-h-screen bg-gray-50/60 pb-12">
      <Helmet><title>Support | CPI SuperAdmin</title></Helmet>

      <div className="px-6 pt-6 pb-4">
        <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <div className="p-2 rounded-xl" style={{ background: `${BURGUNDY}15` }}>
                  <MessageSquare size={18} style={{ color: BURGUNDY }} />
                </div>
                <h1 className="text-xl font-bold text-gray-900">Support Client</h1>
              </div>
              <p className="text-sm text-gray-500">Tickets d'assistance et messages des clients</p>
            </div>
            <Button size="sm" className="gap-2 text-white" style={{ background: BURGUNDY }}
              onClick={() => setShowNewTicket(true)}>
              <Plus size={14} /> Nouveau ticket
            </Button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
            <KpiCard icon={Inbox}       label="Total tickets"   value={kpis.total}    color={BURGUNDY} loading={loading} />
            <KpiCard icon={AlertTriangle} label="Ouverts"       value={kpis.ouverts}  color="#3b82f6"  loading={loading} />
            <KpiCard icon={Clock}        label="En cours"       value={kpis.enCours}  color="#f59e0b"  loading={loading} />
            <KpiCard icon={CheckCircle2} label="Résolus"        value={kpis.resolus}  color="#10b981"  loading={loading} />
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <Input placeholder="Rechercher un ticket, client..." value={search} onChange={e => setSearch(e.target.value)}
                className="pl-9 h-9 text-sm bg-white" />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-44 h-9 text-sm bg-white">
                <SelectValue placeholder="Tous les statuts" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les statuts</SelectItem>
                {TICKET_STATUSES.map(s => <SelectItem key={s.key} value={s.key}>{s.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </motion.div>
      </div>

      {/* Ticket list */}
      <div className="px-6">
        <div className="space-y-2">
          {loading ? (
            [1,2,3].map(i => <Skeleton key={i} className="h-20 rounded-xl" />)
          ) : filtered.length === 0 ? (
            <Card className="shadow-sm border-gray-100">
              <CardContent className="flex flex-col items-center justify-center py-16 text-gray-400">
                <MessageSquare size={40} className="mb-3 opacity-20" />
                <p className="text-sm font-medium">Aucun ticket trouvé</p>
                <p className="text-xs mt-1">Créez un premier ticket via le bouton "Nouveau ticket"</p>
              </CardContent>
            </Card>
          ) : filtered.map((t, i) => (
            <motion.div key={t.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
            >
              <div
                className={`bg-white rounded-xl border p-4 cursor-pointer hover:shadow-sm transition-all ${selected?.id === t.id ? 'border-[#8B1A1A] ring-1 ring-[#8B1A1A]/20' : 'border-gray-100 hover:border-gray-200'}`}
                onClick={() => openTicket(t)}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-semibold shrink-0 mt-0.5"
                      style={{ background: BURGUNDY }}>
                      {t.client.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="font-medium text-gray-800 text-sm truncate">{t.subject}</div>
                      <div className="text-xs text-gray-400 mt-0.5">{t.client} · {t.category}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <PriorityDot priority={t.priority} />
                    <StatusBadge status={t.status} />
                  </div>
                </div>
                <div className="flex items-center gap-3 mt-3 text-xs text-gray-400">
                  <span><Clock size={10} className="inline mr-1" />{new Date(t.created).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })}</span>
                  <span><MessageSquare size={10} className="inline mr-1" />{t.messages} message(s)</span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Chat panel */}
      <AnimatePresence>
        {selected && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/30 z-40 sm:hidden" onClick={() => setSelected(null)} />
            <motion.div initial={{ opacity: 0, x: 80 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 80 }}
              className="fixed inset-y-0 right-0 w-full sm:w-[460px] bg-white shadow-2xl z-50 flex flex-col">
              <div className="flex items-center justify-between p-4 border-b">
                <div>
                  <h2 className="font-semibold text-gray-800 text-sm truncate max-w-xs">{selected.subject}</h2>
                  <div className="flex items-center gap-2 mt-0.5">
                    <StatusBadge status={selected.status} />
                    <PriorityDot priority={selected.priority} />
                  </div>
                </div>
                <button onClick={() => setSelected(null)} className="p-1.5 rounded-lg hover:bg-gray-100">
                  <XCircle size={18} className="text-gray-400" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {messages.map(m => (
                  <div key={m.id} className={`flex ${m.isUser ? 'justify-start' : 'justify-end'}`}>
                    <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${m.isUser ? 'bg-gray-100 text-gray-700' : 'text-white'}`}
                      style={!m.isUser ? { background: BURGUNDY } : {}}>
                      <div className="font-medium text-xs mb-1 opacity-70">{m.author}</div>
                      <div className="whitespace-pre-wrap">{m.text}</div>
                      <div className="text-xs opacity-50 mt-1">{m.time.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-4 border-t">
                <div className="flex gap-2">
                  <div className="flex-1 relative">
                    <textarea
                      value={reply}
                      onChange={e => setReply(e.target.value)}
                      onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendReply(); }}}
                      placeholder="Répondre au ticket..."
                      rows={2}
                      className="w-full resize-none rounded-xl border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#8B1A1A]/20 focus:border-[#8B1A1A]"
                    />
                  </div>
                  <Button onClick={sendReply} disabled={!reply.trim() || savingReply} className="text-white self-end h-9 w-9 p-0 rounded-xl"
                    style={{ background: BURGUNDY }}>
                    <Send size={14} />
                  </Button>
                </div>
                <div className="flex gap-2 mt-2">
                  {['en_cours', 'resolu', 'ferme'].map(s => {
                    const cfg = STATUS_MAP[s];
                    return (
                      <button key={s}
                        onClick={() => updateTicketStatus(selected.id, s)}
                        className="text-xs px-2.5 py-1 rounded-full border transition-colors hover:opacity-80"
                        style={{ color: cfg.color, borderColor: `${cfg.color}30`, background: cfg.bg }}>
                        → {cfg.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* New ticket modal */}
      <AnimatePresence>
        {showNewTicket && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/40 z-50" onClick={() => setShowNewTicket(false)} />
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="fixed inset-x-4 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 top-1/2 -translate-y-1/2 sm:w-[480px] bg-white rounded-2xl shadow-2xl z-50 p-6">
              <h2 className="font-semibold text-gray-800 mb-4">Nouveau ticket de support</h2>
              <div className="space-y-3">
                <Input placeholder="Sujet du ticket *" value={newTicket.subject} onChange={e => setNewTicket(p => ({ ...p, subject: e.target.value }))} />
                <div className="grid grid-cols-2 gap-3">
                  <Input placeholder="Nom du client" value={newTicket.client} onChange={e => setNewTicket(p => ({ ...p, client: e.target.value }))} />
                  <Input placeholder="Email du client" value={newTicket.client_email} onChange={e => setNewTicket(p => ({ ...p, client_email: e.target.value }))} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Select value={newTicket.category} onValueChange={v => setNewTicket(p => ({ ...p, category: v }))}>
                    <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {['Général', 'Technique', 'Paiement', 'Documents', 'Suivi', 'Commercial'].map(c =>
                        <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <Select value={newTicket.priority} onValueChange={v => setNewTicket(p => ({ ...p, priority: v }))}>
                    <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {TICKET_PRIORITIES.map(p => <SelectItem key={p.key} value={p.key}>{p.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <textarea placeholder="Description du problème..." rows={3}
                  value={newTicket.description}
                  onChange={e => setNewTicket(p => ({ ...p, description: e.target.value }))}
                  className="w-full resize-none rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#8B1A1A]/20 focus:border-[#8B1A1A]" />
              </div>
              <div className="flex gap-2 mt-5">
                <Button variant="outline" className="flex-1" onClick={() => setShowNewTicket(false)}>Annuler</Button>
                <Button className="flex-1 text-white" style={{ background: BURGUNDY }} onClick={submitNewTicket}>
                  Créer le ticket
                </Button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
