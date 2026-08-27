/**
 * ParcellePage — /parcelles
 * Vue groupée par îlot : 64 îlots · 829 lots
 * Données dynamiques depuis PocketBase + fallback Excel-compatible
 */
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Helmet } from 'react-helmet';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence, useScroll, useTransform, useInView } from 'framer-motion';
import {
  Maximize2, ShieldCheck, Banknote, ArrowRight, CheckCircle2,
  Landmark, MapPin, Clock, Building2, ChevronDown, ChevronRight, TreePine,
  Zap, Star, Layers, Search, Phone, Home, BadgeCheck, SquareDashedBottom,
  FileText, Download, ExternalLink, Tag, Grid3x3, ChevronLeft,
  Filter, LayoutGrid, List, TrendingUp, X, Hash, Ruler, Info,
  ChevronsUpDown, Circle, BarChart3
} from 'lucide-react';
import Header from '@/components/Header.jsx';
import Footer from '@/components/Footer.jsx';
import WhatsAppButton from '@/components/WhatsAppButton.jsx';
import pb from '@/lib/pocketbaseClient.js';
import { trackEvent } from '@/lib/analytics.js';
import { useAuth } from '@/contexts/AuthContext.jsx';
import { fadeUp, stagger, BURGUNDY, GOLD, GOLD_DARK, DARK, CREAM } from '@/lib/motion.js';

/* ── helpers ─────────────────────────────────────────────────────────────── */
const fmt    = (n) => Number(n).toLocaleString('fr-FR');
const fmtSurface = (s) => {
  if (!s) return '200 m²';
  const str = String(s).trim();
  return str.includes('m²') ? str : `${str} m²`;
};
const isPdf = (url) => typeof url === 'string' && url.toLowerCase().endsWith('.pdf');

/* ── Couleurs par statut ─────────────────────────────────────────────────── */
const STATUT = {
  disponible: { label: 'Disponible', bg: '#dcfce7', text: '#166534', dot: '#22c55e', badge: '#16a34a' },
  reserve:    { label: 'Réservé',    bg: '#fef9c3', text: '#854d0e', dot: '#f59e0b', badge: '#d97706' },
  vendu:      { label: 'Vendu',      bg: '#f1f5f9', text: '#475569', dot: '#94a3b8', badge: '#64748b' },
};
const getStatut = (s) => STATUT[s] || { label: s || '—', bg: '#f3f4f6', text: '#6b7280', dot: '#9ca3af', badge: '#6b7280' };

/* ── Couleurs des îlots (charte : bleu / bordeaux / or) ──────────────────── */
const ILOT_PALETTE = [
  { bg: '#eef0ff', border: '#c7ccff', text: '#1400FF', dot: '#1400FF' },  // bleu
  { bg: '#fbeeee', border: '#e8cfce', text: '#5D1615', dot: '#5D1615' },  // bordeaux
  { bg: '#fdf6ec', border: '#f2ddb8', text: '#9a6410', dot: '#D38918' },  // or
];
const ilotColor = (ilotNum) => ILOT_PALETTE[(Number(ilotNum) - 1) % ILOT_PALETTE.length];

/* ── Fallback lots (quand DB vide) ──────────────────────────────────────── */
const FALLBACK_LOTS = [
  { id:'f1',  ilot:'1', numero_lot:'1',  surface:'1050 m²', prix:9800000,  statut:'disponible', forme:'Rectangle', caracteristique:'Bord route 10m',  position:null },
  { id:'f2',  ilot:'1', numero_lot:'2',  surface:'1050 m²', prix:9800000,  statut:'reserve',    forme:'Rectangle', caracteristique:'Double Facade',    position:'Angle' },
  { id:'f3',  ilot:'1', numero_lot:'3',  surface:'990 m²',  prix:8500000,  statut:'disponible', forme:'Trapèze',   caracteristique:'Bord route 10m',   position:null },
  { id:'f4',  ilot:'1', numero_lot:'4',  surface:'1188 m²', prix:9800000,  statut:'vendu',      forme:'Trapèze',   caracteristique:'Double Facade',     position:'Angle' },
  { id:'f5',  ilot:'2', numero_lot:'5',  surface:'899 m²',  prix:8500000,  statut:'disponible', forme:'Carré',     caracteristique:'Double Facade',     position:'Angle' },
  { id:'f6',  ilot:'3', numero_lot:'6',  surface:'200 m²',  prix:8500000,  statut:'disponible', forme:'Rectangle', caracteristique:null,               position:null },
  { id:'f7',  ilot:'3', numero_lot:'7',  surface:'200 m²',  prix:8500000,  statut:'disponible', forme:'Rectangle', caracteristique:'Bord route 15m',   position:null },
  { id:'f8',  ilot:'3', numero_lot:'8',  surface:'225 m²',  prix:9800000,  statut:'reserve',    forme:'Carré',     caracteristique:'Double Facade',     position:'Angle' },
  { id:'f9',  ilot:'3', numero_lot:'9',  surface:'200 m²',  prix:8500000,  statut:'disponible', forme:'Rectangle', caracteristique:null,               position:null },
  { id:'f10', ilot:'3', numero_lot:'10', surface:'225 m²',  prix:9800000,  statut:'disponible', forme:'Carré',     caracteristique:'Triple Facade',    position:'Angle' },
];

/* ── Données statiques ───────────────────────────────────────────────────── */
const STRENGTHS = [
  { icon: ShieldCheck, title: 'Sécurité juridique',        desc: 'Titre foncier individuel remis à chaque propriétaire.' },
  { icon: MapPin,      title: 'Viabilisation totale',      desc: 'Eau, électricité et voirie accessibles.' },
  { icon: Banknote,    title: 'Financement bancaire',           desc: 'Crédit immobilier sur 25 ans, taux préférentiel CHUES.' },
  { icon: Landmark,    title: 'Cadre légal CHUES',          desc: 'Convention tripartite signée le 07/01/2026.' },
  { icon: Clock,       title: 'Construire à votre rythme', desc: 'La construction peut venir quand vous voulez.' },
  { icon: Building2,   title: 'Option villa',               desc: "Combinez parcelle + construction d'une villa CPI." },
];
const FAQ_ITEMS = [
  { q: "Puis-je acheter une parcelle sans être enseignant ?",  a: "Non, le programme est réservé aux membres de la CHUES en règle avec leurs cotisations." },
  { q: "Le titre foncier est-il individuel ?",                 a: "Oui. Chaque acquéreur reçoit un titre foncier individuel à son nom." },
  { q: "Puis-je construire immédiatement ?",                   a: "Oui, les terrains sont viabilisés. Vous pouvez aussi attendre." },
  { q: "Comment est versé le financement bancaire ?",              a: "La banque partenaire effectue un versement unique à CPI. Vous remboursez sur 25 ans max." },
  { q: "Qu'est-ce qu'un lot en angle ou double façade ?",      a: "Un lot 'Angle' est en coin d'îlot (2 façades exposées sur la rue). 'Double Facade' signifie que le lot bénéficie d'une exposition sur deux voies publiques." },
  { q: "Comment est fixé le remboursement mensuel ?",          a: "La banque partenaire fixe les conditions de remboursement (taux, durée, mensualité) après analyse de votre dossier. Contactez notre équipe pour une étude personnalisée." },
];
const ACQUISITION_FALLBACK = [
  { num:'01', label:'Inscription sur la plateforme', desc:"Créez votre compte, complétez vos informations et soumettez vos documents.", delai:null, color: BURGUNDY },
  { num:'02', label:'Crédit conso partenaire',             desc:"Le dossier est étudié et validé par la banque partenaire.",                              delai:'48h max', color: BURGUNDY },
  { num:'03', label:'Signature du contrat',          desc:"Signez votre contrat de réservation pour sécuriser la parcelle.",           delai:null, color: BURGUNDY },
  { num:'04', label:'Régularisation foncière CPI',   desc:"CPI prend en charge toutes les démarches administratives et foncières.",    delai:null, color: BURGUNDY },
  { num:'05', label:'Remise du titre foncier',       desc:"Le titre foncier est remis personnellement à votre nom.",                   delai:null, color: BURGUNDY },
];

/* ── Composants utilitaires ─────────────────────────────────────────────── */
const Reveal = ({ children, className = '', delay = 0 }) => {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-60px' });
  return (
    <motion.div ref={ref} custom={delay} variants={fadeUp}
      initial="hidden" animate={inView ? 'visible' : 'hidden'} className={className}>
      {children}
    </motion.div>
  );
};

const FaqItem = ({ q, a, open, toggle }) => (
  <div className="border-b last:border-b-0" style={{ borderColor: 'rgba(211,137,24,0.15)' }}>
    <button onClick={toggle} className="w-full flex items-center justify-between py-5 text-left gap-4 text-white/90 hover:text-white transition-colors font-medium" aria-expanded={open}>
      <span className="text-sm">{q}</span>
      <motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.25 }}>
        <ChevronDown size={18} style={{ color: GOLD }} />
      </motion.span>
    </button>
    <AnimatePresence initial={false}>
      {open && (
        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3 }}>
          <p className="text-white/60 pb-5 text-sm leading-relaxed pr-8">{a}</p>
        </motion.div>
      )}
    </AnimatePresence>
  </div>
);

