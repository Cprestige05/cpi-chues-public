
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Helmet } from 'react-helmet';
import pb from '@/lib/pocketbaseClient.js';
import { useAuth } from '@/contexts/AuthContext.jsx';
import {
  Send, User, MessageCircle, Loader2, AlertCircle, RefreshCw,
  Paperclip, X, FileText, Check, CheckCheck
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { logDebug, logError, logPermissionError } from '@/lib/debugUtils.js';

// ─── Helpers ──────────────────────────────────────────────────────────────────
const formatTime = (dateStr) => {
  const date = new Date(dateStr);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today.getTime() - 86400000);
  const msgDay = new Date(date.getFullYear(), date.getMonth(), date.getDate());

  const hhmm = date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

  if (msgDay.getTime() === today.getTime()) return hhmm;
  if (msgDay.getTime() === yesterday.getTime()) return `Hier ${hhmm}`;
  return date.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }) + ` ${hhmm}`;
};

const formatDateSeparator = (dateStr) => {
  const date = new Date(dateStr);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today.getTime() - 86400000);
  const msgDay = new Date(date.getFullYear(), date.getMonth(), date.getDate());

  if (msgDay.getTime() === today.getTime()) return "Aujourd'hui";
  if (msgDay.getTime() === yesterday.getTime()) return 'Hier';
  return date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
};

const getDateKey = (dateStr) => {
  const d = new Date(dateStr);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};

const isImageFile = (filename) => {
  if (!filename) return false;
  return /\.(jpg|jpeg|png|gif|webp|bmp|svg)$/i.test(filename);
};

// ─── Typing Indicator ─────────────────────────────────────────────────────────
const TypingIndicator = () => (
  <div className="flex gap-3 items-end">
    <div className="w-8 h-8 shrink-0 rounded-full bg-secondary text-secondary-foreground flex items-center justify-center text-xs font-bold">
      CPI
    </div>
    <div className="bg-white border border-border rounded-2xl rounded-bl-sm px-4 py-3 shadow-sm">
      <div className="flex gap-1 items-center h-4">
        {[0, 1, 2].map(i => (
          <span
            key={i}
            className="w-1.5 h-1.5 rounded-full bg-muted-foreground/60 animate-bounce"
            style={{ animationDelay: `${i * 0.15}s`, animationDuration: '0.8s' }}
          />
        ))}
      </div>
    </div>
  </div>
);

