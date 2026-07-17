import React, { useEffect, useState, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { programUrl, cloudinaryOptimize } from '@/lib/utils.js';
import { Helmet } from 'react-helmet';
import { motion, useInView, AnimatePresence, useScroll, useTransform } from 'framer-motion';
import {
  ArrowRight, ShieldCheck, CheckCircle2, ChevronDown, MapPin, Building2,
  Layers, Banknote, Users, Home, Star, Clock, Award, Play,
  BedDouble, Maximize2, Ruler, Phone, MessageCircle, ChevronRight,
  ChevronLeft, Quote, Download, FileDown, HardHat, Key,
  FileEdit, ClipboardCheck, ExternalLink, X, BarChart3,
  CalendarCheck, UserCheck, Landmark, FileText,
} from 'lucide-react';
import pb from '@/lib/pocketbaseClient.js';
import Header from '@/components/Header.jsx';
import Footer from '@/components/Footer.jsx';
import WhatsAppButton from '@/components/WhatsAppButton.jsx';
import OptimizedImage from '@/components/OptimizedImage.jsx';

const BURGUNDY = '#8B1A1A';
const GOLD     = '#C8A96E';
const DARK     = '#1C0A10';
const CREAM    = '#F7F3EC';
const HERO_OVERLAY =
  'linear-gradient(180deg,rgba(33,7,13,0.78) 0%,rgba(45,8,16,0.50) 35%,rgba(58,10,18,0.44) 70%,rgba(33,7,13,0.85) 100%),' +
  'linear-gradient(90deg,rgba(33,7,13,0.70) 0%,rgba(90,16,24,0.46) 45%,rgba(120,22,28,0.28) 100%)';
// Slightly stronger overlay on mobile so text stays readable over the tighter crop
const HERO_OVERLAY_MOBILE =
  'linear-gradient(180deg,rgba(33,7,13,0.85) 0%,rgba(45,8,16,0.62) 35%,rgba(58,10,18,0.55) 70%,rgba(33,7,13,0.90) 100%),' +
  'linear-gradient(90deg,rgba(33,7,13,0.75) 0%,rgba(90,16,24,0.52) 45%,rgba(120,22,28,0.35) 100%)';

// ── Variants ──────────────────────────────────────────────────────────────────
const fadeUp = {
  hidden:  { opacity: 0, y: 32 },
  visible: (i = 0) => ({ opacity: 1, y: 0, transition: { delay: i * 0.09, duration: 0.6, ease: [0.22,1,0.36,1] } }),
};
const stagger    = { hidden: {}, visible: { transition: { staggerChildren: 0.1, delayChildren: 0.05 } } };
const wordReveal = {
  hidden:  { opacity: 0, y: 20, filter: 'blur(3px)' },
  visible: { opacity: 1, y: 0,  filter: 'blur(0px)',  transition: { duration: 0.5, ease: [0.22,1,0.36,1] } },
};

// ── Scroll reveal wrapper ─────────────────────────────────────────────────────
const Reveal = ({ children, className = '', delay = 0, once = true }) => {
  const ref = useRef(null);
  const inView = useInView(ref, { once, margin: '-60px' });
  return (
    <motion.div ref={ref} custom={delay} variants={fadeUp} initial="hidden" animate={inView ? 'visible' : 'hidden'} className={className}>
      {children}
    </motion.div>
  );
};

// ── Animated counter ──────────────────────────────────────────────────────────
const Counter = ({ target, suffix = '', prefix = '' }) => {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const steps = 50; let cur = 0;
    const t = setInterval(() => {
      cur += target / steps;
      if (cur >= target) { setV(target); clearInterval(t); } else setV(Math.floor(cur));
    }, 1200 / steps);
    return () => clearInterval(t);
  }, [inView, target]);
  return <span ref={ref}>{prefix}{v.toLocaleString('fr-FR')}{suffix}</span>;
};

// ── Skeleton card ─────────────────────────────────────────────────────────────
const SkeletonCard = () => (
  <div className="rounded-2xl overflow-hidden border border-gray-100 bg-white animate-pulse">
    <div className="h-48 bg-gray-100" />
    <div className="p-4 space-y-2">
      <div className="h-4 bg-gray-100 rounded w-3/4" />
      <div className="h-3 bg-gray-100 rounded w-1/2" />
      <div className="h-8 bg-gray-100 rounded w-full mt-3" />
    </div>
  </div>
);

// ── Bien cards static data ────────────────────────────────────────────────────
const BIEN_CARDS_STATIC = [
  {
    key: 'F3', label: 'Villa F3', tag: 'Entrée de gamme', tagColor: '#6366f1',
    surface: '85 m²', rooms: '2 chambres', level: 'Rez-de-chaussée',
    desc: 'Compacte et fonctionnelle, idéale pour un premier accès à la propriété — parfaite pour jeunes enseignants.',
    to: '/villas/f3',
    image: '',
    highlights: ['Séjour lumineux', '2 chambres', 'Terrasse couverte', 'Clôture + portail'],
    prixIndicatif: 29700000, page: 'villa_F3',
  },
  {
    key: 'F4', label: 'Villa F4 RDC', tag: 'La plus demandée', tagColor: BURGUNDY,
    surface: '110 m²', rooms: '3 chambres', level: 'Plain-pied',
    desc: "Notre bestseller — espace généreux avec suite parentale, idéale pour une famille de 4 à 5 personnes.",
    to: '/villas/f4',
    image: '',
    highlights: ['Suite parentale', '3 chambres', 'Double salon', 'Jardin privatif'],
    prixIndicatif: 35400000, featured: true, page: 'villa_F4',
  },
  {
    key: 'F4_R1', label: 'Villa F4 R+1', tag: 'Premium', tagColor: '#92400e',
    surface: '130 m²', rooms: '3 ch. + bureau', level: 'Duplex — 2 niveaux',
    desc: 'Le summum du confort — terrasse privative, dressing et finitions haut de gamme pour familles ambitieuses.',
    to: '/villas/f4-r1',
    image: '',
    highlights: ["Terrasse à l'étage", 'Dressing suite', '2 salles de bain', 'Finitions premium'],
    prixIndicatif: 48200000, page: 'villa_F4_R1',
  },
  {
    key: 'PARCELLE', label: 'Parcelles', tag: 'Titre foncier', tagColor: '#0d9488',
    surface: '200–225 m²', rooms: 'Terrain nu', level: 'Viabilisé',
    desc: 'Terrains viabilisés avec titre foncier garanti — construisez à votre rythme, financement 25 ans.',
    to: '/parcelles',
    image: '',
    highlights: ['Titre foncier', 'Eau + électricité', 'Financement 25 ans', 'Plans fournis'],
    prixIndicatif: 8500000, page: 'parcelles',
  },
];

// ── Bien card component ───────────────────────────────────────────────────────
const BienCard = ({ card, prix, index }) => {
  const fmt = (n) => new Intl.NumberFormat('fr-FR').format(n);
  return (
    <Reveal delay={index * 0.08}>
      <Link to={card.to} className="block group h-full">
        <motion.div whileHover={{ y: -6 }} transition={{ duration: 0.25, ease: [0.22,1,0.36,1] }}
          className="bg-white rounded-3xl overflow-hidden h-full flex flex-col"
          style={{ border: card.featured ? `2px solid ${BURGUNDY}` : '1px solid #E8DDD0', boxShadow: card.featured ? `0 8px 40px ${BURGUNDY}20` : '0 2px 12px rgba(0,0,0,0.06)' }}>
          {card.featured && (
            <div className="flex items-center justify-center gap-1.5 py-2 text-[11px] font-bold text-white uppercase tracking-widest" style={{ background: BURGUNDY }}>
              <Star size={10} fill="white" /> La plus populaire
            </div>
          )}
          <div className="relative h-48 overflow-hidden shrink-0">
            {card.image && (
              <img src={cloudinaryOptimize(card.image)} alt={card.label}
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" loading="lazy"
                onError={e => { e.currentTarget.style.display = 'none'; }}
              />
            )}
            {!card.image && (
              <div className="w-full h-full flex items-center justify-center"
                style={{ background: `linear-gradient(135deg, ${card.tagColor}18, ${card.tagColor}35)` }}>
                <Home size={48} style={{ color: `${card.tagColor}50` }} />
              </div>
            )}
            <div className="absolute inset-0" style={{ background: 'linear-gradient(to top, rgba(28,10,16,0.7) 0%, transparent 55%)' }} />
            <span className="absolute top-3 left-3 px-2.5 py-1 rounded-xl text-[11px] font-bold text-white shadow" style={{ background: card.tagColor }}>{card.tag}</span>
          </div>
          <div className="p-5 flex flex-col flex-1">
            <h3 className="text-base font-bold mb-1.5" style={{ color: DARK }}>{card.label}</h3>
            <p className="text-xs text-gray-500 leading-relaxed mb-3 line-clamp-2">{card.desc}</p>
            <div className="grid grid-cols-2 gap-1.5 mb-4">
              {card.highlights.map((h, i) => (
                <div key={i} className="flex items-center gap-1.5 text-[11px] text-gray-600">
                  <CheckCircle2 size={11} style={{ color: card.tagColor, flexShrink: 0 }} />
                  <span className="truncate">{h}</span>
                </div>
              ))}
            </div>
            <div className="mt-auto space-y-3">
              {prix && (
                <div className="p-3 rounded-xl" style={{ background: `${card.tagColor}0D`, border: `1px solid ${card.tagColor}20` }}>
                  <div className="text-[11px] text-gray-400 mb-0.5">{card.key === 'PARCELLE' ? 'À partir de' : 'Prix de vente'}</div>
                  <div className="text-base font-bold" style={{ color: DARK }}>{fmt(prix)} <span className="text-xs font-normal text-gray-400">XOF</span></div>
                </div>
              )}
              <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold text-white transition-all"
                style={{ background: card.tagColor }}>
                {card.key === 'PARCELLE' ? 'Voir les parcelles' : 'Voir la villa'} <ChevronRight size={13} />
              </motion.div>
            </div>
          </div>
        </motion.div>
      </Link>
    </Reveal>
  );
};

