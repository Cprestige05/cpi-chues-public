import React, { useEffect, useState, useRef } from 'react';
import { Helmet } from 'react-helmet';
import { Link } from 'react-router-dom';
import { motion, useInView, useScroll, useTransform } from 'framer-motion';
import {
  Shield, Eye, Users, Award, CheckCircle2, ArrowRight,
  Building2, Star, ChevronDown, Handshake, Target, TrendingUp
} from 'lucide-react';
import pb from '@/lib/pocketbaseClient.js';
import Header from '@/components/Header.jsx';
import Footer from '@/components/Footer.jsx';
import { fadeUp, stagger, BURGUNDY, GOLD, DARK, CREAM, HERO_OVERLAY } from '@/lib/motion.js';

/* ── Reveal ────────────────────────────────────────────────────────────── */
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

/* ── Counter ───────────────────────────────────────────────────────────── */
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

const STATS = [
  { value: 10, suffix: '+', label: "Années d'expérience" },
  { value: 1500, suffix: '+', label: 'Unités planifiées' },
  { value: 60, suffix: '+', label: 'Hectares aménagés' },
  { value: 50000, suffix: '+', label: 'Enseignants ciblés' },
];

const TIMELINE = [
  { year: '2014', title: 'Fondation de CPI', desc: "Création de la Compagnie de Promotion Immobilière avec la vision de démocratiser l'accès à la propriété." },
  { year: '2018', title: 'Partenariat CHUES', desc: 'Signature de la convention avec la Coopérative CHUES pour les enseignants du Sénégal.' },
  { year: '2022', title: 'Accord CBAO', desc: 'Partenariat bancaire avec CBAO Attijariwafa Bank pour des crédits immobiliers préférentiels.' },
  { year: '2026', title: 'Convention tripartite', desc: 'Signature officielle le 07/01/2026 de la convention CPI–CHUES–Banque partenaire pour le programme actuel.' },
];

const VALUES = [
  { icon: Shield,    title: 'Intégrité',      desc: 'Transparence et honnêteté dans chaque transaction et engagement pris.' },
  { icon: Target,    title: 'Excellence',     desc: "Normes de qualité strictes dans la construction et l'aménagement." },
  { icon: Users,     title: 'Accessibilité',  desc: 'Rendre la propriété immobilière possible pour le plus grand nombre.' },
  { icon: Handshake, title: 'Partenariat',    desc: 'Relations durables avec clients, banques et autorités publiques.' },
  { icon: Eye,       title: 'Vision',         desc: 'Anticiper les besoins en logement des familles sénégalaises.' },
  { icon: TrendingUp, title: 'Croissance',   desc: 'Développement continu pour couvrir toutes les régions du Sénégal.' },
];

const CERTIFICATIONS = [
  { icon: Award,        color: GOLD,    title: 'Convention CBAO', desc: 'Partenariat officiel garantissant des taux préférentiels et une étude accélérée.' },
  { icon: CheckCircle2, color: '#1A6B3C', title: 'Supervision étatique', desc: "Projets validés et suivis par les autorités en matière d'urbanisme." },
  { icon: Shield,       color: BURGUNDY, title: 'Titres fonciers', desc: 'Garantie absolue de la propriété avec délivrance de TF individuels.' },
  { icon: Building2,    color: '#2196F3', title: 'Normes de construction', desc: 'Respect strict des normes parasismiques et qualité des matériaux.' },
];

