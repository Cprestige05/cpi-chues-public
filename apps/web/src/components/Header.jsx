import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { programUrl } from '@/lib/utils.js';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Menu, X, LogOut, LayoutDashboard, ListOrdered,
  ChevronDown, Home, Building2, Layers, Banknote, HelpCircle,
  Phone, ArrowRight, MessageCircle, Mail, Facebook,
  Instagram, Linkedin, Newspaper,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext.jsx';
import NotificationCenter from '@/components/NotificationCenter.jsx';
import pb from '@/lib/pocketbaseClient.js';
import { CLIENT_SPACE_URL } from '@/lib/clientSpace.js';

const BURGUNDY = '#1400FF';
const GOLD     = '#D38918';
const DARK     = '#150E3D';
const DARK2    = '#1E0A4A';

/* ────────────────────────────────────────────────────────────── */
const Header = () => {
  const [scrolled, setScrolled]               = useState(false);
  const [menuOpen, setMenuOpen]               = useState(false);
  const [mobileAccordion, setMobileAccordion] = useState(null);
  const [programmes, setProgrammes]           = useState([]);
  const [profileOpen, setProfileOpen]         = useState(false);
  const [logoUrl, setLogoUrl]                 = useState('/logos/cpi.webp');
  const profileRef                            = useRef(null);
  const { currentUser, logout }               = useAuth();
  const location                              = useLocation();
  const navigate                              = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => { setMenuOpen(false); setMobileAccordion(null); }, [location.pathname]);

  useEffect(() => {
    pb.collection('programs')
      .getFullList({ filter: 'status != "Complet"', sort: '-mis_en_avant,-created', $autoCancel: false })
      .then(setProgrammes).catch(() => {});

    // Fetch logo depuis CMS (page_name="header", section_name="logo_image")
    pb.collection('pages_content').getFirstListItem(
      'page_name = "header" && section_name = "logo_image"', { $autoCancel: false }
    ).then(r => { if (r?.image_url) setLogoUrl(r.image_url); }).catch(() => {});
  }, []);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [menuOpen]);

  useEffect(() => {
    const handleClick = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const handleLogout = () => { logout(); navigate('/'); };

  const getDashboardPath = () => {
    if (!currentUser) return '/connexion';
    switch (currentUser.role) {
      case 'admin':            return '/admin/dashboard';
      case 'agent_commercial': return '/agent/dashboard';
      default:                 return '/dashboard';
    }
  };
  const dashboardPath = getDashboardPath();

  const isActive = (path, exact = false) =>
    exact ? location.pathname === path : location.pathname.startsWith(path);

  const getInitials = () => {
    if (!currentUser) return '?';
    const name = currentUser.name || currentUser.email || '';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const bienItems = [
    { label: 'Parcelles 200 & 225 m²',  sub: 'TF garanti',          to: '/parcelles', icon: Layers   },
    { label: 'Villas — F3, F4, F4 R+1', sub: 'Villas clés en main', to: '/villas',    icon: Building2 },
  ];

  return (
    <>
      {/* ════════════════════ FIXED WRAPPER ════════════════════ */}
      <div className="fixed top-0 left-0 right-0 z-50"
        style={{
          background: scrolled ? 'rgba(21,14,61,0.97)' : DARK,
          backdropFilter: scrolled ? 'blur(20px)' : 'none',
          WebkitBackdropFilter: scrolled ? 'blur(20px)' : 'none',
          borderBottom: `1px solid rgba(211,137,24,${scrolled ? 0.2 : 0.12})`,
          boxShadow: scrolled ? '0 4px 32px rgba(0,0,0,0.5)' : '0 2px 20px rgba(0,0,0,0.3)',
          transition: 'all 0.35s ease',
        }}>

        {/* Gold accent line */}
        <div className="absolute top-0 left-0 right-0 h-[2px]"
          style={{ background: `linear-gradient(90deg, transparent 0%, ${GOLD} 50%, transparent 100%)`, opacity: 0.55 }} />

        {/* ── Top bar (desktop only, hides on scroll) ─────────── */}
        <div className="hidden lg:flex items-center justify-between px-8 overflow-hidden transition-all duration-350"
          style={{
            height: scrolled ? '0px' : '38px',
            opacity: scrolled ? 0 : 1,
            pointerEvents: scrolled ? 'none' : 'auto',
            borderBottom: scrolled ? 'none' : `1px solid rgba(211,137,24,0.12)`,
            fontSize: '13px',
            color: 'rgba(255,255,255,0.85)',
          }}>
          <div className="flex items-center gap-4">
            <a href="https://wa.me/221776649400" target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-1.5 font-medium transition-colors hover:text-secondary">
              <MessageCircle size={14} style={{ color: GOLD }} /> +221 77 664 94 00
            </a>
            <span className="w-px h-3.5" style={{ background: 'rgba(255,255,255,0.18)' }} />
            <a href="mailto:contact@cpi-chues.com"
              className="flex items-center gap-1.5 transition-colors hover:text-secondary">
              <Mail size={14} style={{ color: GOLD }} /> contact@cpi-chues.com
            </a>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-medium" style={{ color: 'rgba(211,137,24,0.9)' }}>Suivez-nous</span>
            <span className="w-px h-3.5 mr-0.5" style={{ background: 'rgba(255,255,255,0.18)' }} />
            {[
              { Icon: Facebook,  href: 'https://facebook.com/cpiimmobilier' },
              { Icon: Instagram, href: 'https://instagram.com/cpiimmobilier' },
              { Icon: Linkedin,  href: 'https://linkedin.com/company/cpi-immobilier' },
            ].map(({ Icon, href }) => (
              <a key={href} href={href} target="_blank" rel="noopener noreferrer"
                className="flex items-center justify-center w-7 h-7 rounded-full transition-all duration-200 hover:text-white"
                style={{ color: 'rgba(255,255,255,0.7)' }}
                onMouseEnter={e => { e.currentTarget.style.background = 'rgba(211,137,24,0.18)'; }}
                onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}>
                <Icon size={14} />
              </a>
            ))}
          </div>
        </div>

        {/* ── Main nav bar ────────────────────────────────────── */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between transition-all duration-350"
          style={{ paddingTop: scrolled ? '10px' : '13px', paddingBottom: scrolled ? '10px' : '13px' }}>

          {/* Logo */}
          <Link to="/" className="flex items-center z-50 group shrink-0" aria-label="CPI Immobilier — CHUES — Accueil">
            {/* Lockup CPI × CHUES — une seule pastille blanche, séparateur fin */}
            <span className="flex items-center gap-2 sm:gap-2.5 rounded-lg bg-white shadow-sm transition-all duration-300 group-hover:shadow-md px-2.5 sm:px-3"
              style={{ height: scrolled ? 44 : 52 }}>
              <img
                src="/logos/cpi.png"
                alt="CPI Immobilier — Compagnie Prestige Immobilier"
                loading="eager"
                className="object-contain transition-all duration-300"
                style={{ height: scrolled ? 36 : 44, width: 'auto' }}
              />
              <span className="hidden sm:block w-px self-stretch my-2" style={{ background: 'rgba(0,0,0,0.12)' }} />
              <img
                src="/logos/chues.webp"
                alt="CHUES — Coopérative d'Habitat de l'Union des Enseignants du Sénégal"
                loading="eager"
                className="hidden sm:block object-contain transition-all duration-300"
                style={{ height: scrolled ? 30 : 36, width: 'auto' }}
              />
            </span>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden lg:flex items-center gap-0.5">
            <NavLink to="/" active={isActive('/', true)}>Accueil</NavLink>

            {/* Nos Biens */}
            <DropdownWrapper
              label="Nos Biens"
              active={isActive('/villas') || isActive('/parcelles')}>
              <DropdownPanel>
                {bienItems.map((item, i) => (
                  <Link key={i} to={item.to}
                    className="flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200 group/item hover:bg-[rgba(211,137,24,0.08)]">
                    <div className="p-1.5 rounded-lg shrink-0"
                      style={{ background: `${BURGUNDY}25`, border: `1px solid ${BURGUNDY}40` }}>
                      <item.icon size={14} style={{ color: GOLD }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-white/90 group-hover/item:text-secondary transition-colors">{item.label}</p>
                      <p className="text-xs mt-0.5" style={{ color: 'rgba(211,137,24,0.65)' }}>{item.sub}</p>
                    </div>
                    <ArrowRight size={13} className="opacity-0 group-hover/item:opacity-100 transition-opacity shrink-0" style={{ color: GOLD }} />
                  </Link>
                ))}
                <div className="mt-1 pt-2" style={{ borderTop: '1px solid rgba(211,137,24,0.15)' }}>
                  <Link to="/inscription"
                    className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-sm font-bold text-white transition-all duration-200 hover:shadow-[0_8px_24px_rgba(20,0,255,0.5)]"
                    style={{ background: `linear-gradient(135deg, ${BURGUNDY}, #0E00CC)` }}>
                    Déposer ma candidature <ArrowRight size={13} />
                  </Link>
                </div>
              </DropdownPanel>
            </DropdownWrapper>

            {/* Programmes */}
            <div className="relative group">
              <Link to="/programmes"
                className="flex items-center gap-1 px-3 py-2 text-sm font-medium rounded-lg transition-all duration-200 relative whitespace-nowrap"
                style={{ color: isActive('/programmes') ? GOLD : 'rgba(255,255,255,0.78)', background: isActive('/programmes') ? 'rgba(211,137,24,0.10)' : 'transparent' }}
                onMouseEnter={e => { if (!isActive('/programmes')) { e.currentTarget.style.color = '#fff'; e.currentTarget.style.background = 'rgba(255,255,255,0.06)'; } }}
                onMouseLeave={e => { if (!isActive('/programmes')) { e.currentTarget.style.color = 'rgba(255,255,255,0.78)'; e.currentTarget.style.background = 'transparent'; } }}>
                Programmes
                <ChevronDown size={12} className="transition-transform duration-300 group-hover:rotate-180 opacity-60" />
                {isActive('/programmes') && <ActiveDot />}
              </Link>
              <div className="absolute top-full left-1/2 -translate-x-1/2 pt-3 w-60 opacity-0 translate-y-2 invisible group-hover:opacity-100 group-hover:translate-y-0 group-hover:visible transition-all duration-200 z-50">
                <DropdownPanel>
                  {programmes.length > 0 ? programmes.slice(0, 6).map(p => (
                    <Link key={p.id} to={programUrl(p)}
                      className="flex items-center gap-2 px-4 py-2.5 text-sm transition-all duration-200 hover:bg-[rgba(211,137,24,0.08)] hover:text-secondary"
                      style={{ color: 'rgba(255,255,255,0.7)' }}>
                      <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: GOLD }} />
                      <span className="truncate">{p.titre}</span>
                    </Link>
                  )) : (
                    <Link to="/programmes"
                      className="flex items-center gap-2 px-4 py-2.5 text-sm transition-all duration-200 hover:bg-[rgba(211,137,24,0.08)] hover:text-secondary"
                      style={{ color: 'rgba(255,255,255,0.7)' }}>
                      <span className="w-1.5 h-1.5 rounded-full" style={{ background: GOLD }} /> Voir tous les programmes
                    </Link>
                  )}
                  <div className="mx-3 mt-1 pt-1.5" style={{ borderTop: '1px solid rgba(211,137,24,0.12)' }}>
                    <Link to="/programmes"
                      className="flex items-center justify-center gap-1 py-2 rounded-xl text-xs font-bold transition-all duration-200 hover:bg-[rgba(211,137,24,0.1)]"
                      style={{ color: GOLD }}>
                      Voir tous les programmes →
                    </Link>
                  </div>
                </DropdownPanel>
              </div>
            </div>

            <NavLink to="/financement"       active={isActive('/financement')}>Financement</NavLink>
            <NavLink to="/comment-ca-marche" active={isActive('/comment-ca-marche')}>Comment ça marche</NavLink>
            <NavLink to="/actualites"        active={isActive('/actualites')}>Actualités</NavLink>
            <NavLink to="/contact"           active={isActive('/contact')}>Contact</NavLink>
          </nav>

          {/* Desktop actions */}
          <div className="hidden lg:flex items-center gap-2">
            {currentUser ? (
              <>
                <NotificationCenter />

                {currentUser.role === 'user' && (
                  <IconAction to="/dashboard/echeances" title="Échéances">
                    <ListOrdered size={17} />
                  </IconAction>
                )}

                {/* Profile dropdown */}
                <div className="relative" ref={profileRef}>
                  <button
                    onClick={() => setProfileOpen(p => !p)}
                    className="flex items-center gap-2 px-2 py-1.5 rounded-xl transition-all duration-200"
                    style={{
                      background: profileOpen ? 'rgba(211,137,24,0.12)' : 'rgba(255,255,255,0.05)',
                      border: `1px solid ${profileOpen ? 'rgba(211,137,24,0.35)' : 'rgba(255,255,255,0.1)'}`,
                    }}>
                    <div className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold text-white"
                      style={{ background: `linear-gradient(135deg, ${BURGUNDY}, #0E00CC)` }}>
                      {getInitials()}
                    </div>
                    <div className="flex flex-col items-start">
                      <span className="text-xs font-semibold leading-none" style={{ color: 'rgba(255,255,255,0.9)' }}>
                        {currentUser.name?.split(' ')[0] || 'Mon compte'}
                      </span>
                      <span className="text-[10px] mt-0.5 capitalize" style={{ color: GOLD }}>
                        {currentUser.role === 'user' ? 'Membre' : currentUser.role}
                      </span>
                    </div>
                    <ChevronDown size={12} className={`transition-transform duration-300 ${profileOpen ? 'rotate-180' : ''}`}
                      style={{ color: 'rgba(255,255,255,0.4)' }} />
                  </button>

                  <AnimatePresence>
                    {profileOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 6, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 6, scale: 0.97 }}
                        transition={{ duration: 0.16 }}
                        className="absolute top-full right-0 mt-2 w-52 rounded-2xl overflow-hidden py-2"
                        style={{
                          background: DARK2,
                          border: `1px solid rgba(211,137,24,0.2)`,
                          boxShadow: '0 20px 60px rgba(0,0,0,0.6)',
                        }}>
                        <div className="px-4 py-2.5 mb-1" style={{ borderBottom: '1px solid rgba(211,137,24,0.1)' }}>
                          <p className="text-xs font-bold truncate" style={{ color: 'rgba(255,255,255,0.9)' }}>{currentUser.name}</p>
                          <p className="text-[10px] truncate mt-0.5" style={{ color: 'rgba(211,137,24,0.7)' }}>{currentUser.email}</p>
                        </div>
                        {[
                          { label: 'Mon Espace',     to: dashboardPath,           icon: LayoutDashboard },
                          { label: 'Mes Échéances',  to: '/dashboard/echeances',  icon: ListOrdered },
                        ].map(item => (
                          <Link key={item.to} to={item.to}
                            className="flex items-center gap-2.5 px-4 py-2.5 text-sm transition-all duration-200 hover:bg-[rgba(211,137,24,0.08)] hover:text-secondary"
                            style={{ color: 'rgba(255,255,255,0.7)' }}>
                            <item.icon size={14} /> {item.label}
                          </Link>
                        ))}
                        <div className="mt-1 mx-2 pt-1" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                          <button onClick={handleLogout}
                            className="w-full flex items-center gap-2.5 px-2 py-2.5 rounded-xl text-sm transition-all duration-200 hover:bg-[rgba(248,113,113,0.1)]"
                            style={{ color: '#f87171' }}>
                            <LogOut size={14} /> Déconnexion
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </>
            ) : (
              <a
                href={CLIENT_SPACE_URL}
                aria-label="Accéder à mon espace client"
                className="group/space rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-[#D38918] focus-visible:ring-offset-2 focus-visible:ring-offset-[#150E3D]"
              >
                <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.96 }}
                  className="flex items-center gap-2 pl-4 pr-2.5 py-2.5 rounded-xl text-sm font-bold text-white cursor-pointer whitespace-nowrap transition-shadow duration-200 hover:shadow-[0_10px_32px_rgba(20,0,255,0.7)]"
                  style={{
                    background: `linear-gradient(135deg, ${BURGUNDY} 0%, #0E00CC 100%)`,
                    boxShadow: `0 4px 16px rgba(20,0,255,0.45)`,
                  }}>
                  <LayoutDashboard size={16} className="opacity-90" />
                  Mon espace
                  <span className="flex items-center justify-center w-5 h-5 rounded-lg bg-white/15 transition-transform duration-200 group-hover/space:translate-x-0.5">
                    <ArrowRight size={13} />
                  </span>
                </motion.div>
              </a>
            )}
          </div>

          {/* Mobile toggle */}
          <div className="lg:hidden flex items-center gap-2 z-50">
            {currentUser && <NotificationCenter />}
            <motion.button
              onClick={() => setMenuOpen(!menuOpen)}
              whileTap={{ scale: 0.88 }}
              className="w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-200"
              style={{
                background: menuOpen ? 'rgba(211,137,24,0.12)' : 'rgba(255,255,255,0.06)',
                border: `1px solid ${menuOpen ? 'rgba(211,137,24,0.4)' : 'rgba(255,255,255,0.1)'}`,
              }}
              aria-label="Menu"
              aria-expanded={menuOpen}
              aria-controls="mobile-drawer">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={menuOpen ? 'x' : 'menu'}
                  initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }}
                  transition={{ duration: 0.15 }}>
                  {menuOpen ? <X size={20} style={{ color: GOLD }} /> : <Menu size={20} className="text-white" />}
                </motion.div>
              </AnimatePresence>
            </motion.button>
          </div>
        </div>
      </div>

      {/* ══════════════════ MOBILE OVERLAY ══════════════════════ */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div key="overlay"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 z-40 lg:hidden"
            style={{ background: 'rgba(0,0,0,0.72)', backdropFilter: 'blur(4px)' }}
            onClick={() => setMenuOpen(false)} />
        )}
      </AnimatePresence>

      {/* ══════════════════ MOBILE DRAWER ═══════════════════════ */}
      <AnimatePresence>
        {menuOpen && (
          <motion.aside key="drawer" id="mobile-drawer"
            initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 320 }}
            className="fixed top-0 right-0 bottom-0 w-[88vw] max-w-[360px] z-50 lg:hidden flex flex-col"
            style={{ background: DARK, borderLeft: `1px solid rgba(211,137,24,0.2)` }}>

            <div className="absolute top-0 left-0 right-0 h-[2px]"
              style={{ background: `linear-gradient(90deg, transparent, ${GOLD}, transparent)`, opacity: 0.55 }} />

            {/* Drawer header */}
            <div className="flex items-center justify-between px-5 h-16"
              style={{ borderBottom: '1px solid rgba(211,137,24,0.12)' }}>
              <div className="flex items-center gap-2.5">
                <img
                  src="/logos/cpi-header.webp"
                  alt="CPI Immobilier"
                  className="object-contain flex-shrink-0"
                  style={{ height: 46, width: 'auto' }}
                />
              </div>
              <button onClick={() => setMenuOpen(false)}
                aria-label="Fermer le menu"
                className="w-8 h-8 flex items-center justify-center rounded-lg transition-all duration-200 hover:bg-[rgba(211,137,24,0.1)]"
                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}>
                <X size={16} style={{ color: 'rgba(255,255,255,0.55)' }} />
              </button>
            </div>

            {/* User strip */}
            {currentUser && (
              <div className="px-5 py-3 flex items-center gap-3"
                style={{ background: 'rgba(211,137,24,0.05)', borderBottom: '1px solid rgba(211,137,24,0.1)' }}>
                <div className="w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold text-white"
                  style={{ background: `linear-gradient(135deg, ${BURGUNDY}, #0E00CC)` }}>
                  {getInitials()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-white truncate">{currentUser.name}</p>
                  <p className="text-[11px] capitalize truncate" style={{ color: GOLD }}>
                    {currentUser.role === 'user' ? 'Membre' : currentUser.role}
                  </p>
                </div>
              </div>
            )}

            {/* Nav */}
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
              <MobileNavItem to="/" icon={Home} label="Accueil" active={isActive('/', true)} />

              {/* Nos Biens accordion — même source que desktop (bienItems) */}
              <MobileAccordion
                id="biens" icon={Building2} label="Nos Biens"
                active={isActive('/villas') || isActive('/parcelles')}
                open={mobileAccordion === 'biens'}
                onToggle={() => setMobileAccordion(p => p === 'biens' ? null : 'biens')}>
                {bienItems.map(item => (
                  <AccLink key={item.to} to={item.to}>
                    <span className="font-medium">{item.label}</span>
                    {item.sub && <span className="block text-xs opacity-60 mt-0.5">{item.sub}</span>}
                  </AccLink>
                ))}
              </MobileAccordion>

              {/* Programmes accordion */}
              <MobileAccordion
                id="prog" icon={Layers} label="Programmes"
                active={isActive('/programmes')}
                open={mobileAccordion === 'prog'}
                onToggle={() => setMobileAccordion(p => p === 'prog' ? null : 'prog')}>
                {programmes.length > 0
                  ? programmes.map(p => <AccLink key={p.id} to={programUrl(p)}>{p.titre}</AccLink>)
                  : <AccLink to="/programmes">Voir tous les programmes</AccLink>
                }
              </MobileAccordion>

              <MobileNavItem to="/financement"       icon={Banknote}   label="Financement bancaire"  active={isActive('/financement')} />
              <MobileNavItem to="/comment-ca-marche" icon={HelpCircle} label="Comment ça marche" active={isActive('/comment-ca-marche')} />
              <MobileNavItem to="/actualites"        icon={Newspaper}  label="Actualités"        active={isActive('/actualites')} />
              <MobileNavItem to="/contact"           icon={Phone}      label="Contact"           active={isActive('/contact')} />
            </nav>

            {/* Auth buttons */}
            <div className="px-4 pb-8 pt-4 space-y-2.5" style={{ borderTop: '1px solid rgba(211,137,24,0.12)' }}>
              {currentUser ? (
                <>
                  <Link to={dashboardPath}
                    className="flex items-center justify-center gap-2 w-full py-3.5 rounded-xl text-sm font-bold text-white"
                    style={{ background: `linear-gradient(135deg, ${BURGUNDY}, #0E00CC)`, boxShadow: `0 4px 20px rgba(20,0,255,0.45)` }}>
                    <LayoutDashboard size={17} /> Mon Espace
                  </Link>
                  <button onClick={handleLogout}
                    className="w-full py-3 rounded-xl text-sm font-medium transition-all duration-200 hover:bg-[rgba(248,113,113,0.08)]"
                    style={{ color: '#f87171', border: '1px solid rgba(248,113,113,0.2)' }}>
                    Déconnexion
                  </button>
                </>
              ) : (
                <a
                  href={CLIENT_SPACE_URL}
                  aria-label="Accéder à mon espace client"
                  className="flex items-center justify-center gap-2 w-full py-3.5 rounded-xl text-sm font-bold text-white outline-none focus-visible:ring-2 focus-visible:ring-[#D38918] focus-visible:ring-offset-2 focus-visible:ring-offset-[#150E3D]"
                  style={{ background: `linear-gradient(135deg, ${BURGUNDY}, #0E00CC)`, boxShadow: `0 4px 20px rgba(20,0,255,0.45)` }}>
                  <LayoutDashboard size={17} /> Mon espace
                </a>
              )}
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
};

