
import React, { useState, useEffect } from 'react';
import { Bell, Info, AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import pb from '@/lib/pocketbaseClient.js';
import { useAuth } from '@/contexts/AuthContext.jsx';
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';

const NotificationCenter = () => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!currentUser) return;

    const fetchNotifications = async () => {
      try {
        const res = await pb.collection('notifications').getList(1, 5, {
          filter: `userId = "${currentUser.id}" && isRead = false`,
          sort: '-created',
          $autoCancel: false
        });
        setNotifications(res.items);
        setUnreadCount(res.totalItems);
      } catch (e) {
        console.error(e);
      }
    };

    fetchNotifications();

    const unsubscribe = pb.collection('notifications').subscribe('*', (e) => {
      if (e.record.userId === currentUser.id) {
        fetchNotifications();
      }
    });

    return () => {
      pb.collection('notifications').unsubscribe('*');
    };
  }, [currentUser]);

  const markAsRead = async (id, e) => {
    e.stopPropagation();
    try {
      await pb.collection('notifications').update(id, { isRead: true }, { $autoCancel: false });
      setNotifications(prev => prev.filter(n => n.id !== id));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (err) {
      console.error(err);
    }
  };

  const handleNotificationClick = async (notif) => {
    try {
      await pb.collection('notifications').update(notif.id, { isRead: true }, { $autoCancel: false });
      if (notif.action_url) {
        navigate(notif.action_url);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const getIcon = (type) => {
    switch (type) {
      case 'action': return <AlertTriangle className="text-orange-500" size={16} />;
      case 'success': return <CheckCircle2 className="text-green-500" size={16} />;
      case 'error': return <XCircle className="text-red-500" size={16} />;
      default: return <Info className="text-blue-500" size={16} />;
    }
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button type="button" aria-label={unreadCount > 0 ? `Notifications (${unreadCount} non lues)` : 'Notifications'} className="relative p-2.5 rounded-xl text-gray-700 hover:bg-muted hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
          <Bell size={20} />
          {unreadCount > 0 && (
            <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-destructive-foreground ring-2 ring-background">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0 rounded-2xl shadow-xl overflow-hidden border-border">
        <div className="bg-muted/50 p-4 border-b border-border flex items-center justify-between">
          <h3 className="font-bold text-foreground">Notifications</h3>
          {unreadCount > 0 && <span className="text-xs font-medium text-muted-foreground">{unreadCount} non lue(s)</span>}
        </div>
        
        <div className="max-h-[300px] overflow-y-auto">
          {notifications.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground flex flex-col items-center">
              <Bell size={24} className="mb-2 opacity-50" />
              <p className="text-sm">Aucune notification non lue.</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {notifications.map(notif => (
                <div 
                  key={notif.id} 
                  onClick={() => handleNotificationClick(notif)}
                  className="p-4 hover:bg-muted/30 cursor-pointer transition-colors group flex gap-3"
                >
                  <div className="mt-0.5 shrink-0 bg-background rounded-full p-1.5 border shadow-sm">
                    {getIcon(notif.type)}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-bold text-foreground mb-0.5">{notif.title}</p>
                    <p className="text-xs text-muted-foreground line-clamp-2 mb-2">{notif.message}</p>
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-muted-foreground font-medium">
                        {formatDistanceToNow(new Date(notif.created), { addSuffix: true, locale: fr })}
                      </span>
                      <button 
                        onClick={(e) => markAsRead(notif.id, e)}
                        className="text-[10px] font-bold text-primary opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        Marquer lue
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        
        <div className="p-3 bg-card border-t border-border text-center">
          <Link to="/notifications" className="text-sm font-bold text-primary hover:underline">
            Voir toutes les notifications
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  );
};

export default NotificationCenter;
