
import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bell, Menu, X, User, LogOut, CheckCircle2, Info, AlertTriangle, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import pb from '@/lib/pocketbaseClient.js';
import { useAuth } from '@/contexts/AuthContext.jsx';
import { Button } from '@/components/ui/button.jsx';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu.jsx";
import { Badge } from "@/components/ui/badge.jsx";
import { ScrollArea } from "@/components/ui/scroll-area.jsx";

const DashboardHeader = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { currentUser, logout } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    if (!currentUser) return;

    const fetchNotifications = async () => {
      try {
        const records = await pb.collection('notifications').getFullList({
          filter: `userId = "${currentUser.id}"`,
          sort: '-created',
          $autoCancel: false
        });
        setNotifications(records);
      } catch (error) {
        console.error("Error fetching notifications:", error);
      }
    };

    fetchNotifications();

    const unsubscribe = pb.collection('notifications').subscribe('*', (e) => {
      if (e.record.userId === currentUser.id) {
        if (e.action === 'create') {
          setNotifications(prev => [e.record, ...prev]);
          showNotificationToast(e.record);
        } else if (e.action === 'update') {
          setNotifications(prev => prev.map(n => n.id === e.record.id ? e.record : n));
        } else if (e.action === 'delete') {
          setNotifications(prev => prev.filter(n => n.id !== e.record.id));
        }
      }
    });

    return () => {
      pb.collection('notifications').unsubscribe('*');
    };
  }, [currentUser]);

  const showNotificationToast = (notification) => {
    const options = {
      duration: 5000,
      action: notification.link ? {
        label: 'Voir',
        onClick: () => navigate(notification.link)
      } : undefined
    };

    switch (notification.type) {
      case 'success':
        toast.success(notification.title, { ...options, description: notification.message });
        break;
      case 'error':
        toast.error(notification.title, { ...options, description: notification.message });
        break;
      case 'warning':
        toast.warning(notification.title, { ...options, description: notification.message });
        break;
      default:
        toast.info(notification.title, { ...options, description: notification.message });
    }
  };

  const handleMarkAsRead = async (id) => {
    try {
      await pb.collection('notifications').update(id, { isRead: true }, { $autoCancel: false });
    } catch (error) {
      console.error("Error marking notification as read:", error);
    }
  };

  const handleMarkAllAsRead = async () => {
    const unread = notifications.filter(n => !n.isRead);
    try {
      await Promise.all(unread.map(n =>
        pb.collection('notifications').update(n.id, { isRead: true }, { $autoCancel: false })
      ));
      toast.success("Toutes les notifications ont été marquées comme lues");
    } catch (error) {
      console.error("Error marking all as read:", error);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/connexion');
  };

  const navLinks = [
    { path: '/dashboard', label: 'Vue d\'ensemble' },
    { path: '/dashboard/commande', label: 'Ma Commande' },
    { path: '/dashboard/paiements', label: 'Paiements' },
    { path: '/dashboard/documents', label: 'Documents' },
    { path: '/dashboard/suivi', label: 'Suivi Chantier' },
  ];

  const unreadCount = notifications.filter(n => !n.isRead).length;

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'success': return <CheckCircle2 className="text-green-500 w-4 h-4 mt-0.5 shrink-0" />;
      case 'error': return <XCircle className="text-red-500 w-4 h-4 mt-0.5 shrink-0" />;
      case 'warning': return <AlertTriangle className="text-yellow-500 w-4 h-4 mt-0.5 shrink-0" />;
      default: return <Info className="text-blue-500 w-4 h-4 mt-0.5 shrink-0" />;
    }
  };

  return (
    <header className="bg-white border-b border-border sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo & Desktop Nav */}
          <div className="flex items-center gap-8">
            <Link to="/dashboard" className="flex items-center gap-2.5 group">
              {/* Logo CPI en cercle */}
              <div
                className="rounded-full flex items-center justify-center overflow-hidden flex-shrink-0 transition-all group-hover:scale-105"
                style={{
                  width: 42, height: 42,
                  background: 'linear-gradient(135deg, #1400FF, #0E00CC)',
                  boxShadow: '0 0 0 2px #D3891855, 0 2px 8px rgba(0,0,0,0.2)',
                }}
              >
                <img
                  src="/logos/cpi.webp"
                  alt="CPI Immobilier"
                  onError={e => { e.currentTarget.style.display = 'none'; e.currentTarget.nextSibling.style.display = 'flex'; }}
                  className="rounded-full bg-white object-contain"
                  style={{ width: 32, height: 32, padding: '2px' }}
                />
                <div className="rounded-full bg-white items-center justify-center font-bold text-[#1400FF] text-xs"
                  style={{ display: 'none', width: 32, height: 32 }}>CPI</div>
              </div>
              <span className="font-bold text-lg text-primary hidden sm:block tracking-tight">CPI Immobilier</span>
            </Link>
            
            <nav className="hidden md:flex items-center gap-1">
              {navLinks.map((link) => (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    location.pathname === link.path
                      ? 'bg-secondary text-primary'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  }`}
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 sm:gap-4">
            {/* Notifications */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="relative rounded-full">
                  <Bell className="h-5 w-5 text-muted-foreground" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1 right-1.5 flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-destructive opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-destructive"></span>
                    </span>
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80 sm:w-96 p-0">
                <div className="flex items-center justify-between p-4 border-b border-border">
                  <span className="font-bold text-foreground">Notifications</span>
                  {unreadCount > 0 && (
                    <Button variant="ghost" size="sm" className="h-auto p-0 text-xs text-primary hover:bg-transparent hover:underline" onClick={handleMarkAllAsRead}>
                      Tout marquer comme lu
                    </Button>
                  )}
                </div>
                <ScrollArea className="h-[300px]">
                  {notifications.length === 0 ? (
                    <div className="p-8 text-center text-muted-foreground text-sm">
                      Aucune notification
                    </div>
                  ) : (
                    <div className="flex flex-col">
                      {notifications.map((notif) => (
                        <div
                          key={notif.id}
                          role="button" tabIndex={0} aria-label={notif.title || 'Ouvrir la notification'}
                          className={`p-4 border-b border-border last:border-0 flex gap-3 transition-colors hover:bg-muted/50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${!notif.isRead ? 'bg-primary/5' : ''}`}
                          onClick={() => {
                            if (!notif.isRead) handleMarkAsRead(notif.id);
                            if (notif.link) navigate(notif.link);
                          }}
                          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!notif.isRead) handleMarkAsRead(notif.id); if (notif.link) navigate(notif.link); } }}
                        >
                          {getNotificationIcon(notif.type)}
                          <div className="flex-1 space-y-1">
                            <p className={`text-sm ${!notif.isRead ? 'font-bold text-foreground' : 'font-medium text-muted-foreground'}`}>
                              {notif.title}
                            </p>
                            {notif.message && (
                              <p className="text-xs text-muted-foreground line-clamp-2">
                                {notif.message}
                              </p>
                            )}
                            <p className="text-[10px] text-muted-foreground/70 pt-1">
                              {new Date(notif.created).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                            </p>
                          </div>
                          {!notif.isRead && (
                            <div className="w-2 h-2 rounded-full bg-primary shrink-0 mt-1.5"></div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </ScrollArea>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* User Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="gap-2 pl-2 pr-3 rounded-full border border-border hover:bg-muted">
                  <div className="w-7 h-7 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold">
                    {currentUser?.name ? currentUser.name.charAt(0).toUpperCase() : 'U'}
                  </div>
                  <span className="text-sm font-medium hidden sm:block max-w-[100px] truncate">
                    {currentUser?.name || 'Utilisateur'}
                  </span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium leading-none">{currentUser?.name}</p>
                    <p className="text-xs leading-none text-muted-foreground">{currentUser?.email}</p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/dashboard/profil" className="cursor-pointer flex items-center gap-2">
                    <User className="w-4 h-4" /> Mon Profil
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="cursor-pointer text-destructive focus:text-destructive flex items-center gap-2">
                  <LogOut className="w-4 h-4" /> Déconnexion
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Mobile Menu Toggle */}
            <Button 
              variant="ghost" 
              size="icon" 
              className="md:hidden"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            >
              {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation */}
      {isMobileMenuOpen && (
        <div className="md:hidden border-t border-border bg-white">
          <nav className="flex flex-col px-4 py-2 space-y-1">
            {navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                onClick={() => setIsMobileMenuOpen(false)}
                className={`px-3 py-3 rounded-md text-sm font-medium ${
                  location.pathname === link.path
                    ? 'bg-secondary text-primary'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
};

export default DashboardHeader;
