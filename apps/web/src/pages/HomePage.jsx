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
  CalendarCheck, UserCheck, Landmark, FileText, BookOpen, GraduationCap,
  HelpCircle, Headphones, TrendingUp, Sparkles, Lock,
} from 'lucide-react';
import pb from '@/lib/pocketbaseClient.js';
import Header from '@/components/Header.jsx';
import Footer from '@/components/Footer.jsx';
import WhatsAppButton from '@/components/WhatsAppButton.jsx';
import OptimizedImage from '@/components/OptimizedImage.jsx';
import { BURGUNDY, GOLD, GOLD_DARK, DARK, CREAM, BORDEAUX } from '@/lib/motion.js';

const HERO_OVERLAY =
  'linear-gradient(180deg,rgba(13,7,33,0.78) 0%,rgba(16,8,45,0.50) 35%,rgba(18,10,58,0.44) 70%,rgba(13,7,33,0.85) 100%),' +
  'linear-gradient(90deg,rgba(13,7,33,0.70) 0%,rgba(24,16,90,0.46) 45%,rgba(120,22,28,0.28) 100%)';
// Slightly stronger overlay on mobile so text stays readable over the tighter crop
const HERO_OVERLAY_MOBILE =
  'linear-gradient(180deg,rgba(13,7,33,0.85) 0%,rgba(16,8,45,0.62) 35%,rgba(18,10,58,0.55) 70%,rgba(13,7,33,0.90) 100%),' +
  'linear-gradient(90deg,rgba(13,7,33,0.75) 0%,rgba(24,16,90,0.52) 45%,rgba(120,22,28,0.35) 100%)';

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
    key: 'F3', label: 'Villa F3', tag: 'Entrée de gamme', tagColor: BURGUNDY,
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
    key: 'F4_R1', label: 'Villa F4 R+1', tag: 'Premium', tagColor: BORDEAUX,
    surface: '130 m²', rooms: '3 ch. + bureau', level: 'Duplex — 2 niveaux',
    desc: 'Le summum du confort — terrasse privative, dressing et finitions haut de gamme pour familles ambitieuses.',
    to: '/villas/f4-r1',
    image: '',
    highlights: ["Terrasse à l'étage", 'Dressing suite', '2 salles de bain', 'Finitions premium'],
    prixIndicatif: 48200000, page: 'villa_F4_R1',
  },
  {
    key: 'PARCELLE', label: 'Parcelles', tag: 'Titre foncier', tagColor: GOLD,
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
  const HeroIcon = card.key === 'PARCELLE' ? Layers : Home;
  return (
    <Reveal delay={index * 0.08}>
      <Link to={card.to} className="block group h-full">
        <motion.div whileHover={{ y: -6 }} transition={{ duration: 0.25, ease: [0.22,1,0.36,1] }}
          className="bg-white rounded-3xl overflow-hidden h-full flex flex-col"
          style={{ border: card.featured ? `2px solid ${BURGUNDY}` : '1px solid #E2E6F0', boxShadow: card.featured ? `0 8px 40px ${BURGUNDY}20` : '0 2px 12px rgba(0,0,0,0.06)' }}>
          {card.featured && (
            <div className="flex items-center justify-center gap-1.5 py-2 text-[11px] font-bold text-white uppercase tracking-widest" style={{ background: BURGUNDY }}>
              <Star size={10} fill="white" /> La plus populaire
            </div>
          )}
          <div className="relative h-44 overflow-hidden shrink-0">
            {card.image && (
              <img src={cloudinaryOptimize(card.image)} alt={card.label}
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" loading="lazy"
                onError={e => { e.currentTarget.style.display = 'none'; }}
              />
            )}
            {!card.image && (
              <div className="w-full h-full relative flex items-center justify-center transition-transform duration-700 group-hover:scale-105"
                style={{ background: `linear-gradient(140deg, ${card.tagColor} 0%, ${card.tagColor}CC 55%, ${DARK} 130%)` }}>
                {/* motif de points */}
                <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,0.7) 1px, transparent 1px)', backgroundSize: '18px 18px' }} />
                {/* halo */}
                <div className="absolute -top-8 -right-8 w-40 h-40 rounded-full blur-2xl" style={{ background: 'rgba(255,255,255,0.18)' }} />
                <HeroIcon size={60} strokeWidth={1.25} className="relative text-white/90 drop-shadow" />
              </div>
            )}
            <div className="absolute inset-0" style={{ background: 'linear-gradient(to top, rgba(21,14,61,0.55) 0%, transparent 55%)' }} />
            <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-bold shadow-sm" style={{ background: 'white', color: card.tagColor }}>{card.tag}</span>
            <span className="absolute bottom-3 left-3 text-white font-bold text-lg drop-shadow">{card.label}</span>
          </div>
          {/* Bande specs */}
          <div className="grid grid-cols-3 divide-x" style={{ borderBottom: '1px solid #EEF1F7', borderColor: '#EEF1F7' }}>
            {[
              { icon: Maximize2, val: card.surface },
              { icon: BedDouble, val: card.rooms },
              { icon: Layers,    val: card.level },
            ].map((s, i) => (
              <div key={i} className="flex flex-col items-center justify-center gap-1 py-3 px-1 text-center">
                <s.icon size={14} style={{ color: card.tagColor }} />
                <span className="text-[10.5px] font-semibold text-gray-600 leading-tight">{s.val}</span>
              </div>
            ))}
          </div>
          <div className="p-5 flex flex-col flex-1">
            <p className="text-[13px] text-gray-500 leading-relaxed mb-4 line-clamp-2">{card.desc}</p>
            <div className="grid grid-cols-2 gap-x-3 gap-y-2 mb-5">
              {card.highlights.map((h, i) => (
                <div key={i} className="flex items-center gap-1.5 text-[11.5px] text-gray-600">
                  <CheckCircle2 size={12} style={{ color: card.tagColor, flexShrink: 0 }} />
                  <span className="truncate">{h}</span>
                </div>
              ))}
            </div>
            <div className="mt-auto">
              {prix && (
                <div className="flex items-baseline justify-between mb-3">
                  <span className="text-[11px] text-gray-400">{card.key === 'PARCELLE' ? 'À partir de' : 'Prix de vente'}</span>
                  <span className="text-lg font-bold" style={{ color: DARK }}>{fmt(prix)} <span className="text-xs font-normal text-gray-400">XOF</span></span>
                </div>
              )}
              {/* CTA principal — bleu CHUES uniforme (accents de couleur gardés ailleurs) */}
              <motion.div whileHover={{ scale: 1.015 }} whileTap={{ scale: 0.97 }}
                className="flex items-center justify-center gap-1.5 py-3 rounded-2xl text-[13px] font-bold text-white transition-all"
                style={{ background: BURGUNDY, boxShadow: `0 8px 20px ${BURGUNDY}33` }}>
                {card.key === 'PARCELLE' ? 'Voir les parcelles' : 'Voir la villa'} <ChevronRight size={14} />
              </motion.div>
            </div>
          </div>
        </motion.div>
      </Link>
    </Reveal>
  );
};

