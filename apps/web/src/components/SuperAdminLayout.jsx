
import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate, Outlet } from 'react-router-dom';
import {
  LayoutDashboard, MapPin, Building2, ClipboardList,
  Users, Package, FileText, HardHat, UserCog, Settings,
  LogOut, Menu, X, Shield, CreditCard, BarChart3, Mail, FileEdit, FileCheck, Globe,
  ScrollText, Megaphone, Upload, CalendarDays, TrendingUp, PenLine, BadgeDollarSign, Bell,
  Kanban, Zap, FileOutput, BookTemplate, Calculator, UserPlus, UsersRound, Search, ChevronRight,
  Newspaper, MessageSquare, Trash2
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext.jsx';
import pb from '@/lib/pocketbaseClient.js';
import { GlobalSearchProvider, useGlobalSearch } from '@/components/GlobalSearch.jsx';
import { useSuperAdminShortcuts } from '@/hooks/useKeyboardShortcuts.jsx';
import LanguageSwitcher from '@/components/LanguageSwitcher.jsx';
import DarkModeToggle from '@/components/DarkModeToggle.jsx';

/* ── Nav groups with section headers ───────────────────────────────────────── */
const NAV_GROUPS = [
  {
    label: 'Vue d\'ensemble',
    items: [
      { path: '/superadmin/dashboard',          icon: LayoutDashboard,  label: 'Tableau de bord' },
      { path: '/superadmin/analytique',          icon: TrendingUp,       label: 'Analytique' },
      { path: '/superadmin/trafic',              icon: Globe,            label: 'Trafic du site' },
      { path: '/superadmin/rapports',            icon: BarChart3,        label: 'Rapports' },
      { path: '/superadmin/kanban',              icon: Kanban,           label: 'Vue Kanban' },
    ],
  },
  {
    label: 'Catalogue Immobilier',
    items: [
      { path: '/superadmin/programmes',          icon: Building2,        label: 'Programmes' },
      { path: '/superadmin/biens',               icon: Building2,        label: 'Villas' },
      { path: '/superadmin/parcelles-catalogue', icon: MapPin,           label: 'Parcelles' },
      { path: '/superadmin/terrain',             icon: MapPin,           label: 'Suivi Terrain' },
      { path: '/superadmin/regions',             icon: MapPin,           label: 'Régions & Sites' },
    ],
  },
  {
    label: 'Clients & Dossiers',
    items: [
      { path: '/superadmin/reservations',        icon: ClipboardList,    label: 'Réservations' },
      { path: '/superadmin/clients',             icon: Users,            label: 'Clients' },
      { path: '/superadmin/dossiers-bancaires',  icon: FileText,         label: 'Dossiers bancaires' },
      { path: '/superadmin/inscriptions',        icon: ClipboardList,    label: 'Inscriptions (détail)', badgeKey: 'pending' },
      { path: '/superadmin/diaspora',            icon: Globe,            label: 'Diaspora' },
    ],
  },
  {
    label: 'Finance & Paiements',
    items: [
      { path: '/superadmin/paiements',           icon: CreditCard,       label: 'Paiements' },
      { path: '/superadmin/contrats',            icon: FileCheck,        label: 'Contrats' },
      { path: '/superadmin/commissions',         icon: BadgeDollarSign,  label: 'Commissions' },
      { path: '/superadmin/commandes',           icon: Package,          label: 'Commandes' },
    ],
  },
  {
    label: 'Construction & Suivi',
    items: [
      { path: '/superadmin/suivi',               icon: HardHat,          label: 'Suivi chantier' },
      { path: '/superadmin/documents',           icon: FileText,         label: 'Documents' },
      { path: '/superadmin/documents-officiels', icon: FileCheck,        label: 'Docs officiels' },
    ],
  },
  {
    label: 'CRM & Marketing',
    items: [
      { path: '/superadmin/leads',               icon: UserPlus,         label: 'Leads CRM' },
      { path: '/superadmin/commercial',          icon: Users,            label: 'Commercial' },
      { path: '/superadmin/broadcast',           icon: Megaphone,        label: 'Messagerie groupée' },
      { path: '/superadmin/fluentcrm',           icon: Mail,             label: 'FluentCRM' },
      { path: '/superadmin/calendrier',          icon: CalendarDays,     label: 'Calendrier RDV' },
    ],
  },
  {
    label: 'Contenu & Support',
    items: [
      { path: '/superadmin/actualites',          icon: Newspaper,        label: 'Actualités' },
      { path: '/superadmin/temoignages',         icon: MessageSquare,    label: 'Témoignages' },
      { path: '/superadmin/contenu',             icon: FileEdit,         label: 'Éditeur contenu' },
      { path: '/superadmin/support',             icon: Zap,              label: 'Support client' },
    ],
  },
  {
    label: 'Outils & Admin',
    items: [
      { path: '/superadmin/automatisations',     icon: Zap,              label: 'Automatisations' },
      { path: '/superadmin/signatures',          icon: PenLine,          label: 'Signatures' },
      { path: '/superadmin/pdf',                 icon: FileOutput,       label: 'Générateur PDF' },
      { path: '/superadmin/modeles',             icon: BookTemplate,     label: 'Modèles' },
      { path: '/superadmin/export-comptable',    icon: Calculator,       label: 'Export comptable' },
      { path: '/superadmin/import',              icon: Upload,           label: 'Import Excel' },
      { path: '/superadmin/equipe',              icon: UsersRound,       label: 'Équipe' },
      { path: '/superadmin/utilisateurs',        icon: UserCog,          label: 'Utilisateurs' },
      { path: '/superadmin/audit',               icon: ScrollText,       label: 'Journal d\'audit' },
      { path: '/superadmin/parametres',          icon: Settings,         label: 'Paramètres' },
      { path: '/superadmin/guide',               icon: ScrollText,       label: 'Guide SuperAdmin' },
      { path: '/superadmin/reset',              icon: Trash2,           label: 'Réinitialisation données' },
    ],
  },
];

/* ── NavItem ────────────────────────────────────────────────────────────────── */
const NavItem = ({ item, isActive, compact, badge, onClick }) => (
  <Link
    to={item.path}
    onClick={onClick}
    title={compact ? item.label : undefined}
    className={`group relative flex items-center rounded-lg transition-all duration-150 ${
      compact ? 'justify-center p-2.5' : 'justify-between px-3 py-2'
    } ${
      isActive
        ? 'bg-[#C8A96E]/18 text-[#C8A96E]'
        : 'text-white/55 hover:text-white hover:bg-white/8'
    }`}
  >
    <div className={`flex items-center ${compact ? '' : 'gap-2.5'}`}>
      <item.icon
        size={compact ? 18 : 16}
        className={isActive ? 'text-[#C8A96E]' : 'text-white/55 group-hover:text-white'}
      />
      {!compact && (
        <span className={`text-[13px] font-medium ${isActive ? 'text-[#C8A96E]' : ''}`}>
          {item.label}
        </span>
      )}
    </div>
    {!compact && badge > 0 && (
      <span className="bg-red-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center">
        {badge > 99 ? '99+' : badge}
      </span>
    )}
    {compact && badge > 0 && (
      <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full ring-1 ring-[#3A0E14]" />
    )}
    {/* Tooltip for compact mode */}
    {compact && (
      <div className="absolute left-full ml-2.5 px-2.5 py-1.5 bg-gray-900 text-white text-xs font-medium rounded-lg whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50 shadow-xl">
        {item.label}
        <div className="absolute top-1/2 -left-1 -translate-y-1/2 border-4 border-transparent border-r-gray-900" />
      </div>
    )}
  </Link>
);

/* ── Inner component (needs GlobalSearch context) ───────────────────────────── */
const SuperAdminLayoutContent = () => {
  const location  = useLocation();
  const navigate  = useNavigate();
  const { currentUser, logout } = useAuth();
  const [compact, setCompact]                   = useState(false);
  const [pendingDocumentsCount, setPending]     = useState(0);
  const [mobileOpen, setMobileOpen]             = useState(false);

  const { open: openSearch } = useGlobalSearch();
  const { HelpModal } = useSuperAdminShortcuts({ openSearch });

  /* Pending documents badge */
  useEffect(() => {
    const fetch = async () => {
      try {
        const r = await pb.collection('registrations').getFullList({
          filter: 'status = "Virement reçu — en vérification"', $autoCancel: false,
        });
        setPending(r.length);
      } catch { /* silent */ }
    };
    fetch();
    pb.collection('registrations').subscribe('*', fetch);
    return () => pb.collection('registrations').unsubscribe('*');
  }, []);

  /* Close mobile on route change */
  useEffect(() => setMobileOpen(false), [location.pathname]);

  const handleLogout = () => { logout(); navigate('/connexion'); };

  const initials = currentUser?.name
    ? currentUser.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()
    : 'SA';

  const getBadge = (item) => {
    if (item.badgeKey === 'pending') return pendingDocumentsCount;
    return 0;
  };

  /* ── Sidebar inner ──────────────────────────────────────────────────────── */
  const SidebarInner = ({ mobile = false }) => (
    <div className="flex flex-col h-full bg-[#2A0A10]">
      {/* Top header */}
      <div className={`flex items-center border-b border-white/8 ${compact && !mobile ? 'justify-center p-3' : 'justify-between px-4 py-4'}`}>
        {(!compact || mobile) && (
          <div className="flex items-center gap-2.5">
            {/* Cercle logo CPI */}
            <div
              className="rounded-full flex items-center justify-center overflow-hidden flex-shrink-0"
              style={{
                width: 36, height: 36,
                background: 'linear-gradient(135deg, #8B1A1A, #5C0F0F)',
                boxShadow: '0 0 0 2px #C8A96E55',
              }}
            >
              <img
                src="/logos/cpi.webp"
                alt="CPI"
                onError={e => { e.currentTarget.style.display = 'none'; e.currentTarget.nextSibling.style.display = 'flex'; }}
                className="rounded-full bg-white object-contain"
                style={{ width: 28, height: 28, padding: '2px' }}
              />
              <div className="rounded-full bg-white items-center justify-center font-bold text-[#8B1A1A] text-xs"
                style={{ display: 'none', width: 28, height: 28 }}>C</div>
            </div>
            <div>
              <p className="text-sm font-bold text-white leading-tight">SuperAdmin</p>
              <p className="text-[10px] text-[#C8A96E]/60 uppercase tracking-wider">Accès complet</p>
            </div>
          </div>
        )}
        {compact && !mobile && (
          <div
            className="rounded-full flex items-center justify-center overflow-hidden"
            style={{
              width: 32, height: 32,
              background: 'linear-gradient(135deg, #8B1A1A, #5C0F0F)',
              boxShadow: '0 0 0 2px #C8A96E55',
            }}
          >
            <img
              src="/logos/cpi.webp"
              alt="CPI"
              onError={e => { e.currentTarget.style.display = 'none'; e.currentTarget.nextSibling.style.display = 'flex'; }}
              className="rounded-full bg-white object-contain"
              style={{ width: 24, height: 24, padding: '2px' }}
            />
            <div className="rounded-full bg-white items-center justify-center font-bold text-[#8B1A1A] text-[10px]"
              style={{ display: 'none', width: 24, height: 24 }}>C</div>
          </div>
        )}
        {!mobile && (
          <button
            onClick={() => setCompact(!compact)}
            className="p-1.5 rounded-lg hover:bg-white/10 text-white/40 hover:text-white transition-colors"
          >
            {compact ? <ChevronRight size={16} /> : <X size={16} />}
          </button>
        )}
        {mobile && (
          <button onClick={() => setMobileOpen(false)} className="p-1.5 rounded-lg hover:bg-white/10 text-white/40 hover:text-white">
            <X size={18} />
          </button>
        )}
      </div>

      {/* Search */}
      {(!compact || mobile) && (
        <div className="px-3 pt-3 pb-1">
          <button
            onClick={openSearch}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg bg-white/8 hover:bg-white/12 text-white/40 hover:text-white/70 text-[13px] transition-colors border border-white/6"
          >
            <Search size={13} />
            <span className="flex-1 text-left">Recherche...</span>
            <kbd className="text-[10px] bg-white/8 px-1.5 py-0.5 rounded text-white/30 font-mono">⌘K</kbd>
          </button>
        </div>
      )}
      {compact && !mobile && (
        <div className="px-2 pt-3 pb-1">
          <button onClick={openSearch} className="w-full p-2 rounded-lg bg-white/8 hover:bg-white/12 text-white/40 hover:text-white/70 transition-colors flex items-center justify-center" title="⌘K">
            <Search size={15} />
          </button>
        </div>
      )}

      {/* Nav groups */}
      <nav className="flex-1 overflow-y-auto sidebar-nav py-3 px-2.5 space-y-4">
        {NAV_GROUPS.map(group => (
          <div key={group.label}>
            {(!compact || mobile) && (
              <p className="text-[9.5px] font-bold uppercase tracking-[0.12em] text-white/25 px-3 mb-1.5">
                {group.label}
              </p>
            )}
            {compact && !mobile && <div className="h-px bg-white/8 mx-2 mb-2" />}
            <div className="space-y-0.5">
              {group.items.map(item => (
                <NavItem
                  key={item.path}
                  item={item}
                  isActive={location.pathname.startsWith(item.path)}
                  compact={compact && !mobile}
                  badge={getBadge(item)}
                  onClick={() => setMobileOpen(false)}
                />
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* User footer */}
      <div className={`border-t border-white/8 bg-black/20 ${compact && !mobile ? 'p-2' : 'p-3'}`}>
        {(!compact || mobile) && (
          <>
            <div className="flex items-center gap-2.5 mb-3 px-1">
              <div className="w-8 h-8 rounded-lg bg-[#C8A96E]/20 border border-[#C8A96E]/30 flex items-center justify-center font-bold text-xs text-[#C8A96E] flex-shrink-0">
                {initials}
              </div>
              <div className="overflow-hidden flex-1">
                <p className="text-[13px] font-semibold text-white truncate">{currentUser?.name || 'Super Admin'}</p>
                <p className="text-[10px] text-[#C8A96E]/70">Accès complet</p>
              </div>
            </div>
            <div className="flex items-center gap-2 mb-2">
              <div className="flex-1"><LanguageSwitcher /></div>
              <DarkModeToggle />
            </div>
          </>
        )}
        <button
          onClick={handleLogout}
          title="Déconnexion"
          className={`w-full flex items-center justify-center gap-2 rounded-lg text-[12px] font-medium text-white/45 hover:text-white hover:bg-white/8 transition-colors border border-white/8 ${compact && !mobile ? 'p-2' : 'py-2 px-3'}`}
        >
          <LogOut size={14} />
          {(!compact || mobile) && 'Déconnexion'}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F3F2EF]">
      <HelpModal />

      {/* ── Desktop sidebar ─────────────────────────────────────────────────── */}
      <aside className={`hidden md:flex flex-col fixed inset-y-0 left-0 z-40 transition-all duration-300 ease-out shadow-xl ${compact ? 'w-[64px]' : 'w-[230px]'}`}>
        <SidebarInner />
      </aside>

      {/* ── Mobile overlay + drawer ──────────────────────────────────────────── */}
      {mobileOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-[2px] z-40 md:hidden" onClick={() => setMobileOpen(false)} />
      )}
      <aside className={`fixed inset-y-0 left-0 z-50 w-[260px] flex flex-col md:hidden transition-transform duration-300 ease-out shadow-2xl ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <SidebarInner mobile />
      </aside>

      {/* ── Main content ────────────────────────────────────────────────────── */}
      <main className={`flex-1 flex flex-col min-w-0 transition-all duration-300 ${compact ? 'md:ml-[64px]' : 'md:ml-[230px]'}`}>

        {/* Desktop topbar */}
        <header className="hidden md:flex h-14 bg-white border-b border-border items-center justify-between px-6 sticky top-0 z-20 shadow-sm">
          <div className="flex items-center gap-2 text-sm">
            <span className="font-semibold text-foreground">SuperAdmin</span>
            <ChevronRight size={14} className="text-muted-foreground" />
            <span className="text-muted-foreground capitalize">
              {location.pathname.split('/').pop()?.replace(/-/g, ' ') || 'Dashboard'}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={openSearch} className="hidden lg:flex items-center gap-2 px-3 py-1.5 text-xs text-muted-foreground bg-muted rounded-lg hover:bg-border transition-colors">
              <Search size={13} /> Recherche <kbd className="ml-1 font-mono bg-background px-1 rounded border text-[10px]">⌘K</kbd>
            </button>
            <div className="h-5 w-px bg-border" />
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#C8A96E]/20 border border-[#C8A96E]/30 flex items-center justify-center font-bold text-[11px] text-[#C8A96E]">
                {initials}
              </div>
              <span className="text-sm font-medium text-foreground">{currentUser?.name?.split(' ')[0] || 'SuperAdmin'}</span>
            </div>
          </div>
        </header>

        {/* Mobile topbar */}
        <div className="md:hidden fixed inset-x-0 top-0 h-14 bg-[#2A0A10] text-white z-30 flex items-center justify-between px-4 shadow-lg">
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileOpen(true)} className="p-1.5 hover:bg-white/10 rounded-lg transition-colors">
              <Menu size={20} />
            </button>
            <div className="flex items-center gap-2">
              <Shield size={16} className="text-[#C8A96E]" />
              <span className="font-semibold text-sm">SuperAdmin</span>
            </div>
          </div>
          <button onClick={openSearch} className="p-2 hover:bg-white/10 rounded-lg transition-colors">
            <Search size={18} className="text-white/70" />
          </button>
        </div>

        {/* Page output */}
        <div className="flex-1 overflow-auto pt-14 md:pt-0">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

const SuperAdminLayout = () => (
  <GlobalSearchProvider>
    <SuperAdminLayoutContent />
  </GlobalSearchProvider>
);

export default SuperAdminLayout;
