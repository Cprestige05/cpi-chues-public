import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Facebook, Instagram, Linkedin, Youtube, ChevronUp, Send, MapPin, Phone, Mail, ArrowRight, Shield, CheckCircle } from 'lucide-react';
import pb from '@/lib/pocketbaseClient.js';
import { trackEvent } from '@/lib/analytics.js';

const BURGUNDY = '#8B1A1A';
const GOLD     = '#C8A96E';
const DARK     = '#1C0A10';

const Footer = () => {
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [contactInfo, setContactInfo] = useState({});
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState('idle');

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 400);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    pb.collection('pages_content').getFullList({ filter: 'page_name = "contact"', $autoCancel: false })
      .then(records => setContactInfo(records.reduce((a, r) => { a[r.section_name] = r; return a; }, {})))
      .catch(() => {});
  }, []);

  const handleNewsletter = async (e) => {
    e.preventDefault();
    if (!newsletterEmail) return;
    setNewsletterStatus('loading');
    try {
      await pb.collection('leads').create({ firstName: newsletterEmail.split('@')[0], email: newsletterEmail, source: 'Newsletter', status: 'Nouveau', priorite: 'Froid', interest: 'Non défini' }, { $autoCancel: false });
      trackEvent('Newsletter inscription');
    } catch {}
    setNewsletterStatus('done');
    setNewsletterEmail('');
    setTimeout(() => setNewsletterStatus('idle'), 4000);
  };

  const adresseLines = contactInfo['contact_adresse']?.description?.split('\n').filter(Boolean) || ['Ngor, Lot N°8 à côté de la station Shell', 'Dakar, Sénégal'];
  const phoneLines   = contactInfo['contact_phones']?.description?.split('\n').filter(Boolean) || ['+221 33 820 25 07', '+221 77 664 94 00'];
  const emailLine    = contactInfo['contact_email']?.title || 'cpi@cpi-immobilier.com';
  const fbLink       = contactInfo['social_facebook']?.description || 'https://facebook.com/cpiimmobilier';
  const igLink       = contactInfo['social_instagram']?.description || 'https://instagram.com/cpiimmobilier';
  const liLink       = contactInfo['social_linkedin']?.description || 'https://linkedin.com/company/cpi-immobilier';

  const navLinks = [
    { label: 'Accueil', to: '/' },
    { label: 'Logement enseignant Sénégal', to: '/logement-enseignant-senegal' },
    { label: 'Les Villas', to: '/villas' },
    { label: 'Les Parcelles', to: '/parcelles' },
    { label: 'Programmes', to: '/programmes' },
    { label: 'Financement CBAO', to: '/financement' },
    { label: 'Comment ça marche', to: '/comment-ca-marche' },
    { label: 'Actualités', to: '/actualites' },
    { label: 'À propos', to: '/about' },
    { label: 'Contact', to: '/contact' },
  ];

  const legalLinks = [
    { label: 'Conditions générales', to: '/cgu' },
    { label: 'Politique de confidentialité', to: '/confidentialite' },
    { label: 'Mentions légales', to: '/mentions-legales' },
  ];

  const regionLinks = [
    { label: 'Dakar', slug: 'dakar' },
    { label: 'Thiès', slug: 'thies' },
    { label: 'Diourbel', slug: 'diourbel' },
    { label: 'Saint-Louis', slug: 'saint-louis' },
    { label: 'Kaolack', slug: 'kaolack' },
    { label: 'Ziguinchor', slug: 'ziguinchor' },
    { label: 'Louga', slug: 'louga' },
    { label: 'Fatick', slug: 'fatick' },
    { label: 'Kolda', slug: 'kolda' },
    { label: 'Tambacounda', slug: 'tambacounda' },
    { label: 'Matam', slug: 'matam' },
    { label: 'Kaffrine', slug: 'kaffrine' },
    { label: 'Sédhiou', slug: 'sedhiou' },
    { label: 'Kédougou', slug: 'kedougou' },
  ];

  return (
    <footer className="relative font-sans" style={{ background: DARK }}>
      {/* Top gold line */}
      <div className="h-[2px] w-full" style={{ background: `linear-gradient(90deg, transparent, ${GOLD}, transparent)` }} />

      {/* Dot pattern overlay */}
      <div className="absolute inset-0 opacity-[0.025] pointer-events-none"
        style={{ backgroundImage: 'radial-gradient(circle, #fff 1px, transparent 1px)', backgroundSize: '28px 28px' }} />

      <div className="relative max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">

        {/* Newsletter strip */}
        <div className="py-10 border-b" style={{ borderColor: 'rgba(200,169,110,0.15)' }}>
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="text-center md:text-left">
              <h3 className="font-bold text-2xl text-white mb-1">Restez informé</h3>
              <p className="text-white/50 text-sm">Nos dernières offres et actualités immobilières</p>
            </div>
            <form onSubmit={handleNewsletter} className="w-full md:w-auto flex gap-2 max-w-md flex-1">
              {newsletterStatus === 'done' ? (
                <div className="flex-1 flex items-center gap-2 px-4 py-3 rounded-xl border text-sm font-medium text-emerald-400 border-emerald-500/30 bg-emerald-500/10">
                  <CheckCircle size={15} /> Merci pour votre inscription !
                </div>
              ) : (
                <>
                  <input type="email" required value={newsletterEmail} onChange={e => setNewsletterEmail(e.target.value)}
                    placeholder="Votre adresse email"
                    className="flex-1 min-w-0 bg-white/[0.06] border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-white/30 text-sm focus:outline-none focus:border-[#C8A96E] focus:ring-1 focus:ring-[#C8A96E] transition-all" />
                  <motion.button type="submit" whileTap={{ scale: 0.96 }} disabled={newsletterStatus === 'loading'}
                    className="flex items-center gap-2 px-5 py-3 rounded-xl font-bold text-sm text-white transition-all disabled:opacity-60 shrink-0"
                    style={{ background: BURGUNDY }}>
                    {newsletterStatus === 'loading' ? '…' : <><span className="hidden sm:inline">S'abonner</span><Send size={16} /></>}
                  </motion.button>
                </>
              )}
            </form>
          </div>
        </div>

        {/* Main grid */}
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-8 py-14">

          {/* Brand */}
          <div className="col-span-2 sm:col-span-2 lg:col-span-1 space-y-5">
            <div>
              <div className="inline-flex items-center gap-3 mb-3">
                {/* Logo CPI en cercle */}
                <div
                  className="rounded-full flex items-center justify-center overflow-hidden flex-shrink-0"
                  style={{
                    width: 48, height: 48,
                    background: `linear-gradient(135deg, ${BURGUNDY}, #5C0F0F)`,
                    boxShadow: `0 0 0 2px ${GOLD}55, 0 3px 10px rgba(0,0,0,0.4)`,
                  }}
                >
                  <img
                    src="/logos/cpi.webp"
                    alt="CPI Immobilier"
                    onError={e => { e.currentTarget.style.display = 'none'; e.currentTarget.nextSibling.style.display = 'flex'; }}
                    className="rounded-full bg-white object-contain"
                    style={{ width: 38, height: 38, padding: '2px' }}
                  />
                  <div className="rounded-full bg-white items-center justify-center font-bold text-[#8B1A1A] text-xs"
                    style={{ display: 'none', width: 38, height: 38 }}>CPI</div>
                </div>
                <div>
                  <p className="font-bold text-white text-lg leading-tight">CPI Immobilier</p>
                  <p className="text-[11px] uppercase tracking-widest font-medium" style={{ color: GOLD }}>Pour les enseignants</p>
                </div>
              </div>
              <p className="text-white/45 text-sm leading-relaxed">
                La Coopérative CHUES en partenariat avec CPI pour faciliter l'accès à la propriété aux enseignants du Sénégal.
              </p>
            </div>
            {/* Social */}
            <div className="flex items-center gap-2.5">
              {[
                { href: fbLink, Icon: Facebook, label: 'Facebook' },
                { href: igLink, Icon: Instagram, label: 'Instagram' },
                { href: liLink, Icon: Linkedin, label: 'LinkedIn' },
              ].map(({ href, Icon, label }) => (
                <motion.a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}
                  whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }}
                  className="w-9 h-9 rounded-full flex items-center justify-center text-white/50 transition-colors"
                  style={{ background: 'rgba(255,255,255,0.06)' }}
                  onMouseEnter={e => { e.currentTarget.style.background = BURGUNDY; e.currentTarget.style.color = '#fff'; }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.06)'; e.currentTarget.style.color = 'rgba(255,255,255,0.5)'; }}>
                  <Icon size={16} />
                </motion.a>
              ))}
            </div>
            {/* Trust badge */}
            <div className="flex items-center gap-2 text-xs text-white/30">
              <Shield size={13} style={{ color: GOLD }} />
              <span>
                Conception &amp; développement —{' '}
                <a
                  href="https://gtechsn.store/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors hover:text-white font-semibold"
                  style={{ color: GOLD }}
                >
                  GTech Digital
                </a>
              </span>
            </div>
          </div>

          {/* Navigation */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest mb-5" style={{ color: GOLD }}>Navigation</h4>
            <ul className="space-y-2.5">
              {navLinks.map(l => (
                <li key={l.to}>
                  <Link to={l.to} className="text-sm text-white/50 hover:text-white transition-colors flex items-center gap-1.5 group">
                    <span className="w-0 group-hover:w-2.5 h-px transition-all duration-200" style={{ background: GOLD }} />
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest mb-5" style={{ color: GOLD }}>Contact</h4>
            <ul className="space-y-3">
              <li className="flex items-start gap-2.5">
                <MapPin size={14} className="mt-0.5 shrink-0" style={{ color: GOLD }} />
                <span className="text-sm text-white/50 leading-relaxed">{adresseLines.join(' · ')}</span>
              </li>
              {phoneLines.map((phone, i) => {
                const clean = phone.replace(/\s/g, '').replace(/^\+/, '');
                const isWa  = phone.includes('77');
                return (
                  <li key={i} className="flex items-center gap-2.5">
                    <Phone size={13} className="shrink-0" style={{ color: GOLD }} />
                    <a href={isWa ? `https://wa.me/${clean}` : `tel:+${clean}`}
                      target={isWa ? '_blank' : undefined} rel="noopener noreferrer"
                      className="text-sm text-white/50 hover:text-white transition-colors">
                      {phone}{isWa ? ' (WhatsApp)' : ''}
                    </a>
                  </li>
                );
              })}
              <li className="flex items-center gap-2.5">
                <Mail size={13} className="shrink-0" style={{ color: GOLD }} />
                <a href={`mailto:${emailLine}`} className="text-sm text-white/50 hover:text-white transition-colors break-all">{emailLine}</a>
              </li>
            </ul>
          </div>

          {/* Legal + CTA */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest mb-5" style={{ color: GOLD }}>Informations légales</h4>
            <ul className="space-y-2.5 mb-6">
              {legalLinks.map(l => (
                <li key={l.to}>
                  <Link to={l.to} className="text-sm text-white/50 hover:text-white transition-colors">{l.label}</Link>
                </li>
              ))}
              <li>
                <a
                  href="https://cpi.sn"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-white/50 hover:text-white transition-colors flex items-center gap-1.5"
                >
                  Site institutionnel CPI
                  <ArrowRight size={11} className="opacity-50" />
                </a>
              </li>
            </ul>
            <Link to="/inscription">
              <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold text-white border transition-colors"
                style={{ background: `${BURGUNDY}80`, borderColor: `${BURGUNDY}` }}>
                S'inscrire maintenant <ArrowRight size={14} />
              </motion.div>
            </Link>
          </div>

        </div>

        {/* Régions — maillage interne pour les pages logement-enseignant-{region} */}
        <div className="py-8 border-t" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
          <h4 className="text-xs font-bold uppercase tracking-widest mb-4" style={{ color: GOLD }}>
            Logement enseignant par région
          </h4>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {regionLinks.map(r => (
              <Link
                key={r.slug}
                to={`/logement-enseignant-${r.slug}`}
                className="text-xs text-white/35 hover:text-white transition-colors"
              >
                {r.label}
              </Link>
            ))}
          </div>
        </div>

        {/* Copyright */}
        <div className="pb-10 pt-6 border-t flex flex-col items-center gap-3" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
          <p className="text-white/25 text-xs text-center">
            © {new Date().getFullYear()} CPI Immobilier SARL · Tous droits réservés · Supervision : Mme Aminata Sall SY, Commissaire Principale
          </p>
        </div>

      </div>

      {/* Scroll to top */}
      <AnimatePresence>
        {showScrollTop && (
          <motion.button
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }}
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="fixed bottom-[88px] right-6 w-11 h-11 rounded-full flex items-center justify-center shadow-xl z-50 text-white"
            style={{ background: BURGUNDY }}
            whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
            aria-label="Retour en haut">
            <ChevronUp size={20} />
          </motion.button>
        )}
      </AnimatePresence>
    </footer>
  );
};

export default Footer;