// ── Carte latérale du parcours CHUES : FAQ + aide ─────────────────────────────
const PARCOURS_FAQ = [
  { q: "Qui peut s'inscrire ?",                a: "Le programme est réservé aux adhérents de la CHUES — enseignants et salariés de l'État du Sénégal membres de la coopérative." },
  { q: "Faut-il être déjà membre CHUES ?",     a: "Oui. L'adhésion à la coopérative est requise et vérifiée lors de l'inscription en ligne." },
  { q: "Combien de temps prend l'inscription ?", a: "Quelques minutes en ligne. La validation de votre dossier prend ensuite de 48 h à quelques jours." },
  { q: "Mes données sont-elles sécurisées ?",  a: "Oui, vos données sont chiffrées et traitées de manière strictement confidentielle." },
];

const ParcoursSideCard = () => {
  const [open, setOpen] = useState(null);
  return (
    <div className="h-full rounded-3xl bg-white p-8 sm:p-9 flex flex-col" style={{ border: '1px solid #E2E6F0', boxShadow: '0 2px 12px rgba(0,0,0,0.05)' }}>
      <div className="flex items-center gap-3 mb-5">
        <div className="w-11 h-11 rounded-xl flex items-center justify-center" style={{ background: `${BURGUNDY}12` }}>
          <HelpCircle size={22} style={{ color: BURGUNDY }} />
        </div>
        <h3 className="text-xl font-bold" style={{ color: DARK }}>Questions fréquentes</h3>
      </div>
      <div className="flex-1 flex flex-col justify-center">
        {PARCOURS_FAQ.map((item, i) => (
          <div key={i} className={i > 0 ? 'border-t' : ''} style={{ borderColor: '#EEF1F7' }}>
            <button onClick={() => setOpen(open === i ? null : i)} className="w-full flex items-center justify-between gap-3 text-left py-4">
              <span className="font-semibold text-sm leading-snug" style={{ color: DARK }}>{item.q}</span>
              <ChevronDown size={16} className="shrink-0 transition-transform duration-200" style={{ color: '#9CA3AF', transform: open === i ? 'rotate(180deg)' : 'none' }} />
            </button>
            {open === i && <p className="text-sm text-gray-500 leading-relaxed pb-4 -mt-1">{item.a}</p>}
          </div>
        ))}
      </div>
    </div>
  );
};

// ── Process steps data ────────────────────────────────────────────────────────
const STEPS_VILLA = [
  { num: '01', icon: ClipboardCheck, color: BURGUNDY,  title: 'Inscription en ligne',      desc: "Créez votre compte sur la plateforme CPI et soumettez votre demande initiale.",         delai: 'Immédiat' },
  { num: '02', icon: FileText,       color: BURGUNDY, title: 'Étude de dossier CPI',       desc: "Notre équipe vérifie vos documents et valide votre adhésion CHUES sous 48 heures.",    delai: '48h' },
  { num: '03', icon: Landmark,       color: BURGUNDY,      title: 'Validation bancaire',            desc: "La banque étudie votre capacité de financement et émet un accord de principe.",         delai: '2–4 semaines' },
  { num: '04', icon: FileEdit,       color: BURGUNDY,  title: 'Signature du contrat',       desc: "Signature du contrat de réservation et du crédit. Virement bancaire directement à CPI.",   delai: '1–2 semaines' },
  { num: '05', icon: HardHat,        color: BURGUNDY, title: 'Construction & décaissements', desc: "Chantier suivi en temps réel depuis votre tableau de bord ; les fonds sont libérés en 4 tranches selon l'avancement certifié.", delai: '12–24 mois' },
  { num: '06', icon: Key,            color: BURGUNDY,  title: 'Remise des clés',            desc: "Visite officielle de réception, vérification de conformité et remise des clés.",        delai: "À l'achèvement" },
];
const STEPS_PARCELLE = [
  { num: '01', icon: ClipboardCheck, color: BURGUNDY,  title: 'Inscription en ligne',           desc: "Créez votre compte et choisissez votre parcelle (200 ou 225 m²).",                 delai: 'Immédiat' },
  { num: '02', icon: FileText,       color: BURGUNDY, title: 'Étude de dossier CPI',           desc: "Validation de vos pièces et de votre adhésion CHUES par notre équipe.",            delai: '48h' },
  { num: '03', icon: Landmark,       color: BURGUNDY,      title: 'Crédit conso partenaire',              desc: "La banque partenaire traite votre dossier de crédit à la consommation pour l'achat du terrain.", delai: '48h max' },
  { num: '04', icon: FileEdit,       color: BURGUNDY,  title: 'Contrat de réservation',         desc: "Signature du contrat de réservation pour sécuriser définitivement votre parcelle.", delai: '1 semaine' },
  { num: '05', icon: ShieldCheck,    color: BURGUNDY, title: 'Régularisation foncière',        desc: "CPI Immobilier prend en charge toutes les démarches administratives et foncières.", delai: '2–4 mois' },
  { num: '06', icon: Award,          color: BURGUNDY,      title: 'Remise du titre foncier',        desc: "Le titre foncier est remis officiellement en votre nom par acte notarié.",           delai: 'À la fin' },
];

