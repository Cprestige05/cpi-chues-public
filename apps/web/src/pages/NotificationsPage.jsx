
import React, { useState, useEffect, useCallback } from 'react';
import { Helmet } from 'react-helmet';
import { useNavigate } from 'react-router-dom';
import {
  Bell, CheckCircle2, XCircle, AlertTriangle, Info, Check, X, Trash2, Loader2
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';
import pb from '@/lib/pocketbaseClient.js';
import { useAuth } from '@/contexts/AuthContext.jsx';
import { Button } from '@/components/ui/button';

const TABS = [
  { key: 'all',       label: 'Toutes' },
  { key: 'unread',    label: 'Non lues' },
  { key: 'success',   label: 'Documents' },
  { key: 'warning',   label: 'Statuts' },
  { key: 'info',      label: 'Informations' },
];

const typeConfig = {
  success: { icon: CheckCircle2, color: 'text-green-500',  bg: 'bg-green-50',  border: 'border-green-200' },
  error:   { icon: XCircle,      color: 'text-red-500',    bg: 'bg-red-50',    border: 'border-red-200'   },
  warning: { icon: AlertTriangle,color: 'text-orange-500', bg: 'bg-orange-50', border: 'border-orange-200'},
  info:    { icon: Info,          color: 'text-blue-500',   bg: 'bg-blue-50',   border: 'border-blue-200'  },
};

const getTypeConfig = (type) => typeConfig[type] || typeConfig.info;

const SkeletonRow = () => (
  <div className="p-6 flex gap-4 animate-pulse">
    <div className="w-10 h-10 rounded-full bg-muted shrink-0" />
    <div className="flex-1 space-y-2">
      <div className="h-4 bg-muted rounded w-1/3" />
      <div className="h-3 bg-muted rounded w-2/3" />
      <div className="h-3 bg-muted rounded w-1/5" />
    </div>
  </div>
);

const NotificationsPage = () => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');

  const fetchNotifications = useCallback(async () => {
    if (!currentUser) return;
    try {
      const res = await pb.collection('notifications').getFullList({
        filter: `userId = "${currentUser.id}"`,
        sort: '-created',
        $autoCancel: false,
      });
      setNotifications(res);
    } catch (err) {
      console.error('[NotificationsPage]', err);
    } finally {
      setLoading(false);
    }
  }, [currentUser]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  // Real-time subscription
  useEffect(() => {
    if (!currentUser) return;
    let unsub;
    pb.collection('notifications').subscribe('*', (e) => {
      if (e.record.userId !== currentUser.id) return;
      if (e.action === 'create') {
        setNotifications(prev => [e.record, ...prev]);
      } else if (e.action === 'update') {
        setNotifications(prev => prev.map(n => n.id === e.record.id ? e.record : n));
      } else if (e.action === 'delete') {
        setNotifications(prev => prev.filter(n => n.id !== e.record.id));
      }
    }).then(u => { unsub = u; }).catch(console.error);
    return () => {
      if (unsub) unsub();
      else pb.collection('notifications').unsubscribe('*').catch(() => {});
    };
  }, [currentUser]);

  const markAllAsRead = async () => {
    const unread = notifications.filter(n => !n.isRead);
    if (!unread.length) return;
    try {
      await Promise.all(
        unread.map(n => pb.collection('notifications').update(n.id, { isRead: true }, { $autoCancel: false }))
      );
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    } catch (e) {
      console.error(e);
    }
  };

  const deleteAllRead = async () => {
    const read = notifications.filter(n => n.isRead);
    if (!read.length) return;
    try {
      await Promise.all(
        read.map(n => pb.collection('notifications').delete(n.id, { $autoCancel: false }))
      );
      setNotifications(prev => prev.filter(n => !n.isRead));
    } catch (e) {
      console.error(e);
    }
  };

  const markAsRead = async (notif) => {
    if (notif.isRead) return;
    try {
      await pb.collection('notifications').update(notif.id, { isRead: true }, { $autoCancel: false });
      setNotifications(prev => prev.map(n => n.id === notif.id ? { ...n, isRead: true } : n));
    } catch (e) {
      console.error(e);
    }
  };

  const deleteOne = async (e, id) => {
    e.stopPropagation();
    try {
      await pb.collection('notifications').delete(id, { $autoCancel: false });
      setNotifications(prev => prev.filter(n => n.id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  const handleClick = async (notif) => {
    await markAsRead(notif);
    if (notif.action_url) navigate(notif.action_url);
  };

  const unreadCount = notifications.filter(n => !n.isRead).length;
  const readCount = notifications.filter(n => n.isRead).length;

  const filtered = notifications.filter(n => {
    if (activeTab === 'all') return true;
    if (activeTab === 'unread') return !n.isRead;
    return n.type === activeTab;
  });

  return (
    <div className="space-y-6 max-w-3xl mx-auto pb-12">
      <Helmet><title>Mes Notifications | CPI Immobilier</title></Helmet>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Notifications</h1>
          <p className="text-muted-foreground mt-1">
            {unreadCount > 0 ? `${unreadCount} non lue${unreadCount > 1 ? 's' : ''}` : 'Tout est lu'}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {unreadCount > 0 && (
            <Button variant="outline" size="sm" onClick={markAllAsRead} className="gap-2">
              <Check size={14} /> Tout marquer lu
            </Button>
          )}
          {readCount > 0 && (
            <Button variant="outline" size="sm" onClick={deleteAllRead} className="gap-2 text-destructive hover:text-destructive">
              <Trash2 size={14} /> Tout supprimer (lues)
            </Button>
          )}
        </div>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-1 p-1 bg-muted rounded-xl overflow-x-auto">
        {TABS.map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex-shrink-0 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === tab.key
                ? 'bg-white shadow-sm text-foreground'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {tab.label}
            {tab.key === 'unread' && unreadCount > 0 && (
              <span className="ml-1.5 bg-[#1400FF] text-white text-[10px] px-1.5 py-0.5 rounded-full">
                {unreadCount}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Notifications list */}
      <div className="bg-card border border-border shadow-sm rounded-2xl overflow-hidden">
        {loading ? (
          <div className="divide-y divide-border">
            {Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-16 text-center flex flex-col items-center">
            <span className="text-5xl mb-4">🔔</span>
            <h3 className="font-bold text-lg text-foreground mb-1">Aucune notification</h3>
            <p className="text-muted-foreground text-sm">
              {activeTab === 'unread' ? 'Vous avez lu toutes vos notifications.' : "Aucune notification dans cette catégorie."}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {filtered.map(notif => {
              const { icon: Icon, color, bg, border } = getTypeConfig(notif.type);
              return (
                <div
                  key={notif.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => handleClick(notif)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleClick(notif); } }}
                  className={`relative p-5 flex gap-4 cursor-pointer transition-colors group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    !notif.isRead
                      ? 'bg-blue-50/40 border-l-4 border-l-blue-500'
                      : 'hover:bg-muted/30 border-l-4 border-l-transparent'
                  }`}
                >
                  {/* Type icon */}
                  <div className={`shrink-0 w-10 h-10 rounded-full ${bg} border ${border} flex items-center justify-center self-start mt-0.5`}>
                    <Icon className={color} size={20} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className={`text-sm leading-snug ${!notif.isRead ? 'font-bold text-foreground' : 'font-medium text-foreground/80'}`}>
                        {notif.title}
                      </h4>
                      {!notif.isRead && (
                        <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0 mt-1" />
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{notif.message}</p>
                    <p className="text-xs text-muted-foreground/70 mt-2">
                      {(() => {
                        try {
                          return formatDistanceToNow(new Date(notif.created), { addSuffix: true, locale: fr });
                        } catch {
                          return '';
                        }
                      })()}
                    </p>
                    {notif.action_url && (
                      <span className="inline-block mt-2 text-xs font-medium text-[#1400FF] underline underline-offset-2">
                        {notif.action_label || 'Voir les détails'}
                      </span>
                    )}
                  </div>

                  {/* Delete button */}
                  <button
                    onClick={(e) => deleteOne(e, notif.id)}
                    className="shrink-0 self-start mt-0.5 p-1 rounded text-muted-foreground opacity-0 group-hover:opacity-100 hover:text-destructive hover:bg-destructive/10 transition-all"
                    title="Supprimer"
                  >
                    <X size={14} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default NotificationsPage;