/* ── Sub-components ─────────────────────────────────────────── */

const GOLD_C = '#D38918';

const ActiveDot = () => (
  <span className="absolute bottom-1 left-3.5 right-3.5 h-[2px] rounded-full" style={{ background: GOLD_C, boxShadow: `0 0 8px ${GOLD_C}80` }} />
);

const NavLink = ({ to, children, active }) => (
  <Link to={to}
    className="relative px-3 py-2 text-sm font-medium rounded-lg transition-all duration-200 whitespace-nowrap"
    style={{ color: active ? GOLD_C : 'rgba(255,255,255,0.78)', background: active ? 'rgba(211,137,24,0.10)' : 'transparent' }}
    onMouseEnter={e => { if (!active) { e.currentTarget.style.color = '#fff'; e.currentTarget.style.background = 'rgba(255,255,255,0.06)'; } }}
    onMouseLeave={e => { if (!active) { e.currentTarget.style.color = 'rgba(255,255,255,0.78)'; e.currentTarget.style.background = 'transparent'; } }}>
    {children}
    {active && <ActiveDot />}
  </Link>
);

const DropdownWrapper = ({ label, active, children }) => (
  <div className="relative group">
    <button
      className="flex items-center gap-1 px-3 py-2 text-sm font-medium rounded-lg transition-all duration-200 relative whitespace-nowrap"
      style={{ color: active ? GOLD_C : 'rgba(255,255,255,0.78)', background: active ? 'rgba(211,137,24,0.10)' : 'transparent' }}
      onMouseEnter={e => { if (!active) { e.currentTarget.style.color = '#fff'; e.currentTarget.style.background = 'rgba(255,255,255,0.06)'; } }}
      onMouseLeave={e => { if (!active) { e.currentTarget.style.color = 'rgba(255,255,255,0.78)'; e.currentTarget.style.background = 'transparent'; } }}>
      {label}
      <ChevronDown size={12} className="transition-transform duration-300 group-hover:rotate-180 opacity-60" />
      {active && <ActiveDot />}
    </button>
    <div className="absolute top-full left-1/2 -translate-x-1/2 pt-3 w-72 opacity-0 translate-y-2 invisible group-hover:opacity-100 group-hover:translate-y-0 group-hover:visible transition-all duration-200 z-50">
      {children}
    </div>
  </div>
);