// ── Process steps data ────────────────────────────────────────────────────────
const STEPS_VILLA = [
  { num: '01', icon: ClipboardCheck, color: BURGUNDY,  title: 'Inscription en ligne',      desc: "Créez votre compte sur la plateforme CPI et soumettez votre demande initiale.",         delai: 'Immédiat' },
  { num: '02', icon: FileText,       color: '#1A3A5C', title: 'Étude de dossier CPI',       desc: "Notre équipe vérifie vos documents et valide votre adhésion CHUES sous 48 heures.",    delai: '48h' },
  { num: '03', icon: Landmark,       color: GOLD,      title: 'Validation CBAO',            desc: "La banque étudie votre capacité de financement et émet un accord de principe.",         delai: '2–4 semaines' },
  { num: '04', icon: FileEdit,       color: '#0d9488', title: 'Signature du contrat',       desc: "Signature du contrat de réservation et du crédit. Virement CBAO directement à CPI.",   delai: '1–2 semaines' },
  { num: '05', icon: Banknote,       color: '#7C3AED', title: 'Décaissements (4 tranches)', desc: "Les fonds sont libérés en 4 étapes selon l'avancement certifié du chantier.",          delai: 'Par étapes' },
  { num: '06', icon: HardHat,        color: '#92400e', title: 'Construction',               desc: "Suivi en temps réel depuis votre tableau de bord. Photos aux étapes clés.",             delai: '12–24 mois' },
  { num: '07', icon: Key,            color: '#166534', title: 'Remise des clés',            desc: "Visite officielle de réception, vérification de conformité et remise des clés.",        delai: "À l'achèvement" },
];
const STEPS_PARCELLE = [
  { num: '01', icon: ClipboardCheck, color: BURGUNDY,  title: 'Inscription en ligne',           desc: "Créez votre compte et choisissez votre parcelle (200 ou 225 m²).",                 delai: 'Immédiat' },
  { num: '02', icon: FileText,       color: '#1A3A5C', title: 'Étude de dossier CPI',           desc: "Validation de vos pièces et de votre adhésion CHUES par notre équipe.",            delai: '48h' },
  { num: '03', icon: Landmark,       color: GOLD,      title: 'Crédit conso CBAO',              desc: "La CBAO traite votre dossier de crédit à la consommation pour l'achat du terrain.", delai: '48h max' },
  { num: '04', icon: FileEdit,       color: '#0d9488', title: 'Contrat de réservation',         desc: "Signature du contrat de réservation pour sécuriser définitivement votre parcelle.", delai: '1 semaine' },
  { num: '05', icon: ShieldCheck,    color: '#7C3AED', title: 'Régularisation foncière',        desc: "CPI Immobilier prend en charge toutes les démarches administratives et foncières.", delai: '2–4 mois' },
  { num: '06', icon: Award,          color: '#166534', title: 'Remise du titre foncier',        desc: "Le titre foncier est remis officiellement en votre nom par acte notarié.",           delai: 'À la fin' },
];

// ── Stats ─────────────────────────────────────────────────────────────────────
// ⚠️ Ces valeurs sont des FALLBACKS — modifier depuis /superadmin/contenu
// → page_name="accueil", section_name="stat_1" (title="23+", description="Années d'expérience")
const STATS = [
  { value: 23,    suffix: '+', label: "Années d'expérience", icon: Clock  },
  { value: 12500, suffix: '+', label: 'Unités planifiées',   icon: Home   },
  { value: 78,    suffix: '+', label: 'Hectares aménagés',   icon: MapPin },
  { value: 50000, suffix: '+', label: 'Enseignants ciblés',  icon: Users  },
];

// ── Fallback partners data ────────────────────────────────────────────────────
const PARTNERS_FB = [
  { name: "Coopérative d'Habitat de l'Union\ndes Enseignants du Sénégal (CHUES)", logo: '/logos/chues.webp' },
  { name: 'CPI Immobilier',                                                       logo: '/logos/cpi.webp'   },
  { name: 'Union des Enseignants\ndu Sénégal (UES)',                              logo: '/logos/ues.webp'   },
  { name: 'CBAO Groupe\nAttijariwafa Bank',                                       logo: '/logos/cbao.webp'  },
];

// ── Fallback testimonials ─────────────────────────────────────────────────────
const TESTIMONIALS_FB = [
  {
    name: 'Ibrahima Diallo', role: 'Enseignant — Lycée Mariama Bâ', ville: 'Dakar',
    type: 'Villa F4 RDC', note: 5, date: 'Novembre 2024',
    text: "Grâce à CPI et la CBAO, j'ai pu acquérir ma villa F4 en quelques mois. L'équipe est réactive, le processus transparent et le financement m'a vraiment facilité la vie. Un vrai rêve devenu réalité.",
    photo: '',
  },
  {
    name: 'Fatou Ndiaye', role: 'Institutrice — École primaire', ville: 'Thiès',
    type: 'Parcelle 200 m²', note: 5, date: 'Septembre 2024',
    text: "J'avais peur des démarches mais tout a été géré par l'équipe CPI. La CBAO a accordé mon crédit en moins de 2 semaines. Mon titre foncier est entre mes mains, je suis propriétaire à 35 ans !",
    photo: '',
  },
  {
    name: 'Moussa Sarr', role: 'Professeur de lycée', ville: 'Saint-Louis',
    type: 'Parcelle 225 m²', note: 4, date: 'Juin 2024',
    text: "J'ai investi dans une parcelle pour ma retraite. Le titre foncier a été livré dans les délais annoncés. L'équipe est sérieuse et professionnelle. Je recommande sans hésiter.",
    photo: '',
  },
  {
    name: 'Aïssatou Mbaye', role: "Professeure d'anglais", ville: 'Ziguinchor',
    type: 'Villa F3', note: 5, date: 'Février 2025',
    text: "La plateforme est simple à utiliser et l'équipe répond rapidement par WhatsApp. Ma villa F3 est en cours de construction et je reçois des photos chaque semaine. Très satisfaite !",
    photo: '',
  },
];