/* ── Carte lot compacte ─────────────────────────────────────────────────── */
const LotCard = ({ lot, waNumber, ilotNum }) => {
  const prix    = lot.prix || 8500000;
  const st      = getStatut(lot.statut);
  const ic      = ilotColor(ilotNum);
  const isAvail = lot.statut === 'disponible';
  // Compatibilité fallback (forme/position/caracteristique) + vrais champs DB (orientation/notes_internes)
  const position       = lot.position       || lot.orientation    || null;
  const caracteristique = lot.caracteristique || lot.notes_internes || null;
  const forme          = lot.forme          || null;
  const waMsg   = encodeURIComponent(`Bonjour, je suis intéressé(e) par la parcelle Lot N°${lot.numero_lot} — Îlot ${ilotNum}. Merci de me recontacter.`);

  return (
    <motion.div
      variants={fadeUp}
      layout
      className="bg-white rounded-2xl overflow-hidden flex flex-col"
      style={{
        border: `1.5px solid ${isAvail ? `${GOLD}35` : '#e5e7eb'}`,
        boxShadow: isAvail ? `0 2px 12px ${GOLD}15` : '0 1px 4px rgba(0,0,0,0.05)',
      }}
      whileHover={{ y: -3, boxShadow: `0 8px 24px rgba(0,0,0,0.10)` }}
      transition={{ duration: 0.2 }}>

      {/* Header coloré */}
      <div className="px-4 pt-4 pb-3 flex items-start justify-between gap-2"
        style={{ borderBottom: `1px solid #f3f4f6` }}>
        <div>
          <p className="text-xs font-semibold mb-0.5" style={{ color: ic.text }}>
            Îlot {ilotNum}
          </p>
          <p className="text-xl font-black" style={{ color: DARK }}>
            Lot <span style={{ color: BURGUNDY }}>N°{lot.numero_lot}</span>
          </p>
        </div>
        <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold"
          style={{ background: st.bg, color: st.text, border: `1px solid ${st.dot}30` }}>
          <span className="w-1.5 h-1.5 rounded-full" style={{ background: st.dot }} />
          {st.label}
        </span>
      </div>

      {/* Body */}
      <div className="px-4 py-3 flex-1 space-y-2">
        {/* Surface + forme */}
        <div className="flex items-center gap-3 flex-wrap">
          <span className="flex items-center gap-1 text-sm font-bold" style={{ color: DARK }}>
            <Maximize2 size={13} style={{ color: GOLD_DARK }} />
            {fmtSurface(lot.surface)}
          </span>
          {forme && (
            <span className="px-2 py-0.5 rounded-md text-[11px] font-medium text-gray-500 bg-gray-50 border border-gray-100">
              {forme}
            </span>
          )}
        </div>

        {/* Position + caractéristique */}
        <div className="flex flex-wrap gap-1.5">
          {position && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold"
              style={{ background: `${BURGUNDY}0D`, color: BURGUNDY, border: `1px solid ${BURGUNDY}20` }}>
              📐 {position}
            </span>
          )}
          {caracteristique && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold"
              style={{ background: `${GOLD}15`, color: GOLD_DARK, border: `1px solid ${GOLD}30` }}>
              <Tag size={9} /> {caracteristique}
            </span>
          )}
        </div>

        {/* Prix */}
        <div className="pt-1">
          <p className="font-black text-base leading-tight" style={{ color: BURGUNDY }}>
            {fmt(prix)} <span className="text-xs font-normal text-gray-400">FCFA</span>
          </p>
        </div>
      </div>

      {/* CTA */}
      <div className="px-4 pb-4">
        {isAvail ? (
          <div className="flex gap-2">
            <Link to={`/inscription?lot=${lot.numero_lot}&ilot=${ilotNum}`} className="flex-1">
              <motion.div whileTap={{ scale: 0.97 }}
                className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl font-bold text-white text-xs cursor-pointer"
                style={{ background: BURGUNDY }}>
                <ArrowRight size={13} /> Réserver
              </motion.div>
            </Link>
            <a href={`https://wa.me/${waNumber}?text=${waMsg}`} target="_blank" rel="noopener noreferrer"
              onClick={() => trackEvent('Clic WhatsApp', { source: 'parcelle' })}
              className="flex items-center justify-center w-10 h-10 rounded-xl border transition-colors hover:bg-gray-50 flex-shrink-0"
              style={{ borderColor: `${BURGUNDY}30` }}>
              <Phone size={14} style={{ color: BURGUNDY }} />
            </a>
          </div>
        ) : (
          <div className="flex items-center justify-center py-2.5 rounded-xl text-xs font-bold"
            style={{ background: st.bg, color: st.text }}>
            {lot.statut === 'reserve' ? '🟡 Réservé' : '⚫ Vendu'}
          </div>
        )}
      </div>
    </motion.div>
  );
};

/* ── Accordion d'un îlot ─────────────────────────────────────────────────── */
const LOTS_PER_ILOT_PREVIEW = 12;