const DropdownPanel = ({ children }) => (
  <div className="rounded-2xl overflow-hidden p-2"
    style={{
      background: '#1E0A4A',
      border: '1px solid rgba(211,137,24,0.2)',
      boxShadow: '0 20px 60px rgba(0,0,0,0.55)',
    }}>
    {children}
  </div>
);

const IconAction = ({ to, title, children }) => (
  <Link to={to} title={title}
    className="p-2 rounded-lg transition-all duration-200"
    style={{ color: 'rgba(255,255,255,0.5)' }}
    onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.07)'; e.currentTarget.style.color = GOLD_C; }}
    onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'rgba(255,255,255,0.5)'; }}>
    {children}
  </Link>
);

const MobileNavItem = ({ to, icon: Icon, label, active }) => (
  <Link to={to}
    className="flex items-center gap-3 px-4 py-3.5 rounded-xl text-sm font-medium transition-all duration-200"
    style={{
      color: active ? GOLD_C : 'rgba(255,255,255,0.75)',
      background: active ? 'rgba(211,137,24,0.08)' : 'transparent',
    }}
    onMouseEnter={e => { if (!active) e.currentTarget.style.background = 'rgba(255,255,255,0.04)'; }}
    onMouseLeave={e => { if (!active) e.currentTarget.style.background = 'transparent'; }}>
    <Icon size={17} style={{ color: active ? GOLD_C : 'rgba(211,137,24,0.55)' }} />
    {label}
    {active && <span className="ml-auto w-1.5 h-1.5 rounded-full" style={{ background: GOLD_C }} />}
  </Link>
);

