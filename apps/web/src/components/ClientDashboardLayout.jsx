
import React, { useState, useEffect } from 'react';
import { Link, useLocation, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, User, ShoppingCart, FileText, Activity,
  MessageSquare, CreditCard, Bell, LogOut, Menu, X, Share2,
  Calendar, Users, BookOpen, ChevronRight, Calculator
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext.jsx';
import pb from '@/lib/pocketbaseClient.js';
import { toast } from 'sonner';
import ClientFAQChatbot from '@/components/ClientFAQChatbot.jsx';
import DarkModeToggle from '@/components/DarkModeToggle.jsx';
import PWAInstallPrompt from '@/components/PWAInstallPrompt.jsx';
import NetworkOfflineBanner from '@/components/NetworkOfflineBanner.jsx';

/* ── Nav groups ─────────────────────────────────────────────────────────────── */
const NAV_GROUPS = [
  {
    label: 'Mon espace',
    items: [
      { path: '/dashboard',               label: 'Tableau de bord',  icon: LayoutDashboard },
      { path: '/dashboard/documents',     label: 'Mon dossier',      icon: FileText },
      { path: '/dashboard/commande',      label: 'Ma commande',      icon: ShoppingCart },
      { path: '/dashboard/suivi',         label: 'Mon chantier',     icon: Activity },
    ],
  },
  {
    label: 'Finances',
    items: [
      { path: '/dashboard/paiements',     label: 'Mon financement',  icon: CreditCard },
      { path: '/dashboard/echeancier',    label: 'Échéancier',       icon: Calendar },
      { path: '/dashboard/simulateur',    label: 'Simulateur',       icon: Calculator },
    ],
  },
  {
    label: 'Communication',
    items: [
      { path: '/dashboard/messages',      label: 'Messages',         icon: MessageSquare, badgeKey: 'msg' },
      { path: '/notifications',           label: 'Notifications',    icon: Bell,          badgeKey: 'notif' },
    ],
  },
  {
    label: 'Compte & Plus',
    items: [
      { path: '/dashboard/profil',        label: 'Mon profil',       icon: User },
      { path: '/dashboard/parrainage',    label: 'Parrainer',        icon: Share2 },
      { path: '/dashboard/famille',       label: 'Partage famille',  icon: Users },
      { path: '/dashboard/guide',         label: "Guide d'utilisation", icon: BookOpen },
    ],
  },
];

/* ── NavItem ────────────────────────────────────────────────────────────────── */
const NavItem = ({ item, isActive, badge, onClick }) => (
  <Link
    to={item.path}
    onClick={onClick}
    className={`group flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
      isActive
        ? 'bg-[#1400FF]/10 text-[#1400FF]'
        : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100/80'
    }`}
  >
    <div className="flex items-center gap-3">
      <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors ${
        isActive ? 'bg-[#1400FF]/12 text-[#1400FF]' : 'text-gray-400 group-hover:text-gray-600 group-hover:bg-gray-100'
      }`}>
        <item.icon size={15} />
      </div>
      <span>{item.label}</span>
    </div>
    {badge > 0 && (
      <span className="bg-[#1400FF] text-white text-[10px] font-bold min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center">
        {badge > 9 ? '9+' : badge}
      </span>
    )}
    {isActive && !badge && <ChevronRight size={13} className="text-[#1400FF]/40" />}
  </Link>
);

/* ── Component ──────────────────────────────────────────────────────────────── */
const ClientDashboardLayout = () => {
  const { currentUser, logout } = useAuth();
  const location  = useNavigate ? useLocation() : { pathname: '/' };
  const navigate  = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [unreadNotifCount, setUnreadNotifCount] = useState(0);
  const [unreadMsgCount,   setUnreadMsgCount]   = useState(0);
  const [registration,     setRegistration]      = useState(null);
  const [registrationId,   setRegistrationId]    = useState(null);

  /* A11y : fermer le menu mobile avec Échap */
  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const onKey = (e) => { if (e.key === 'Escape') setIsMobileMenuOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isMobileMenuOpen]);

  useEffect(() => {
    if (!currentUser) return;

    /* Registration */
    pb.collection('registrations')
      .getFirstListItem(`userId = "${currentUser.id}"`, { $autoCancel: false })
      .then(reg => { setRegistration(reg); setRegistrationId(reg.id); })
      .catch(() => {});

    /* Initial counts */
    pb.collection('messages').getList(1, 1, {
      filter: `client_id = "${currentUser.id}" && sender != "client" && read = false`,
      $autoCancel: false,
    }).then(r => setUnreadMsgCount(r.totalItems)).catch(() => {});

    pb.collection('notifications').getList(1, 1, {
      filter: `userId = "${currentUser.id}" && isRead = false`, $autoCancel: false,
    }).then(r => setUnreadNotifCount(r.totalItems)).catch(() => {});

    /* Real-time subscriptions */
    let notifUnsub, msgUnsub;
    pb.collection('notifications').subscribe('*', (e) => {
      if (e.record.userId === currentUser.id) {
        if (e.action === 'create' && !e.record.isRead) {
          setUnreadNotifCount(prev => prev + 1);
          toast(e.record.title || 'Nouvelle notification', {
            description: e.record.message,
            icon: <Bell className="text-primary" size={16} />,
          });
        } else {
          pb.collection('notifications').getList(1, 1, {
            filter: `userId = "${currentUser.id}" && isRead = false`, $autoCancel: false,
          }).then(r => setUnreadNotifCount(r.totalItems)).catch(() => {});
        }
      }
    }).then(u => { notifUnsub = u; }).catch(() => {});

    pb.collection('messages').subscribe('*', (e) => {
      if (e.record.client_id === currentUser.id) {
        pb.collection('messages').getList(1, 1, {
          filter: `client_id = "${currentUser.id}" && sender != "client" && read = false`, $autoCancel: false,
        }).then(r => setUnreadMsgCount(r.totalItems)).catch(() => {});
      }
    }).then(u => { msgUnsub = u; }).catch(() => {});

    return () => {
      if (notifUnsub) notifUnsub(); else pb.collection('notifications').unsubscribe('*').catch(() => {});
      if (msgUnsub)   msgUnsub();   else pb.collection('messages').unsubscribe('*').catch(() => {});
    };
  }, [currentUser]);

  /* Close mobile on navigate */
  useEffect(() => setIsMobileMenuOpen(false), [location.pathname]);

  const handleLogout = () => { logout(); navigate('/connexion'); };

  const getBadge = (badgeKey) => {
    if (badgeKey === 'msg')   return unreadMsgCount;
    if (badgeKey === 'notif') return unreadNotifCount;
    return 0;
  };

  const displayName = currentUser?.name || currentUser?.email?.split('@')[0] || 'Utilisateur';
  const avatarLetter = displayName.charAt(0).toUpperCase();
  const totalBadge = unreadNotifCount + unreadMsgCount;

  /* ── Sidebar content ────────────────────────────────────────────────────── */
  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-white border-r border-gray-100">
      {/* Logo header */}
      <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5 group">
          {/* Cercle logo */}
          <div
            className="rounded-full flex items-center justify-center overflow-hidden flex-shrink-0 transition-all group-hover:scale-105"
            style={{
              width: 38, height: 38,
              background: 'linear-gradient(135deg, #1400FF, #0E00CC)',
              boxShadow: '0 0 0 2px #D3891855, 0 2px 6px rgba(0,0,0,0.2)',
            }}
          >
            <img
              src="/logos/cpi.webp"
              alt="CPI"
              onError={e => { e.currentTarget.style.display = 'none'; e.currentTarget.nextSibling.style.display = 'flex'; }}
              className="rounded-full bg-white object-contain"
              style={{ width: 30, height: 30, padding: '2px' }}
            />
            <div className="rounded-full bg-white items-center justify-center font-bold text-[#1400FF] text-xs"
              style={{ display: 'none', width: 30, height: 30 }}>C</div>
          </div>
          <div>
            <p className="font-bold text-gray-900 text-sm leading-tight">CPI Immobilier</p>
            <p className="text-[10px] text-[#9A6410] font-semibold uppercase tracking-wider">Espace client</p>
          </div>
        </Link>
        <button
          className="md:hidden p-1 text-gray-400 hover:text-gray-600"
          onClick={() => setIsMobileMenuOpen(false)}
        >
          <X size={20} />
        </button>
      </div>

      {/* Nav groups */}
      <nav className="flex-1 overflow-y-auto custom-scrollbar py-4 px-3 space-y-5">
        {NAV_GROUPS.map(group => (
          <div key={group.label}>
            <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-gray-400 px-3 mb-1.5">
              {group.label}
            </p>
            <div className="space-y-0.5">
              {group.items.map(item => (
                <NavItem
                  key={item.path}
                  item={item}
                  isActive={location.pathname === item.path || location.pathname.startsWith(`${item.path}/`)}
                  badge={getBadge(item.badgeKey)}
                  onClick={() => setIsMobileMenuOpen(false)}
                />
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* User footer */}
      <div className="px-4 py-4 border-t border-gray-100 bg-gray-50/60">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#D38918] to-[#A8893E] text-white flex items-center justify-center font-bold text-sm flex-shrink-0 shadow-sm">
            {avatarLetter}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-gray-900 truncate">{displayName}</p>
            <p className="text-xs text-gray-400 truncate">{currentUser?.email}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleLogout}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors border border-gray-200 hover:border-red-200"
          >
            <LogOut size={13} /> Déconnexion
          </button>
          <DarkModeToggle className="!text-gray-400 hover:!text-gray-700 hover:!bg-gray-100" />
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F5F4F1] flex">
      <NetworkOfflineBanner />

      {/* Mobile topbar */}
      <div className="md:hidden fixed inset-x-0 top-0 h-14 bg-white border-b border-gray-100 z-30 flex items-center justify-between px-4 shadow-sm">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsMobileMenuOpen(true)}
            className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <Menu size={20} />
          </button>
          <Link to="/" className="flex items-center gap-2 group">
            <div
              className="rounded-full flex items-center justify-center overflow-hidden flex-shrink-0"
              style={{
                width: 32, height: 32,
                background: 'linear-gradient(135deg, #1400FF, #0E00CC)',
                boxShadow: '0 0 0 2px #D3891855',
              }}
            >
              <img src="/logos/cpi.webp" alt="CPI"
                onError={e => { e.currentTarget.style.display = 'none'; e.currentTarget.nextSibling.style.display = 'flex'; }}
                className="rounded-full bg-white object-contain"
                style={{ width: 24, height: 24, padding: '2px' }} />
              <div className="rounded-full bg-white items-center justify-center font-bold text-[#1400FF] text-[10px]"
                style={{ display: 'none', width: 24, height: 24 }}>C</div>
            </div>
            <span className="font-bold text-gray-900 text-sm">CPI Immobilier</span>
          </Link>
        </div>
        <div className="flex items-center gap-2">
          {totalBadge > 0 && (
            <Link to="/notifications" className="relative p-2 text-gray-500 hover:bg-gray-100 rounded-lg transition-colors">
              <Bell size={18} />
              <span className="absolute top-1 right-1 w-4 h-4 flex items-center justify-center rounded-full bg-[#1400FF] text-[9px] font-bold text-white">
                {totalBadge > 9 ? '9+' : totalBadge}
              </span>
            </Link>
          )}
          <Link to="/dashboard/profil" className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#D38918] to-[#A8893E] flex items-center justify-center font-bold text-white text-xs shadow-sm">
            {avatarLetter}
          </Link>
        </div>
      </div>

      {/* Mobile overlay */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-[2px] z-40 md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar — desktop fixed, mobile drawer */}
      <aside className={`
        fixed inset-y-0 left-0 z-50 w-64
        transform transition-transform duration-300 ease-out
        md:relative md:translate-x-0
        ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <SidebarContent />
      </aside>

      {/* Main content */}
      <main id="main-content" tabIndex={-1} className="flex-1 pt-14 md:pt-0 min-h-screen min-w-0 overflow-x-hidden">
        <div className="p-4 sm:p-6 md:p-8 max-w-7xl mx-auto">
          <Outlet context={{ registration, registrationId, unreadNotifCount }} />
        </div>
      </main>

      {/* Floating helpers */}
      <ClientFAQChatbot />
      <PWAInstallPrompt />
    </div>
  );
};

export default ClientDashboardLayout;