const IlotAccordion = ({ ilotNum, lots, isExpanded, onToggle, waNumber }) => {
  const [showAll, setShowAll] = useState(false);
  const ic      = ilotColor(ilotNum);
  const dispo   = lots.filter(l => l.statut === 'disponible').length;
  const reserve = lots.filter(l => l.statut === 'reserve').length;
  const vendu   = lots.filter(l => l.statut === 'vendu').length;
  const lotsToDisplay = showAll ? lots : lots.slice(0, LOTS_PER_ILOT_PREVIEW);
  const hasMore = lots.length > LOTS_PER_ILOT_PREVIEW;

  return (
    <div className="rounded-2xl overflow-hidden border transition-all duration-300"
      style={{
        borderColor: isExpanded ? ic.border : '#e5e7eb',
        borderLeft: `4px solid ${ic.dot}`,
        boxShadow: isExpanded ? `0 4px 24px ${ic.dot}15` : '0 1px 4px rgba(0,0,0,0.04)',
      }}>

      {/* ── Header ─────────────────────────────────────────────── */}
      <button
        onClick={() => { onToggle(); setShowAll(false); }}
        className="w-full flex items-center gap-4 px-5 py-4 transition-colors text-left"
        style={{ background: isExpanded ? ic.bg : 'white' }}>

        {/* Numéro îlot */}
        <div className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-black text-base flex-shrink-0"
          style={{ background: ic.dot }}>
          {ilotNum}
        </div>

        {/* Infos */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-bold text-base" style={{ color: DARK }}>Îlot {ilotNum}</span>
            <span className="text-xs text-gray-400 font-medium">·</span>
            <span className="text-sm font-semibold text-gray-600">{lots.length} lot{lots.length > 1 ? 's' : ''}</span>
            {dispo > 0 && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold"
                style={{ background: '#dcfce7', color: '#166534' }}>
                <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
                {dispo} disponible{dispo > 1 ? 's' : ''}
              </span>
            )}
            {reserve > 0 && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold"
                style={{ background: '#fef9c3', color: '#854d0e' }}>
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                {reserve} réservé{reserve > 1 ? 's' : ''}
              </span>
            )}
            {vendu > 0 && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium text-gray-400"
                style={{ background: '#f1f5f9' }}>
                {vendu} vendu{vendu > 1 ? 's' : ''}
              </span>
            )}
          </div>
          {/* Plage de numéros */}
          <p className="text-xs text-gray-400 mt-0.5">
            Lots N°{Math.min(...lots.map(l => Number(l.numero_lot)))} à N°{Math.max(...lots.map(l => Number(l.numero_lot)))}
          </p>
        </div>

        {/* Progress bar dispo */}
        <div className="hidden sm:flex flex-col items-end gap-1.5 flex-shrink-0 w-24">
          <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
            <div className="h-full rounded-full transition-all duration-700"
              style={{
                width: `${Math.round(dispo / lots.length * 100)}%`,
                background: dispo > 0 ? '#22c55e' : '#94a3b8',
              }} />
          </div>
          <span className="text-[10px] text-gray-400">
            {Math.round(dispo / lots.length * 100)}% disponible
          </span>
        </div>

        {/* Chevron */}
        <motion.div animate={{ rotate: isExpanded ? 180 : 0 }} transition={{ duration: 0.25 }} className="flex-shrink-0">
          <ChevronDown size={18} style={{ color: ic.dot }} />
        </motion.div>
      </button>

      {/* ── Lots grid (expandable) ─────────────────────────────── */}
      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}>
            <div className="px-5 pb-5" style={{ borderTop: `1px solid ${ic.border}` }}>
              <div className="pt-4">
                <motion.div
                  variants={stagger}
                  initial="hidden"
                  animate="visible"
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                  {lotsToDisplay.map((lot) => (
                    <LotCard key={lot.id} lot={lot} ilotNum={ilotNum} waNumber={waNumber} />
                  ))}
                </motion.div>

                {/* Voir plus */}
                {hasMore && !showAll && (
                  <div className="mt-4 text-center">
                    <button
                      onClick={() => setShowAll(true)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold border transition-colors hover:bg-gray-50"
                      style={{ color: ic.dot, borderColor: ic.border }}>
                      Voir les {lots.length - LOTS_PER_ILOT_PREVIEW} lots restants <ChevronDown size={14} />
                    </button>
                  </div>
                )}
                {showAll && lots.length > LOTS_PER_ILOT_PREVIEW && (
                  <div className="mt-4 text-center">
                    <button
                      onClick={() => setShowAll(false)}
                      className="text-xs text-gray-400 hover:text-gray-700 underline">
                      Replier
                    </button>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

/* ── Carte d'îlot (grille — niveau 1) ────────────────────────────────────── */
const IlotCard = ({ ilotNum, lots, onSelect }) => {
  const ic      = ilotColor(ilotNum);
  const total   = lots.length;
  const dispo   = lots.filter(l => l.statut === 'disponible').length;
  const pct     = total ? Math.round(dispo / total * 100) : 0;
  const surfaces = lots.map(l => parseInt(String(l.surface).replace(/[^\d]/g, ''), 10)).filter(n => !isNaN(n) && n > 0);
  const minS = surfaces.length ? Math.min(...surfaces) : null;
  const maxS = surfaces.length ? Math.max(...surfaces) : null;
  const prices = lots.map(l => Number(l.prix)).filter(n => !isNaN(n) && n > 0);
  const minP = prices.length ? Math.min(...prices) : null;

  return (
    <motion.button
      onClick={() => onSelect(ilotNum)}
      whileHover={{ y: -5 }}
      className="group relative text-left rounded-3xl bg-white overflow-hidden flex flex-col transition-shadow hover:shadow-[0_16px_40px_rgba(21,14,61,0.10)]"
      style={{ border: `1px solid ${ic.border}`, boxShadow: '0 2px 12px rgba(21,14,61,0.05)' }}>
      <div className="h-1.5 w-full" style={{ background: ic.dot }} />
      <div className="p-5 flex flex-col flex-1">
        {/* En-tête */}
        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-white font-black text-lg shrink-0"
            style={{ background: ic.dot, boxShadow: `0 6px 16px ${ic.dot}45` }}>
            {ilotNum}
          </div>
          <div className="min-w-0">
            <div className="font-bold text-base leading-tight" style={{ color: DARK }}>Îlot {ilotNum}</div>
            <div className="text-xs text-gray-500 mt-0.5">{total} lot{total > 1 ? 's' : ''}</div>
          </div>
          {dispo > 0 ? (
            <span className="ml-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0"
              style={{ background: '#dcfce7', color: '#166534' }}>
              <span className="w-1.5 h-1.5 rounded-full bg-green-500" />{dispo} dispo
            </span>
          ) : (
            <span className="ml-auto text-[11px] font-bold text-gray-400 shrink-0">Complet</span>
          )}
        </div>
        {/* Jauge de disponibilité */}
        <div className="mb-4">
          <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
            <div className="h-full rounded-full transition-all duration-700"
              style={{ width: `${pct}%`, background: dispo > 0 ? '#22c55e' : '#94a3b8' }} />
          </div>
          <div className="text-[11px] text-gray-400 mt-1">{pct}% disponible</div>
        </div>
        {/* Fourchettes surface / prix */}
        <div className="grid grid-cols-2 gap-3 mt-auto">
          <div className="rounded-xl p-2.5" style={{ background: ic.bg }}>
            <div className="flex items-center gap-1 text-[10px] text-gray-400 uppercase tracking-wide"><Ruler size={10} /> Surface</div>
            <div className="text-sm font-bold mt-0.5" style={{ color: DARK }}>{minS ? (minS === maxS ? `${minS}` : `${minS}–${maxS}`) : '—'} m²</div>
          </div>
          <div className="rounded-xl p-2.5" style={{ background: ic.bg }}>
            <div className="flex items-center gap-1 text-[10px] text-gray-400 uppercase tracking-wide"><Tag size={10} /> À partir de</div>
            <div className="text-sm font-bold mt-0.5" style={{ color: DARK }}>{minP ? fmt(minP) : '—'}</div>
          </div>
        </div>
        {/* CTA */}
        <div className="flex items-center justify-end gap-1.5 mt-4 text-sm font-bold transition-transform group-hover:translate-x-0.5" style={{ color: ic.dot }}>
          Voir les lots <ChevronRight size={15} />
        </div>
      </div>
    </motion.button>
  );
};

/* ══════════════════════════════════════════════════════════════════════════ */
export default function ParcellePage() {

  const { isAdmin } = useAuth();

  /* ── État principal ──────────────────────────────────────────────────── */
  const [allLots,       setAllLots]       = useState([]);
  const [loadingAll,    setLoadingAll]    = useState(true);
  const [selectedIlot,  setSelectedIlot]  = useState('tous');
  const [expandedIlots, setExpandedIlots] = useState(new Set());
  const [ilotPage,      setIlotPage]      = useState(0);
  const [filterStatut,  setFilterStatut]  = useState('all');
  const [searchLot,     setSearchLot]     = useState('');
  const [openFaq,       setOpenFaq]       = useState(null);
  const [waNumber,      setWaNumber]      = useState('221776649400');
  const [planMasse,     setPlanMasse]     = useState(null);
  const [acquisitionRaw,setAcquisitionRaw]= useState([]);
  const [parcelleCms,   setParcelleCms]  = useState({});

  /* ── Refs + parallax ─────────────────────────────────────────────────── */
  const heroRef  = useRef(null);
  const ilotNavRef = useRef(null);
  const { scrollY } = useScroll();
  const heroY = useTransform(scrollY, [0, 500], [0, 120]);
  const heroO = useTransform(scrollY, [0, 300], [1, 0]);

  /* ── Fetch initial ───────────────────────────────────────────────────── */
  useEffect(() => {
    let ok = true;

    // Fetch contact phones, plan masse, acquisition steps + parcelles CMS
    Promise.all([
      pb.collection('pages_content').getFirstListItem(
        'page_name = "contact" && section_name = "contact_phones"', { $autoCancel: false }
      ).catch(() => null),
      pb.collection('pages_content').getFirstListItem(
        'page_name = "parcelles" && section_name = "plan_masse"', { $autoCancel: false }
      ).catch(() => null),
      pb.collection('pages_content').getFullList({
        filter: 'page_name = "acquisition_cbao"', sort: 'order', $autoCancel: false,
      }).catch(() => []),
      pb.collection('pages_content').getFullList({
        filter: 'page_name = "parcelles"', sort: 'order', $autoCancel: false,
      }).catch(() => []),
    ]).then(([phones, plan, acqRaw, parcelleRaw]) => {
      if (!ok) return;
      if (phones?.description) {
        const waLine = phones.description.split('\n').find(l => l.includes('77')) || '';
        const clean  = waLine.replace(/[\s+\-().]/g, '');
        if (clean.length >= 9) setWaNumber(clean);
      }
      if (plan) setPlanMasse(plan);
      setAcquisitionRaw(acqRaw || []);
      const pc = {}; (parcelleRaw || []).forEach(s => { pc[s.section_name] = s; }); setParcelleCms(pc);
    });

    // Fetch ALL lots (lightweight: all key fields for display)
    pb.collection('biens').getFullList({
      filter: '(typologie = "PARCELLE_200" || typologie = "PARCELLE_225")',
      sort: 'ilot,numero_lot',
      fields: 'id,ilot,numero_lot,statut,surface,prix,orientation,notes_internes,zone,typologie,programId',
      $autoCancel: false,
    }).then(items => {
      if (!ok) return;
      if (items.length > 0) {
        setAllLots(items);
      } else {
        setAllLots(FALLBACK_LOTS);
      }
      setLoadingAll(false);
    }).catch(() => {
      if (!ok) return;
      setAllLots(FALLBACK_LOTS);
      setLoadingAll(false);
    });

    // ── Synchro temps réel : refléter tout changement de statut des lots ──
    let unsub = null;
    pb.collection('biens').subscribe('*', (e) => {
      if (!ok) return;
      const r = e.record;
      if (!r) return;
      const isParcelle = r.typologie === 'PARCELLE_200' || r.typologie === 'PARCELLE_225';
      setAllLots(prev => {
        if (e.action === 'delete') return prev.filter(l => l.id !== r.id);
        if (!isParcelle) return prev;
        const mapped = {
          id: r.id, ilot: r.ilot, numero_lot: r.numero_lot, statut: r.statut,
          surface: r.surface, prix: r.prix, orientation: r.orientation,
          notes_internes: r.notes_internes, zone: r.zone, typologie: r.typologie, programId: r.programId,
        };
        const idx = prev.findIndex(l => l.id === r.id);
        if (idx === -1) return [...prev, mapped];
        const next = prev.slice();
        next[idx] = { ...next[idx], ...mapped };
        return next;
      });
    }, { $autoCancel: false }).then(u => { unsub = u; }).catch(() => {});

    return () => {
      ok = false;
      if (unsub) { try { unsub(); } catch { /* noop */ } }
      else { try { pb.collection('biens').unsubscribe('*'); } catch { /* noop */ } }
    };
  }, []);

  /* ── Données dérivées ────────────────────────────────────────────────── */

  // Filtrage global
  const filteredLots = useMemo(() => {
    return allLots.filter(lot => {
      if (!isAdmin && lot.statut !== 'disponible') return false;
      if (filterStatut !== 'all' && lot.statut !== filterStatut) return false;
      if (searchLot && !String(lot.numero_lot).toLowerCase().includes(searchLot.toLowerCase())
          && !String(lot.ilot).toLowerCase().includes(searchLot.toLowerCase())) return false;
      if (selectedIlot !== 'tous' && String(lot.ilot) !== String(selectedIlot)) return false;
      return true;
    });
  }, [allLots, filterStatut, searchLot, selectedIlot, isAdmin]);

  // Groupement par îlot (trié numériquement)
  const groupedByIlot = useMemo(() => {
    const map = {};
    filteredLots.forEach(lot => {
      const k = String(lot.ilot || '?');
      if (!map[k]) map[k] = [];
      map[k].push(lot);
    });
    // Tri numérique des lots au sein de chaque îlot
    Object.values(map).forEach(lots =>
      lots.sort((a, b) => Number(a.numero_lot) - Number(b.numero_lot))
    );
    return map;
  }, [filteredLots]);

  const sortedIlotKeys = useMemo(() => {
    return Object.keys(groupedByIlot).sort((a, b) => {
      const na = parseInt(a), nb = parseInt(b);
      if (!isNaN(na) && !isNaN(nb)) return na - nb;
      return a.localeCompare(b);
    });
  }, [groupedByIlot]);

  const ILOTS_PER_PAGE = 10;
  const totalIlotPages = selectedIlot === 'tous' ? Math.ceil(sortedIlotKeys.length / ILOTS_PER_PAGE) : 1;
  const pagedIlotKeys  = selectedIlot === 'tous'
    ? sortedIlotKeys.slice(ilotPage * ILOTS_PER_PAGE, (ilotPage + 1) * ILOTS_PER_PAGE)
    : sortedIlotKeys;

  // Tous les îlots disponibles (pour la navigation)
  const allIlotNumbers = useMemo(() => {
    const keys = [...new Set(allLots.map(l => String(l.ilot)).filter(Boolean))];
    return keys.sort((a, b) => {
      const na = parseInt(a), nb = parseInt(b);
      return (!isNaN(na) && !isNaN(nb)) ? na - nb : a.localeCompare(b);
    });
  }, [allLots]);

  // Stats globales
  const overallStats = useMemo(() => ({
    total:      allLots.length,
    disponible: allLots.filter(l => l.statut === 'disponible').length,
    reserve:    allLots.filter(l => l.statut === 'reserve').length,
    vendu:      allLots.filter(l => l.statut === 'vendu').length,
    nbIlots:    allIlotNumbers.length,
  }), [allLots, allIlotNumbers]);

  // Stats filtrées
  const filteredStats = useMemo(() => ({
    total:      filteredLots.length,
    disponible: filteredLots.filter(l => l.statut === 'disponible').length,
    reserve:    filteredLots.filter(l => l.statut === 'reserve').length,
    vendu:      filteredLots.filter(l => l.statut === 'vendu').length,
    nbIlots:    sortedIlotKeys.length,
  }), [filteredLots, sortedIlotKeys]);

  // Étapes acquisition — respecte is_active
  const acquisitionSteps = useMemo(() => {
    const src = acquisitionRaw.length > 0
      ? acquisitionRaw
          .filter(r => r.is_active !== false)  // respecte is_active
          .map((r, i) => {
            const raw = r.title || '';
            const num = raw.includes('—') ? raw.split('—')[0].trim() : String(i+1).padStart(2,'0');
            const label = raw.includes('—') ? raw.split('—').slice(1).join('—').trim() : raw;
            const lines = (r.description || '').split('\n');
            const delaiLine = lines.find(l => /^D[eé]lai\s*:/i.test(l.trim()));
            const desc = lines.filter(l => !/^D[eé]lai\s*:/i.test(l.trim())).join(' ').trim();
            const delai = delaiLine ? delaiLine.replace(/^D[eé]lai\s*:\s*/i, '').trim() : null;
            const colorVal = r.image_url || '';
            const color = colorVal.startsWith('#') ? colorVal : ACQUISITION_FALLBACK[i]?.color || BURGUNDY;
            return { num, label, desc, delai, color };
          })
      : ACQUISITION_FALLBACK;
    return src;
  }, [acquisitionRaw]);

  // ── Avantages pilotés par CMS (avantage_1…6) — respecte is_active ──
  const resolvedStrengths = STRENGTHS.map((fb, i) => {
    const rec = parcelleCms[`avantage_${i + 1}`];
    if (rec?.is_active === false) return null;
    return { icon: fb.icon, title: rec?.title || fb.title, desc: rec?.description || fb.desc };
  }).filter(Boolean);

  // ── FAQ pilotés par CMS (faq_1_q…6_q) — respecte is_active ──
  const resolvedFaqs = FAQ_ITEMS.map((fb, i) => {
    const rec = parcelleCms[`faq_${i + 1}_q`];
    if (rec?.is_active === false) return null;
    return { q: rec?.title || fb.q, a: rec?.description || fb.a };
  }).filter(Boolean);

  /* ── Handlers ────────────────────────────────────────────────────────── */
  const toggleIlot = useCallback((key) => {
    setExpandedIlots(prev => {
      const next = new Set(prev);
      next.has(key) ? next.delete(key) : next.add(key);
      return next;
    });
  }, []);

  const handleSelectIlot = (ilot) => {
    setSelectedIlot(ilot);
    setSearchLot('');
    setIlotPage(0);
    if (ilot !== 'tous') {
      // Auto-expand the selected ilot
      setExpandedIlots(new Set([String(ilot)]));
      // Scroll to lots section
      setTimeout(() => {
        document.getElementById('lots-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    } else {
      setExpandedIlots(new Set());
    }
  };

  const expandAll = () => {
    setExpandedIlots(new Set(sortedIlotKeys));
  };
  const collapseAll = () => {
    setExpandedIlots(new Set());
  };

  /* ── Render ──────────────────────────────────────────────────────────── */
  return (
    <>
      <Helmet>
        <title>Terrain enseignant Thiès — Parcelles viabilisées | CPI</title>
        <meta name="description" content={`Terrains à vendre à Ngolfagnick, Thiès pour enseignants et fonctionnaires du Sénégal membres CHUES. ${overallStats.total} lots viabilisés 200–225 m², titre foncier individuel, crédit CBAO jusqu'à 25 ans. Dès 8 500 000 FCFA.`} />
        <link rel="canonical" href="https://cpi-chues.com/parcelles" />
        <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
        <meta name="keywords" content="terrain à vendre Thiès, parcelle enseignant Sénégal, parcelle viabilisée Ngolfagnick, achat terrain enseignant, lot viabilisé Thiès titre foncier, terrain fonctionnaire Sénégal, parcelle programme CHUES, investissement immobilier Sénégal, logement enseignant Dakar terrain, logement enseignant Kaolack terrain, crédit CBAO terrain, terrain 200m² Thiès, financement parcelle fonctionnaire" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="CPI Immobilier Sénégal" />
        <meta property="og:locale" content="fr_SN" />
        <meta property="og:title" content="Parcelles viabilisées pour enseignants — CPI Immobilier" />
        <meta property="og:description" content="Parcelles viabilisées à Thiès avec titre foncier individuel. Programme exclusif enseignants, financement bancaire." />
        <meta property="og:url" content="https://cpi-chues.com/parcelles" />
        <meta property="og:image" content="https://res.cloudinary.com/dhh5g4a2h/image/upload/f_auto,q_auto/v1777296506/ChatGPT_Image_21_avr._2026_16_24_20_cdw7zw.png" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content="Parcelles viabilisées à Thiès pour enseignants du Sénégal — CPI Immobilier" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Parcelles viabilisées pour enseignants — CPI Immobilier" />
        <meta name="twitter:description" content="Parcelles viabilisées à Thiès avec titre foncier individuel. Programme exclusif enseignants, financement bancaire." />
        <meta name="twitter:image" content="https://res.cloudinary.com/dhh5g4a2h/image/upload/f_auto,q_auto/v1777296506/ChatGPT_Image_21_avr._2026_16_24_20_cdw7zw.png" />
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Accueil', item: 'https://cpi-chues.com/' },
            { '@type': 'ListItem', position: 2, name: 'Parcelles viabilisées' },
          ],
        })}</script>
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'RealEstateListing',
          name: `Parcelles viabilisées pour enseignants — Ngolfagnick, Thiès (${overallStats.total} lots)`,
          description: `${overallStats.total} lots viabilisés à Ngolfagnick, Thiès pour les enseignants du Sénégal membres CHUES. Superficie 200–225 m², eau, électricité, titre foncier individuel. Financement bancaire jusqu'à 25 ans.`,
          url: 'https://cpi-chues.com/parcelles',
          image: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?q=80&w=1600&auto=format&fit=crop',
          address: {
            '@type': 'PostalAddress',
            streetAddress: 'Ngolfagnick',
            addressLocality: 'Thiès',
            addressRegion: 'Thiès',
            addressCountry: 'SN',
          },
          geo: { '@type': 'GeoCoordinates', latitude: 14.79, longitude: -16.93 },
          offers: [
            {
              '@type': 'Offer',
              name: 'Parcelle 200 m²',
              price: '8500000',
              priceCurrency: 'XOF',
              availability: 'https://schema.org/InStock',
              description: 'Lot viabilisé 200 m² avec titre foncier individuel. Eau, électricité, voie goudronnée.',
            },
            {
              '@type': 'Offer',
              name: 'Parcelle 225 m² (angle / double façade)',
              price: '9800000',
              priceCurrency: 'XOF',
              availability: 'https://schema.org/InStock',
              description: 'Lot angle ou double façade 225 m² avec titre foncier individuel. Exposition optimale.',
            },
          ],
          amenityFeature: [
            { '@type': 'LocationFeatureSpecification', name: 'Réseau eau potable', value: true },
            { '@type': 'LocationFeatureSpecification', name: 'Réseau électrique SENELEC', value: true },
            { '@type': 'LocationFeatureSpecification', name: 'Voies goudronnées', value: true },
            { '@type': 'LocationFeatureSpecification', name: 'Titre foncier individuel', value: true },
            { '@type': 'LocationFeatureSpecification', name: 'Financement bancaire disponible', value: true },
          ],
          seller: {
            '@type': 'Organization',
            name: 'CPI — Compagnie Prestige Immobilier',
            url: 'https://cpi-chues.com',
            telephone: '+221776649400',
          },
        })}</script>
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: FAQ_ITEMS.map(f => ({
            '@type': 'Question',
            name: f.q,
            acceptedAnswer: { '@type': 'Answer', text: f.a },
          })),
        })}</script>
      </Helmet>

      <Header />

      <main id="main-content" tabIndex={-1} className="min-h-screen" style={{ background: CREAM }}>

        {/* ═══ HERO ════════════════════════════════════════════════════════ */}
        <section ref={heroRef} className="relative min-h-[80vh] flex items-center overflow-hidden" style={{ background: DARK }}>
          <motion.div className="absolute inset-0 scale-110 bg-cover bg-center"
            style={{
              backgroundImage: parcelleCms['hero_background']?.image_url ? `url(${parcelleCms['hero_background'].image_url})` : 'none',
              y: heroY,
            }}>
            <div className="absolute inset-0" style={{ background: `linear-gradient(to bottom, ${DARK}CC 0%, ${DARK}EE 60%, ${DARK} 100%)` }} />
          </motion.div>
          <div className="absolute inset-0 opacity-[0.04]"
            style={{ backgroundImage: `linear-gradient(${GOLD} 1px,transparent 1px),linear-gradient(90deg,${GOLD} 1px,transparent 1px)`, backgroundSize: '60px 60px' }} />
          <div className="absolute inset-0 opacity-20"
            style={{ background: `radial-gradient(ellipse at 30% 60%, ${BURGUNDY}88 0%, transparent 60%)` }} />

          <div className="relative max-w-6xl mx-auto px-5 sm:px-8 py-32 w-full">
            <motion.div style={{ opacity: heroO }}>
              <motion.div variants={stagger} initial="hidden" animate="visible" className="max-w-3xl">

                <motion.span variants={fadeUp}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold mb-6"
                  style={{ background: `${BURGUNDY}33`, border: `1px solid ${GOLD}44`, color: GOLD }}>
                  <Layers size={14} />
                  {loadingAll ? '…' : `${overallStats.nbIlots} îlots · ${overallStats.total} lots — Programme Enseignants CHUES`}
                </motion.span>

                <motion.h1 variants={fadeUp}
                  className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-[1.1] mb-6">
                  Parcelles viabilisées<br />
                  <span style={{ color: GOLD }}>par îlot</span>
                </motion.h1>

                <motion.p variants={fadeUp} className="text-lg text-white/70 max-w-xl leading-relaxed mb-10">
                  {loadingAll ? 'Chargement…' : (
                    <>
                      <strong className="text-white">{overallStats.disponible} lot{overallStats.disponible > 1 ? 's' : ''} disponible{overallStats.disponible > 1 ? 's' : ''}</strong> sur {overallStats.total} — terrains sécurisés avec titre foncier individuel, organisés en {overallStats.nbIlots} îlots clairement délimités.
                    </>
                  )}
                </motion.p>

                {/* Stats pills */}
                <motion.div variants={fadeUp} className="flex flex-wrap gap-3 mb-10">
                  {[
                    { label: 'Lots disponibles', value: loadingAll ? '…' : String(overallStats.disponible), color: '#22c55e' },
                    { label: 'Îlots', value: loadingAll ? '…' : String(overallStats.nbIlots), color: GOLD },
                    { label: 'Durée du prêt',        value: parcelleCms.duree_cbao?.title || '25 ans', color: '#8AA0FF' },
                    { label: 'Titre foncier',     value: 'Individuel', color: GOLD },
                  ].map(({ label, value, color }) => (
                    <div key={label} className="px-5 py-3 rounded-xl text-center"
                      style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)' }}>
                      <p className="font-bold text-sm" style={{ color }}>{value}</p>
                      <p className="text-white/50 text-xs mt-0.5">{label}</p>
                    </div>
                  ))}
                </motion.div>

                <motion.div variants={fadeUp} className="flex flex-wrap gap-3">
                  <Link to="/inscription">
                    <motion.span whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                      className="inline-flex items-center gap-2 px-7 py-4 rounded-xl font-bold text-white cursor-pointer"
                      style={{ background: BURGUNDY, boxShadow: `0 4px 20px ${BURGUNDY}50` }}>
                      Réserver ma parcelle <ArrowRight size={18} />
                    </motion.span>
                  </Link>
                  <button onClick={() => document.getElementById('lots-section')?.scrollIntoView({ behavior: 'smooth' })}>
                    <motion.span whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                      className="inline-flex items-center gap-2 px-7 py-4 rounded-xl font-bold text-white/80 cursor-pointer"
                      style={{ border: '1px solid rgba(255,255,255,0.2)' }}>
                      <Grid3x3 size={16} /> Voir les îlots
                    </motion.span>
                  </button>
                </motion.div>
              </motion.div>
            </motion.div>
          </div>

          <motion.div animate={{ y: [0, 8, 0] }} transition={{ repeat: Infinity, duration: 2 }}
            className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1">
            <span className="text-white/60 text-xs">Explorer les îlots</span>
            <ChevronDown size={16} className="text-white/60" />
          </motion.div>
        </section>

        {/* ═══ STATS GLOBALES ══════════════════════════════════════════════ */}
        <section style={{ background: DARK }}>
          <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { label: 'Total lots',    value: overallStats.total,      color: GOLD,      icon: Layers },
                { label: 'Disponibles',   value: overallStats.disponible, color: '#22c55e', icon: CheckCircle2 },
                { label: 'Îlots totaux',  value: overallStats.nbIlots,    color: '#8AA0FF', icon: Grid3x3 },
              ].map(({ label, value, color, icon: Icon }) => (
                <div key={label} className="flex flex-col items-center py-5 rounded-2xl"
                  style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
                  <Icon size={18} className="mb-2" style={{ color }} />
                  <p className="text-2xl font-black" style={{ color }}>
                    {loadingAll ? '…' : value}
                  </p>
                  <p className="text-white/70 text-xs uppercase tracking-wider mt-0.5">{label}</p>
                </div>
              ))}
            </div>

            {/* Barre de disponibilité globale */}
            {!loadingAll && overallStats.total > 0 && (
              <div className="mt-5">
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="text-white/60 font-semibold uppercase tracking-wider">Disponibilité globale</span>
                  <span className="font-bold" style={{ color: '#22c55e' }}>
                    {Math.round(overallStats.disponible / overallStats.total * 100)}% disponible
                    <span className="text-white/70 font-medium"> · {overallStats.disponible}/{overallStats.total} lots</span>
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.08)' }}>
                  <div className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${Math.round(overallStats.disponible / overallStats.total * 100)}%`, background: 'linear-gradient(90deg,#16a34a,#4ade80)' }} />
                </div>
              </div>
            )}
          </div>
        </section>

        {/* ═══ NAVIGATION RAPIDE PAR ÎLOT ══════════════════════════════════ */}
        <section className="sticky top-0 z-30 bg-white border-b border-gray-100 shadow-sm">
          <div className="max-w-6xl mx-auto px-4 sm:px-8">
            <div className="flex items-center gap-3 py-3">
              {/* Label */}
              <span className="text-xs font-bold text-gray-400 uppercase tracking-wider flex-shrink-0 hidden sm:block">
                Îlot :
              </span>

              {/* Scrollable pills */}
              <div ref={ilotNavRef} className="flex gap-1.5 overflow-x-auto scrollbar-hide flex-1 py-1" style={{ scrollbarWidth: 'none' }}>

                {/* Tous */}
                <button
                  onClick={() => handleSelectIlot('tous')}
                  className="flex-shrink-0 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap"
                  style={{
                    background: selectedIlot === 'tous' ? BURGUNDY : '#f3f4f6',
                    color: selectedIlot === 'tous' ? 'white' : '#374151',
                    boxShadow: selectedIlot === 'tous' ? `0 2px 8px ${BURGUNDY}35` : undefined,
                  }}>
                  Tous ({overallStats.total})
                </button>

                {/* Chaque îlot */}
                {allIlotNumbers.map(il => {
                  const ic = ilotColor(il);
                  const ilotsLots = allLots.filter(l => String(l.ilot) === String(il));
                  const dispoCt = ilotsLots.filter(l => l.statut === 'disponible').length;
                  const isSelected = String(selectedIlot) === String(il);
                  return (
                    <button key={il}
                      onClick={() => handleSelectIlot(il)}
                      className="flex-shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap"
                      style={{
                        background: isSelected ? ic.dot : '#f9fafb',
                        color: isSelected ? 'white' : ic.text,
                        border: `1px solid ${isSelected ? ic.dot : ic.border}`,
                        boxShadow: isSelected ? `0 2px 8px ${ic.dot}35` : undefined,
                      }}>
                      <span>Î.{il}</span>
                      {dispoCt > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full text-[10px] font-black"
                          style={{ background: isSelected ? 'rgba(255,255,255,0.25)' : '#dcfce7', color: isSelected ? 'white' : '#166534' }}>
                          {dispoCt}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Reset si filtre actif */}
              {selectedIlot !== 'tous' && (
                <button onClick={() => handleSelectIlot('tous')}
                  className="flex-shrink-0 p-2 rounded-lg hover:bg-gray-100 transition-colors">
                  <X size={14} className="text-gray-400" />
                </button>
              )}
            </div>
          </div>
        </section>

        {/* ═══ PLAN DE LOT / PLAN DE MASSE ════════════════════════════════ */}
        <section className="py-16 px-5 sm:px-8 bg-white">
          <div className="max-w-6xl mx-auto">
            <Reveal className="text-center mb-10">
              <span className="inline-block px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest mb-4"
                style={{ background: `${BURGUNDY}15`, color: BURGUNDY }}>
                Plan du lotissement
              </span>
              <h2 className="text-3xl sm:text-4xl font-bold mb-4" style={{ color: DARK }}>
                {planMasse?.title || 'Plan de masse — Vue générale des îlots'}
              </h2>
              <p className="text-gray-500 max-w-2xl mx-auto text-sm leading-relaxed">
                {planMasse?.description || "Consultez l'organisation générale : îlots, voiries et délimitations. Cliquez sur un îlot dans la navigation ci-dessus pour filtrer les lots."}
              </p>
            </Reveal>

            <Reveal>
              <div className="rounded-3xl overflow-hidden shadow-xl" style={{ border: `1px solid ${BURGUNDY}20` }}>
                {planMasse?.image_url ? (
                  <>
                    <div className="hidden md:block relative bg-gray-50" style={{ height: '700px' }}>
                      {isPdf(planMasse.image_url) ? (
                        <iframe src={`${planMasse.image_url}#toolbar=1&navpanes=0&view=FitH`}
                          className="w-full h-full border-0" title="Plan de masse CPI" />
                      ) : (
                        <div className="w-full h-full overflow-auto flex items-start justify-center p-6">
                          <img src={planMasse.image_url} alt="Plan de masse" className="max-w-none"
                            style={{ maxHeight: '650px', objectFit: 'contain' }} />
                        </div>
                      )}
                      <div className="absolute top-4 right-4 flex gap-2">
                        <a href={planMasse.image_url} target="_blank" rel="noopener noreferrer"
                          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-white shadow-lg"
                          style={{ background: 'rgba(21,14,61,0.80)', backdropFilter: 'blur(8px)' }}>
                          <ExternalLink size={12} /> Plein écran
                        </a>
                        <a href={planMasse.image_url} download="plan-masse-cpi.pdf"
                          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-white shadow-lg"
                          style={{ background: `rgba(20,0,255,0.85)`, backdropFilter: 'blur(8px)' }}>
                          <Download size={12} /> Télécharger
                        </a>
                      </div>
                    </div>

                    <div className="md:hidden p-8 text-center" style={{ background: `${DARK}05` }}>
                      <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4"
                        style={{ background: `${BURGUNDY}15` }}>
                        <FileText size={28} style={{ color: BURGUNDY }} />
                      </div>
                      <p className="font-bold mb-1" style={{ color: DARK }}>Plan de masse disponible</p>
                      <p className="text-sm text-gray-500 mb-5">Visualisez les {overallStats.nbIlots} îlots et la voirie du programme.</p>
                      <div className="flex flex-col sm:flex-row gap-3 justify-center">
                        <a href={planMasse.image_url} target="_blank" rel="noopener noreferrer"
                          className="flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-bold text-white text-sm"
                          style={{ background: BURGUNDY }}>
                          <ExternalLink size={14} /> Voir le plan
                        </a>
                        <a href={planMasse.image_url} download="plan-masse-cpi.pdf"
                          className="flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-bold text-sm border"
                          style={{ color: BURGUNDY, borderColor: `${BURGUNDY}40` }}>
                          <Download size={14} /> Télécharger
                        </a>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-t border-gray-100 bg-white">
                      <div className="flex flex-wrap items-center gap-4">
                        <div className="flex items-center gap-2 text-sm text-gray-500">
                          <Grid3x3 size={14} style={{ color: GOLD_DARK }} />
                          <span><strong className="text-gray-700">{overallStats.nbIlots}</strong> îlots</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-gray-500">
                          <Layers size={14} style={{ color: GOLD_DARK }} />
                          <span><strong className="text-gray-700">{overallStats.total}</strong> lots</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-gray-500">
                          <ShieldCheck size={14} style={{ color: GOLD_DARK }} />
                          <span>Titre foncier individuel</span>
                        </div>
                      </div>
                      <button onClick={() => document.getElementById('lots-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white transition-transform hover:-translate-y-0.5"
                        style={{ background: BURGUNDY, boxShadow: `0 4px 16px ${BURGUNDY}30` }}>
                        <Grid3x3 size={14} /> Voir le catalogue des îlots <ArrowRight size={14} />
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="p-16 text-center bg-white">
                    <SquareDashedBottom size={48} className="mx-auto mb-4 opacity-20" style={{ color: BURGUNDY }} />
                    <p className="font-medium text-gray-400 mb-1">Plan de masse en cours d'intégration</p>
                    <p className="text-sm text-gray-300">Le Super Admin peut ajouter le plan depuis le tableau de bord.</p>
                    <p className="text-xs text-gray-200 mt-2">Page : "parcelles" · Section : "plan_masse" · image_url = URL du fichier PDF ou image</p>
                  </div>
                )}
              </div>
            </Reveal>
          </div>
        </section>

        {/* ═══ CATALOGUE DES LOTS — GROUPÉ PAR ÎLOT ═══════════════════════ */}
        <section id="lots-section" className="py-16 px-5 sm:px-8" style={{ background: CREAM }}>
          <div id="catalogue-lots" style={{position:'relative',top:'-80px',visibility:'hidden'}}/>
          <div className="max-w-6xl mx-auto">

            {/* ── En-tête + filtres ────────────────────────────────────── */}
            <Reveal className="mb-8">
              <div className="flex flex-col gap-5">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div>
                    <span className="inline-block px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest mb-3"
                      style={{ background: `${BURGUNDY}15`, color: BURGUNDY }}>
                      Catalogue des lots
                    </span>
                    <h2 className="text-3xl sm:text-4xl font-bold" style={{ color: DARK }}>
                      {selectedIlot === 'tous' ? `${sortedIlotKeys.length} îlot${sortedIlotKeys.length > 1 ? 's' : ''}` : `Îlot ${selectedIlot}`}
                    </h2>
                    <p className="text-gray-500 mt-1 text-sm">
                      {filteredStats.total} lot{filteredStats.total > 1 ? 's' : ''} ·{' '}
                      <span className="text-green-600 font-semibold">{filteredStats.disponible} disponible{filteredStats.disponible > 1 ? 's' : ''}</span>
                      {isAdmin && filteredStats.reserve > 0 && <> · <span className="text-amber-600 font-semibold">{filteredStats.reserve} réservé{filteredStats.reserve > 1 ? 's' : ''}</span></>}
                      {filterStatut !== 'all' || searchLot || selectedIlot !== 'tous' ? <> · <span className="text-primary">filtre actif</span></> : null}
                    </p>
                  </div>

                  {/* Légende statut */}
                  <div className="flex items-center gap-4 text-[11px] font-semibold text-gray-500 flex-wrap">
                    <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-green-500" /> Disponible</span>
                    <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> Réservé</span>
                    <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-gray-300" /> Vendu</span>
                  </div>
                </div>

                {/* Filtres statut + recherche */}
                <div className="flex flex-wrap gap-3 items-center">
                  {/* Statut */}
                  <div className="flex items-center gap-1 p-1 rounded-xl bg-white shadow-sm border border-gray-100">
                    {[
                      { key: 'all',        label: 'Tous' },
                      { key: 'disponible', label: '● Disponibles', color: '#22c55e' },
                    ].map(({ key, label, color }) => (
                      <button key={key}
                        onClick={() => setFilterStatut(key)}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1"
                        style={{
                          background: filterStatut === key ? (key === 'all' ? BURGUNDY : BURGUNDY) : 'transparent',
                          color: filterStatut === key ? 'white' : (color || '#666'),
                        }}>
                        {label}
                      </button>
                    ))}
                  </div>

                  {/* Recherche lot */}
                  <div className="relative flex-1 sm:flex-none sm:w-44">
                    <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type="text" placeholder="N° lot ou îlot…"
                      value={searchLot}
                      onChange={e => setSearchLot(e.target.value)}
                      className="w-full pl-8 pr-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:ring-2 bg-white"
                      style={{ focusRingColor: BURGUNDY }}
                    />
                    {searchLot && (
                      <button type="button" aria-label="Effacer la recherche" onClick={() => setSearchLot('')} className="absolute right-2 top-1/2 -translate-y-1/2 p-1">
                        <X size={14} className="text-gray-500" />
                      </button>
                    )}
                  </div>

                  {/* Reset tout */}
                  {(filterStatut !== 'all' || searchLot || selectedIlot !== 'tous') && (
                    <button
                      onClick={() => { setFilterStatut('all'); setSearchLot(''); setSelectedIlot('tous'); setExpandedIlots(new Set()); setIlotPage(0); }}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border transition-colors hover:bg-red-50"
                      style={{ borderColor: '#fecaca', color: '#b91c1c' }}>
                      <X size={12} /> Réinitialiser
                    </button>
                  )}
                </div>
              </div>
            </Reveal>

            {/* ── Loading ──────────────────────────────────────────────── */}
            {loadingAll ? (
              <div className="space-y-3">
                {[1,2,3,4,5].map(i => (
                  <div key={i} className="bg-white rounded-2xl h-20 animate-pulse border border-gray-100" />
                ))}
              </div>

            /* ── Aucun résultat ─────────────────────────────────────── */
            ) : sortedIlotKeys.length === 0 ? (
              <Reveal>
                <div className="text-center py-20 bg-white rounded-3xl border border-gray-100">
                  <SquareDashedBottom size={40} className="mx-auto mb-4 text-gray-300" />
                  <p className="text-gray-500 font-medium mb-1">Aucun lot ne correspond à ces critères.</p>
                  <button
                    onClick={() => { setFilterStatut('all'); setSearchLot(''); setSelectedIlot('tous'); setExpandedIlots(new Set()); }}
                    className="mt-4 px-5 py-2 rounded-xl text-sm font-bold text-white"
                    style={{ background: BURGUNDY }}>
                    Réinitialiser les filtres
                  </button>
                </div>
              </Reveal>

            /* ── ACCORDÉONS PAR ÎLOT ────────────────────────────────── */
            /* ── NIVEAU 2 : lots de l'îlot sélectionné ──────────────── */
            ) : selectedIlot !== 'tous' ? (
              <>
                <button onClick={() => handleSelectIlot('tous')}
                  className="inline-flex items-center gap-2 mb-6 px-4 py-2 rounded-xl text-sm font-bold border transition-colors hover:bg-white"
                  style={{ borderColor: `${BURGUNDY}30`, color: BURGUNDY }}>
                  <ChevronLeft size={15} /> Tous les îlots
                </button>
                <motion.div variants={stagger} initial="hidden" animate="visible"
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                  {(groupedByIlot[selectedIlot] || []).map((lot) => (
                    <LotCard key={lot.id} lot={lot} ilotNum={selectedIlot} waNumber={waNumber} />
                  ))}
                </motion.div>
              </>

            /* ── NIVEAU 1 : grille de cartes d'îlots ────────────────── */
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {pagedIlotKeys.map((ilotKey) => (
                    <IlotCard key={ilotKey} ilotNum={ilotKey} lots={groupedByIlot[ilotKey]} onSelect={handleSelectIlot} />
                  ))}
                </div>

                {/* ── Pagination îlots ── */}
                {totalIlotPages > 1 && (
                  <div className="flex items-center justify-between mt-8 px-1">
                    <button
                      onClick={()=>{ setIlotPage(p=>Math.max(0,p-1)); setExpandedIlots(new Set()); window.scrollTo({top: document.getElementById('catalogue-lots')?.offsetTop - 80 || window.scrollY - 200, behavior:'smooth'}); }}
                      disabled={ilotPage===0}
                      className="flex items-center gap-2 px-5 py-2.5 rounded-xl border font-bold text-sm transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                      style={{borderColor:`${BURGUNDY}30`, color: BURGUNDY}}>
                      ← Précédent
                    </button>
                    <span className="text-sm text-gray-400 font-medium">
                      Page {ilotPage + 1} / {totalIlotPages}
                    </span>
                    <button
                      onClick={()=>{ setIlotPage(p=>Math.min(totalIlotPages-1,p+1)); setExpandedIlots(new Set()); window.scrollTo({top: document.getElementById('catalogue-lots')?.offsetTop - 80 || window.scrollY - 200, behavior:'smooth'}); }}
                      disabled={ilotPage===totalIlotPages-1}
                      className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm text-white transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                      style={{background: BURGUNDY}}>
                      Suivant →
                    </button>
                  </div>
                )}
              </>
            )}

            {/* ── Note de bas de section ──────────────────────────────── */}
            {!loadingAll && filteredStats.total > 0 && (
              <Reveal className="mt-8">
                <div className="flex items-start gap-3 p-4 rounded-2xl bg-white border border-gray-100 shadow-sm">
                  <BadgeCheck size={18} className="mt-0.5 flex-shrink-0" style={{ color: GOLD_DARK }} />
                  <p className="text-sm text-gray-500 leading-relaxed">
                    <strong className="text-gray-700">Tous les lots sont viabilisés</strong> — eau, électricité et voirie accessibles. Titre foncier individuel remis à chaque propriétaire. Prix indicatifs, conditions de financement définitives fixées par la banque partenaire.
                  </p>
                </div>
              </Reveal>
            )}
          </div>
        </section>

        {/* ═══ AVANTAGES ════════════════════════════════════════════════════ */}
        <section className="py-20 px-5 sm:px-8 relative overflow-hidden" style={{ background: DARK }}>
          <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage:`radial-gradient(${GOLD} 1px,transparent 1px)`, backgroundSize:'30px 30px' }}/>
          <div className="max-w-6xl mx-auto relative">
            <Reveal className="text-center mb-14">
              <span className="inline-block px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest mb-4"
                style={{ background:`${GOLD}20`, color:GOLD }}>
                {parcelleCms['avantages_badge']?.title || 'Les avantages'}
              </span>
              <h2 className="text-3xl sm:text-4xl font-bold text-white mb-3">
                {parcelleCms['avantages_titre']?.title || 'Pourquoi choisir une parcelle CPI ?'}
              </h2>
              {(parcelleCms['avantages_sous_titre']?.description || null) && (
                <p className="text-white/50 text-sm max-w-xl mx-auto mt-2">
                  {parcelleCms['avantages_sous_titre'].description}
                </p>
              )}
            </Reveal>
            <motion.div variants={stagger} initial="hidden" whileInView="visible" viewport={{ once:true, margin:'-60px' }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {resolvedStrengths.map(({ icon: Icon, title, desc }, i) => (
                <motion.div key={title} variants={fadeUp} custom={i}
                  className="relative overflow-hidden p-6 rounded-3xl transition-all duration-300 group"
                  style={{ background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.08)' }}
                  whileHover={{ borderColor:`${GOLD}45`, backgroundColor:'rgba(255,255,255,0.07)', y:-4 }}>
                  {/* Numéro déco */}
                  <div className="absolute -right-3 -top-5 text-[80px] font-black leading-none select-none pointer-events-none"
                    style={{ color:'rgba(255,255,255,0.03)' }}>{String(i+1).padStart(2,'0')}</div>
                  <div className="w-12 h-12 rounded-2xl flex items-center justify-center mb-4 transition-transform duration-300 group-hover:scale-110"
                    style={{ background:`linear-gradient(135deg,${BURGUNDY}60,${BURGUNDY}30)`, boxShadow:`0 4px 16px ${BURGUNDY}40` }}>
                    <Icon size={22} style={{ color:GOLD }} />
                  </div>
                  <h3 className="font-bold text-white mb-2 text-base">{title}</h3>
                  <p className="text-sm text-white/50 leading-relaxed">{desc}</p>
                  {/* Gold accent line au bas */}
                  <div className="absolute bottom-0 left-6 right-6 h-[1px] rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                    style={{ background:`linear-gradient(90deg,transparent,${GOLD},transparent)` }}/>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </section>

        {/* ═══ FINANCEMENT CBAO ════════════════════════════════════════════ */}
        <section className="py-20 px-5 sm:px-8" style={{ background: CREAM }}>
          <div className="max-w-4xl mx-auto">
            <Reveal>
              {/* Carte principale */}
              <div className="bg-white rounded-3xl overflow-hidden shadow-lg"
                style={{ border: `1.5px solid ${BURGUNDY}18`, boxShadow: `0 8px 48px rgba(20,0,255,0.10)` }}>

                {/* Bandeau supérieur bordeaux */}
                <div className="px-7 pt-6 pb-5 flex items-center gap-4"
                  style={{ background: `linear-gradient(135deg,${BURGUNDY} 0%,#0C00A8 100%)` }}>
                  {/* Logo CBAO — éditable via image_url dans le CMS (section "cbao_section") */}
                  {parcelleCms['cbao_section']?.image_url
                    ? <img src={parcelleCms['cbao_section'].image_url} alt="CBAO logo"
                        className="w-14 h-14 rounded-xl object-contain bg-white p-1.5 flex-shrink-0" />
                    : <div className="w-14 h-14 rounded-xl flex items-center justify-center flex-shrink-0 bg-white/15">
                        <Landmark className="w-7 h-7 text-white" />
                      </div>
                  }
                  <div>
                    <p className="text-white font-black text-lg leading-tight">
                      {parcelleCms['cbao_section']?.title || 'Financement par nos banques partenaires'}
                    </p>
                    <p className="text-white/60 text-xs mt-0.5">Partenaire bancaire officiel du programme CPI Enseignants</p>
                  </div>
                </div>

                {/* Corps */}
                <div className="px-7 py-6">
                  <p className="text-gray-600 leading-relaxed mb-6 text-sm sm:text-base">
                    {parcelleCms['cbao_section']?.description ||
                      'Pour les parcelles, la banque partenaire verse la totalité du financement en une seule fois à CPI Immobilier après validation de votre dossier. Vous remboursez ensuite mensuellement pendant 25 ans maximum.'}
                  </p>

                  {/* Grille de chiffres clés */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-7">
                    {[
                      { val: '25 ans', label: 'Durée max.' },
                      { val: '100%',   label: 'Financement' },
                      { val: '1%',     label: 'Frais dossier' },
                    ].map((k, i) => (
                      <div key={i} className="text-center py-4 rounded-2xl"
                        style={{ background: `${BURGUNDY}07`, border: `1px solid ${BURGUNDY}12` }}>
                        <div className="text-xl font-black" style={{ color: BURGUNDY }}>{k.val}</div>
                        <div className="text-xs text-gray-400 font-semibold uppercase tracking-wide mt-0.5">{k.label}</div>
                      </div>
                    ))}
                  </div>

                  {/* Boutons CTA */}
                  <div className="flex flex-col sm:flex-row gap-3">
                    {/* CTA externe CBAO — ouvrir un compte */}
                    <a
                      href={parcelleCms['cbao_cta']?.description || 'https://cbaobank.com/fr/espace-media/actualites/credit-am-sa-ker'}
                      target="_blank" rel="noopener noreferrer"
                      className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl text-sm font-bold text-white transition-all hover:-translate-y-0.5 hover:shadow-lg"
                      style={{ background: `linear-gradient(135deg,${BURGUNDY},#0C00A8)`, boxShadow: `0 4px 20px ${BURGUNDY}30` }}>
                      <ExternalLink size={15} />
                      {parcelleCms['cbao_cta']?.title || 'Ouvrir un compte CBAO — Offre AM SA KER'}
                    </a>
                    {/* Lien interne conditions */}
                    <Link to="/financement"
                      className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl text-sm font-bold transition-all hover:-translate-y-0.5"
                      style={{ border: `1.5px solid ${BURGUNDY}`, color: BURGUNDY, background: 'white' }}>
                      {parcelleCms['cbao_lien']?.title || 'Voir les conditions complètes'}
                      <ArrowRight size={14} />
                    </Link>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ═══ PROCESSUS ACQUISITION ════════════════════════════════════════ */}
        <section className="py-20 px-5 sm:px-8" style={{ background:`linear-gradient(180deg,${DARK} 0%,#2A0810 100%)` }}>
          <div className="max-w-6xl mx-auto">
            <Reveal className="text-center mb-12">
              <span className="inline-block px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest mb-4"
                style={{ background:`${GOLD}20`, color:GOLD }}>
                {parcelleCms['processus_badge']?.title || 'Financement bancaire'}
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-white mb-3">
                {parcelleCms['processus_titre']?.title || "Processus d'acquisition foncière"}
              </h2>
              <p className="text-white/50 text-sm max-w-lg mx-auto">
                {parcelleCms['processus_sous_titre']?.description || `De l'inscription à la remise du titre foncier — ${acquisitionSteps.length} étapes simples.`}
              </p>
            </Reveal>

            <div className={`grid grid-cols-1 sm:grid-cols-2 gap-5 ${acquisitionSteps.length <= 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-5'}`}>
              {acquisitionSteps.map((step, i) => (
                <Reveal key={i} delay={i * 0.08}>
                  <div className="relative p-6 rounded-3xl text-center h-full flex flex-col group hover:-translate-y-1 transition-all duration-300"
                    style={{
                      background:'rgba(255,255,255,0.05)',
                      border:`1px solid ${step.color}30`,
                      borderTop:`3px solid ${step.color}`,
                      boxShadow:`0 2px 20px rgba(0,0,0,0.20)`,
                    }}>
                    {/* Numéro élément central */}
                    <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4 font-black text-xl"
                      style={{ background:`${step.color}25`, color:step.color, border:`2px solid ${step.color}40` }}>
                      {step.num}
                    </div>
                    <div className="font-bold text-white mb-2 leading-snug text-sm">{step.label}</div>
                    <div className="text-xs text-white/50 leading-relaxed flex-1">{step.desc}</div>
                    {step.delai && (
                      <div className="mt-4 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-bold"
                        style={{ background:`${GOLD}15`, color:GOLD, border:`1px solid ${GOLD}30` }}>
                        ⏱ {step.delai}
                      </div>
                    )}
                    {/* Flèche connecteur (sauf dernier) */}
                    {i < acquisitionSteps.length - 1 && (
                      <div className="hidden lg:block absolute -right-3 top-1/2 -translate-y-1/2 z-10 w-6 h-6 rounded-full flex items-center justify-center text-white/20 text-xs font-bold">
                        →
                      </div>
                    )}
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ═══ FAQ ══════════════════════════════════════════════════════════ */}
        <section className="py-20 px-5 sm:px-8" style={{ background: DARK }}>
          <div className="max-w-3xl mx-auto">
            <Reveal className="text-center mb-12">
              <span className="inline-block px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest mb-4"
                style={{ background:`${GOLD}20`, color:GOLD }}>
                {parcelleCms['faq_badge']?.title || 'FAQ'}
              </span>
              <h2 className="text-3xl font-bold text-white mb-3">
                {parcelleCms['faq_titre']?.title || 'Questions fréquentes'}
              </h2>
              <p className="text-white/50 text-sm">
                {parcelleCms['faq_sous_titre']?.description || 'Tout ce que vous devez savoir sur nos parcelles et îlots'}
              </p>
            </Reveal>
            <Reveal>
              <div className="rounded-3xl px-6 py-2 shadow-2xl"
                style={{ background:'rgba(255,255,255,0.04)', border:'1px solid rgba(211,137,24,0.15)', boxShadow:'0 8px 48px rgba(0,0,0,0.30)' }}>
                {resolvedFaqs.map((item, i) => (
                  <FaqItem key={i} q={item.q} a={item.a}
                    open={openFaq === i} toggle={() => setOpenFaq(openFaq === i ? null : i)} />
                ))}
              </div>
            </Reveal>
          </div>
        </section>

        {/* ═══ CTA FINAL ════════════════════════════════════════════════════ */}
        <section className="py-24 px-5 sm:px-8 relative overflow-hidden" style={{ background: DARK }}>
          <div className="absolute inset-0 opacity-20"
            style={{ background: `radial-gradient(ellipse at 50% 100%, ${BURGUNDY} 0%, transparent 70%)` }} />
          <div className="absolute inset-0 opacity-[0.04]"
            style={{ backgroundImage: `linear-gradient(${GOLD} 1px,transparent 1px),linear-gradient(90deg,${GOLD} 1px,transparent 1px)`, backgroundSize: '60px 60px' }} />
          <div className="relative max-w-2xl mx-auto text-center">
            <Reveal>
              <span className="inline-block px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest mb-6"
                style={{ background: `${GOLD}20`, color: GOLD }}>
                Stock limité
              </span>
              <h2 className="text-4xl font-bold text-white mb-5">
                Sécurisez votre terrain<br />
                <span style={{ color: GOLD }}>dès aujourd'hui</span>
              </h2>
              <p className="text-white/60 mb-10 leading-relaxed">
                Les parcelles sont disponibles en nombre limité dans chaque îlot. Inscrivez-vous pour constituer votre dossier et sécuriser votre terrain avant la clôture du programme.
              </p>
              <div className="flex flex-wrap gap-4 justify-center">
                <Link to="/inscription">
                  <motion.span whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                    className="inline-flex items-center gap-2 px-8 py-4 rounded-xl font-bold text-white cursor-pointer"
                    style={{ background: BURGUNDY, boxShadow: `0 4px 20px ${BURGUNDY}50` }}>
                    Commencer mon dossier <ArrowRight size={18} />
                  </motion.span>
                </Link>
                <Link to="/villas">
                  <motion.span whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                    className="inline-flex items-center gap-2 px-8 py-4 rounded-xl font-bold text-white/80 cursor-pointer"
                    style={{ border: '1px solid rgba(255,255,255,0.2)' }}>
                    Voir les villas
                  </motion.span>
                </Link>
              </div>
              <p className="mt-8 text-sm text-white/70">
                Enseignant en région ?{' '}
                <Link to="/logement-enseignant-thies" className="font-semibold underline" style={{ color: GOLD }}>
                  Découvrez le programme à Thiès
                </Link>
                {' '}ou consultez{' '}
                <Link to="/actualites" className="font-semibold underline" style={{ color: GOLD }}>
                  nos actualités
                </Link>.
              </p>
            </Reveal>
          </div>
        </section>

      </main>

      <WhatsAppButton />
      <Footer />
    </>
  );
}