/* ═══════════════════════════════════════════════════════════════════════════ */
export default function HomePage() {
  const [biens,           setBiens]           = useState([]);
  const [programmes,      setProgrammes]      = useState([]);
  const [homeImages,      setHomeImages]      = useState({});
  const [loadingProg,     setLoadingProg]     = useState(true);
  const [activeTestimonial, setActiveTestimonial] = useState(0);
  const [testimonials,    setTestimonials]    = useState(TESTIMONIALS_FB);
  const [partners,        setPartners]        = useState(PARTNERS_FB);
  // expandedPartner removed — partner cards are now static (no click interaction)
  const [activeProcessTab, setActiveProcessTab] = useState('parcelle');
  const [autoPlay,        setAutoPlay]        = useState(true);
  const [homeContent,     setHomeContent]     = useState({});

  const heroRef  = useRef(null);
  const { scrollY } = useScroll();
  const heroY = useTransform(scrollY, [0, 500], [0, 120]);
  const heroO = useTransform(scrollY, [0, 300], [1, 0]);

  /* ── Fetch all data ── */
  useEffect(() => {
    // Biens
    pb.collection('biens').getFullList({ sort: 'typologie,prix', $autoCancel: false }).then(r => setBiens(r)).catch(() => {});

    // Hero images for bien cards — two sources merged:
    // 1. sections bien_f3/bien_f4/bien_f4_r1/bien_parcelle in page "accueil" (set via Éditeur de contenu)
    // 2. section "hero" in each bien page (legacy path)
    const BIEN_SECTION_MAP = {
      bien_f3:       'villa_F3',
      bien_f4:       'villa_F4',
      bien_f4_r1:    'villa_F4_R1',
      bien_parcelle: 'parcelles',
    };
    Promise.all([
      pb.collection('pages_content').getFullList({
        filter: `page_name = "accueil" && (section_name = "bien_f3" || section_name = "bien_f4" || section_name = "bien_f4_r1" || section_name = "bien_parcelle")`,
        $autoCancel: false,
      }),
      pb.collection('pages_content').getFullList({
        filter: `(page_name = "villa_F3" || page_name = "villa_F4" || page_name = "villa_F4_R1" || page_name = "parcelles") && section_name = "hero"`,
        $autoCancel: false,
      }),
    ]).then(([accueilBiens, heroSections]) => {
      const map = {};
      // Base : hero sections des pages bien (priorité basse)
      heroSections.forEach(r => { if (r.image_url) map[r.page_name] = r.image_url; });
      // Override : sections bien_* dans la page accueil (priorité haute — Éditeur de contenu)
      accueilBiens.forEach(r => {
        const page = BIEN_SECTION_MAP[r.section_name];
        if (page && r.image_url) map[page] = r.image_url;
      });
      setHomeImages(map);
    }).catch(() => {});

    // Programmes
    pb.collection('programs').getFullList({ filter: 'status != "Complet"', sort: '-mis_en_avant,-created', $autoCancel: false })
      .then(r => { setProgrammes(r.slice(0, 6)); setLoadingProg(false); })
      .catch(() => setLoadingProg(false));

    // Partners from pages_content
    pb.collection('pages_content').getFullList({
      filter: 'page_name = "accueil"',
      sort: 'order',
      $autoCancel: false,
    }).then(records => {
      // Partners — respecte is_active
      const partnerRecs = records.filter(r => r.section_name.startsWith('partner_') && r.is_active !== false);
      if (partnerRecs.length > 0) {
        setPartners(partnerRecs.map(r => ({
          name: r.title || r.section_name,
          desc: r.description || '',
          logo: r.image_url || '',
        })));
      }
      // Testimonials — respecte is_active
      const testRecs = records.filter(r => r.section_name.startsWith('testimonial_') && r.is_active !== false);
      if (testRecs.length > 0) {
        setTestimonials(testRecs.map(r => {
          const [namePart, rolePart] = (r.title || '').split('—').map(s => s.trim());
          const lines    = (r.description || '').split('\n');
          const noteLine = lines.find(l => /^note\s*:/i.test(l));
          const typeLine = lines.find(l => /^type\s*:/i.test(l));
          const dateLine = lines.find(l => /^date\s*:/i.test(l));
          const villeLine= lines.find(l => /^ville\s*:/i.test(l));
          const textLines= lines.filter(l => !/^(note|type|date|ville)\s*:/i.test(l));
          return {
            name:  namePart || r.title || '',
            role:  rolePart || '',
            ville: villeLine ? villeLine.replace(/^ville\s*:\s*/i, '').trim() : '',
            type:  typeLine  ? typeLine.replace(/^type\s*:\s*/i, '').trim()   : '',
            note:  noteLine  ? parseInt(noteLine.replace(/^note\s*:\s*/i, '').trim()) || 5 : 5,
            date:  dateLine  ? dateLine.replace(/^date\s*:\s*/i, '').trim()   : '',
            text:  textLines.join(' ').trim(),
            photo: r.image_url || '',
          };
        }));
      }
      // Home content map: section_name → record
      const contentMap = {};
      records.forEach(r => { contentMap[r.section_name] = r; });
      setHomeContent(contentMap);
    }).catch(() => {});
  }, []);

  /* ── Testimonial auto-play ── */
  useEffect(() => {
    if (!autoPlay) return;
    const t = setInterval(() => setActiveTestimonial(p => (p + 1) % testimonials.length), 5500);
    return () => clearInterval(t);
  }, [autoPlay, testimonials.length]);

  const prevTestimonial = useCallback(() => {
    setAutoPlay(false);
    setActiveTestimonial(p => (p - 1 + testimonials.length) % testimonials.length);
  }, [testimonials.length]);
  const nextTestimonial = useCallback(() => {
    setAutoPlay(false);
    setActiveTestimonial(p => (p + 1) % testimonials.length);
  }, [testimonials.length]);

  const getPrix = (key) => {
    if (key === 'PARCELLE') {
      const parcelles = biens.filter(b => b.typologie === 'PARCELLE_200' || b.typologie === 'PARCELLE_225');
      if (!parcelles.length) return null;
      return Math.min(...parcelles.map(b => b.prix).filter(Boolean));
    }
    const match = biens.filter(b => b.typologie === key && b.prix);
    return match.length ? Math.min(...match.map(b => b.prix)) : null;
  };

  // ── Dynamic content helpers ────────────────────────────────────────────────
  // is_active === false → l'admin a explicitement désactivé l'élément → on retourne '' (vide)
  const hc  = (key, fallback = '') => homeContent[key]?.is_active === false ? '' : (homeContent[key]?.title       || fallback);
  const hcd = (key, fallback = '') => homeContent[key]?.is_active === false ? '' : (homeContent[key]?.description || fallback);
  // hci : image URL — checks image_url field first (upload), then title (URL paste)
  const hci = (key, fallback = '') => homeContent[key]?.is_active === false ? '' : (homeContent[key]?.image_url || homeContent[key]?.title || fallback);

  // Dynamic stats — fallback to hard-coded STATS values, respecte is_active
  const dynamicStats = STATS.map((s, i) => {
    const key = `stat_${i + 1}`;
    const rec = homeContent[key];
    if (rec?.is_active === false) return null; // désactivé → masqué
    if (!rec) return s;
    // title format: "1 500+" → strip non-digit chars except leading digits for counter
    const rawTitle = rec.title || '';
    const numMatch = rawTitle.replace(/\s/g, '').match(/^(\d+)(\D*)$/);
    return {
      ...s,
      value:  numMatch ? parseInt(numMatch[1], 10) : s.value,
      suffix: numMatch ? numMatch[2] : s.suffix,
      label:  rec.description || s.label,
    };
  }).filter(Boolean);

  const bienCards    = BIEN_CARDS_STATIC.map(card => ({ ...card, image: homeImages[card.page] || card.image }));
  const activeSteps  = activeProcessTab === 'villa' ? STEPS_VILLA : STEPS_PARCELLE;
  const t            = testimonials[activeTestimonial] || testimonials[0];

  /* badge color by bien type */
  const typeBadgeColor = (type = '') => {
    if (type.toLowerCase().includes('villa'))    return BURGUNDY;
    if (type.toLowerCase().includes('parcelle')) return '#0d9488';
    return '#6366f1';
  };

  /* programme status badge style */
  const statusStyle = (status = '') => {
    const s = status.toLowerCase();
    if (s.includes('livré'))          return { bg: '#166534', label: '✓ Livré' };
    if (s.includes('commerciali'))    return { bg: BURGUNDY,   label: '● En commercialisation' };
    if (s.includes('complet') || s.includes('épuisé')) return { bg: '#374151', label: '— Complet' };
    return { bg: '#92400e', label: '⚙ En cours' };
  };

  return (
    <>
      <Helmet>
        <title>Villas & Parcelles enseignants Thiès | CPI Immobilier</title>
        <meta name="description" content="Villas & parcelles pour enseignants du Sénégal à Thiès. Financement CBAO, titre foncier garanti. Programme CPI × CHUES — F3 dès 29,7M FCFA." />
        <link rel="canonical" href="https://cpi-chues.com/" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="CPI Immobilier Sénégal" />
        <meta property="og:locale" content="fr_SN" />
        <meta property="og:title" content="Villas & Parcelles pour enseignants au Sénégal | CPI Immobilier" />
        <meta property="og:description" content="Devenez propriétaire à Thiès grâce au financement CBAO. Villas F3, F4, F4 R+1 et terrains viabilisés, titre foncier garanti — Programme CPI CHUES pour enseignants du Sénégal." />
        <meta property="og:url" content="https://cpi-chues.com/" />
        <meta name="keywords" content="immobilier enseignant Sénégal, villa enseignant Thiès, parcelle enseignant Sénégal, programme CHUES, financement CBAO enseignant, logement fonctionnaire Sénégal, villa clé en main Thiès, terrain viabilisé Ngolfagnick, achat immobilier enseignant Dakar, achat immobilier enseignant Saint-Louis, achat immobilier enseignant Ziguinchor, achat immobilier enseignant Kaolack, titre foncier enseignant Sénégal, CPI Immobilier Thiès, promoteur enseignants Sénégal" />
        <meta property="og:image" content="https://res.cloudinary.com/dhh5g4a2h/image/upload/f_auto,q_auto/v1776947849/Maison_moderne_et_famille_souriante_y8szh0.png" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content="CPI Immobilier — Villas et parcelles pour enseignants du Sénégal à Thiès" />
        <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="CPI Immobilier — Villas & Parcelles pour enseignants au Sénégal" />
        <meta name="twitter:description" content="Devenez propriétaire à Thiès grâce au financement CBAO. Villas F3, F4, F4 R+1 et terrains viabilisés, titre foncier garanti — Programme CPI CHUES." />
        <meta name="twitter:image" content="https://res.cloudinary.com/dhh5g4a2h/image/upload/f_auto,q_auto/v1776947849/Maison_moderne_et_famille_souriante_y8szh0.png" />
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          'itemListElement': [{ '@type': 'ListItem', 'position': 1, 'name': 'Accueil', 'item': 'https://cpi-chues.com/' }],
        })}</script>
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'RealEstateAgent',
          '@id': 'https://cpi-chues.com/#organization',
          name: 'CPI — Compagnie Prestige Immobilier',
          alternateName: 'CPI CHUES',
          url: 'https://cpi-chues.com',
          logo: { '@type': 'ImageObject', url: 'https://cpi-chues.com/logos/cpi-logo.png', width: 512, height: 512 },
          image: 'https://cpi-chues.com/logos/cpi-logo.png',
          description: 'Promoteur immobilier sénégalais spécialisé dans le logement des enseignants et fonctionnaires du Sénégal. Villas clé en main et terrains viabilisés à Ngolfagnick, Thiès. Financement CBAO, titre foncier individuel.',
          foundingDate: '2003',
          telephone: '+221776649400',
          email: 'cpi@cpi-immobilier.com',
          address: {
            '@type': 'PostalAddress',
            streetAddress: 'Route de Ngor, Lot N°8',
            addressLocality: 'Dakar',
            addressRegion: 'Dakar',
            addressCountry: 'SN',
          },
          geo: { '@type': 'GeoCoordinates', latitude: 14.79, longitude: -16.93 },
          areaServed: [
            { '@type': 'Country', name: 'Sénégal' },
            ...['Dakar','Thiès','Diourbel','Saint-Louis','Kaolack','Ziguinchor','Louga','Fatick','Kolda','Tambacounda','Matam','Kaffrine','Sédhiou','Kédougou']
              .map(nom => ({ '@type': 'State', name: nom, containedInPlace: { '@type': 'Country', name: 'Sénégal' } })),
          ],
          sameAs: [
            'https://cpi.sn',
            'https://fr-fr.facebook.com/immobilierCPI/',
            'https://sn.linkedin.com/company/compagnieprestigeimmobilier',
            'https://www.youtube.com/@-cpi.immobilier',
          ],
          hasOfferCatalog: {
            '@type': 'OfferCatalog',
            name: 'Programme immobilier CPI CHUES — Villas et parcelles pour enseignants du Sénégal',
            url: 'https://cpi-chues.com/programmes',
            itemListElement: [
              { '@type': 'Offer', name: 'Villa F3 — 85 m²', price: '29700000', priceCurrency: 'XOF', url: 'https://cpi-chues.com/villas/f3' },
              { '@type': 'Offer', name: 'Villa F4 RDC — 110 m²', price: '35400000', priceCurrency: 'XOF', url: 'https://cpi-chues.com/villas/f4' },
              { '@type': 'Offer', name: 'Villa F4 R+1 — 130 m²', price: '48200000', priceCurrency: 'XOF', url: 'https://cpi-chues.com/villas/f4-r1' },
              { '@type': 'Offer', name: 'Parcelle 200 m²', price: '8500000', priceCurrency: 'XOF', url: 'https://cpi-chues.com/parcelles' },
            ],
          },
        })}</script>
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'VideoObject',
          name: "Programme immobilier CPI CHUES — Villas et parcelles pour enseignants du Sénégal",
          description: "Découvrez le programme immobilier CPI CHUES dédié aux enseignants du Sénégal : villas clé en main F3, F4, F4 R+1 et parcelles viabilisées à Ngolfagnick, Thiès. Financement CBAO, titre foncier individuel garanti.",
          thumbnailUrl: "https://res.cloudinary.com/dhh5g4a2h/image/upload/f_auto,q_auto/v1776770076/Famille_africaine_devant_une_maison_moderne_mlbhdo.png",
          uploadDate: "2026-01-01",
          contentUrl: "https://cpi-chues.com/",
          embedUrl: "https://www.youtube.com/@-cpi.immobilier",
          publisher: {
            '@type': 'Organization',
            name: 'CPI — Compagnie Prestige Immobilier',
            logo: { '@type': 'ImageObject', url: 'https://cpi-chues.com/logos/cpi-logo.png' },
          },
        })}</script>
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: [
            {
              '@type': 'Question',
              name: "Qui peut bénéficier du programme immobilier CPI CHUES ?",
              acceptedAnswer: { '@type': 'Answer', text: "Tout enseignant ou fonctionnaire du Sénégal membre de la CHUES (Coopérative d'Habitat des Unions des Enseignants du Sénégal) peut accéder au programme. L'adhésion CHUES est vérifiée lors de l'inscription en ligne sur cpi-chues.com." }
            },
            {
              '@type': 'Question',
              name: "Comment fonctionne le financement CBAO pour les enseignants ?",
              acceptedAnswer: { '@type': 'Answer', text: "La CBAO propose l'offre AM SA KER dédiée aux enseignants : prêt immobilier avec retenue sur salaire, remboursement sur 10 à 20 ans, taux préférentiel. CPI transmet le dossier à la CBAO gratuitement — aucun frais n'est perçu par CPI. Seule la CBAO prélève 1% de frais de dossier." }
            },
            {
              '@type': 'Question',
              name: "Où se situe le programme immobilier CPI CHUES ?",
              acceptedAnswer: { '@type': 'Answer', text: "Les villas et parcelles CPI CHUES sont situées à Ngolfagnick, dans la région de Thiès (Sénégal). Le site est à 1h de Dakar, desservi par la voie rapide. Le programme est accessible aux enseignants des 14 régions du Sénégal grâce au financement en ligne et au réseau CBAO national." }
            },
            {
              '@type': 'Question',
              name: "Quels types de biens propose le programme CPI CHUES ?",
              acceptedAnswer: { '@type': 'Answer', text: "CPI CHUES propose des villas clé en main (F3 de 85 m² à 29 700 000 FCFA, F4 RDC de 110 m² à 35 400 000 FCFA, F4 R+1 de 130 m²) et des parcelles viabilisées de 200 m² à partir de 8 500 000 FCFA, toutes avec titre foncier individuel garanti." }
            },
            {
              '@type': 'Question',
              name: "Combien de temps dure le processus d'acquisition ?",
              acceptedAnswer: { '@type': 'Answer', text: "De l'inscription à la remise des clés, le processus dure environ 12 à 18 mois : 2 semaines pour le dossier, 4 semaines pour la validation CBAO, puis la construction. Les parcelles sont disponibles plus rapidement après accord de financement." }
            },
            {
              '@type': 'Question',
              name: "Le titre foncier est-il garanti ?",
              acceptedAnswer: { '@type': 'Answer', text: "Oui. Chaque bien CPI CHUES est livré avec un titre foncier individuel établi au nom de l'acquéreur, garantissant la pleine propriété légale. C'est l'un des engagements fondamentaux de CPI depuis 2003." }
            },
          ],
        })}</script>
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: 'CPI CHUES — Programme immobilier enseignants Sénégal',
          url: 'https://cpi-chues.com',
          description: 'Programme immobilier CPI × CHUES pour les enseignants du Sénégal. Villas et terrains à Thiès, financement CBAO, titre foncier.',
          inLanguage: 'fr-SN',
          potentialAction: {
            '@type': 'SearchAction',
            target: { '@type': 'EntryPoint', urlTemplate: 'https://cpi-chues.com/actualites?q={search_term_string}' },
            'query-input': 'required name=search_term_string',
          },
        })}</script>
      </Helmet>

      <Header />
      <WhatsAppButton />

      <main className="overflow-x-hidden">

        {/* ══════════════════════════════════════════════════════════════
            HERO
        ══════════════════════════════════════════════════════════════ */}
        <section ref={heroRef} className="relative flex items-center justify-center overflow-hidden" style={{ background: DARK, minHeight: '100svh' }}>
          <motion.div style={{ y: heroY }} className="absolute inset-0 z-0">

            {/* ── Desktop (sm+) : vidéo prioritaire, sinon image ── */}
            {hci('hero_video') ? (
              <video
                key={hci('hero_video')}
                autoPlay loop muted playsInline
                className="absolute inset-0 hidden sm:block w-full h-full object-cover"
                style={{ objectPosition: 'center center' }}
              >
                <source src={hci('hero_video')} type="video/mp4" />
              </video>
            ) : hci('hero_background') ? (
              <div
                className="absolute inset-0 hidden sm:block"
                style={{
                  backgroundImage: `url(${hci('hero_background')})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center center',
                }}
              />
            ) : null}

            {/* ── Mobile : hero_video_mobile ou hero_video, sinon image ── */}
            {(hci('hero_video_mobile') || hci('hero_video')) ? (
              <video
                key={hci('hero_video_mobile') || hci('hero_video')}
                autoPlay loop muted playsInline
                className="absolute inset-0 block sm:hidden w-full h-full object-cover"
                style={{ objectPosition: '38% center' }}
              >
                <source src={hci('hero_video_mobile') || hci('hero_video')} type="video/mp4" />
              </video>
            ) : (hci('hero_background_mobile') || hci('hero_background')) ? (
              <div
                className="absolute inset-0 block sm:hidden"
                style={{
                  backgroundImage: `url(${hci('hero_background_mobile') || hci('hero_background')})`,
                  backgroundSize: 'cover',
                  backgroundPosition: '38% center',
                }}
              />
            ) : null}

            {/* ── Overlay — dès qu'un média est défini (photo ou vidéo) ── */}
            {(hci('hero_video') || hci('hero_background') || hci('hero_video_mobile') || hci('hero_background_mobile')) && (
              <>
                <div className="absolute inset-0 hidden sm:block" style={{ background: HERO_OVERLAY }} />
                <div className="absolute inset-0 block sm:hidden" style={{ background: HERO_OVERLAY_MOBILE }} />
              </>
            )}

            <div className="absolute inset-0" style={{
              background: `radial-gradient(ellipse 80% 60% at 50% 30%, ${BURGUNDY}55, transparent 65%), radial-gradient(ellipse 50% 40% at 80% 70%, ${GOLD}20, transparent 60%), ${(hci('hero_video') || hci('hero_background') || hci('hero_video_mobile') || hci('hero_background_mobile')) ? 'transparent' : DARK}`,
            }} />
            <div className="absolute inset-0 opacity-[0.06]"
              style={{ backgroundImage: 'radial-gradient(#fff 1px,transparent 1px)', backgroundSize: '30px 30px' }} />
          </motion.div>

          <motion.div style={{ opacity: heroO }} className="relative z-10 max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 py-24 sm:py-40 text-center">
            <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={0}
              className="inline-flex items-center gap-2 px-3 py-1.5 sm:px-4 sm:py-2 rounded-full border text-xs sm:text-sm font-medium text-white/70 mb-6 sm:mb-8"
              style={{ background: 'rgba(255,255,255,0.05)', borderColor: 'rgba(200,169,110,0.35)' }}>
              <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: GOLD }} />
              {hc('hero_badge', 'CHUES × CPI × CBAO — Partenariat officiel')}
            </motion.div>

            <motion.h1 variants={stagger} initial="hidden" animate="visible"
              className="text-4xl sm:text-6xl lg:text-7xl font-bold text-white leading-[1.08] tracking-tight mb-5 sm:mb-6">
              {(hc('hero_titre', 'Votre maison. Votre avenir.')).split(' ').map((w, i) => (
                <motion.span key={i} variants={wordReveal} className="inline-block mr-2 sm:mr-4"
                  style={w.endsWith('.') ? { color: GOLD } : {}}>
                  {w}
                </motion.span>
              ))}
            </motion.h1>

            <Reveal delay={0.5}>
              <p className="text-white/60 text-base sm:text-xl max-w-2xl mx-auto mb-8 sm:mb-10 leading-relaxed">
                {hc('hero_sous_titre', 'Accédez facilement à des villas et parcelles sécurisées, financées avec la CBAO et accompagnées par CPI Immobilier, la CHUES et leurs partenaires.')}
              </p>
            </Reveal>

            <Reveal delay={0.6}>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
                <Link to={hcd('hero_cta_1', '/inscription')}>
                  <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.96 }}
                    className="flex items-center gap-2 px-7 py-4 rounded-2xl text-base font-bold text-white shadow-xl transition-all"
                    style={{ background: BURGUNDY, boxShadow: `0 8px 32px ${BURGUNDY}60` }}>
                    {hc('hero_cta_1', 'Déposer ma candidature')} <ArrowRight size={18} />
                  </motion.div>
                </Link>
                <Link to={hcd('hero_cta_2', '/villas')}>
                  <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                    className="flex items-center gap-2 px-7 py-4 rounded-2xl text-base font-semibold text-white/80 border transition-all"
                    style={{ background: 'rgba(255,255,255,0.06)', borderColor: 'rgba(255,255,255,0.15)' }}>
                    {hc('hero_cta_2', 'Voir les biens')} <ArrowRight size={16} />
                  </motion.div>
                </Link>
              </div>
            </Reveal>

            <Reveal delay={0.8}>
              {/* Trust badges: show all 4 on sm+, only first 2 on mobile */}
              <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-5 mt-8 sm:mt-12 text-xs sm:text-sm text-white/40">
                {[
                  hc('trust_1', 'Titre foncier garanti'),
                  hc('trust_2', 'Financement CBAO officiel'),
                  hc('trust_3', 'Supervision CRSE'),
                  hc('trust_4', 'Sans apport possible'),
                ].filter(Boolean).map((badge, i) => (
                  <span key={i} className={`flex items-center gap-1.5${i >= 2 ? ' hidden sm:flex' : ''}`}>
                    <CheckCircle2 size={12} style={{ color: GOLD }} /> {badge}
                  </span>
                ))}
              </div>
            </Reveal>

            <motion.div animate={{ y: [0, 8, 0] }} transition={{ repeat: Infinity, duration: 2 }}
              className="absolute bottom-8 sm:bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 text-white/25 text-xs">
              <span>Découvrir</span>
              <ChevronDown size={16} />
            </motion.div>
          </motion.div>
        </section>

        {/* ══════════════════════════════════════════════════════════════
            STATS
        ══════════════════════════════════════════════════════════════ */}
        <section className="py-16 sm:py-20" style={{ background: CREAM }}>
          <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
            <motion.div variants={stagger} initial="hidden" whileInView="visible" viewport={{ once: true, margin: '-50px' }}
              className="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-8">
              {dynamicStats.map((s, i) => (
                <motion.div key={i} variants={fadeUp} custom={i}
                  className="relative overflow-hidden flex flex-col items-center text-center p-5 sm:p-7 rounded-3xl bg-white border border-gray-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group">
                  {/* Decorative gradient bg */}
                  <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                    style={{ background:`radial-gradient(ellipse at 50% 100%,${BURGUNDY}08,transparent 70%)` }}/>
                  <div className="relative p-3 rounded-2xl mb-4 transition-transform duration-300 group-hover:scale-110"
                    style={{ background:`linear-gradient(135deg,${BURGUNDY}15,${BURGUNDY}08)` }}>
                    <s.icon size={22} style={{ color: BURGUNDY }} />
                  </div>
                  <div className="relative text-3xl sm:text-4xl font-black mb-1.5" style={{ color: DARK }}>
                    <Counter target={s.value} suffix={s.suffix} />
                  </div>
                  <div className="relative text-xs sm:text-sm text-gray-500 font-medium leading-snug">{s.label}</div>
                  {/* Bottom accent line */}
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                    style={{ background:`linear-gradient(90deg,transparent,${BURGUNDY},transparent)` }}/>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </section>

        {/* ══════════════════════════════════════════════════════════════
            NOTRE ENGAGEMENT
        ══════════════════════════════════════════════════════════════ */}
        <section className="py-20 sm:py-28 bg-white overflow-hidden">
          <div className="max-w-6xl mx-auto px-5 sm:px-6">
            <div className="grid grid-cols-1 lg:grid-cols-[45%_55%] gap-12 lg:gap-16 items-stretch">

              {/* ── Image side ── */}
              <Reveal className="order-2 lg:order-1">
                <div className="relative h-full">
                  {/* Decorative circle */}
                  <div
                    className="absolute -top-6 -left-6 w-48 h-48 rounded-full opacity-10 pointer-events-none"
                    style={{ background: BURGUNDY }}
                  />

                  {/* Image container — min 520px on desktop */}
                  <div
                    className="relative rounded-3xl overflow-hidden shadow-2xl w-full"
                    style={{ minHeight: 360, height: '100%', maxHeight: 640 }}
                  >
                    <img
                      src={cloudinaryOptimize(hci('engagement_image', '') || '')}
                      alt="CPI Immobilier — Notre engagement envers les enseignants"
                      className="absolute inset-0 w-full h-full object-cover"
                      style={{ minHeight: 360 }}
                    />
                    <div
                      className="absolute inset-0"
                      style={{ background: 'linear-gradient(to top, rgba(28,10,16,0.60) 0%, transparent 55%)' }}
                    />

                    {/* Badge overlay — dynamic */}
                    <div
                      className="absolute bottom-5 left-5 right-5 p-4 rounded-2xl"
                      style={{ background: 'rgba(255,255,255,0.92)', backdropFilter: 'blur(8px)' }}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                          style={{ background: `${BURGUNDY}15` }}
                        >
                          <Award size={20} style={{ color: BURGUNDY }} />
                        </div>
                        <div>
                          <p className="font-bold text-sm" style={{ color: DARK }}>
                            {hc('engagement_badge_titre', "22 ans d'expérience")}
                          </p>
                          <p className="text-xs text-gray-500">
                            {hc('engagement_badge_sous_titre', 'Promoteur de confiance depuis 2003')}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Floating stat — dynamic */}
                  <div
                    className="absolute -bottom-4 -right-4 w-28 h-28 rounded-2xl flex flex-col items-center justify-center shadow-xl z-10"
                    style={{ background: BURGUNDY, color: 'white' }}
                  >
                    <span className="text-3xl font-black leading-none">
                      {hc('engagement_stat_valeur', '+10k')}
                    </span>
                    <span className="text-[10px] font-medium opacity-80 text-center leading-tight px-2 mt-1">
                      {hc('engagement_stat_label', 'clients accompagnés')}
                    </span>
                  </div>
                </div>
              </Reveal>

              {/* ── Text side ── */}
              <div className="order-1 lg:order-2 flex flex-col justify-center">
                <Reveal>
                  <span
                    className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold uppercase tracking-widest mb-4"
                    style={{ background: `${GOLD}20`, color: GOLD }}
                  >
                    <ShieldCheck size={13} />
                    {hc('engagement_badge', 'Notre engagement')}
                  </span>
                </Reveal>

                <Reveal delay={0.05}>
                  <h2 className="text-3xl sm:text-4xl font-bold leading-tight mb-4" style={{ color: DARK }}>
                    {hc('engagement_titre', 'Bâtir pour ceux qui bâtissent la nation')}
                  </h2>
                </Reveal>

                <Reveal delay={0.1}>
                  <p className="text-gray-500 text-base leading-relaxed mb-6">
                    {hc('engagement_texte', "Depuis 2003, CPI Immobilier s'est donné pour mission d'accompagner les enseignants du Sénégal vers la propriété immobilière. Parce qu'ils méritent stabilité, confort et reconnaissance, chaque programme que nous concevons est pensé pour eux — des prix accessibles, des démarches simplifiées et un accompagnement humain de A à Z.")}
                  </p>
                </Reveal>

                {/* Citation */}
                <Reveal delay={0.15}>
                  <blockquote
                    className="relative pl-6 mb-6 py-3"
                    style={{ borderLeft: `3px solid ${GOLD}` }}
                  >
                    <Quote size={16} className="absolute -left-1 top-2 opacity-40" style={{ color: GOLD }} />
                    <p className="text-gray-600 italic text-sm leading-relaxed">
                      {hc('engagement_citation', "« Chaque enseignant mérite un toit digne de sa mission. Depuis 22 ans, c'est notre promesse. »")}
                    </p>
                  </blockquote>
                </Reveal>

                {/* Pilliers — dynamiques via engagement_pilier_1/2/3 */}
                <Reveal delay={0.2}>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-8">
                    {[
                      { icon: ShieldCheck, key: 'engagement_pilier_1', fallback: 'Transparence totale', color: BURGUNDY },
                      { icon: Users,       key: 'engagement_pilier_2', fallback: '+10 000 familles',    color: '#0d9488' },
                      { icon: Award,       key: 'engagement_pilier_3', fallback: 'Qualité certifiée',   color: GOLD },
                    ].filter(({ key }) => homeContent[key]?.is_active !== false)
                     .map(({ icon: Icon, key, fallback, color }) => (
                      <div
                        key={key}
                        className="flex items-center gap-2.5 p-3 rounded-xl"
                        style={{ background: `${color}08`, border: `1px solid ${color}20` }}
                      >
                        <Icon size={16} style={{ color, flexShrink: 0 }} />
                        <span className="text-xs font-semibold text-gray-700">{hc(key, fallback)}</span>
                      </div>
                    ))}
                  </div>
                </Reveal>

                <Reveal delay={0.25}>
                  <Link
                    to={hcd('engagement_cta', '') || '/about'}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-sm transition-all hover:shadow-lg"
                    style={{ background: BURGUNDY, color: 'white' }}
                  >
                    {hc('engagement_cta', 'Découvrir notre histoire')} <ArrowRight size={15} />
                  </Link>
                </Reveal>
              </div>
            </div>
          </div>
        </section>

        {/* ══════════════════════════════════════════════════════════════
            NOS OFFRES
        ══════════════════════════════════════════════════════════════ */}
        <section className="py-20 sm:py-28 bg-white">
          <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
            <Reveal>
              <div className="text-center mb-12">
                <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest mb-3" style={{ color: GOLD }}>
                  <span className="w-6 h-px inline-block" style={{ background: GOLD }} />
                  Nos Offres
                  <span className="w-6 h-px inline-block" style={{ background: GOLD }} />
                </span>
                <h2 className="text-3xl sm:text-4xl font-bold mt-1 mb-3" style={{ color: DARK }}>{hc('section_offres_titre', 'Choisissez votre bien idéal')}</h2>
                <p className="text-gray-500 text-base max-w-lg mx-auto">{hcd('section_offres_titre', 'Villas clés en main ou parcelles à bâtir — un financement adapté à chaque profil.')}</p>
              </div>
            </Reveal>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 lg:gap-6">
              {bienCards.map((card, i) => (
                <BienCard key={card.key} card={card} prix={getPrix(card.key) || card.prixIndicatif} index={i} />
              ))}
            </div>
            <Reveal delay={0.4}>
              <div className="text-center mt-10">
                <Link to="/villas">
                  <motion.span whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.96 }}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold border transition-all"
                    style={{ color: BURGUNDY, borderColor: `${BURGUNDY}30`, background: `${BURGUNDY}06` }}>
                    Voir toutes les villas <ArrowRight size={14} />
                  </motion.span>
                </Link>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ══════════════════════════════════════════════════════════════
            INTERMEDIATE CTA — Simulateur
        ══════════════════════════════════════════════════════════════ */}
        <section className="py-10 px-5 sm:px-8" style={{ background: `${DARK}` }}>
          <div className="max-w-5xl mx-auto">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-5 p-6 sm:p-8 rounded-3xl"
              style={{ background: 'rgba(255,255,255,0.05)', border: `1px solid rgba(200,169,110,0.2)` }}>
              <div>
                <p className="text-white font-bold text-lg mb-1">{hc('cta_intermediaire_titre', 'Combien puis-je emprunter ?')}</p>
                <p className="text-white/50 text-sm">{hcd('cta_intermediaire_titre', 'Renseignez-vous sur les conditions CBAO en quelques secondes.')}</p>
              </div>
              <div className="flex flex-wrap gap-3 shrink-0">
                <Link to="/financement">
                  <motion.span whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.96 }}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold text-white cursor-pointer"
                    style={{ background: BURGUNDY }}>
                    {hc('cta_intermediaire_btn1', 'Simuler mon financement')} <ArrowRight size={14} />
                  </motion.span>
                </Link>
                <Link to="/contact">
                  <motion.span whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold text-white/70 cursor-pointer"
                    style={{ border: '1px solid rgba(255,255,255,0.15)' }}>
                    <Phone size={14} /> {hc('cta_intermediaire_btn2', 'Parler à un conseiller')}
                  </motion.span>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ══════════════════════════════════════════════════════════════
            FINANCEMENT STRIP
        ══════════════════════════════════════════════════════════════ */}
        <section className="py-16 sm:py-20" style={{ background: DARK }}>
          <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
              {[
                { label: 'Financement',     value: hc('financement_taux',    'Taux préférentiel'), desc: hcd('financement_taux',    'Négocié par CPI × CBAO'),    icon: Banknote,    color: GOLD        },
                { label: 'Durée max',       value: hc('financement_duree',   '25 ans'),            desc: hcd('financement_duree',   'Villas et parcelles'),       icon: Clock,       color: '#3b82f6'   },
                { label: 'Couverture',      value: hc('financement_montant', "Jusqu'à 100%"),      desc: hcd('financement_montant', 'Sans apport obligatoire'),   icon: ShieldCheck, color: '#10b981'   },
              ].map((item, i) => (
                <Reveal key={i} delay={i * 0.1}>
                  <div className="flex items-center gap-4 p-5 sm:p-6 rounded-2xl" style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}>
                    <div className="p-3 rounded-xl shrink-0" style={{ background: `${item.color}18` }}>
                      <item.icon size={22} style={{ color: item.color }} />
                    </div>
                    <div>
                      <div className="text-2xl font-bold text-white">{item.value}</div>
                      <div className="text-xs font-semibold text-white/40 uppercase tracking-wider mt-0.5">{item.label}</div>
                      <div className="text-sm text-white/50 mt-1">{item.desc}</div>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
            <Reveal delay={0.3}>
              <div className="text-center mt-8">
                <Link to="/financement">
                  <motion.span whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.96 }}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-white/60 hover:text-white transition-colors">
                    Simuler mon financement <ArrowRight size={14} />
                  </motion.span>
                </Link>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ══════════════════════════════════════════════════════════════
            HOW IT WORKS — Villa / Parcelle tabs
        ══════════════════════════════════════════════════════════════ */}
        <section className="py-20 sm:py-28" style={{ background: CREAM }}>
          <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
            <Reveal>
              <div className="text-center mb-10">
                <span className="text-xs font-bold uppercase tracking-widest" style={{ color: GOLD }}>Processus</span>
                <h2 className="text-3xl sm:text-4xl font-bold mt-2 mb-3" style={{ color: DARK }}>{hc('section_process_titre', "De l'inscription à la livraison")}</h2>
                <p className="text-gray-500 max-w-lg mx-auto">{hcd('section_process_titre', 'Un parcours adapté selon votre projet — villas ou parcelles.')}</p>
              </div>
            </Reveal>

            {/* Tabs */}
            <Reveal delay={0.1}>
              <div className="flex justify-center gap-3 mb-10">
                {[
                  { key: 'parcelle', label: '📐 Parcelles', count: `${STEPS_PARCELLE.length} étapes` },
                  { key: 'villa',    label: '🏠 Villas',   count: `${STEPS_VILLA.length} étapes`    },
                ].map(tab => (
                  <button key={tab.key} onClick={() => setActiveProcessTab(tab.key)}
                    className="flex flex-col items-center px-6 py-3 rounded-2xl font-bold text-sm transition-all"
                    style={{
                      background: activeProcessTab === tab.key ? BURGUNDY : 'white',
                      color:      activeProcessTab === tab.key ? 'white'   : '#666',
                      border:     `2px solid ${activeProcessTab === tab.key ? BURGUNDY : '#E8DDD0'}`,
                      boxShadow:  activeProcessTab === tab.key ? `0 4px 16px ${BURGUNDY}30` : 'none',
                    }}>
                    {tab.label}
                    <span className="text-[10px] font-normal mt-0.5 opacity-60">{tab.count}</span>
                  </button>
                ))}
              </div>
            </Reveal>

            <AnimatePresence mode="wait">
              <motion.div key={activeProcessTab}
                initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }}
                transition={{ duration: 0.35 }}>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {activeSteps.map((step, i) => (
                    <motion.div key={i}
                      initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }} transition={{ delay: i * 0.06 }}
                      whileHover={{ y: -4, boxShadow: `0 12px 32px ${step.color}20` }}
                      className="relative p-6 rounded-2xl bg-white border border-gray-100 flex flex-col"
                      style={{ borderTop: `3px solid ${step.color}` }}>
                      {/* Big step number */}
                      <div className="text-4xl font-black mb-3 leading-none" style={{ color: `${step.color}15` }}>{step.num}</div>
                      {/* Icon */}
                      <div className="w-9 h-9 rounded-xl flex items-center justify-center mb-3 flex-shrink-0"
                        style={{ background: `${step.color}12` }}>
                        <step.icon size={16} style={{ color: step.color }} />
                      </div>
                      <h3 className="font-bold text-sm text-gray-800 mb-2 leading-snug">{step.title}</h3>
                      <p className="text-xs text-gray-500 leading-relaxed flex-1">{step.desc}</p>
                      {step.delai && (
                        <span className="inline-flex items-center gap-1 mt-3 text-[10px] font-bold px-2.5 py-1 rounded-full self-start"
                          style={{ background: `${GOLD}18`, color: '#7A5C20' }}>
                          ⏱ {step.delai}
                        </span>
                      )}
                      {/* Connector dot */}
                      {i < activeSteps.length - 1 && (
                        <div className="hidden lg:block absolute -right-2.5 top-8 w-5 h-5 rounded-full border-2 border-white z-10"
                          style={{ background: step.color }} />
                      )}
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            </AnimatePresence>

            <Reveal delay={0.4}>
              <div className="text-center mt-10">
                <Link to="/comment-ca-marche">
                  <motion.span whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.96 }}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold border transition-all"
                    style={{ color: BURGUNDY, borderColor: `${BURGUNDY}30`, background: `${BURGUNDY}06` }}>
                    Voir le guide complet <ArrowRight size={14} />
                  </motion.span>
                </Link>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ══════════════════════════════════════════════════════════════
            PROGRAMMES
        ══════════════════════════════════════════════════════════════ */}
        {(loadingProg || programmes.length > 0) && (
          <section className="py-20 sm:py-28 bg-white">
            <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
              <Reveal>
                <div className="flex items-end justify-between mb-10 flex-wrap gap-4">
                  <div>
                    <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest mb-2" style={{ color: GOLD }}>
                      <span className="w-5 h-px inline-block" style={{ background: GOLD }} />Programmes
                    </span>
                    <h2 className="text-3xl sm:text-4xl font-bold mt-1" style={{ color: DARK }}>{hc('section_programmes_titre', 'Nos résidences en cours')}</h2>
                    <p className="text-gray-500 text-sm mt-2">{hcd('section_programmes_titre', 'Découvrez nos résidences actives et réservez votre bien dès maintenant.')}</p>
                  </div>
                  <Link to="/programmes"
                    className="flex items-center gap-1.5 text-sm font-semibold transition-colors px-4 py-2 rounded-xl"
                    style={{ color: BURGUNDY, background: `${BURGUNDY}08`, border: `1px solid ${BURGUNDY}20` }}>
                    Voir tous <ArrowRight size={13} />
                  </Link>
                </div>
              </Reveal>

              <motion.div variants={stagger} initial="hidden" whileInView="visible" viewport={{ once: true, margin: '-40px' }}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 lg:gap-6">
                {loadingProg
                  ? [...Array(3)].map((_, i) => <SkeletonCard key={i} />)
                  : (() => {
                      const vedetteId = (programmes.find(p => p.mis_en_avant) || programmes[0])?.id;
                      return programmes.filter(p => p.id !== vedetteId).slice(0, 6).map((prog, i) => {
                    const st = statusStyle(prog.status);
                    const avancement = prog.avancement || 0;
                    return (
                      <motion.div key={prog.id} variants={fadeUp} custom={i}>
                        <Link to={programUrl(prog)} className="block group h-full">
                          <motion.div whileHover={{ y: -6 }} transition={{ duration: 0.22, ease: [0.22,1,0.36,1] }}
                            className="rounded-3xl overflow-hidden bg-white h-full flex flex-col"
                            style={{ border: '1px solid #E8DDD0', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>

                            {/* Image — pb.files.getUrl() construit l'URL correcte */}
                            <div className="relative h-52 bg-gray-50 overflow-hidden shrink-0">
                              {prog.image_couverture
                                ? <img
                                    src={pb.files.getUrl(prog, prog.image_couverture)}
                                    alt={prog.titre || 'Programme CPI'}
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                                    loading="lazy"
                                    onError={e => {
                                      e.currentTarget.style.display = 'none';
                                      e.currentTarget.parentElement.querySelector('.img-fallback')?.style.setProperty('display','flex');
                                    }}
                                  />
                                : null
                              }
                              {/* Fallback premium sans texte brut */}
                              <div className="img-fallback w-full h-full items-center justify-center"
                                style={{ background: `linear-gradient(135deg, ${BURGUNDY}10 0%, ${GOLD}10 100%)`, display: prog.image_couverture ? 'none' : 'flex' }}>
                                <div className="text-center">
                                  <Building2 size={36} style={{ color: `${BURGUNDY}50` }} className="mx-auto mb-2" />
                                  <span className="text-xs font-medium" style={{ color: `${BURGUNDY}60` }}>CPI Immobilier</span>
                                </div>
                              </div>
                              <div className="absolute inset-0" style={{ background: 'linear-gradient(to top, rgba(28,10,16,0.65) 0%, transparent 50%)' }} />

                              {/* Status badge */}
                              <span className="absolute top-3 left-3 px-2.5 py-1 rounded-xl text-[10px] font-bold text-white shadow"
                                style={{ background: st.bg }}>
                                {st.label}
                              </span>

                              {prog.localisation && (
                                <div className="absolute bottom-3 left-3 flex items-center gap-1 text-[11px] text-white/90 font-medium">
                                  <MapPin size={11} /> {prog.localisation}
                                </div>
                              )}

                              {/* Availability badge */}
                              {prog.nb_villas_dispo != null || prog.nb_parcelles_dispo != null ? (
                                <div className="absolute bottom-3 right-3 flex gap-1.5">
                                  {prog.nb_villas_dispo != null && (
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg text-white bg-black/40 backdrop-blur-sm">
                                      {prog.nb_villas_dispo} villa{prog.nb_villas_dispo !== 1 ? 's' : ''}
                                    </span>
                                  )}
                                  {prog.nb_parcelles_dispo != null && (
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg text-white bg-black/40 backdrop-blur-sm">
                                      {prog.nb_parcelles_dispo} parcelle{prog.nb_parcelles_dispo !== 1 ? 's' : ''}
                                    </span>
                                  )}
                                </div>
                              ) : null}
                            </div>

                            {/* Content */}
                            <div className="p-5 flex flex-col flex-1">
                              <h3 className="font-bold text-base mb-1.5 group-hover:text-[#8B1A1A] transition-colors line-clamp-1" style={{ color: DARK }}>{prog.titre}</h3>
                              {prog.description && (
                                <p className="text-xs text-gray-500 leading-relaxed line-clamp-2 mb-3">{prog.description}</p>
                              )}

                              {/* Progress bar */}
                              {avancement > 0 && (
                                <div className="mb-3">
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Avancement</span>
                                    <span className="text-[11px] font-bold" style={{ color: BURGUNDY }}>{avancement}%</span>
                                  </div>
                                  <div className="h-1.5 rounded-full bg-gray-100 overflow-hidden">
                                    <motion.div className="h-full rounded-full" style={{ background: BURGUNDY }}
                                      initial={{ width: 0 }}
                                      whileInView={{ width: `${avancement}%` }}
                                      viewport={{ once: true }}
                                      transition={{ duration: 1.2, ease: 'easeOut', delay: i * 0.1 }} />
                                  </div>
                                </div>
                              )}

                              {/* Livraison estimée */}
                              {prog.date_livraison && (
                                <div className="flex items-center gap-1.5 text-xs text-gray-400 mb-3">
                                  <CalendarCheck size={11} style={{ color: GOLD }} />
                                  Livraison : <strong className="text-gray-600">{prog.date_livraison}</strong>
                                </div>
                              )}

                              <div className="mt-auto flex items-center justify-between pt-3 border-t border-gray-100">
                                {prog.prix_mensuel
                                  ? <span className="text-sm font-bold" style={{ color: BURGUNDY }}>
                                      Dès {new Intl.NumberFormat('fr-FR').format(prog.prix_mensuel)} <span className="text-xs font-normal text-gray-400">XOF/mois</span>
                                    </span>
                                  : <span />
                                }
                                <span className="text-xs font-bold flex items-center gap-1 px-3 py-1.5 rounded-xl text-white" style={{ background: BURGUNDY }}>
                                  Découvrir <ChevronRight size={11} />
                                </span>
                              </div>
                            </div>
                          </motion.div>
                        </Link>
                      </motion.div>
                    );
                  });
                  })()
                }
              </motion.div>

              {/* ── Résidence vedette — bloc complémentaire CMS ──────────────── */}
              {!loadingProg && programmes.length > 0 && (() => {
                const vedette = programmes.find(p => p.mis_en_avant) || programmes[0];
                const st = statusStyle(vedette.status);
                const avancement = vedette.avancement || 0;
                const imgUrl = vedette.image_couverture ? pb.files.getUrl(vedette, vedette.image_couverture) : '';
                return (
                  <Reveal delay={0.3}>
                    <div className="mt-12 rounded-3xl overflow-hidden" style={{ border: `1px solid ${GOLD}30`, background: `linear-gradient(135deg, ${DARK} 0%, ${BURGUNDY}CC 100%)` }}>
                      <div className="grid grid-cols-1 lg:grid-cols-5">

                        {/* Image gauche (3 cols) */}
                        <div className="lg:col-span-3 relative min-h-[260px] overflow-hidden">
                          {imgUrl
                            ? <img src={cloudinaryOptimize(imgUrl)} alt={vedette.titre}
                                className="w-full h-full object-cover"
                                style={{ minHeight: '260px' }}
                                loading="lazy"
                                onError={e => {
                                  e.currentTarget.style.display='none';
                                  e.currentTarget.nextSibling?.style.setProperty('display','flex');
                                }} />
                            : null
                          }
                          {/* Fallback si pas d'image */}
                          <div style={{ display: imgUrl ? 'none' : 'flex', background: `${BURGUNDY}30` }}
                            className="w-full h-full min-h-[260px] items-center justify-center">
                            <Building2 size={60} style={{ color: `${GOLD}60` }} />
                          </div>
                          {/* Overlay gradient */}
                          <div className="absolute inset-0" style={{ background: 'linear-gradient(to right, transparent 50%, rgba(28,10,16,0.6) 100%)' }} />
                          {/* Status badge */}
                          <span className="absolute top-4 left-4 px-3 py-1 rounded-xl text-[11px] font-bold text-white shadow-lg"
                            style={{ background: st.bg }}>{st.label}</span>
                          {/* Localisation */}
                          {vedette.localisation && (
                            <div className="absolute bottom-4 left-4 flex items-center gap-1.5 text-sm text-white/90 font-semibold">
                              <MapPin size={13} style={{ color: GOLD }} /> {vedette.localisation}
                            </div>
                          )}
                        </div>

                        {/* Info droite (2 cols) */}
                        <div className="lg:col-span-2 p-7 flex flex-col justify-between">
                          {/* Badge CMS */}
                          <div>
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-widest mb-4"
                              style={{ background: `${GOLD}20`, color: GOLD, border: `1px solid ${GOLD}40` }}>
                              <Star size={10} fill={GOLD} />
                              {hc('prog_vedette_badge', 'Résidence vedette')}
                            </span>
                            <h3 className="text-xl sm:text-2xl font-bold text-white mb-2 leading-tight">{vedette.titre}</h3>
                            {vedette.description && (
                              <p className="text-white/55 text-sm leading-relaxed line-clamp-3 mb-5">{vedette.description}</p>
                            )}

                            {/* Stats programme */}
                            <div className="grid grid-cols-2 gap-2.5 mb-5">
                              {avancement > 0 && (
                                <div className="col-span-2 rounded-xl p-3" style={{ background: 'rgba(255,255,255,0.07)' }}>
                                  <div className="flex items-center justify-between mb-1.5">
                                    <span className="text-[10px] font-semibold text-white/50 uppercase tracking-wider">Avancement chantier</span>
                                    <span className="text-sm font-black" style={{ color: GOLD }}>{avancement}%</span>
                                  </div>
                                  <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.1)' }}>
                                    <motion.div className="h-full rounded-full"
                                      style={{ background: GOLD }}
                                      initial={{ width: 0 }}
                                      whileInView={{ width: `${avancement}%` }}
                                      viewport={{ once: true }}
                                      transition={{ duration: 1.4, ease: 'easeOut' }} />
                                  </div>
                                </div>
                              )}
                              {vedette.nb_villas_dispo != null && (
                                <div className="rounded-xl p-3 text-center" style={{ background: 'rgba(255,255,255,0.07)' }}>
                                  <p className="text-xl font-black text-white">{vedette.nb_villas_dispo}</p>
                                  <p className="text-[10px] text-white/50">Villa{vedette.nb_villas_dispo !== 1 ? 's' : ''} dispo</p>
                                </div>
                              )}
                              {vedette.nb_parcelles_dispo != null && (
                                <div className="rounded-xl p-3 text-center" style={{ background: 'rgba(255,255,255,0.07)' }}>
                                  <p className="text-xl font-black text-white">{vedette.nb_parcelles_dispo}</p>
                                  <p className="text-[10px] text-white/50">Parcelle{vedette.nb_parcelles_dispo !== 1 ? 's' : ''} dispo</p>
                                </div>
                              )}
                              {vedette.date_livraison && (
                                <div className="col-span-2 rounded-xl p-3" style={{ background: 'rgba(255,255,255,0.07)' }}>
                                  <div className="flex items-center gap-2">
                                    <CalendarCheck size={13} style={{ color: GOLD }} />
                                    <span className="text-xs text-white/60">Livraison estimée :</span>
                                    <span className="text-xs font-bold text-white">{vedette.date_livraison}</span>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>

                          {/* CTA */}
                          <Link to={programUrl(vedette)}>
                            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.96 }}
                              className="flex items-center justify-center gap-2 py-3 px-5 rounded-2xl font-bold text-sm cursor-pointer"
                              style={{ background: GOLD, color: DARK }}>
                              {hc('prog_vedette_cta', 'Découvrir ce programme')} <ArrowRight size={14} />
                            </motion.div>
                          </Link>
                        </div>

                      </div>
                    </div>
                  </Reveal>
                );
              })()}

              {/* Intermediate CTA */}
              <Reveal delay={0.5}>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-10">
                  <Link to="/parcelles">
                    <motion.span whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.96 }}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold text-white cursor-pointer"
                      style={{ background: '#0d9488' }}>
                      Voir les parcelles disponibles <ArrowRight size={14} />
                    </motion.span>
                  </Link>
                  <Link to="/programmes">
                    <motion.span whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.96 }}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold border transition-all cursor-pointer"
                      style={{ color: BURGUNDY, borderColor: `${BURGUNDY}30`, background: `${BURGUNDY}06` }}>
                      Voir tous les programmes <ArrowRight size={14} />
                    </motion.span>
                  </Link>
                </div>
              </Reveal>
            </div>
          </section>
        )}

        {/* ══════════════════════════════════════════════════════════════
            TESTIMONIALS — enhanced
        ══════════════════════════════════════════════════════════════ */}
        <section className="py-20 sm:py-28" style={{ background: CREAM }}>
          <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
            <Reveal>
              <div className="text-center mb-12">
                <span className="text-xs font-bold uppercase tracking-widest" style={{ color: GOLD }}>Témoignages</span>
                <h2 className="text-3xl sm:text-4xl font-bold mt-2 mb-3" style={{ color: DARK }}>Ils nous font confiance</h2>
                <p className="text-gray-500 max-w-lg mx-auto">Des enseignants qui ont franchi le pas et ne le regrettent pas.</p>
              </div>
            </Reveal>

            <div className="relative max-w-4xl mx-auto">
              <AnimatePresence mode="wait">
                <motion.div key={activeTestimonial}
                  initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}
                  transition={{ duration: 0.45, ease: [0.22,1,0.36,1] }}
                  className="bg-white rounded-3xl overflow-hidden shadow-lg"
                  style={{ border: `1px solid rgba(200,169,110,0.2)` }}>
                  <div className="flex flex-col md:flex-row">

                    {/* Left: identity panel */}
                    <div className="p-8 flex flex-col items-center text-center md:w-56 border-b md:border-b-0 md:border-r shrink-0"
                      style={{ borderColor: 'rgba(200,169,110,0.15)', background: CREAM }}>
                      {/* Avatar */}
                      {t.photo ? (
                        <img src={cloudinaryOptimize(t.photo)} alt={t.name} className="w-20 h-20 rounded-full object-cover mb-4 shadow-md ring-4 ring-white" />
                      ) : (
                        <div className="w-20 h-20 rounded-full flex items-center justify-center text-white font-bold text-2xl mb-4 shadow-md ring-4 ring-white"
                          style={{ background: BURGUNDY }}>
                          {t.name ? t.name.charAt(0) : '?'}
                        </div>
                      )}
                      <div className="font-bold text-sm leading-tight" style={{ color: DARK }}>{t.name}</div>
                      <div className="text-xs text-gray-400 mt-0.5 leading-tight">{t.role}</div>
                      {t.ville && (
                        <div className="flex items-center gap-1 text-[11px] text-gray-400 mt-1">
                          <MapPin size={10} />{t.ville}
                        </div>
                      )}
                      {/* Type badge */}
                      {t.type && (
                        <span className="mt-3 text-[10px] font-bold px-2.5 py-1 rounded-full text-white"
                          style={{ background: typeBadgeColor(t.type) }}>
                          {t.type}
                        </span>
                      )}
                      {/* Stars */}
                      <div className="flex gap-0.5 mt-3">
                        {[1,2,3,4,5].map(s => (
                          <Star key={s} size={14} fill={s <= (t.note || 5) ? GOLD : 'transparent'} style={{ color: GOLD }} />
                        ))}
                      </div>
                      {t.date && <div className="text-[10px] text-gray-300 mt-2">{t.date}</div>}
                    </div>

                    {/* Right: quote */}
                    <div className="p-8 sm:p-10 flex flex-col justify-center flex-1">
                      <Quote size={32} className="mb-4 flex-shrink-0" style={{ color: `${GOLD}30` }} />
                      <blockquote className="text-gray-700 text-base sm:text-lg leading-relaxed font-medium italic">
                        "{t.text}"
                      </blockquote>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>

              {/* Navigation */}
              <div className="flex items-center justify-between mt-6 px-1">
                <button onClick={prevTestimonial}
                  className="w-10 h-10 rounded-full flex items-center justify-center border transition-colors hover:bg-white hover:shadow-sm"
                  style={{ borderColor: 'rgba(200,169,110,0.3)' }}>
                  <ChevronLeft size={18} style={{ color: DARK }} />
                </button>
                {/* Pills */}
                <div className="flex items-center gap-2">
                  {testimonials.map((_, i) => (
                    <button key={i} onClick={() => { setAutoPlay(false); setActiveTestimonial(i); }}
                      className="rounded-full transition-all duration-300"
                      style={{
                        width:      i === activeTestimonial ? 24 : 8,
                        height:     8,
                        background: i === activeTestimonial ? BURGUNDY : '#d1d5db',
                      }} />
                  ))}
                </div>
                <button onClick={nextTestimonial}
                  className="w-10 h-10 rounded-full flex items-center justify-center border transition-colors hover:bg-white hover:shadow-sm"
                  style={{ borderColor: 'rgba(200,169,110,0.3)' }}>
                  <ChevronRight size={18} style={{ color: DARK }} />
                </button>
              </div>
            </div>

            {/* Intermediate CTA */}
            <Reveal delay={0.3}>
              <div className="text-center mt-12">
                <Link to="/inscription">
                  <motion.span whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.96 }}
                    className="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl text-sm font-bold text-white cursor-pointer shadow-lg"
                    style={{ background: BURGUNDY, boxShadow: `0 4px 20px ${BURGUNDY}40` }}>
                    Rejoindre le programme <ArrowRight size={15} />
                  </motion.span>
                </Link>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ══════════════════════════════════════════════════════════════
            PARTNERS — institutionnel, non interactif
        ══════════════════════════════════════════════════════════════ */}
        <section className="py-16 sm:py-20 bg-[#FAFAF8] border-y border-gray-100">
          <div className="max-w-5xl mx-auto px-5 sm:px-6 lg:px-8">
            <Reveal className="text-center mb-12">
              <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-2">Nos partenaires officiels</p>
              <h3 className="text-2xl sm:text-3xl font-bold mb-3" style={{ color: DARK }}>Un partenariat de confiance</h3>
              <p className="text-gray-500 text-sm sm:text-base max-w-xl mx-auto leading-relaxed">
                Un partenariat institutionnel au service de l'accès à la propriété des enseignants.
              </p>
            </Reveal>

            <motion.div
              variants={stagger}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
              {partners.map((p, i) => (
                <motion.div
                  key={i}
                  variants={fadeUp}
                  custom={i}
                  className="flex flex-col items-center gap-3">
                  {/* Logo card — static, non-clickable */}
                  <div
                    className="w-full rounded-2xl flex items-center justify-center p-5 sm:p-6"
                    style={{
                      background:   '#FFFFFF',
                      border:       '1px solid rgba(200,169,110,0.22)',
                      boxShadow:    '0 2px 12px rgba(0,0,0,0.05)',
                      aspectRatio:  '4/3',
                    }}>
                    {p.logo ? (
                      <img
                        src={cloudinaryOptimize(p.logo)}
                        alt={p.name.replace(/\n/g, ' ')}
                        className="max-w-full max-h-16 sm:max-h-20 w-auto object-contain select-none"
                        draggable={false}
                        loading="lazy"
                      />
                    ) : (
                      <span className="text-sm font-black tracking-wider text-center leading-tight"
                        style={{ color: `${BURGUNDY}70` }}>
                        {p.name}
                      </span>
                    )}
                  </div>
                  {/* Label sous le logo */}
                  <p className="text-[11px] sm:text-xs font-medium text-gray-500 text-center leading-snug whitespace-pre-line px-1">
                    {p.name}
                  </p>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </section>

        {/* ══════════════════════════════════════════════════════════════
            CTA FINAL
        ══════════════════════════════════════════════════════════════ */}
        <section className="py-20 sm:py-28 relative overflow-hidden" style={{ background: DARK }}>
          <div className="absolute inset-0" style={{ background: `radial-gradient(ellipse 60% 60% at 50% 50%, ${BURGUNDY}40, transparent 70%)` }} />
          <div className="relative max-w-3xl mx-auto px-5 sm:px-6 text-center">
            <Reveal>
              <h2 className="text-3xl sm:text-5xl font-bold text-white mb-4 leading-tight">
                Prêt à devenir <span style={{ color: GOLD }}>propriétaire</span> ?
              </h2>
            </Reveal>
            <Reveal delay={0.1}>
              <p className="text-white/55 text-base sm:text-lg mb-10 max-w-xl mx-auto">
                Déposez votre candidature aujourd'hui. Notre équipe vous contacte sous 48 heures.
              </p>
            </Reveal>
            <Reveal delay={0.2}>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-6">
                <Link to="/inscription">
                  <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.96 }}
                    className="flex items-center gap-2 px-8 py-4 rounded-2xl text-base font-bold text-white shadow-xl"
                    style={{ background: BURGUNDY, boxShadow: `0 8px 32px ${BURGUNDY}60` }}>
                    Commencer l'inscription <ArrowRight size={18} />
                  </motion.div>
                </Link>
                <a href="tel:+221338202507">
                  <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                    className="flex items-center gap-2 px-6 py-4 rounded-2xl text-sm font-semibold text-white/70 border transition-all"
                    style={{ background: 'rgba(255,255,255,0.06)', borderColor: 'rgba(255,255,255,0.12)' }}>
                    <Phone size={16} /> Nous appeler
                  </motion.div>
                </a>
              </div>
              {/* Extra CTAs */}
              <div className="flex flex-wrap items-center justify-center gap-3 mt-2">
                <Link to="/financement">
                  <motion.span whileHover={{ scale: 1.02 }}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-white/50 hover:text-white/80 transition-colors cursor-pointer">
                    Simuler mon financement <ArrowRight size={12} />
                  </motion.span>
                </Link>
                <span className="text-white/20">·</span>
                <Link to="/parcelles">
                  <motion.span whileHover={{ scale: 1.02 }}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-white/50 hover:text-white/80 transition-colors cursor-pointer">
                    Voir les parcelles <ArrowRight size={12} />
                  </motion.span>
                </Link>
                <span className="text-white/20">·</span>
                <Link to="/contact">
                  <motion.span whileHover={{ scale: 1.02 }}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-white/50 hover:text-white/80 transition-colors cursor-pointer">
                    Prendre rendez-vous <ArrowRight size={12} />
                  </motion.span>
                </Link>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ══════════════════════════════════════════════════════════════
            CBAO — OUVRIR UN COMPTE / AM SA KER  (juste avant footer)
        ══════════════════════════════════════════════════════════════ */}
        <section className="py-16 sm:py-20 px-5 sm:px-6" style={{ background: CREAM }}>
          <div className="max-w-5xl mx-auto">
            <Reveal>
              <div className="relative overflow-hidden rounded-3xl"
                style={{ background: `linear-gradient(135deg,${DARK} 0%,${BURGUNDY} 60%,#5A1010 100%)` }}>
                {/* Motif de points décoratifs */}
                <div className="absolute inset-0 opacity-10" style={{
                  backgroundImage: `radial-gradient(${GOLD} 1px,transparent 1px)`,
                  backgroundSize: '28px 28px'
                }} />
                {/* Halo gauche */}
                <div className="absolute -left-16 top-1/2 -translate-y-1/2 w-72 h-72 rounded-full opacity-20 blur-3xl"
                  style={{ background: GOLD }} />

                <div className="relative z-10 flex flex-col md:flex-row items-center gap-8 px-8 py-10 sm:py-12">
                  {/* Logo CBAO */}
                  <div className="flex-shrink-0">
                    {homeContent['cbao_banner_cta']?.image_url
                      ? <img src={cloudinaryOptimize(homeContent['cbao_banner_cta'].image_url)} alt="CBAO"
                          className="w-20 h-20 md:w-24 md:h-24 rounded-2xl object-contain bg-white p-2" />
                      : <div className="w-20 h-20 md:w-24 md:h-24 rounded-2xl flex items-center justify-center bg-white/15 border border-white/20">
                          <img src="/logos/cbao.webp" alt="CBAO Attijariwafa Bank"
                            className="w-14 h-14 object-contain" onError={e => { e.currentTarget.style.display='none'; }} />
                        </div>
                    }
                  </div>

                  {/* Texte */}
                  <div className="flex-1 text-center md:text-left">
                    <span className="inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest mb-3"
                      style={{ background: `${GOLD}20`, color: GOLD }}>
                      {hc('cbao_banner_badge', 'Partenaire bancaire exclusif')}
                    </span>
                    <h2 className="text-xl sm:text-2xl font-black text-white mb-2 leading-tight">
                      {hc('cbao_banner_titre', 'Ouvrez votre compte CBAO — Offre AM SA KER')}
                    </h2>
                    <p className="text-white/65 text-sm sm:text-base leading-relaxed max-w-xl">
                      {hcd('cbao_banner_titre', "Pour bénéficier du financement CPI, vous devez être titulaire d'un compte CBAO. Ouvrez le vôtre dès aujourd'hui et accédez à l'offre préférentielle réservée aux enseignants.")}
                    </p>
                  </div>

                  {/* CTA */}
                  <div className="flex-shrink-0 flex flex-col gap-3 w-full md:w-auto">
                    <a
                      href={hcd('cbao_banner_cta', 'https://cbaobank.com/fr/espace-media/actualites/credit-am-sa-ker')}
                      target="_blank" rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 px-6 py-4 rounded-2xl text-sm font-bold whitespace-nowrap transition-all hover:-translate-y-0.5 hover:shadow-2xl"
                      style={{ background: GOLD, color: DARK, boxShadow: `0 4px 24px ${GOLD}50` }}>
                      <ExternalLink size={15} />
                      {hc('cbao_banner_cta', 'Ouvrir un compte CBAO')}
                    </a>
                    <Link to="/financement"
                      className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl text-xs font-semibold text-white/70 hover:text-white transition-colors border border-white/20 hover:border-white/40">
                      En savoir plus sur le financement <ArrowRight size={12} />
                    </Link>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ══════════════════════════════════════════════════════════════
            COUVERTURE NATIONALE — liens régionaux SEO longue traîne
        ══════════════════════════════════════════════════════════════ */}
        <section className="py-14 px-5 sm:px-6" style={{ background: '#faf9f7' }}>
          <div className="max-w-5xl mx-auto">
            <Reveal>
              <h2 className="text-xl sm:text-2xl font-bold text-center mb-2" style={{ color: DARK }}>
                Programme accessible depuis les 14 régions du Sénégal
              </h2>
              <p className="text-center text-gray-400 text-sm mb-8 max-w-xl mx-auto">
                Inscription 100 % en ligne — financement CBAO dans votre agence locale
              </p>
            </Reveal>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
              {[
                { nom: 'Dakar',       slug: 'dakar',       nb: '42 000' },
                { nom: 'Thiès',       slug: 'thies',       nb: '18 000' },
                { nom: 'Diourbel',    slug: 'diourbel',    nb: '14 000' },
                { nom: 'Saint-Louis', slug: 'saint-louis', nb: '12 000' },
                { nom: 'Kaolack',     slug: 'kaolack',     nb: '11 000' },
                { nom: 'Louga',       slug: 'louga',       nb: '9 000'  },
                { nom: 'Ziguinchor',  slug: 'ziguinchor',  nb: '8 000'  },
                { nom: 'Fatick',      slug: 'fatick',      nb: '7 000'  },
                { nom: 'Kolda',       slug: 'kolda',       nb: '6 000'  },
                { nom: 'Tambacounda', slug: 'tambacounda', nb: '5 000'  },
                { nom: 'Matam',       slug: 'matam',       nb: '5 000'  },
                { nom: 'Kaffrine',    slug: 'kaffrine',    nb: '5 000'  },
                { nom: 'Sédhiou',     slug: 'sedhiou',     nb: '4 000'  },
                { nom: 'Kédougou',    slug: 'kedougou',    nb: '2 000'  },
              ].map((r, i) => (
                <Reveal key={r.slug} delay={i * 0.03}>
                  <Link to={`/logement-enseignant-${r.slug}`}
                    className="block rounded-xl border border-gray-100 bg-white p-3 text-center hover:border-[#8B1A1A] hover:shadow-sm transition-all duration-200 group">
                    <p className="font-bold text-xs group-hover:text-[#8B1A1A] transition-colors" style={{ color: DARK }}>{r.nom}</p>
                    <p className="text-[10px] text-gray-400 mt-0.5">{r.nb} enseignants</p>
                  </Link>
                </Reveal>
              ))}
            </div>
            <Reveal className="text-center mt-6">
              <Link to="/logement-enseignant-senegal"
                className="inline-flex items-center gap-2 text-sm font-semibold transition-colors"
                style={{ color: BURGUNDY }}>
                Guide complet logement enseignant Sénégal <ArrowRight size={14} />
              </Link>
            </Reveal>
          </div>
        </section>

        {/* ══════════════════════════════════════════════════════════════
            FAQ — featured snippets SEO
        ══════════════════════════════════════════════════════════════ */}
        <section className="py-16 px-5 sm:px-6" style={{ background: '#fff' }}>
          <div className="max-w-3xl mx-auto">
            <Reveal>
              <h2 className="text-xl sm:text-2xl font-bold text-center mb-2" style={{ color: DARK }}>
                Questions fréquentes — Programme CPI CHUES
              </h2>
              <p className="text-center text-gray-400 text-sm mb-10">
                Tout ce qu'il faut savoir avant de commencer votre dossier
              </p>
            </Reveal>
            {[
              {
                q: "Qui peut bénéficier du programme immobilier CPI CHUES ?",
                a: "Tout enseignant ou fonctionnaire du Sénégal membre de la CHUES peut accéder au programme. L'adhésion CHUES est vérifiée lors de l'inscription en ligne.",
              },
              {
                q: "Comment fonctionne le financement CBAO pour les enseignants ?",
                a: "La CBAO propose l'offre AM SA KER : prêt immobilier avec retenue sur salaire, remboursement sur 10 à 20 ans, taux préférentiel. CPI transmet votre dossier à la CBAO gratuitement — aucun frais n'est perçu par CPI. Seule la CBAO prélève 1% de frais de dossier.",
              },
              {
                q: "Où se situe le programme CPI CHUES ?",
                a: "Les villas et parcelles sont à Ngolfagnick, dans la région de Thiès, à 1h de Dakar via la voie rapide. Le programme est accessible aux enseignants des 14 régions grâce au financement en ligne et au réseau CBAO.",
              },
              {
                q: "Quels types de biens sont disponibles ?",
                a: "Des villas clé en main (F3 85 m², F4 RDC 110 m², F4 R+1 130 m²) et des parcelles viabilisées de 200 m², toutes avec titre foncier individuel garanti.",
              },
              {
                q: "Combien de temps dure l'acquisition ?",
                a: "De l'inscription à la remise des clés : environ 12 à 18 mois. Constitution du dossier (2 semaines), validation CBAO (4 semaines), puis construction. Les parcelles sont disponibles plus rapidement.",
              },
              {
                q: "Le titre foncier est-il garanti ?",
                a: "Oui. Chaque bien est livré avec un titre foncier individuel établi au nom de l'acquéreur, garantissant la pleine propriété légale. C'est l'engagement fondamental de CPI depuis 2003.",
              },
            ].map(({ q, a }, i) => (
              <Reveal key={i} delay={i * 0.05}>
                <details className="border-b border-gray-100 py-4 group" itemScope itemProp="mainEntity" itemType="https://schema.org/Question">
                  <summary className="flex items-center justify-between cursor-pointer list-none font-semibold text-sm sm:text-base" style={{ color: DARK }} itemProp="name">
                    {q}
                    <span className="ml-3 text-gray-400 group-open:rotate-45 transition-transform duration-200 text-lg leading-none select-none">+</span>
                  </summary>
                  <div className="mt-3 text-sm text-gray-600 leading-relaxed" itemScope itemProp="acceptedAnswer" itemType="https://schema.org/Answer">
                    <p itemProp="text">{a}</p>
                  </div>
                </details>
              </Reveal>
            ))}
            <Reveal className="text-center mt-8">
              <Link to="/faq"
                className="inline-flex items-center gap-2 text-sm font-semibold transition-colors"
                style={{ color: BURGUNDY }}>
                Voir toutes les questions fréquentes <ArrowRight size={14} />
              </Link>
            </Reveal>
          </div>
        </section>

      </main>

      <Footer />
    </>
  );
}