// ── Stats ─────────────────────────────────────────────────────────────────────
// ⚠️ Ces valeurs sont des FALLBACKS — modifier depuis /admin/contenu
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
    text: "Grâce à CPI et la banque partenaire, j'ai pu acquérir ma villa F4 en quelques mois. L'équipe est réactive, le processus transparent et le financement m'a vraiment facilité la vie. Un vrai rêve devenu réalité.",
    photo: '',
  },
  {
    name: 'Fatou Ndiaye', role: 'Institutrice — École primaire', ville: 'Thiès',
    type: 'Parcelle 200 m²', note: 5, date: 'Septembre 2024',
    text: "J'avais peur des démarches mais tout a été géré par l'équipe CPI. La banque partenaire a accordé mon crédit en moins de 2 semaines. Mon titre foncier est entre mes mains, je suis propriétaire à 35 ans !",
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
    if (type.toLowerCase().includes('parcelle')) return GOLD;
    return BURGUNDY;
  };

  /* programme status badge style */
  const statusStyle = (status = '') => {
    const s = status.toLowerCase();
    if (s.includes('livré'))          return { bg: '#166534', label: '✓ Livré' };
    if (s.includes('commerciali'))    return { bg: BURGUNDY,   label: '● En commercialisation' };
    if (s.includes('complet') || s.includes('épuisé')) return { bg: '#374151', label: '— Complet' };
    return { bg: '#D38918', label: '⚙ En cours' };
  };

  return (
    <>
      <Helmet>
        <title>Villas & Parcelles enseignants Thiès | CPI Immobilier</title>
        <meta name="description" content="Villas & parcelles pour enseignants du Sénégal à Thiès. Financement bancaire, titre foncier garanti. Programme CPI × CHUES — F3 dès 29,7M FCFA." />
        <link rel="canonical" href="https://cpi-chues.com/" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="CPI Immobilier Sénégal" />
        <meta property="og:locale" content="fr_SN" />
        <meta property="og:title" content="Villas & Parcelles pour enseignants au Sénégal | CPI Immobilier" />
        <meta property="og:description" content="Devenez propriétaire à Thiès grâce au financement bancaire. Villas F3, F4, F4 R+1 et terrains viabilisés, titre foncier garanti — Programme CPI CHUES pour enseignants du Sénégal." />
        <meta property="og:url" content="https://cpi-chues.com/" />
        <meta name="keywords" content="immobilier enseignant Sénégal, villa enseignant Thiès, parcelle enseignant Sénégal, programme CHUES, financement bancaire enseignant, logement fonctionnaire Sénégal, villa clé en main Thiès, terrain viabilisé Ngolfagnick, achat immobilier enseignant Dakar, achat immobilier enseignant Saint-Louis, achat immobilier enseignant Ziguinchor, achat immobilier enseignant Kaolack, titre foncier enseignant Sénégal, CPI Immobilier Thiès, promoteur enseignants Sénégal" />
        <meta property="og:image" content="https://res.cloudinary.com/dhh5g4a2h/image/upload/f_auto,q_auto/v1776947849/Maison_moderne_et_famille_souriante_y8szh0.png" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content="CPI Immobilier — Villas et parcelles pour enseignants du Sénégal à Thiès" />
        <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="CPI Immobilier — Villas & Parcelles pour enseignants au Sénégal" />
        <meta name="twitter:description" content="Devenez propriétaire à Thiès grâce au financement bancaire. Villas F3, F4, F4 R+1 et terrains viabilisés, titre foncier garanti — Programme CPI CHUES." />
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
          description: 'Promoteur immobilier sénégalais spécialisé dans le logement des enseignants et fonctionnaires du Sénégal. Villas clé en main et terrains viabilisés à Ngolfagnick, Thiès. Financement bancaire, titre foncier individuel.',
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
          description: "Découvrez le programme immobilier CPI CHUES dédié aux enseignants du Sénégal : villas clé en main F3, F4, F4 R+1 et parcelles viabilisées à Ngolfagnick, Thiès. Financement bancaire, titre foncier individuel garanti.",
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
              name: "Comment fonctionne le financement bancaire pour les enseignants ?",
              acceptedAnswer: { '@type': 'Answer', text: "La banque partenaire propose l'offre AM SA KER dédiée aux enseignants : prêt immobilier avec retenue sur salaire, remboursement sur 10 à 20 ans, taux préférentiel. CPI transmet le dossier à la banque partenaire gratuitement — aucun frais n'est perçu par CPI. Seule la banque prélève 1% de frais de dossier." }
            },
            {
              '@type': 'Question',
              name: "Où se situe le programme immobilier CPI CHUES ?",
              acceptedAnswer: { '@type': 'Answer', text: "Les villas et parcelles CPI CHUES sont situées à Ngolfagnick, dans la région de Thiès (Sénégal). Le site est à 1h de Dakar, desservi par la voie rapide. Le programme est accessible aux enseignants des 14 régions du Sénégal grâce au financement en ligne et au réseau de nos banques partenaires." }
            },
            {
              '@type': 'Question',
              name: "Quels types de biens propose le programme CPI CHUES ?",
              acceptedAnswer: { '@type': 'Answer', text: "CPI CHUES propose des villas clé en main (F3 de 85 m² à 29 700 000 FCFA, F4 RDC de 110 m² à 35 400 000 FCFA, F4 R+1 de 130 m²) et des parcelles viabilisées de 200 m² à partir de 8 500 000 FCFA, toutes avec titre foncier individuel garanti." }
            },
            {
              '@type': 'Question',
              name: "Combien de temps dure le processus d'acquisition ?",
              acceptedAnswer: { '@type': 'Answer', text: "De l'inscription à la remise des clés, le processus dure environ 12 à 18 mois : 2 semaines pour le dossier, 4 semaines pour la validation bancaire, puis la construction. Les parcelles sont disponibles plus rapidement après accord de financement." }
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
          description: 'Programme immobilier CPI × CHUES pour les enseignants du Sénégal. Villas et terrains à Thiès, financement bancaire, titre foncier.',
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

      <main id="main-content" tabIndex={-1} className="overflow-x-hidden">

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
              style={{ background: 'rgba(255,255,255,0.05)', borderColor: 'rgba(211,137,24,0.35)' }}>
              <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: GOLD }} />
              {hc('hero_badge', 'CHUES × CPI — Partenariat officiel')}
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
                {hc('hero_sous_titre', 'Accédez facilement à des villas et parcelles sécurisées, financées avec nos banques partenaires et accompagnées par CPI Immobilier, la CHUES et leurs partenaires.')}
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

            {/* Accroche financement — répond tôt à la question clé */}
            <Reveal delay={0.7}>
              <Link to="/financement"
                className="group inline-flex items-center gap-2 mt-6 sm:mt-7 px-4 py-2 rounded-full text-xs sm:text-sm text-white/80 hover:text-white transition-colors"
                style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(211,137,24,0.35)' }}>
                <Banknote size={15} style={{ color: GOLD }} />
                <span>Financement <strong className="text-white font-semibold">jusqu'à 25 ans</strong> · sans apport · via nos banques partenaires</span>
                <ArrowRight size={13} className="transition-transform group-hover:translate-x-0.5" />
              </Link>
            </Reveal>

            <Reveal delay={0.8}>
              {/* Trust badges: show all 4 on sm+, only first 2 on mobile */}
              <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-5 mt-8 sm:mt-12 text-xs sm:text-sm text-white/70">
                {[
                  hc('trust_1', 'Titre foncier garanti'),
                  hc('trust_2', 'Financement bancaire officiel'),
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
            CHOISISSEZ VOTRE PARCOURS — segmentation d'audience
        ══════════════════════════════════════════════════════════════ */}
        <section className="py-20 sm:py-28 bg-white">
          <div className="max-w-6xl mx-auto px-5 sm:px-6">
            <Reveal>
              <div className="text-center mb-12">
                <span className="inline-block text-xs font-bold uppercase tracking-widest mb-3" style={{ color: GOLD_DARK }}>Réservé aux adhérents CHUES</span>
                <h2 className="text-3xl sm:text-4xl font-bold" style={{ color: DARK }}>Un programme réservé aux membres CHUES</h2>
                <p className="text-gray-500 mt-3 max-w-2xl mx-auto text-base leading-relaxed">
                  La plateforme CPI × CHUES est réservée aux adhérents de la coopérative — conditions préférentielles et accompagnement dédié.
                </p>
              </div>
            </Reveal>

            <div className="grid md:grid-cols-2 gap-6 lg:gap-8 items-stretch max-w-5xl mx-auto">
              {/* ── Membre CHUES (bordeaux) ── */}
              <Reveal>
                <div className="relative h-full rounded-3xl p-8 sm:p-9 overflow-hidden shadow-xl" style={{ background: BORDEAUX }}>
                  <div className="absolute -top-16 -right-16 w-56 h-56 rounded-full pointer-events-none" style={{ background: 'rgba(255,255,255,0.05)' }} />
                  <div className="relative">
                    <span className="inline-block text-[11px] font-bold uppercase tracking-widest text-white/55 mb-4">Réservé aux adhérents CHUES</span>
                    <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-5" style={{ background: 'rgba(255,255,255,0.12)' }}>
                      <Award size={26} className="text-white" />
                    </div>
                    <h3 className="text-2xl font-bold text-white mb-2">Membre CHUES</h3>
                    <p className="text-white/70 text-sm leading-relaxed mb-6">Conditions préférentielles réservées aux adhérents de la coopérative.</p>
                    <ul className="space-y-3 mb-8">
                      {['Taux préférentiel bonifié', 'Traitement prioritaire du dossier', "Accès à l'offre AM SA KER", 'Accompagnement dédié CHUES'].map((f) => (
                        <li key={f} className="flex items-center gap-3 text-white/90 text-sm">
                          <CheckCircle2 size={17} style={{ color: GOLD, flexShrink: 0 }} /> {f}
                        </li>
                      ))}
                    </ul>
                    <Link to="/inscription"
                      className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl font-bold text-sm transition-all hover:-translate-y-0.5 hover:shadow-2xl"
                      style={{ background: 'white', color: BORDEAUX }}>
                      Je suis membre CHUES <ArrowRight size={16} />
                    </Link>
                  </div>
                </div>
              </Reveal>

              {/* ── Carte latérale : FAQ + aide ── */}
              <Reveal delay={0.1}>
                <ParcoursSideCard />
              </Reveal>
            </div>
          </div>
        </section>

        {/* ══════════════════════════════════════════════════════════════
            NOS OFFRES — biens vedettes remontés (montrer le produit tôt)
        ══════════════════════════════════════════════════════════════ */}
        <section className="py-20 sm:py-28" style={{ background: CREAM }}>
          <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
            <Reveal>
              <div className="text-center mb-12">
                <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest mb-3" style={{ color: GOLD_DARK }}>
                  <span className="w-6 h-px inline-block" style={{ background: GOLD_DARK }} />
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
                      loading="lazy"
                      decoding="async"
                    />
                    <div
                      className="absolute inset-0"
                      style={{ background: 'linear-gradient(to top, rgba(21,14,61,0.60) 0%, transparent 55%)' }}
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

                {/* Nos valeurs — 2×2 */}
                <Reveal delay={0.2}>
                  <div className="grid grid-cols-2 gap-3 mb-8">
                    {[
                      { icon: TrendingUp,  title: 'Performance', desc: 'Programmes livrés dans les délais.',       color: BURGUNDY },
                      { icon: ShieldCheck, title: 'Intégrité',   desc: 'Transparence à chaque étape du dossier.', color: BORDEAUX },
                      { icon: Sparkles,    title: 'Innovation',  desc: 'Un parcours 100 % digital et suivi.',     color: GOLD },
                      { icon: Lock,        title: 'Sécurité',    desc: 'Titre foncier individuel garanti.',       color: BURGUNDY },
                    ].map(({ icon: Icon, title, desc, color }) => (
                      <div key={title} className="p-4 rounded-2xl transition-shadow hover:shadow-md"
                        style={{ border: '1px solid #EEF1F7', background: '#FAFBFF' }}>
                        <div className="w-9 h-9 rounded-xl flex items-center justify-center mb-2.5" style={{ background: `${color}14` }}>
                          <Icon size={17} style={{ color }} />
                        </div>
                        <div className="font-bold text-sm" style={{ color: DARK }}>{title}</div>
                        <div className="text-xs text-gray-500 mt-0.5 leading-snug">{desc}</div>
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
            INTERMEDIATE CTA — Simulateur
        ══════════════════════════════════════════════════════════════ */}
        <section className="py-10 px-5 sm:px-8" style={{ background: `${DARK}` }}>
          <div className="max-w-5xl mx-auto">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-5 p-6 sm:p-8 rounded-3xl"
              style={{ background: 'rgba(255,255,255,0.05)', border: `1px solid rgba(211,137,24,0.2)` }}>
              <div>
                <p className="text-white font-bold text-lg mb-1">{hc('cta_intermediaire_titre', 'Combien puis-je emprunter ?')}</p>
                <p className="text-white/50 text-sm">{hcd('cta_intermediaire_titre', 'Renseignez-vous sur les conditions bancaires en quelques secondes.')}</p>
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
                { label: 'Financement',     value: hc('financement_taux',    'Taux préférentiel'), desc: hcd('financement_taux',    'Négocié par CPI'),    icon: Banknote,    color: GOLD        },
                { label: 'Durée max',       value: hc('financement_duree',   '25 ans'),            desc: hcd('financement_duree',   'Villas et parcelles'),       icon: Clock,       color: BURGUNDY    },
                { label: 'Couverture',      value: hc('financement_montant', "Jusqu'à 100%"),      desc: hcd('financement_montant', 'Sans apport obligatoire'),   icon: ShieldCheck, color: BORDEAUX   },
              ].map((item, i) => (
                <Reveal key={i} delay={i * 0.1}>
                  <div className="flex items-center gap-4 p-5 sm:p-6 rounded-2xl" style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}>
                    <div className="p-3 rounded-xl shrink-0" style={{ background: `${item.color}18` }}>
                      <item.icon size={22} style={{ color: item.color }} />
                    </div>
                    <div>
                      <div className="text-2xl font-bold text-white">{item.value}</div>
                      <div className="text-xs font-semibold text-white/70 uppercase tracking-wider mt-0.5">{item.label}</div>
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
                <p className="text-gray-500 max-w-lg mx-auto">Un processus transparent en {activeSteps.length} étapes.</p>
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
                      border:     `2px solid ${activeProcessTab === tab.key ? BURGUNDY : '#E2E6F0'}`,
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
                <div className={`grid grid-cols-1 sm:grid-cols-2 ${activeSteps.length % 3 === 0 ? 'lg:grid-cols-3' : 'lg:grid-cols-4'} gap-5`}>
                  {activeSteps.map((step, i) => (
                    <motion.div key={i}
                      initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }} transition={{ delay: i * 0.06 }}
                      whileHover={{ y: -5 }}
                      className="group relative overflow-hidden p-6 rounded-3xl bg-white flex flex-col transition-shadow hover:shadow-[0_16px_40px_rgba(21,14,61,0.10)]"
                      style={{ border: '1px solid #E9ECF5', boxShadow: '0 2px 14px rgba(21,14,61,0.04)' }}>
                      {/* Watermark number */}
                      <span className="pointer-events-none absolute -top-3 -right-1 text-[84px] font-black leading-none select-none"
                        style={{ color: `${step.color}0D` }}>{step.num}</span>
                      {/* Top row: numbered badge + delai */}
                      <div className="relative flex items-center justify-between mb-5">
                        <div className="w-12 h-12 rounded-2xl flex items-center justify-center font-black text-white text-base"
                          style={{ background: step.color, boxShadow: `0 8px 20px ${step.color}45` }}>
                          {step.num}
                        </div>
                        {step.delai && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full"
                            style={{ background: `${step.color}12`, color: step.color }}>
                            <Clock size={11} /> {step.delai}
                          </span>
                        )}
                      </div>
                      {/* Icon + title */}
                      <div className="relative flex items-center gap-2.5 mb-2.5">
                        <step.icon size={18} style={{ color: step.color, flexShrink: 0 }} />
                        <h3 className="font-bold text-[15px] leading-snug" style={{ color: DARK }}>{step.title}</h3>
                      </div>
                      <p className="relative text-[13px] text-gray-500 leading-relaxed flex-1">{step.desc}</p>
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
                            style={{ border: '1px solid #E2E6F0', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>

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
                              <div className="absolute inset-0" style={{ background: 'linear-gradient(to top, rgba(21,14,61,0.65) 0%, transparent 50%)' }} />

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
                              <h3 className="font-bold text-base mb-1.5 group-hover:text-[#1400FF] transition-colors line-clamp-1" style={{ color: DARK }}>{prog.titre}</h3>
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
                          <div className="absolute inset-0" style={{ background: 'linear-gradient(to right, transparent 50%, rgba(21,14,61,0.6) 100%)' }} />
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
                            <p className="text-white/60 text-sm leading-relaxed line-clamp-4 mb-5">
                              {vedette.description_courte || vedette.description ||
                                `Programme immobilier ${vedette.type === 'Parcelles' ? 'de parcelles viabilisées' : 'de villas clés en main'}${vedette.localisation ? ` à ${vedette.localisation}` : ''}, avec titre foncier garanti et financement bancaire à taux préférentiel — conçu pour les enseignants du Sénégal.`}
                            </p>
                            <ul className="space-y-1.5 mb-5">
                              {['Titre foncier individuel garanti', 'Financement bancaire sur 25 ans', 'Accompagnement CPI × CHUES'].map((f) => (
                                <li key={f} className="flex items-center gap-2 text-white/70 text-[13px]">
                                  <CheckCircle2 size={14} style={{ color: GOLD }} className="shrink-0" /> {f}
                                </li>
                              ))}
                            </ul>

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
                              className="flex items-center justify-center gap-2 py-3 px-5 rounded-2xl font-bold text-sm cursor-pointer text-white"
                              style={{ background: BURGUNDY, boxShadow: `0 6px 20px ${BURGUNDY}55` }}>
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
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold text-white cursor-pointer transition-shadow duration-200 hover:shadow-[0_8px_28px_rgba(20,0,255,0.55)]"
                      style={{ background: 'linear-gradient(135deg, #1400FF 0%, #0E00CC 100%)', boxShadow: '0 4px 16px rgba(20,0,255,0.35)' }}>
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

            <div className="relative max-w-3xl mx-auto">
              <AnimatePresence mode="wait">
                <motion.div key={activeTestimonial}
                  initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}
                  transition={{ duration: 0.45, ease: [0.22,1,0.36,1] }}
                  className="relative bg-white rounded-3xl overflow-hidden shadow-lg"
                  style={{ border: `1px solid rgba(211,137,24,0.18)` }}>
                  {/* Barre d'accent */}
                  <div className="absolute top-0 left-0 right-0 h-1" style={{ background: `linear-gradient(90deg, ${BURGUNDY}, ${GOLD})` }} />
                  <div className="p-8 sm:p-12">
                    {/* Guillemet + étoiles */}
                    <div className="flex items-start justify-between gap-4 mb-6">
                      <Quote size={44} className="shrink-0" style={{ color: `${GOLD}30` }} />
                      <div className="flex gap-0.5 pt-2">
                        {[1,2,3,4,5].map(s => (
                          <Star key={s} size={16} fill={s <= (t.note || 5) ? GOLD : 'transparent'} style={{ color: GOLD }} />
                        ))}
                      </div>
                    </div>
                    {/* Citation — héros */}
                    <blockquote className="text-lg sm:text-2xl leading-relaxed font-medium mb-8" style={{ color: DARK }}>
                      «&nbsp;{t.text}&nbsp;»
                    </blockquote>
                    {/* Séparateur dégradé */}
                    <div className="h-px w-full mb-6" style={{ background: 'linear-gradient(90deg, rgba(211,137,24,0.3), transparent)' }} />
                    {/* Identité — pied */}
                    <div className="flex items-center justify-between gap-4 flex-wrap">
                      <div className="flex items-center gap-4">
                        {t.photo ? (
                          <img src={cloudinaryOptimize(t.photo)} alt={t.name} className="w-14 h-14 rounded-full object-cover shadow ring-2 ring-white shrink-0" />
                        ) : (
                          <div className="w-14 h-14 rounded-full flex items-center justify-center text-white font-bold text-xl shadow shrink-0"
                            style={{ background: BURGUNDY }}>
                            {t.name ? t.name.charAt(0) : '?'}
                          </div>
                        )}
                        <div>
                          <div className="font-bold text-base leading-tight" style={{ color: DARK }}>{t.name}</div>
                          <div className="text-sm text-gray-500 mt-0.5">{t.role}</div>
                          {t.ville && (
                            <div className="flex items-center gap-1 text-xs text-gray-400 mt-0.5">
                              <MapPin size={11} />{t.ville}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        {t.type && (
                          <span className="text-[11px] font-bold px-3 py-1 rounded-full"
                            style={{ background: `${typeBadgeColor(t.type)}14`, color: typeBadgeColor(t.type) }}>
                            {t.type}
                          </span>
                        )}
                        {t.date && <span className="text-[11px] text-gray-400">{t.date}</span>}
                      </div>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>

              {/* Navigation */}
              <div className="flex items-center justify-between mt-6 px-1">
                <button onClick={prevTestimonial}
                  className="w-10 h-10 rounded-full flex items-center justify-center border transition-colors hover:bg-white hover:shadow-sm"
                  style={{ borderColor: 'rgba(211,137,24,0.3)' }}>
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
                  style={{ borderColor: 'rgba(211,137,24,0.3)' }}>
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
                    className="group/logo w-full rounded-2xl flex items-center justify-center px-5 py-6 bg-white border border-[#D38918]/20 shadow-[0_2px_12px_rgba(0,0,0,0.05)] transition-all duration-300 hover:-translate-y-1 hover:border-[#1400FF]/30 hover:shadow-[0_12px_28px_rgba(20,0,255,0.10)]"
                    style={{ height: '128px' }}>
                    {p.logo ? (
                      <img
                        src={cloudinaryOptimize(p.logo)}
                        alt={p.name.replace(/\n/g, ' ')}
                        className="max-w-[80%] max-h-14 sm:max-h-16 w-auto object-contain select-none transition-transform duration-300 group-hover/logo:scale-[1.04]"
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
                style={{ background: `linear-gradient(135deg,${DARK} 0%,${BURGUNDY} 60%,#0C00A8 100%)` }}>
                {/* Motif de points décoratifs */}
                <div className="absolute inset-0 opacity-10" style={{
                  backgroundImage: `radial-gradient(#ffffff 1px,transparent 1px)`,
                  backgroundSize: '28px 28px'
                }} />
                {/* Halo gauche */}
                <div className="absolute -left-16 top-1/2 -translate-y-1/2 w-72 h-72 rounded-full opacity-20 blur-3xl"
                  style={{ background: BURGUNDY }} />

                <div className="relative z-10 flex flex-col md:flex-row items-center gap-8 px-8 py-10 sm:py-12">
                  {/* Logo CBAO */}
                  <div className="flex-shrink-0">
                    {homeContent['cbao_banner_cta']?.image_url
                      ? <img src={cloudinaryOptimize(homeContent['cbao_banner_cta'].image_url)} alt="Banque partenaire"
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
                      style={{ background: 'rgba(255,255,255,0.15)', color: '#ffffff' }}>
                      {hc('cbao_banner_badge', 'Nos banques partenaires')}
                    </span>
                    <h2 className="text-xl sm:text-2xl font-black text-white mb-2 leading-tight">
                      {hc('cbao_banner_titre', 'Ouvrez votre compte auprès d\'une banque partenaire')}
                    </h2>
                    <p className="text-white/65 text-sm sm:text-base leading-relaxed max-w-xl">
                      {hcd('cbao_banner_titre', "Pour bénéficier du financement CPI, vous devez disposer d'un compte auprès de l'une de nos banques partenaires. Ouvrez le vôtre dès aujourd'hui et accédez à l'offre préférentielle réservée aux enseignants.")}
                    </p>
                  </div>

                  {/* CTA */}
                  <div className="flex-shrink-0 flex flex-col gap-3 w-full md:w-auto">
                    <a
                      href={hcd('cbao_banner_cta', 'https://cbaobank.com/fr/espace-media/actualites/credit-am-sa-ker')}
                      target="_blank" rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 px-6 py-4 rounded-2xl text-sm font-bold whitespace-nowrap transition-all hover:-translate-y-0.5 hover:shadow-2xl"
                      style={{ background: '#ffffff', color: BURGUNDY, boxShadow: `0 4px 24px rgba(255,255,255,0.35)` }}>
                      <ExternalLink size={15} />
                      {hc('cbao_banner_cta', 'Ouvrir un compte')}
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
            GUIDE DE L'ENSEIGNANT PROPRIÉTAIRE — bloc éducatif
        ══════════════════════════════════════════════════════════════ */}
        <section className="py-20 sm:py-28 bg-white">
          <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
            <Reveal>
              <div className="text-center mb-12">
                <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest mb-3" style={{ color: GOLD }}>
                  <BookOpen size={14} /> Ressources
                </span>
                <h2 className="text-3xl sm:text-4xl font-bold mt-1 mb-3" style={{ color: DARK }}>{hc('section_guide_titre', "Guide de l'enseignant propriétaire")}</h2>
                <p className="text-gray-500 text-base max-w-2xl mx-auto">{hcd('section_guide_titre', "Tout ce qu'un enseignant doit comprendre avant de se lancer — financement, adhésion, sécurité foncière et choix du bien, expliqués simplement.")}</p>
              </div>
            </Reveal>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-6">
              {[
                { icon: GraduationCap, color: BURGUNDY,  to: '/inscription', tag: 'Étape 1',
                  title: "Adhésion CHUES : mode d'emploi",
                  desc: "Qui peut adhérer, quels justificatifs préparer et comment activer votre éligibilité au programme." },
                { icon: Banknote,      color: BORDEAUX, to: '/financement', tag: 'Financement',
                  title: "Comprendre le crédit bancaire",
                  desc: "Durée, taux préférentiel, capacité d'emprunt et rôle des banques partenaires — sans jargon." },
                { icon: ShieldCheck,   color: GOLD,      to: '/parcelles',   tag: 'Sécurité',
                  title: "Titre foncier & garanties",
                  desc: "Pourquoi le titre foncier individuel protège votre investissement et comment CPI le sécurise." },
                { icon: Home,          color: BURGUNDY,  to: '/villas',      tag: 'Choisir',
                  title: "Villa ou parcelle ?",
                  desc: "Comparez clé en main et terrain à bâtir selon votre budget, votre rythme et vos objectifs." },
              ].map((g, i) => (
                <Reveal key={i} delay={i * 0.08}>
                  <Link to={g.to} className="block group h-full">
                    <motion.div whileHover={{ y: -6 }} transition={{ duration: 0.25, ease: [0.22,1,0.36,1] }}
                      className="h-full flex flex-col rounded-3xl p-6 bg-white"
                      style={{ border: '1px solid #E2E6F0', boxShadow: '0 2px 12px rgba(0,0,0,0.05)' }}>
                      <div className="w-12 h-12 rounded-2xl flex items-center justify-center mb-4 shrink-0"
                        style={{ background: `${g.color}14`, border: `1px solid ${g.color}25` }}>
                        <g.icon size={22} style={{ color: g.color }} />
                      </div>
                      <span className="text-[11px] font-bold uppercase tracking-widest mb-2" style={{ color: g.color }}>{g.tag}</span>
                      <h3 className="text-base font-bold mb-2 leading-snug" style={{ color: DARK }}>{g.title}</h3>
                      <p className="text-sm text-gray-500 leading-relaxed mb-4 flex-1">{g.desc}</p>
                      <span className="inline-flex items-center gap-1.5 text-sm font-bold mt-auto transition-transform group-hover:translate-x-0.5" style={{ color: g.color }}>
                        Lire le guide <ArrowRight size={14} />
                      </span>
                    </motion.div>
                  </Link>
                </Reveal>
              ))}
            </div>
            <Reveal delay={0.4}>
              <div className="text-center mt-10">
                <Link to="/contact">
                  <motion.span whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.96 }}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold text-white transition-all"
                    style={{ background: BURGUNDY }}>
                    Une question ? Parler à un conseiller <ArrowRight size={14} />
                  </motion.span>
                </Link>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ══════════════════════════════════════════════════════════════
            FAQ — featured snippets SEO
        ══════════════════════════════════════════════════════════════ */}
        <section className="py-16 px-5 sm:px-6" style={{ background: CREAM }}>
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
                q: "Comment fonctionne le financement bancaire pour les enseignants ?",
                a: "La banque partenaire propose l'offre AM SA KER : prêt immobilier avec retenue sur salaire, remboursement sur 10 à 20 ans, taux préférentiel. CPI transmet votre dossier à la banque partenaire gratuitement — aucun frais n'est perçu par CPI. Seule la banque prélève 1% de frais de dossier.",
              },
              {
                q: "Où se situe le programme CPI CHUES ?",
                a: "Les villas et parcelles sont à Ngolfagnick, dans la région de Thiès, à 1h de Dakar via la voie rapide. Le programme est accessible aux enseignants des 14 régions grâce au financement en ligne et au réseau de nos banques partenaires.",
              },
              {
                q: "Quels types de biens sont disponibles ?",
                a: "Des villas clé en main (F3 85 m², F4 RDC 110 m², F4 R+1 130 m²) et des parcelles viabilisées de 200 m², toutes avec titre foncier individuel garanti.",
              },
              {
                q: "Combien de temps dure l'acquisition ?",
                a: "De l'inscription à la remise des clés : environ 12 à 18 mois. Constitution du dossier (2 semaines), validation bancaire (4 semaines), puis construction. Les parcelles sont disponibles plus rapidement.",
              },
              {
                q: "Le titre foncier est-il garanti ?",
                a: "Oui. Chaque bien est livré avec un titre foncier individuel établi au nom de l'acquéreur, garantissant la pleine propriété légale. C'est l'engagement fondamental de CPI depuis 2003.",
              },
            ].map(({ q, a }, i) => (
              <Reveal key={i} delay={i * 0.05}>
                <details className="border-b border-gray-100 py-4 group transition-colors duration-200 open:border-[#1400FF]/30" itemScope itemProp="mainEntity" itemType="https://schema.org/Question">
                  <summary className="flex items-center justify-between cursor-pointer list-none font-semibold text-sm sm:text-base transition-colors" style={{ color: DARK }} itemProp="name">
                    {q}
                    <span className="ml-3 flex items-center justify-center w-7 h-7 rounded-full text-gray-400 bg-gray-100 group-hover:bg-[#1400FF]/10 group-hover:text-[#1400FF] group-open:rotate-45 group-open:bg-[#1400FF] group-open:text-white transition-all duration-200 text-lg leading-none select-none shrink-0">+</span>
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
