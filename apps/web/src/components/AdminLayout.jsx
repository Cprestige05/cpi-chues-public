
import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate, Outlet } from 'react-router-dom';
import {
  LayoutDashboard, ClipboardList, Users, Package, FileText,
  HardHat, LogOut, CreditCard, BarChart3, Bell, Globe,
  BookOpen, Menu, X, ChevronRight, Calculator
} from 'lucide-react';
import pb from '@/lib/pocketbaseClient.js';
import { useAuth } from '@/contexts/AuthContext.jsx';

/* ── Nav structure with section groups ─────────────────────────────────────── */
const NAV_GROUPS = [
  {
    label: 'Principal',
    items: [
      { path: '/admin/dashboard',      icon: LayoutDashboard, label: 'Tableau de bord' },
      { path: '/admin/dossiers',        icon: ClipboardList,   label: 'Dossiers' },
      { path: '/admin/clients',         icon: Users,           label: 'Clients' },
    ],
  },
  {
    label: 'Gestion',
    items: [
      { path: '/admin/commandes',       icon: Package,         label: 'Commandes' },
      { path: '/admin/paiements',       icon: CreditCard,      label: 'Paiements' },
      { path: '/admin/simulateur',      icon: Calculator,      label: 'Simulateur' },
      { path: '/admin/suivi',           icon: HardHat,         label: 'Suivi chantier' },
      { path: '/admin/diaspora',        icon: Globe,           label: 'Diaspora' },
    ],
  },
  {
    label: 'Reporting',
    items: [
      { path: '/admin/rapports',        icon: BarChart3,       label: 'Rapports' },
      { path: '/admin/documents',       icon: FileText,        label: 'Documents' },
      { path: '/admin/notifications',   icon: Bell,            label: 'Notifications' },
    ],
  },
  {
    label: 'Aide',
    items: [
      { path: '/admin/guide',           icon: BookOpen,        label: "Guide d'utilisation" },
    ],
  },
];

/* Libellé de fil d'Ariane : évite d'afficher un ID PocketBase brut (15 car. alphanum.) */
const NAV_LABELS = Object.fromEntries(
  NAV_GROUPS.flatMap(g => g.items).map(i => [i.path.split('/').pop(), i.label])
);
const getBreadcrumbLabel = (pathname) => {
  const segments = pathname.split('/').filter(Boolean);
  const last = segments[segments.length - 1] || 'dashboard';
  const isRecordId = /^[a-z0-9]{15}$/.test(last);
  const key = isRecordId ? segments[segments.length - 2] : last;
  const label = NAV_LABELS[key] || key?.replace(/-/g, ' ') || 'Tableau de bord';
  return isRecordId ? `${label} · Détail` : label;
};