/* ════════════════════════════════════════════════════════════════════════ */
export default function AboutPage() {
  const [pageContent, setPageContent] = useState({});
  const heroRef = useRef(null);
  const { scrollY } = useScroll();
  const heroY = useTransform(scrollY, [0, 500], [0, 100]);

  useEffect(() => {
    pb.collection('pages_content').getFullList({ filter: 'page_name = "apropos"', sort: 'order', $autoCancel: false })
      .then(rows => setPageContent(rows.reduce((a, r) => { a[r.section_name] = r; return a; }, {})))
      .catch(() => {});
  }, []);

  // ── CMS helpers ───────────────────────────────────────────────────────────
  // ac  → title field   | acd → description field
  // aci → image_url field (upload/paste URL) — never reads title (text ≠ URL)
  // is_active === false → l'admin a désactivé l'élément → retourne '' (vide)
  const ac  = (key, fallback = '') => pageContent[key]?.is_active === false ? '' : (pageContent[key]?.title       || fallback);
  const acd = (key, fallback = '') => pageContent[key]?.is_active === false ? '' : (pageContent[key]?.description || fallback);
  const aci = (key, fallback = '') => pageContent[key]?.is_active === false ? '' : (pageContent[key]?.image_url   || fallback);

  const heroTitle   = ac('hero',    "Bâtir l'avenir\navec confiance");
  const heroDesc    = acd('hero',   "Depuis plus de 10 ans, CPI Immobilier s'engage à offrir des solutions immobilières sécurisées, accessibles et de haute qualité au Sénégal.");
  const historyDesc = acd('histoire', "Fondée avec la vision de démocratiser l'accès à la propriété foncière et immobilière au Sénégal, la Compagnie de Promotion Immobilière (CPI) s'est imposée comme un acteur majeur du secteur.\n\nNotre expertise couvre l'ensemble de la chaîne de valeur immobilière : de l'acquisition et l'aménagement de terrains à la construction de villas clés en main, en passant par la commercialisation et le financement.\n\nAujourd'hui, à travers notre programme dédié aux enseignants, nous renforçons notre engagement social grâce à des partenariats stratégiques solides.");

  // ── Stats pilotées par CMS (stat_annees, stat_unites, stat_hectares, stat_enseignants)
  const resolvedStats = [
    { key: 'stat_annees',      fb: { value: 10,    suffix: '+', label: "Années d'expérience" } },
    { key: 'stat_unites',      fb: { value: 1500,  suffix: '+', label: 'Unités planifiées' } },
    { key: 'stat_hectares',    fb: { value: 60,    suffix: '+', label: 'Hectares aménagés' } },
    { key: 'stat_enseignants', fb: { value: 50000, suffix: '+', label: 'Enseignants ciblés' } },
  ].map(({ key, fb }) => {
    const rec = pageContent[key];
    if (rec?.is_active === false) return null; // désactivé → masqué
    if (!rec?.title) return fb;
    const raw = rec.title.trim();
    const numStr = raw.replace(/[^0-9]/g, '');
    const value  = numStr ? parseInt(numStr, 10) : fb.value;
    const suffix = raw.replace(/[0-9\s,]/g, '') || fb.suffix;
    return { value, suffix, label: rec.description || fb.label };
  }).filter(Boolean);

  // ── Timeline pilotée par CMS (timeline_2014…2026, format titre "ANNÉE — Événement")
  const resolvedTimeline = [
    { key: 'timeline_2014', fb: TIMELINE[0] },
    { key: 'timeline_2018', fb: TIMELINE[1] },
    { key: 'timeline_2022', fb: TIMELINE[2] },
    { key: 'timeline_2026', fb: TIMELINE[3] },
  ].map(({ key, fb }) => {
    const rec = pageContent[key];
    if (rec?.is_active === false) return null; // désactivé → masqué
    if (!rec?.title) return fb;
    // Accepte — (em-dash), – (en-dash) et - (trait d'union) comme séparateurs
    const parts = rec.title.split(/\s*[—–-]\s*/);
    return { year: parts[0]?.trim() || fb.year, title: parts.slice(1).join(' – ').trim() || fb.title, desc: rec.description || fb.desc };
  }).filter(Boolean);

  // ── Valeurs pilotées par CMS (valeur_1…6)
  const resolvedValues = VALUES.map((v, i) => {
    const rec = pageContent[`valeur_${i + 1}`];
    if (rec?.is_active === false) return null; // désactivé → masqué
    return { icon: v.icon, title: rec?.title || v.title, desc: rec?.description || v.desc };
  }).filter(Boolean);

  // ── Gages de qualité pilotés par CMS (gage_1…4)
  const resolvedGages = CERTIFICATIONS.map((c, i) => {
    const rec = pageContent[`gage_${i + 1}`];
    if (rec?.is_active === false) return null; // désactivé → masqué
    return { icon: c.icon, color: c.color, title: rec?.title || c.title, desc: rec?.description || c.desc };
  }).filter(Boolean);

  // ── CTA piloté par CMS
  const ctaTitle = pageContent['cta']?.title || 'Rejoignez la famille CPI';
  const ctaDesc  = pageContent['cta']?.description || "Faites le choix de la sécurité et de l'expertise pour votre investissement immobilier. Notre équipe vous accompagne à chaque étape.";

  return (
    <>
      <Helmet>
        <title>CPI Immobilier — Promoteur enseignants Sénégal</title>
        <meta name="description" content="CPI — promoteur immobilier dédié aux enseignants du Sénégal depuis 2014. Plus de 1 500 unités, convention CBAO × CHUES 2026, Ngolfagnick Thiès." />
        <link rel="canonical" href="https://cpi-chues.com/about" />
        <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
        <meta name="keywords" content="CPI Immobilier Sénégal, Compagnie Prestige Immobilier, promoteur immobilier Sénégal, promoteur immobilier Dakar, CPI fondée 2003, promoteur enseignants Sénégal, CHUES partenaire immobilier, CBAO convention immobilier, histoire CPI immobilier, logement fonctionnaire Sénégal, immobilier Thiès Ngolfagnick, convention CHUES 2026" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="CPI Immobilier Sénégal" />
        <meta property="og:locale" content="fr_SN" />
        <meta property="og:title" content="À propos de CPI Immobilier" />
        <meta property="og:description" content="Découvrez l'histoire, les valeurs et l'expertise de CPI Immobilier, votre partenaire de confiance au Sénégal depuis 2003." />
        <meta property="og:url" content="https://cpi-chues.com/about" />
        <meta property="og:image" content="https://res.cloudinary.com/dhh5g4a2h/image/upload/f_auto,q_auto/v1776770961/IMG-20260407-WA0032_lawm4g.jpg" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content="CPI — Compagnie Prestige Immobilier, promoteur immobilier au Sénégal depuis 2003" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="À propos de CPI Immobilier" />
        <meta name="twitter:description" content="Découvrez l'histoire, les valeurs et l'expertise de CPI Immobilier, votre partenaire de confiance au Sénégal depuis 2003." />
        <meta name="twitter:image" content="https://res.cloudinary.com/dhh5g4a2h/image/upload/f_auto,q_auto/v1776770961/IMG-20260407-WA0032_lawm4g.jpg" />
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Accueil', item: 'https://cpi-chues.com/' },
            { '@type': 'ListItem', position: 2, name: 'À propos' },
          ],
        })}</script>
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'Organization',
          '@id': 'https://cpi-chues.com/#organization',
          name: 'CPI — Compagnie Prestige Immobilier',
          alternateName: ['CPI CHUES', 'CPI Immobilier', 'Compagnie Prestige Immobilier'],
          url: 'https://cpi-chues.com',
          logo: {
            '@type': 'ImageObject',
            url: 'https://cpi-chues.com/logos/cpi-logo.png',
            width: 512,
            height: 512,
          },
          image: 'https://cpi-chues.com/logos/cpi-logo.png',
          description: 'CPI — Compagnie Prestige Immobilier est un promoteur immobilier sénégalais fondé en 2003, spécialisé dans le logement des enseignants du Sénégal. En partenariat avec la CHUES et la CBAO Attijariwafa Bank, CPI propose des villas clé en main et des parcelles viabilisées à Ngolfagnick, Thiès.',
          foundingDate: '2003',
          foundingLocation: {
            '@type': 'Place',
            name: 'Dakar, Sénégal',
            address: { '@type': 'PostalAddress', addressCountry: 'SN', addressLocality: 'Dakar' },
          },
          address: {
            '@type': 'PostalAddress',
            streetAddress: 'Route de Ngor, Lot N°8',
            addressLocality: 'Dakar',
            addressRegion: 'Dakar',
            addressCountry: 'SN',
          },
          geo: { '@type': 'GeoCoordinates', latitude: 14.79, longitude: -16.93 },
          telephone: '+221776649400',
          email: 'cpi@cpi-immobilier.com',
          areaServed: [
            { '@type': 'Country', name: 'Sénégal' },
            ...['Dakar','Thiès','Diourbel','Saint-Louis','Kaolack','Ziguinchor','Louga','Fatick','Kolda','Tambacounda','Matam','Kaffrine','Sédhiou','Kédougou']
              .map(nom => ({ '@type': 'State', name: nom, containedInPlace: { '@type': 'Country', name: 'Sénégal' } })),
          ],
          knowsAbout: [
            'Programme immobilier enseignants Sénégal',
            'Villas clé en main Thiès',
            'Parcelles viabilisées Ngolfagnick',
            'Financement bancaire fonctionnaires',
            'Titre foncier individuel Sénégal',
          ],
          memberOf: [
            { '@type': 'Organization', name: 'APIX — Agence de Promotion des Investissements et des Grands Travaux' },
          ],
          partner: [
            { '@type': 'Organization', name: 'CBAO Attijariwafa Bank', url: 'https://www.cbao.sn' },
            { '@type': 'Organization', name: 'CHUES — Collectif des Enseignants du Sénégal' },
          ],
          sameAs: [
            'https://cpi.sn',
            'https://fr-fr.facebook.com/immobilierCPI/',
            'https://sn.linkedin.com/company/compagnieprestigeimmobilier',
            'https://www.youtube.com/@-cpi.immobilier',
          ],
          contactPoint: [
            {
              '@type': 'ContactPoint',
              telephone: '+221776649400',
              contactType: 'sales',
              contactOption: 'TollFree',
              areaServed: 'SN',
              availableLanguage: ['French', 'Wolof'],
            },
            {
              '@type': 'ContactPoint',
              telephone: '+221776649400',
              contactType: 'customer support',
              contactOption: 'TollFree',
              areaServed: 'SN',
              availableLanguage: ['French', 'Wolof'],
            },
          ],
          hasOfferCatalog: {
            '@type': 'OfferCatalog',
            name: 'Programme immobilier CPI CHUES — Villas et parcelles pour enseignants',
            url: 'https://cpi-chues.com/programmes',
          },
        })}</script>
      </Helmet>

      <Header />

      <main id="main-content" tabIndex={-1} style={{ background: CREAM }}>

        {/* ── Hero ──────────────────────────────────────────────────────── */}
        <section ref={heroRef} className="relative min-h-[80vh] flex items-center overflow-hidden" style={{ background: DARK }}>
          <motion.div
            className="absolute inset-0 scale-110 bg-cover bg-center"
            style={{
              backgroundImage: aci('hero_background', '') ? `url(${aci('hero_background', '')})` : aci('hero', '') ? `url(${aci('hero', '')})` : 'none',
              y: heroY,
            }}>
            <div className="absolute inset-0" style={{ background: HERO_OVERLAY }} />
          </motion.div>

          <div className="absolute inset-0 opacity-[0.04]"
            style={{ backgroundImage: `linear-gradient(${GOLD} 1px,transparent 1px),linear-gradient(90deg,${GOLD} 1px,transparent 1px)`, backgroundSize: '60px 60px' }} />

          <div className="relative max-w-6xl mx-auto px-5 sm:px-8 py-32 w-full">
            <motion.div variants={stagger} initial="hidden" animate="visible" className="max-w-3xl">
              <motion.span variants={fadeUp}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold mb-6"
                style={{ background: `${BURGUNDY}33`, border: `1px solid ${GOLD}44`, color: GOLD }}>
                <Building2 size={14} /> Qui sommes-nous
              </motion.span>

              <motion.h1 variants={fadeUp}
                className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-[1.1] mb-6 whitespace-pre-line">
                {heroTitle.split('\n').map((line, i) => (
                  <span key={i}>{i === 0 ? line : <><br /><span style={{ color: GOLD }}>{line}</span></>}</span>
                ))}
              </motion.h1>

              <motion.p variants={fadeUp} className="text-lg text-white/70 max-w-xl leading-relaxed mb-10">
                {heroDesc}
              </motion.p>

              <motion.div variants={fadeUp} className="flex flex-wrap gap-3">
                <Link to="/inscription">
                  <motion.span whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                    className="inline-flex items-center gap-2 px-7 py-4 rounded-xl font-bold text-white cursor-pointer"
                    style={{ background: BURGUNDY }}>
                    Démarrer mon projet <ArrowRight size={18} />
                  </motion.span>
                </Link>
                <Link to="/contact">
                  <motion.span whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                    className="inline-flex items-center gap-2 px-7 py-4 rounded-xl font-bold text-white/80 cursor-pointer"
                    style={{ border: '1px solid rgba(255,255,255,0.2)' }}>
                    Nous contacter
                  </motion.span>
                </Link>
              </motion.div>
            </motion.div>
          </div>

          <motion.div animate={{ y: [0, 8, 0] }} transition={{ repeat: Infinity, duration: 2 }}
            className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1">
            <span className="text-white/60 text-xs">En savoir plus</span>
            <ChevronDown size={16} className="text-white/60" />
          </motion.div>
        </section>

        {/* ── Stats ────────────────────────────────────────────────────── */}
        <section className="py-16 px-5 sm:px-8" style={{ background: DARK }}>
          <div className="max-w-5xl mx-auto">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
              {resolvedStats.map(({ value, suffix, label }, i) => (
                <Reveal key={label} delay={i * 0.1}
                  className="text-center p-6 rounded-2xl"
                  style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}>
                  <p className="text-4xl font-bold mb-1" style={{ color: GOLD }}>
                    <Counter target={value} suffix={suffix} />
                  </p>
                  <p className="text-white/50 text-sm">{label}</p>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ── Histoire ─────────────────────────────────────────────────── */}
        <section className="py-20 px-5 sm:px-8" style={{ background: CREAM }}>
          <div className="max-w-6xl mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              <Reveal>
                <h2 className="text-3xl sm:text-4xl font-bold mb-6" style={{ color: DARK }}>Notre histoire</h2>
                <div className="space-y-5 text-gray-600 leading-relaxed">
                  {historyDesc.split('\n\n').map((p, i) => <p key={i}>{p}</p>)}
                </div>
                {/* Quote */}
                <div className="mt-8 p-6 rounded-2xl" style={{ background: DARK, borderLeft: `4px solid ${GOLD}` }}>
                  <p className="text-white/90 leading-relaxed font-medium text-sm">
                    Supervision directe de Mme Aminata Sall SY, Commissaire Principale Aux Enquêtes Économiques, fondatrice de CPI Sarl.
                  </p>
                </div>
              </Reveal>

              <Reveal delay={0.1}>
                <div className="relative h-[400px] rounded-3xl overflow-hidden shadow-2xl group">
                  <img
                    src={aci('histoire', '')}
                    alt="Architecture CPI"
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    loading="lazy"
                  />
                  <div className="absolute inset-0" style={{ background: 'linear-gradient(to top, rgba(21,14,61,0.85) 0%, transparent 55%)' }} />
                  <div className="absolute bottom-0 left-0 right-0 p-7">
                    <p className="text-white font-bold text-xl mb-1">
                      {ac('histoire_caption', "L'excellence au service de l'habitat")}
                    </p>
                    <p className="text-white/60 text-sm">
                      {acd('histoire_caption', 'Des fondations solides pour l\'avenir')}
                    </p>
                  </div>
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        {/* ── Timeline ─────────────────────────────────────────────────── */}
        <section className="py-20 px-5 sm:px-8" style={{ background: DARK }}>
          <div className="max-w-4xl mx-auto">
            <Reveal className="text-center mb-14">
              <span className="inline-block px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest mb-4"
                style={{ background: `${GOLD}20`, color: GOLD }}>
                Chronologie
              </span>
              <h2 className="text-3xl font-bold text-white">Nos étapes clés</h2>
            </Reveal>

            <div className="relative">
              {/* Vertical line */}
              <div className="absolute left-6 top-0 bottom-0 w-px" style={{ background: `linear-gradient(to bottom, transparent, ${GOLD}40, transparent)` }} />

              <div className="space-y-8">
                {resolvedTimeline.map(({ year, title, desc }, i) => (
                  <Reveal key={i} delay={i * 0.1}>
                    <div className="flex gap-6 items-start">
                      <div className="flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center font-bold text-sm z-10"
                        style={{ background: BURGUNDY, border: `2px solid ${GOLD}`, color: 'white' }}>
                        {i + 1}
                      </div>
                      <div className="flex-1 p-5 rounded-2xl"
                        style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
                        <div className="flex items-center gap-3 mb-2">
                          <span className="text-xs font-bold" style={{ color: GOLD }}>{year}</span>
                          <span className="font-bold text-white">{title}</span>
                        </div>
                        <p className="text-white/50 text-sm leading-relaxed">{desc}</p>
                      </div>
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── Valeurs ──────────────────────────────────────────────────── */}
        <section className="py-20 px-5 sm:px-8" style={{ background: CREAM }}>
          <div className="max-w-6xl mx-auto">
            <Reveal className="text-center mb-14">
              <span className="inline-block px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest mb-4"
                style={{ background: `${BURGUNDY}15`, color: BURGUNDY }}>
                Ce qui nous guide
              </span>
              <h2 className="text-3xl sm:text-4xl font-bold mb-4" style={{ color: DARK }}>Nos valeurs</h2>
              <p className="text-gray-500 max-w-xl mx-auto">Transparence, rigueur et accompagnement à chaque étape de votre projet immobilier.</p>
            </Reveal>

            <motion.div variants={stagger} initial="hidden" whileInView="visible" viewport={{ once: true, margin: '-60px' }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {resolvedValues.map(({ icon: Icon, title, desc }, i) => (
                <motion.div key={title} variants={fadeUp} custom={i}
                  className="p-6 rounded-2xl bg-white shadow-sm border border-gray-100 hover:shadow-md transition-shadow"
                  whileHover={{ y: -4 }}>
                  <div className="w-11 h-11 rounded-xl flex items-center justify-center mb-4"
                    style={{ background: `${BURGUNDY}12` }}>
                    <Icon size={20} style={{ color: BURGUNDY }} />
                  </div>
                  <h3 className="font-bold mb-2" style={{ color: DARK }}>{title}</h3>
                  <p className="text-gray-500 text-sm leading-relaxed">{desc}</p>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </section>

        {/* ── Certifications ───────────────────────────────────────────── */}
        <section className="py-20 px-5 sm:px-8" style={{ background: 'white' }}>
          <div className="max-w-5xl mx-auto">
            <Reveal className="text-center mb-14">
              <h2 className="text-3xl font-bold mb-3" style={{ color: DARK }}>Gages de qualité</h2>
              <p className="text-gray-500">Des garanties solides pour votre tranquillité d'esprit</p>
            </Reveal>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {resolvedGages.map(({ icon: Icon, color, title, desc }, i) => (
                <Reveal key={title} delay={i * 0.1}>
                  <div className="flex items-start gap-5 p-6 rounded-2xl border border-gray-100 hover:border-gray-200 transition-colors bg-white shadow-sm">
                    <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
                      style={{ background: `${color}15` }}>
                      <Icon size={22} style={{ color }} />
                    </div>
                    <div>
                      <h3 className="font-bold mb-1.5" style={{ color: DARK }}>{title}</h3>
                      <p className="text-gray-500 text-sm leading-relaxed">{desc}</p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ── Team banner ──────────────────────────────────────────────── */}
        <section className="py-20 px-5 sm:px-8" style={{ background: DARK }}>
          <div className="max-w-5xl mx-auto">
            <div className="relative rounded-3xl overflow-hidden">
              <img
                src={aci('equipe_banner', '')}
                alt="Notre équipe"
                className="w-full h-64 object-cover"
                loading="lazy"
              />
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6"
                style={{ background: 'rgba(21,14,61,0.75)' }}>
                <Reveal>
                  {(() => {
                    const raw = ac('equipe_banner', '');
                    const numStr = raw.replace(/[^0-9]/g, '');
                    const target = numStr ? parseInt(numStr, 10) : 10000;
                    const suffix = raw.replace(/[0-9\s]/g, '') || '+';
                    return (
                      <p className="text-5xl sm:text-6xl font-bold mb-2" style={{ color: GOLD }}>
                        <Counter target={target} suffix={suffix} />
                      </p>
                    );
                  })()}
                  <p className="text-white/70 font-medium">
                    {acd('equipe_banner', 'Dossiers traités et familles accompagnées')}
                  </p>
                </Reveal>
              </div>
            </div>
          </div>
        </section>

        {/* ── CTA ─────────────────────────────────────────────────────── */}
        <section className="py-24 px-5 sm:px-8 relative overflow-hidden" style={{ background: DARK }}>
          <div className="absolute inset-0 opacity-25"
            style={{ background: `radial-gradient(ellipse at 50% 100%, ${BURGUNDY} 0%, transparent 65%)` }} />
          <div className="relative max-w-2xl mx-auto text-center">
            <Reveal>
              <h2 className="text-4xl font-bold text-white mb-5">
                {ctaTitle}
              </h2>
              <p className="text-white/60 mb-10 leading-relaxed">
                {ctaDesc}
              </p>
              <div className="flex flex-wrap gap-4 justify-center">
                <Link to="/inscription">
                  <motion.span whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                    className="inline-flex items-center gap-2 px-8 py-4 rounded-xl font-bold text-white cursor-pointer"
                    style={{ background: BURGUNDY }}>
                    Commencer mon dossier <ArrowRight size={18} />
                  </motion.span>
                </Link>
                <Link to="/contact">
                  <motion.span whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                    className="inline-flex items-center gap-2 px-8 py-4 rounded-xl font-bold text-white/80 cursor-pointer"
                    style={{ border: '1px solid rgba(255,255,255,0.2)' }}>
                    Nous contacter
                  </motion.span>
                </Link>
              </div>
            </Reveal>
          </div>
        </section>

      </main>

      <Footer />
    </>
  );
}