const MobileAccordion = ({ id, icon: Icon, label, active, open, onToggle, children }) => (
  <div>
    <button onClick={onToggle}
      aria-expanded={open}
      aria-controls={`mobile-accordion-${id}`}
      className="w-full flex items-center justify-between px-4 py-3.5 rounded-xl text-sm font-medium transition-all duration-200"
      style={{
        color: active ? GOLD_C : 'rgba(255,255,255,0.75)',
        background: open ? 'rgba(211,137,24,0.08)' : 'transparent',
      }}
      onMouseEnter={e => { if (!open) e.currentTarget.style.background = 'rgba(255,255,255,0.04)'; }}
      onMouseLeave={e => { if (!open) e.currentTarget.style.background = 'transparent'; }}>
      <span className="flex items-center gap-3">
        <Icon size={17} style={{ color: active ? GOLD_C : 'rgba(211,137,24,0.55)' }} />
        {label}
      </span>
      <ChevronDown size={14} className={`transition-transform duration-300 ${open ? 'rotate-180' : ''}`}
        style={{ color: 'rgba(211,137,24,0.5)' }} />
    </button>
    <AnimatePresence>
      {open && (
        <motion.div id={`mobile-accordion-${id}`} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.25 }} className="overflow-hidden">
          <div className="pl-6 pr-2 pb-2 space-y-0.5 border-l-2 ml-6 mt-1"
            style={{ borderColor: `rgba(211,137,24,0.3)` }}>
            {children}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  </div>
);

const AccSection = ({ label, children }) => (
  <>
    <p className="text-[10px] font-bold uppercase tracking-widest px-3 pt-2.5 pb-1"
      style={{ color: 'rgba(211,137,24,0.5)' }}>{label}</p>
    {children}
  </>
);

const AccLink = ({ to, children }) => (
  <Link to={to}
    className="block px-3 py-2.5 rounded-lg text-sm transition-all duration-200"
    style={{ color: 'rgba(255,255,255,0.65)' }}
    onMouseEnter={e => { e.currentTarget.style.background = 'rgba(211,137,24,0.08)'; e.currentTarget.style.color = GOLD_C; }}
    onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'rgba(255,255,255,0.65)'; }}>
    {children}
  </Link>
);

export default Header;
