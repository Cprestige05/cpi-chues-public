
import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Bell, Check, Trash2, UserPlus, 
  Loader2, MessageSquare, Reply, AlertCircle, Mail, MailOpen, RefreshCw
} from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { toast } from 'sonner';
import pb from '@/lib/pocketbaseClient.js';
import { logDebug, logError, logDataFetch, logPermissionError } from '@/lib/debugUtils.js';
import { useAuth } from '@/contexts/AuthContext.jsx';

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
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
import SendMessageModal from '@/components/SendMessageModal.jsx';

const AdminNotificationsPage = () => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  
  // State for Notifications
  const [notifications, setNotifications] = useState([]);
  const [loadingNotifs, setLoadingNotifs] = useState(true);
  const [errorNotifs, setErrorNotifs] = useState(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [notificationToDelete, setNotificationToDelete] = useState(null);

  // State for Messages
  const [pendingMessages, setPendingMessages] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(true);
  const [replyModalOpen, setReplyModalOpen] = useState(false);
  const [selectedMessage, setSelectedMessage] = useState(null);

  const fetchNotifications = async () => {
    logDebug('AdminNotifications', 'Fetching notifications');
    setLoadingNotifs(true);
    setErrorNotifs(null);
    try {
      logDataFetch('AdminNotifications', 'admin_notifications');
      const res = await pb.collection('admin_notifications').getList(1, 50, {
        filter: "type='new_registration'",
        sort: '-created',
        $autoCancel: false
      });
      setNotifications(res.items);
      logDebug('AdminNotifications', `Fetched ${res.items.length} notifications`);
    } catch (error) {
      logPermissionError('AdminNotifications', error);
      setErrorNotifs("Impossible de charger les notifications. Veuillez vérifier votre connexion.");
    } finally {
      setLoadingNotifs(false);
    }
  };

  const fetchPendingMessages = async () => {
    logDebug('AdminNotifications', 'Fetching pending messages');
    setLoadingMessages(true);
    try {
      logDataFetch('AdminNotifications', 'messages');
      const records = await pb.collection('messages').getFullList({
        filter: `read = false && sender = "client"`,
        expand: 'client_id,order_id',
        sort: '-created',
        $autoCancel: false
      });
      setPendingMessages(records);
    } catch (error) {
      logError('AdminNotifications', 'Error fetching pending messages', error);
    } finally {
      setLoadingMessages(false);
    }
  };

  useEffect(() => {
    if (!currentUser) return;
    
    fetchNotifications();
    fetchPendingMessages();

    // Subscribe to notifications
    try {
      pb.collection('admin_notifications').subscribe('*', (e) => {
        if (e.record.type !== 'new_registration') return;
        
        if (e.action === 'create') {
          setNotifications(prev => [e.record, ...prev]);
        } else if (e.action === 'update') {
          setNotifications(prev => prev.map(n => n.id === e.record.id ? e.record : n));
        } else if (e.action === 'delete') {
          setNotifications(prev => prev.filter(n => n.id !== e.record.id));
        }
      });
    } catch (e) {}

    // Subscribe to messages
    try {
      pb.collection('messages').subscribe('*', (e) => {
        if (e.action === 'create' || e.action === 'update') {
          fetchPendingMessages();
        } else if (e.action === 'delete') {
          setPendingMessages(prev => prev.filter(m => m.id !== e.record.id));
        }
      });
    } catch (e) {}

    return () => {
      try {
        pb.collection('admin_notifications').unsubscribe('*');
        pb.collection('messages').unsubscribe('*');
      } catch (e) {}
    };
  }, [currentUser]);

  const unreadNotifCount = notifications.filter(n => !n.is_read).length;

  const toggleReadStatus = async (notification, e) => {
    if (e) e.stopPropagation();
    const newStatus = !notification.is_read;
    
    // Optimistic update
    setNotifications(prev => prev.map(n => n.id === notification.id ? { ...n, is_read: newStatus } : n));
    
    try {
      await pb.collection('admin_notifications').update(notification.id, { is_read: newStatus }, { $autoCancel: false });
    } catch (error) {
      logError('AdminNotifications', 'Failed to toggle read status', error);
      toast.error("Erreur lors de la mise à jour du statut.");
      fetchNotifications(); // Revert on error
    }
  };

  const handleMarkAllAsRead = async () => {
    const unreadIds = notifications.filter(n => !n.is_read).map(n => n.id);
    if (unreadIds.length === 0) return;
    
    try {
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      await Promise.all(
        unreadIds.map(id => pb.collection('admin_notifications').update(id, { is_read: true }, { $autoCancel: false }))
      );
      toast.success('Toutes les notifications ont été marquées comme lues.');
    } catch (error) {
      logError('AdminNotifications', 'Failed to mark all as read', error);
      toast.error("Erreur lors de la mise à jour.");
      fetchNotifications();
    }
  };

  const handleDelete = async () => {
    if (!notificationToDelete) return;
    try {
      setNotifications(prev => prev.filter(n => n.id !== notificationToDelete.id));
      await pb.collection('admin_notifications').delete(notificationToDelete.id, { $autoCancel: false });
      toast.success('Notification supprimée.');
    } catch (error) {
      logError('AdminNotifications', 'Failed to delete notification', error);
      toast.error("Erreur lors de la suppression.");
      fetchNotifications();
    } finally {
      setDeleteModalOpen(false);
      setNotificationToDelete(null);
    }
  };

  const handleNotificationClick = (notification) => {
    if (!notification.is_read) toggleReadStatus(notification);
    if (notification.related_id) {
      navigate(`/admin/inscriptions/${notification.related_id}`);
    }
  };

  const handleReplyMessage = async (msg) => {
    try {
      await pb.collection('messages').update(msg.id, { read: true }, { $autoCancel: false });
      setPendingMessages(prev => prev.filter(m => m.id !== msg.id));
      setSelectedMessage(msg);
      setReplyModalOpen(true);
    } catch (error) {
      logError('AdminNotifications', 'Failed to update message status', error);
      toast.error('Erreur lors du marquage du message comme lu.');
    }
  };

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto space-y-10 animate-in fade-in duration-500">
      <Helmet>
        <title>Alertes & Messages | Admin CPI</title>
      </Helmet>

      {/* Pending Messages Section */}
      <section>
        <div className="flex items-center gap-3 mb-6">
          <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <MessageSquare className="text-primary" size={24} />
            Messages en attente
          </h2>
          {pendingMessages.length > 0 && (
            <Badge className="bg-primary text-primary-foreground">{pendingMessages.length}</Badge>
          )}
        </div>

        {loadingMessages ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2].map(i => <Skeleton key={i} className="h-32 rounded-xl w-full" />)}
          </div>
        ) : pendingMessages.length === 0 ? (
          <Card className="bg-muted/30 border-dashed shadow-sm">
            <CardContent className="p-8 text-center text-muted-foreground">
              Aucun nouveau message client.
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pendingMessages.map(msg => (
              <Card key={msg.id} className="border-l-4 border-l-primary shadow-sm hover:shadow-md transition-shadow">
                <CardContent className="p-5 flex flex-col h-full">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h4 className="font-bold text-foreground">
                        {msg.expand?.client_id?.name || msg.expand?.client_id?.email || 'Client'}
                      </h4>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-muted-foreground">
                          {format(new Date(msg.created), "d MMM à HH:mm", { locale: fr })}
                        </span>
                      </div>
                    </div>
                  </div>
                  <p className="text-sm text-foreground/80 my-3 line-clamp-2 italic">
                    "{msg.content ? (msg.content.length > 50 ? msg.content.substring(0, 50) + '...' : msg.content) : 'Pièce jointe'}"
                  </p>
                  <div className="mt-auto pt-3 border-t border-border flex justify-end">
                    <Button size="sm" onClick={() => handleReplyMessage(msg)} className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground">
                      <Reply size={14} /> Répondre
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Notifications Section */}
      <section>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <Bell className="text-blue-600" size={24} />
              Nouvelles Inscriptions
            </h2>
            {unreadNotifCount > 0 && (
              <Badge variant="secondary" className="bg-blue-100 text-blue-800 hover:bg-blue-200">
                {unreadNotifCount} non lues
              </Badge>
            )}
          </div>
          
          <div className="flex items-center gap-2">
            <Button onClick={fetchNotifications} variant="outline" size="icon" title="Rafraîchir">
              <RefreshCw size={16} className={loadingNotifs ? "animate-spin" : ""} />
            </Button>
            {unreadNotifCount > 0 && (
              <Button onClick={handleMarkAllAsRead} variant="outline" size="sm" className="shrink-0 hover:bg-secondary">
                <Check className="mr-2 h-4 w-4" /> Tout marquer comme lu
              </Button>
            )}
          </div>
        </div>

        {errorNotifs ? (
          <Card className="border-destructive/50 bg-destructive/10">
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <AlertCircle className="text-destructive mb-4" size={32} />
              <p className="text-destructive font-medium mb-4">{errorNotifs}</p>
              <Button onClick={fetchNotifications} variant="outline" className="border-destructive text-destructive hover:bg-destructive hover:text-white">
                Réessayer
              </Button>
            </CardContent>
          </Card>
        ) : loadingNotifs ? (
          <div className="space-y-3">
            {[1, 2, 3].map(i => (
              <Skeleton key={i} className="h-24 rounded-xl w-full" />
            ))}
          </div>
        ) : notifications.length === 0 ? (
          <Card className="border-dashed bg-muted/30 shadow-sm">
            <CardContent className="flex flex-col items-center justify-center py-16 text-center">
              <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
                <UserPlus className="text-muted-foreground opacity-50" size={32} />
              </div>
              <p className="text-muted-foreground font-medium">Aucune nouvelle inscription pour le moment.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {notifications.map((notification) => (
              <Card 
                key={notification.id} 
                className={`transition-all duration-200 cursor-pointer border-l-4 shadow-sm hover:shadow-md ${
                  notification.is_read 
                    ? 'border-l-transparent bg-background hover:bg-muted/50' 
                    : 'border-l-blue-500 bg-blue-50/30 hover:bg-blue-50/50'
                }`}
                onClick={() => handleNotificationClick(notification)}
              >
                <CardContent className="p-4 sm:p-5 flex items-start gap-4">
                  <div className={`w-12 h-12 rounded-full shrink-0 flex items-center justify-center ${notification.is_read ? 'bg-slate-100' : 'bg-blue-100'}`}>
                    <UserPlus className={notification.is_read ? 'text-slate-500' : 'text-blue-600'} size={24} />
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-center gap-1 mb-1">
                      <h4 className={`text-base truncate ${notification.is_read ? 'font-medium text-foreground' : 'font-bold text-foreground'}`}>
                        {notification.title}
                      </h4>
                      <span className="text-xs text-muted-foreground whitespace-nowrap">
                        {format(new Date(notification.created), "d MMM HH:mm", { locale: fr })}
                      </span>
                    </div>
                    <p className={`text-sm line-clamp-2 ${notification.is_read ? 'text-muted-foreground' : 'text-foreground/90'}`}>
                      {notification.message}
                    </p>
                    
                    {notification.related_id && (
                      <div className="mt-2">
                        <Badge variant="outline" className="text-xs font-normal bg-background">
                          Dossier: {notification.related_id}
                        </Badge>
                      </div>
                    )}
                  </div>
                  
                  <div className="flex items-center gap-1 shrink-0 ml-2">
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className={`h-8 w-8 ${notification.is_read ? 'text-muted-foreground' : 'text-blue-600 hover:text-blue-700 hover:bg-blue-100'}`} 
                      onClick={(e) => toggleReadStatus(notification, e)}
                      title={notification.is_read ? "Marquer comme non lu" : "Marquer comme lu"}
                    >
                      {notification.is_read ? <Mail size={16} /> : <MailOpen size={16} />}
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10" 
                      onClick={(e) => { 
                        e.stopPropagation(); 
                        setNotificationToDelete(notification); 
                        setDeleteModalOpen(true); 
                      }}
                      title="Supprimer"
                    >
                      <Trash2 size={16} />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      {replyModalOpen && selectedMessage && (
        <SendMessageModal
          isOpen={replyModalOpen}
          onClose={() => { setReplyModalOpen(false); setSelectedMessage(null); }}
          clientId={selectedMessage.client_id}
          clientName={selectedMessage.expand?.client_id?.name || selectedMessage.expand?.client_id?.email || 'Client'}
        />
      )}

      <AlertDialog open={deleteModalOpen} onOpenChange={setDeleteModalOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer la notification</AlertDialogTitle>
            <AlertDialogDescription>Êtes-vous sûr de vouloir supprimer cette notification ? Cette action est irréversible.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-white hover:bg-destructive/90">
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default AdminNotificationsPage;