/* ── Sidebar NavItem ────────────────────────────────────────────────────────── */
const NavItem = ({ item, isActive, onClick }) => (
  <Link
    to={item.path}
    onClick={onClick}
    className={`group flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
      isActive
        ? 'bg-white/18 text-white shadow-sm'
        : 'text-white/60 hover:text-white hover:bg-white/10'
    }`}
  >
    <div className="flex items-center gap-3">
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors ${
        isActive ? 'bg-white/15' : 'group-hover:bg-white/8'
      }`}>
        <item.icon size={16} />
      </div>
      <span>{item.label}</span>
    </div>
    {isActive && <ChevronRight size={14} className="text-white/70" />}
  </Link>
);

/* ── Main component ─────────────────────────────────────────────────────────── */
const AdminLayout = () => {
  const location  = useLocation();
  const navigate  = useNavigate();
  const { currentUser, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen]         = useState(false);
  const [totalUnreadCount, setTotalUnreadCount] = useState(0);

  const handleLogout = () => { logout(); navigate('/connexion'); };

  /* Live unread badges */
  useEffect(() => {
    if (!currentUser) return;
    const fetchCounts = async () => {
      try {
        const [n, m] = await Promise.all([
          pb.collection('admin_notifications').getList(1, 1, { filter: 'is_read = false', $autoCancel: false }),
          pb.collection('messages').getList(1, 1,            { filter: 'read = false && sender = "client"', $autoCancel: false }),
        ]);
        setTotalUnreadCount(n.totalItems + m.totalItems);
      } catch { /* silent */ }
    };
    fetchCounts();
    pb.collection('admin_notifications').subscribe('*', fetchCounts);
    pb.collection('messages').subscribe('*', fetchCounts);
    return () => {
      pb.collection('admin_notifications').unsubscribe('*');
      pb.collection('messages').unsubscribe('*');
    };
  }, [currentUser]);

  /* Close drawer on route change */
  useEffect(() => setSidebarOpen(false), [location.pathname]);

  /* A11y : fermer le drawer mobile avec Échap */
  useEffect(() => {
    if (!sidebarOpen) return;
    const onKey = (e) => { if (e.key === 'Escape') setSidebarOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sidebarOpen]);

  const initials = currentUser?.name
    ? currentUser.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()
    : 'AD';

  /* ── Sidebar inner ──────────────────────────────────────────────────────── */
  const SidebarInner = () => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-white/10">
        <Link to="/" className="flex items-center gap-3 group">
          {/* Cercle logo */}
          <div
            className="rounded-full flex items-center justify-center overflow-hidden flex-shrink-0 transition-all group-hover:scale-105"
            style={{
              width: 38, height: 38,
              background: 'linear-gradient(135deg, rgba(255,255,255,0.2), rgba(255,255,255,0.08))',
              boxShadow: '0 0 0 2px #D3891855',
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
            <p className="font-bold text-white text-sm leading-tight">CPI Immobilier</p>
            <p className="text-[10px] text-white/45 uppercase tracking-widest">Administration</p>
          </div>
        </Link>
      </div>

      {/* Nav groups */}
      <nav className="flex-1 overflow-y-auto sidebar-nav py-4 px-3 space-y-5">
        {NAV_GROUPS.map(group => (
          <div key={group.label}>
            <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-white/60 px-3 mb-2">
              {group.label}
            </p>
            <div className="space-y-0.5">
              {group.items.map(item => (
                <NavItem
                  key={item.path}
                  item={item}
                  isActive={location.pathname.startsWith(item.path)}
                  onClick={() => setSidebarOpen(false)}
                />
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* User footer */}
      <div className="px-3 py-4 border-t border-white/10 bg-black/15">
        <div className="flex items-center gap-3 mb-3 px-2">
          <div className="w-9 h-9 rounded-xl bg-[#D38918] text-[#3A1A1A] flex items-center justify-center font-bold text-sm flex-shrink-0 shadow-sm">
            {initials}
          </div>
          <div className="overflow-hidden flex-1">
            <p className="text-sm font-semibold text-white truncate">{currentUser?.name || 'Administrateur'}</p>
            <p className="text-[11px] text-white/45 capitalize">{currentUser?.role || 'Admin'}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-[13px] font-medium text-white/55 hover:text-white hover:bg-white/10 transition-colors border border-white/10"
        >
          <LogOut size={14} /> Déconnexion
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F3F2EF]">
      {/* ── Mobile topbar ───────────────────────────────────────────────────── */}
      <div className="md:hidden fixed inset-x-0 top-0 h-14 bg-[#1400FF] text-white z-50 flex items-center justify-between px-4 shadow-lg">
        <div className="flex items-center gap-3">
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-1.5 hover:bg-white/15 rounded-lg transition-colors">
            {sidebarOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
          <span className="font-semibold text-sm">Admin CPI</span>
        </div>
        <Link to="/admin/notifications" className="relative p-2 hover:bg-white/15 rounded-lg transition-colors">
          <Bell size={18} />
          {totalUnreadCount > 0 && (
            <span className="absolute top-1 right-1 w-4 h-4 flex items-center justify-center rounded-full bg-[#D38918] text-[9px] font-bold text-[#3A1A1A]">
              {totalUnreadCount > 9 ? '9+' : totalUnreadCount}
            </span>
          )}
        </Link>
      </div>

      {/* ── Overlay ─────────────────────────────────────────────────────────── */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-[2px] z-30 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ── Sidebar ─────────────────────────────────────────────────────────── */}
      <aside className={`
        fixed md:relative inset-y-0 left-0 z-40
        w-[240px] bg-[#1400FF] text-white shadow-xl
        transition-transform duration-300 ease-out
        md:translate-x-0 md:mt-0
        ${sidebarOpen ? 'translate-x-0 mt-14' : '-translate-x-full mt-0'}
      `}>
        <SidebarInner />
      </aside>

      {/* ── Main ────────────────────────────────────────────────────────────── */}
      <main id="main-content" tabIndex={-1} className="flex-1 flex flex-col min-w-0">
        {/* Desktop topbar */}
        <header className="hidden md:flex h-14 bg-white border-b border-border items-center justify-between px-6 sticky top-0 z-20 shadow-sm">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="font-semibold text-foreground">CPI Admin</span>
            <ChevronRight size={14} />
            <span className="capitalize text-foreground/70">
              {getBreadcrumbLabel(location.pathname)}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/admin/notifications"
              className="relative p-2 rounded-lg hover:bg-muted transition-colors"
            >
              <Bell size={18} className="text-muted-foreground" />
              {totalUnreadCount > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 flex items-center justify-center rounded-full bg-[#1400FF] text-[9px] font-bold text-white ring-2 ring-white">
                  {totalUnreadCount > 9 ? '9+' : totalUnreadCount}
                </span>
              )}
            </Link>
            <div className="h-6 w-px bg-border" />
            <div className="flex items-center gap-2.5 pr-1">
              <div className="w-7 h-7 rounded-lg bg-[#D38918] text-[#3A1A1A] flex items-center justify-center font-bold text-xs">
                {initials}
              </div>
              <span className="text-sm font-medium text-foreground">{currentUser?.name?.split(' ')[0] || 'Admin'}</span>
            </div>
          </div>
        </header>

        {/* Page content */}
        <div className="flex-1 overflow-auto pt-14 md:pt-0">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default AdminLayout;