// ─── Message Bubble ───────────────────────────────────────────────────────────
const MessageBubble = ({ msg, isClient }) => {
  const fileUrl = msg.file ? pb.files.getUrl(msg, msg.file) : null;

  return (
    <div className={`flex gap-3 ${isClient ? 'flex-row-reverse' : 'flex-row'} items-end`}>
      <div className={`w-8 h-8 shrink-0 rounded-full flex items-center justify-center text-xs ${
        isClient ? 'bg-[#8B1A1A] text-white' : 'bg-secondary text-secondary-foreground font-bold'
      }`}>
        {isClient ? <User size={14} /> : 'CPI'}
      </div>

      <div className={`flex flex-col max-w-[72%] ${isClient ? 'items-end' : 'items-start'}`}>
        <div className={`px-4 py-2.5 ${
          isClient
            ? 'bg-[#8B1A1A] text-white rounded-2xl rounded-br-sm'
            : 'bg-white border border-border text-foreground shadow-sm rounded-2xl rounded-bl-sm'
        }`}>
          {/* Text content */}
          {msg.contenu && (
            <p className="text-sm whitespace-pre-wrap leading-relaxed">{msg.contenu}</p>
          )}

          {/* File attachment */}
          {fileUrl && (
            <div className="mt-2">
              {isImageFile(msg.file) ? (
                <a href={fileUrl} target="_blank" rel="noreferrer">
                  <img
                    src={fileUrl}
                    alt="Pièce jointe"
                    className="rounded-lg max-w-full max-h-48 object-cover border border-white/20"
                    loading="lazy"
                  />
                </a>
              ) : (
                <a
                  href={fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                    isClient
                      ? 'bg-white/10 hover:bg-white/20 text-white'
                      : 'bg-muted hover:bg-muted/80 text-foreground'
                  }`}
                >
                  <FileText size={14} />
                  {msg.file}
                </a>
              )}
            </div>
          )}
        </div>

        {/* Time + read receipts */}
        <div className={`flex items-center gap-1 mt-1 px-1 ${isClient ? 'flex-row-reverse' : ''}`}>
          <span className="text-[10px] text-muted-foreground">{formatTime(msg.created)}</span>
          {isClient && (
            <span className="text-[10px] text-muted-foreground">
              {msg.read ? <CheckCheck size={12} className="text-[#C8A96E]" /> : <Check size={12} />}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

// ─── Main Component ───────────────────────────────────────────────────────────
const ClientMessagesPage = () => {
  const { currentUser } = useAuth();
  const [messages, setMessages]       = useState([]);
  const [newMessage, setNewMessage]   = useState('');
  const [loading, setLoading]         = useState(true);
  const [error, setError]             = useState(null);
  const [sending, setSending]         = useState(false);
  const [adminTyping, setAdminTyping] = useState(false);
  const [attachedFile, setAttachedFile] = useState(null); // File object
  const messagesEndRef  = useRef(null);
  const fileInputRef    = useRef(null);
  const textareaRef     = useRef(null);
  const typingTimerRef  = useRef(null);

  // Auto-resize textarea
  const adjustTextarea = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const maxH = 4 * 24 + 24; // ~4 lines
    el.style.height = Math.min(el.scrollHeight, maxH) + 'px';
  };

  const fetchMessages = useCallback(async () => {
    if (!currentUser) return;
    logDebug('ClientMessagesPage', `Fetching messages for client ${currentUser.id}`);
    setLoading(true);
    setError(null);
    try {
      const records = await pb.collection('messages').getFullList({
        filter: `client_id = "${currentUser.id}"`,
        sort: 'created',
        $autoCancel: false
      });
      logDebug('ClientMessagesPage', `Fetched ${records.length} messages`);
      setMessages(records);

      // Mark unread admin messages as read
      const unread = records.filter(m => m.sender === 'admin' && !m.read);
      unread.forEach(m => {
        pb.collection('messages').update(m.id, { read: true }, { $autoCancel: false }).catch(() => {});
      });
    } catch (err) {
      logPermissionError('ClientMessagesPage', err);
      setError("Impossible de charger vos messages. Veuillez réessayer.");
    } finally {
      setLoading(false);
    }
  }, [currentUser]);

  useEffect(() => {
    fetchMessages();

    let unsub;
    pb.collection('messages').subscribe('*', (e) => {
      if (e.record.client_id !== currentUser?.id) return;

      setMessages(prev => {
        const exists = prev.find(m => m.id === e.record.id);
        if (e.action === 'delete') return prev.filter(m => m.id !== e.record.id);
        if (exists) return prev.map(m => m.id === e.record.id ? e.record : m);
        return [...prev, e.record];
      });

      // Show typing indicator briefly on any new message arriving
      if (e.action === 'create' && e.record.sender === 'admin') {
        setAdminTyping(true);
        clearTimeout(typingTimerRef.current);
        typingTimerRef.current = setTimeout(() => setAdminTyping(false), 1500);

        // Mark as read immediately
        pb.collection('messages').update(e.record.id, { read: true }, { $autoCancel: false }).catch(() => {});
      }
    }).then(u => { unsub = u; }).catch(e => {
      logError('ClientMessagesPage', 'Failed to subscribe to messages', e);
    });

    return () => {
      clearTimeout(typingTimerRef.current);
      if (unsub) unsub();
      else pb.collection('messages').unsubscribe('*').catch(() => {});
    };
  }, [currentUser]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, adminTyping]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if ((!newMessage.trim() && !attachedFile) || !currentUser) return;

    setSending(true);
    try {
      if (attachedFile) {
        const formData = new FormData();
        formData.append('client_id', currentUser.id);
        formData.append('sender', 'client');
        formData.append('contenu', newMessage.trim());
        formData.append('read', 'false');
        formData.append('file', attachedFile);
        await pb.collection('messages').create(formData, { $autoCancel: false });
      } else {
        await pb.collection('messages').create({
          client_id: currentUser.id,
          sender: 'client',
          contenu: newMessage.trim(),
          read: false,
        }, { $autoCancel: false });
      }
      setNewMessage('');
      setAttachedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    } catch (err) {
      logError('ClientMessagesPage', 'Error sending message', err);
    } finally {
      setSending(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) setAttachedFile(file);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage(e);
    }
  };

  // Group messages by date
  const groupedMessages = messages.reduce((acc, msg) => {
    const key = getDateKey(msg.created);
    if (!acc[key]) acc[key] = { label: formatDateSeparator(msg.created), msgs: [] };
    acc[key].msgs.push(msg);
    return acc;
  }, {});

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center animate-in fade-in duration-500">
        <AlertCircle className="w-12 h-12 text-destructive mb-4" />
        <h2 className="text-2xl font-bold mb-2">Erreur de chargement</h2>
        <p className="text-muted-foreground mb-6">{error}</p>
        <Button onClick={fetchMessages} className="gap-2">
          <RefreshCw size={16} /> Réessayer
        </Button>
      </div>
    );
  }

  const charCount = newMessage.length;

  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col animate-in fade-in duration-500">
      <Helmet>
        <title>Messagerie | CPI Immobilier</title>
      </Helmet>

      <div className="mb-6 shrink-0">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Messagerie</h1>
        <p className="text-muted-foreground mt-2">Échangez directement avec votre conseiller CPI.</p>
      </div>

      <Card className="flex-1 flex flex-col overflow-hidden border-border shadow-sm">
        {/* Messages area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-2 bg-muted/10">
          {loading ? (
            <div className="space-y-4">
              <Skeleton className="h-16 w-3/4 rounded-2xl rounded-tl-sm" />
              <Skeleton className="h-16 w-3/4 ml-auto rounded-2xl rounded-tr-sm" />
              <Skeleton className="h-24 w-3/4 rounded-2xl rounded-tl-sm" />
            </div>
          ) : messages.length === 0 ? (
            <div className="flex flex-col h-full items-center justify-center text-center text-muted-foreground">
              <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
                <MessageCircle size={32} />
              </div>
              <p className="font-medium text-foreground text-lg">Aucun message</p>
              <p className="text-sm mt-1 max-w-sm">
                Envoyez un message ci-dessous pour démarrer la conversation avec notre équipe.
              </p>
            </div>
          ) : (
            <>
              {Object.values(groupedMessages).map((group, gi) => (
                <div key={gi} className="space-y-3">
                  {/* Date separator */}
                  <div className="flex items-center gap-3 py-2">
                    <div className="flex-1 h-px bg-border" />
                    <span className="text-xs text-muted-foreground font-medium px-2 shrink-0">
                      {group.label}
                    </span>
                    <div className="flex-1 h-px bg-border" />
                  </div>

                  {group.msgs.map((msg) => (
                    <MessageBubble key={msg.id} msg={msg} isClient={msg.sender === 'client'} />
                  ))}
                </div>
              ))}

              {/* Typing indicator */}
              {adminTyping && (
                <div className="pt-2">
                  <TypingIndicator />
                </div>
              )}
            </>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input area */}
        <div className="p-4 bg-card border-t border-border space-y-2">
          {/* File preview chip */}
          {attachedFile && (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-muted rounded-lg w-fit max-w-full">
              <FileText size={14} className="text-muted-foreground shrink-0" />
              <span className="text-xs text-foreground truncate max-w-[200px]">{attachedFile.name}</span>
              <button
                type="button"
                onClick={() => {
                  setAttachedFile(null);
                  if (fileInputRef.current) fileInputRef.current.value = '';
                }}
                className="text-muted-foreground hover:text-destructive transition-colors ml-1"
              >
                <X size={12} />
              </button>
            </div>
          )}

          <form onSubmit={handleSendMessage} className="flex gap-2 items-end">
            {/* Hidden file input */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,.pdf,.doc,.docx,.xls,.xlsx"
              className="hidden"
              onChange={handleFileChange}
            />

            {/* Paperclip button */}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="shrink-0 text-muted-foreground hover:text-foreground"
              onClick={() => fileInputRef.current?.click()}
              disabled={sending}
              title="Joindre un fichier"
            >
              <Paperclip size={18} />
            </Button>

            {/* Auto-expand textarea */}
            <div className="flex-1 relative">
              <textarea
                ref={textareaRef}
                value={newMessage}
                onChange={(e) => {
                  setNewMessage(e.target.value);
                  adjustTextarea();
                }}
                onKeyDown={handleKeyDown}
                placeholder="Écrivez votre message... (Entrée pour envoyer, Maj+Entrée pour saut de ligne)"
                className="w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 overflow-hidden"
                rows={1}
                style={{ minHeight: '40px' }}
                disabled={sending || loading}
              />
              {charCount > 200 && (
                <span className={`absolute bottom-1 right-2 text-[10px] font-medium ${charCount > 500 ? 'text-destructive' : 'text-muted-foreground'}`}>
                  {charCount}
                </span>
              )}
            </div>

            <Button
              type="submit"
              disabled={(!newMessage.trim() && !attachedFile) || sending || loading}
              className="shrink-0 px-4 bg-[#8B1A1A] hover:bg-[#6d1414]"
            >
              {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </Button>
          </form>
        </div>
      </Card>
    </div>
  );
};

export default ClientMessagesPage;
