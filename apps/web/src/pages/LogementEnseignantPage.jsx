/**
 * LogementEnseignantPage — /logement-enseignant-senegal
 * Page pilier SEO ciblant les enseignants du Sénégal membres CHUES.
 */
import React, { useRef, useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { Link } from 'react-router-dom';
import { motion, useInView } from 'framer-motion';
import {
  Home, CheckCircle2, ArrowRight, Banknote, ShieldCheck,
  Users, Award, MapPin, ChevronDown, Phone,
  Building2, KeyRound, FileText, UserPlus, Clock,
} from 'lucide-react';
import Header from '@/components/Header.jsx';
import Footer from '@/components/Footer.jsx';
import WhatsAppButton from '@/components/WhatsAppButton.jsx';
import { fadeUp, BURGUNDY, GOLD, DARK, CREAM } from '@/lib/motion.js';
import pb from '@/lib/pocketbaseClient.js';

/* ── Reveal ──────────────────────────────────────────────────────────────── */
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

/* ── 14 Régions du Sénégal ───────────────────────────────────────────────── */
const REGIONS_SN = [
  { nom: 'Dakar',         chef: 'Dakar',          enseignants: '~42 000' },
  { nom: 'Thiès',         chef: 'Thiès',           enseignants: '~18 000' },
  { nom: 'Diourbel',      chef: 'Diourbel',        enseignants: '~14 000' },
  { nom: 'Saint-Louis',   chef: 'Saint-Louis',     enseignants: '~12 000' },
  { nom: 'Kaolack',       chef: 'Kaolack',         enseignants: '~11 000' },
  { nom: 'Ziguinchor',    chef: 'Ziguinchor',      enseignants: '~8 000'  },
  { nom: 'Louga',         chef: 'Louga',           enseignants: '~9 000'  },
  { nom: 'Fatick',        chef: 'Fatick',          enseignants: '~7 000'  },
  { nom: 'Kolda',         chef: 'Kolda',           enseignants: '~6 000'  },
  { nom: 'Tambacounda',   chef: 'Tambacounda',     enseignants: '~5 000'  },
  { nom: 'Matam',         chef: 'Matam',           enseignants: '~5 000'  },
  { nom: 'Kaffrine',      chef: 'Kaffrine',        enseignants: '~5 000'  },
  { nom: 'Sédhiou',       chef: 'Sédhiou',         enseignants: '~4 000'  },
  { nom: 'Kédougou',      chef: 'Kédougou',        enseignants: '~2 000'  },
];

/* ── Données statiques ───────────────────────────────────────────────────── */
const FAQ_ITEMS = [
  {
    q: 'Qui peut bénéficier du programme CPI × CHUES ?',
    a: "Tout enseignant ou personnel de l'Éducation nationale du Sénégal, membre de la CHUES (Coopérative d'Habitat des Usagers de l'Enseignement du Sénégal). Les enseignants contractuels éligibles à un financement bancaire peuvent également accéder au programme.",
  },
  {
    q: 'Comment se déroule le financement bancaire pour les enseignants ?',
    a: "La banque partenaire propose un crédit immobilier sur 15 à 20 ans avec un taux préférentiel pour les fonctionnaires. L'apport personnel recommandé est de 500 000 FCFA pour bloquer votre bien. Le dossier est instruit par nos conseillers et transmis directement à la banque.",
  },
  {
    q: 'Où sont situées les villas du programme ?',
    a: "Le programme est implanté à Ngolfagnick, commune de Thiès, à environ 5 km du centre-ville. La zone est viabilisée (eau, électricité, assainissement) et bénéficie d'un accès direct à la route nationale N2, à 10 minutes des écoles, marchés et centres de santé.",
  },
  {
    q: 'Quel est le prix d\'une villa pour les enseignants ?',
    a: "Les prix démarrent à 29 700 000 FCFA pour une Villa F3 (85 m²), 35 400 000 FCFA pour une Villa F4 RDC (110 m²) et 48 200 000 FCFA pour une Villa F4 R+1 (130 m²). Chaque bien est livré clé en main avec titre foncier individuel par acte notarié.",
  },
  {
    q: 'Le titre foncier est-il garanti pour chaque acquéreur ?',
    a: "Oui, chaque acquéreur reçoit un titre foncier individuel établi par acte notarié. C'est une garantie fondamentale du programme CPI : votre propriété est sécurisée légalement et transmissible à vos héritiers.",
  },
  {
    q: 'Peut-on réserver une parcelle sans construire immédiatement ?',
    a: "Oui, le programme propose également des parcelles viabilisées à Ngolfagnick pour les enseignants souhaitant construire selon leurs plans. Les parcelles incluent les branchements eau et électricité, et sont couvertes par un titre foncier individuel.",
  },
  {
    q: 'Quelle est la date de livraison prévue ?',
    a: "La livraison est estimée fin 2026 pour les premières tranches. Les travaux de fondation sont en cours. Chaque acquéreur reçoit des mises à jour régulières sur l'avancement de son bien.",
  },
  {
    q: 'Je suis enseignant à Dakar — puis-je accéder au programme ?',
    a: "Absolument. Le programme est ouvert à tous les enseignants membres CHUES, quelle que soit leur région d'affectation. L'inscription se fait en ligne depuis Dakar, Saint-Louis, Ziguinchor ou n'importe quelle région du Sénégal. Le bien se trouve à Thiès (Ngolfagnick), une excellente opportunité d'investissement à 70 km de Dakar.",
  },
  {
    q: 'Je suis enseignant en région éloignée (Tambacounda, Kolda, Matam…), comment s\'inscrire ?',
    a: "L'inscription est entièrement en ligne sur cpi-chues.com — accessible depuis n'importe quelle région du Sénégal. Vous pouvez aussi nous contacter par WhatsApp au +221 77 664 94 00. Nos conseillers vous accompagnent à distance de la constitution du dossier jusqu'à la signature chez le notaire.",
  },
  {
    q: 'La banque partenaire est-elle présente dans toutes les régions du Sénégal ?',
    a: "Oui. Nos banques partenaires disposent d'agences dans toutes les régions du Sénégal : Dakar, Thiès, Saint-Louis, Kaolack, Ziguinchor, Louga, Diourbel, Tambacounda, Kolda, Matam, Fatick, Kaffrine, Sédhiou et Kédougou. Vous pouvez déposer votre dossier de financement dans l'agence la plus proche de votre établissement.",
  },
  {
    q: 'Puis-je visiter les villas si je vis loin de Thiès ?',
    a: "Des visites organisées sont disponibles le week-end. CPI peut également vous envoyer une visite vidéo en direct par WhatsApp si vous ne pouvez pas vous déplacer. Le chantier est suivi en temps réel depuis votre tableau de bord personnel avec photos et vidéos à chaque étape.",
  },
];

const VILLAS_STATIC = [
  {
    slug: 'f3',
    typo: 'F3',
    pageKey: 'villa_F3',
    label: 'Villa F3',
    sub: '85 m² · 2 chambres · Rez-de-chaussée',
    prixFallback: 29700000,
    tag: 'Entrée de gamme',
    tagColor: '#6366f1',
    img: '',
    points: ['Idéale pour débuter', 'Structure extensible R+1', 'Charges réduites'],
  },
  {
    slug: 'f4',
    typo: 'F4',
    pageKey: 'villa_F4',
    label: 'Villa F4 RDC',
    sub: '110 m² · 3 chambres · Plain-pied',
    prixFallback: 35400000,
    tag: 'La plus demandée',
    tagColor: BURGUNDY,
    img: '',
    points: ['Suite parentale privative', 'Jardin privatif', 'Double séjour lumineux'],
  },
  {
    slug: 'f4-r1',
    typo: 'F4_R1',
    pageKey: 'villa_F4_R1',
    label: 'Villa F4 R+1',
    sub: '130 m² · 4 chambres · 2 niveaux',
    prixFallback: 48200000,
    tag: 'Grande famille',
    tagColor: '#0f766e',
    img: '',
    points: ['4 chambres spacieuses', 'Terrasse vue dégagée', "Bureau ou chambre d'amis"],
  },
];

const STEPS = [
  { icon: UserPlus,   n: '1', title: 'Inscription',    desc: "Créez votre dossier en ligne en 5 minutes. Indiquez votre statut d'enseignant et votre établissement." },
  { icon: FileText,   n: '2', title: 'Dossier de financement',   desc: 'Nos conseillers vous accompagnent pour constituer votre dossier de financement bancaire.' },
  { icon: ShieldCheck, n: '3', title: 'Réservation',   desc: 'Versez 500 000 FCFA pour bloquer votre bien. Un contrat de réservation est signé immédiatement.' },
  { icon: KeyRound,   n: '4', title: 'Livraison',      desc: "Recevez vos clés et votre titre foncier individuel par acte notarié à la livraison." },
];

/* ── JSON-LD ─────────────────────────────────────────────────────────────── */
const JSON_LD_FAQ = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": FAQ_ITEMS.map(({ q, a }) => ({
    "@type": "Question",
    "name": q,
    "acceptedAnswer": { "@type": "Answer", "text": a },
  })),
};

const AREA_SERVED = [
  'Dakar', 'Thiès', 'Diourbel', 'Saint-Louis', 'Kaolack', 'Ziguinchor',
  'Louga', 'Fatick', 'Kolda', 'Tambacounda', 'Matam', 'Kaffrine', 'Sédhiou', 'Kédougou',
].map(nom => ({ "@type": "State", "name": nom, "containedInPlace": { "@type": "Country", "name": "Sénégal" } }));

const JSON_LD_ARTICLE_BASE = {
  "@context": "https://schema.org",
  "@type": "Article",
  "headline": "Logement enseignant Sénégal — Programme immobilier CPI × CHUES",
  "description": "Guide complet pour les enseignants du Sénégal souhaitant accéder à la propriété grâce au programme CPI × CHUES : villas, parcelles, financement bancaire, titre foncier.",
  "url": "https://cpi-chues.com/logement-enseignant-senegal",
  "author": { "@type": "Organization", "name": "CPI — Compagnie Prestige Immobilier" },
  "publisher": {
    "@type": "Organization",
    "name": "CPI CHUES",
    "logo": { "@type": "ImageObject", "url": "https://cpi-chues.com/logos/cpi-logo.png" },
    "areaServed": AREA_SERVED,
  },
  "datePublished": "2026-04-28",
  "dateModified": "2026-06-01",
  "about": { "@type": "Place", "name": "Sénégal", "description": "Programme disponible dans les 14 régions du Sénégal" },
};

const JSON_LD_BREADCRUMB = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  "itemListElement": [
    { "@type": "ListItem", "position": 1, "name": "Accueil", "item": "https://cpi-chues.com/" },
    { "@type": "ListItem", "position": 2, "name": "Logement enseignant Sénégal", "item": "https://cpi-chues.com/logement-enseignant-senegal" },
  ],
};

const fmt = (n) => n?.toLocaleString('fr-FR') ?? '—';

/* ════════════════════════════════════════════════════════════════════════════ */
export default function LogementEnseignantPage() {
  const [openFaq,     setOpenFaq]     = useState(null);
  const [prices,      setPrices]      = useState({});   // { F3: 29700000, F4: ..., F4_R1: ... }
  const [villaImages, setVillaImages] = useState({});   // { villa_F3: url, villa_F4: url, villa_F4_R1: url }

  /* Image principale pour og:image et hero — priorité F4 > F3 > logo */
  const ogImage = villaImages['villa_F4'] || villaImages['villa_F3'] || villaImages['villa_F4_R1'] || 'https://cpi-chues.com/logos/cpi-logo.png';
  const JSON_LD_ARTICLE = { ...JSON_LD_ARTICLE_BASE, image: Object.values(villaImages).filter(Boolean) };

  useEffect(() => {
    // Prix minimum par typologie depuis la collection biens
    pb.collection('biens').getFullList({ $autoCancel: false })
      .then(biens => {
        const map = {};
        biens.forEach(b => {
          if (!b.prix) return;
          const k = b.typologie;
          if (!map[k] || b.prix < map[k]) map[k] = b.prix;
        });
        setPrices(map);
      })
      .catch(() => {});

    // Images hero réelles depuis pages_content (même source que VillaDetailPage)
    pb.collection('pages_content').getFullList({
      filter: '(page_name = "villa_F3" || page_name = "villa_F4" || page_name = "villa_F4_R1") && section_name = "hero"',
      $autoCancel: false,
    }).then(records => {
      const map = {};
      records.forEach(r => { if (r.image_url) map[r.page_name] = r.image_url; });
      setVillaImages(map);
    }).catch(() => {});
  }, []);

  return (
    <>
      <Helmet>
        <title>Logement Enseignant Sénégal — CPI × CHUES Thiès</title>
        <meta name="description" content="Programme logement enseignants Sénégal : villas F3, F4, F4 R+1 et parcelles à Thiès. Financement bancaire, titre foncier. Membres CHUES prioritaires." />
        <meta name="keywords" content="logement enseignant Sénégal, programme immobilier CHUES, villa enseignant Sénégal, maison enseignant Thiès, financement bancaire enseignants, devenir propriétaire enseignant, parcelle enseignant Sénégal, villa Thiès enseignant, programme Ngolfagnick enseignants, achat immobilier fonctionnaire Sénégal, logement enseignant Dakar, logement enseignant Saint-Louis, logement enseignant Ziguinchor, logement enseignant Kaolack, logement enseignant Diourbel, logement enseignant Louga, logement enseignant Tambacounda, logement enseignant Kolda, logement enseignant Matam, logement enseignant Fatick, logement enseignant Kaffrine, logement enseignant Sédhiou, logement enseignant Kédougou, maison enseignant toutes régions Sénégal" />
        <link rel="canonical" href="https://cpi-chues.com/logement-enseignant-senegal" />
        <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
        <meta property="og:type" content="article" />
        <meta property="og:site_name" content="CPI Immobilier Sénégal" />
        <meta property="og:title" content="Logement Enseignant Sénégal — Programme CPI × CHUES" />
        <meta property="og:description" content="Villas et parcelles pour enseignants du Sénégal à Thiès. Financement bancaire, titre foncier individuel, livraison clé en main. Programme CPI × CHUES." />
        <meta property="og:url" content="https://cpi-chues.com/logement-enseignant-senegal" />
        <meta property="og:image" content={ogImage} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="675" />
        <meta property="og:image:alt" content="Villa pour enseignants — Programme CPI CHUES Thiès Sénégal" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Logement Enseignant Sénégal — Programme CPI × CHUES" />
        <meta name="twitter:description" content="Villas clé en main et parcelles viabilisées pour les enseignants du Sénégal. Financement bancaire disponible." />
        <meta name="twitter:image" content={ogImage} />
        <script type="application/ld+json">{JSON.stringify(JSON_LD_FAQ)}</script>
        <script type="application/ld+json">{JSON.stringify(JSON_LD_ARTICLE)}</script>
        <script type="application/ld+json">{JSON.stringify(JSON_LD_BREADCRUMB)}</script>
      </Helmet>

      <Header />

      <main id="main-content" tabIndex={-1}>

        {/* ── Hero ─────────────────────────────────────────────────────────── */}
        <section className="relative overflow-hidden min-h-[80vh] flex items-center pt-28 pb-16 px-5 sm:px-8"
          style={{ background: `linear-gradient(135deg, ${DARK} 0%, #3a0f1f 100%)` }}>
          {/* Image de fond depuis CMS */}
          {ogImage && ogImage !== 'https://cpi-chues.com/logos/cpi-logo.png' && (
            <div className="absolute inset-0 opacity-10"
              style={{ backgroundImage: `url(${ogImage})`, backgroundSize: 'cover', backgroundPosition: 'center' }} />
          )}
          <div className="relative w-full max-w-4xl mx-auto text-center text-white">
            <Reveal>
              <span className="inline-block px-4 py-1 rounded-full text-xs font-semibold mb-4 tracking-widest uppercase"
                style={{ background: GOLD + '22', color: GOLD, border: `1px solid ${GOLD}44` }}>
                Programme CHUES × CPI Immobilier
              </span>
              <h1 className="text-3xl sm:text-5xl font-extrabold leading-tight mb-5">
                Logement pour enseignants<br className="hidden sm:block" /> au Sénégal
              </h1>
              <p className="text-lg sm:text-xl text-white/80 max-w-2xl mx-auto mb-8 leading-relaxed">
                Villas clé en main et parcelles viabilisées à Thiès. Financement bancaire adapté
                aux fonctionnaires. Titre foncier individuel garanti. Réservé en priorité aux membres CHUES.
              </p>
              <div className="flex flex-wrap gap-4 justify-center">
                <Link to="/inscription"
                  className="inline-flex items-center gap-2 px-7 py-4 rounded-full font-bold text-sm shadow-lg transition-transform hover:scale-105"
                  style={{ background: GOLD, color: DARK, boxShadow: `0 8px 32px ${GOLD}60` }}>
                  <UserPlus size={16} /> Je suis enseignant — m'inscrire
                </Link>
                <Link to="/villas"
                  className="inline-flex items-center gap-2 px-7 py-4 rounded-full font-semibold text-sm border border-white/30 text-white hover:bg-white/10 transition-colors">
                  <Home size={16} /> Voir les villas
                </Link>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Pourquoi ce programme ─────────────────────────────────────────── */}
        <section className="py-16 px-5 sm:px-8 bg-white">
          <div className="max-w-5xl mx-auto">
            <Reveal>
              <h2 className="text-2xl sm:text-3xl font-bold text-center mb-3" style={{ color: DARK }}>
                Pourquoi le programme CPI × CHUES est fait pour les enseignants sénégalais ?
              </h2>
              <p className="text-center text-gray-500 mb-10 max-w-2xl mx-auto text-sm sm:text-base">
                Conçu en partenariat avec la CHUES pour répondre aux besoins spécifiques des enseignants :
                accès facilité, financement adapté, sécurité juridique maximale.
              </p>
            </Reveal>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[
                { icon: Banknote,     title: 'Financement bancaire dédié',          desc: "Crédit immobilier sur 15–20 ans avec taux préférentiel pour les fonctionnaires de l'Éducation nationale." },
                { icon: ShieldCheck,  title: 'Titre foncier individuel',         desc: "Chaque bien est sécurisé par un titre foncier établi par acte notarié — aucun risque juridique." },
                { icon: KeyRound,     title: 'Livraison clé en main',            desc: "Gros œuvre, second œuvre, sanitaires, menuiserie, peinture, portail — rien à débourser en plus." },
                { icon: MapPin,       title: 'Thiès — Ngolfagnick',              desc: "5 km du centre-ville, accès direct N2, école et centre de santé à moins de 15 min." },
                { icon: Award,        title: 'Priorité membres CHUES',           desc: "Les enseignants membres de la CHUES bénéficient d'un accès prioritaire aux lots disponibles." },
                { icon: Users,        title: 'Accompagnement personnalisé',      desc: "Un conseiller CPI vous suit de l'inscription à la remise des clés : dossier bancaire, contrat, suivi chantier." },
              ].map(({ icon: Icon, title, desc }, i) => (
                <Reveal key={i} delay={i * 0.05}>
                  <div className="rounded-2xl border border-gray-100 p-6 hover:shadow-md transition-shadow h-full">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-4"
                      style={{ background: BURGUNDY + '15' }}>
                      <Icon size={20} style={{ color: BURGUNDY }} />
                    </div>
                    <h3 className="font-bold text-sm mb-2" style={{ color: DARK }}>{title}</h3>
                    <p className="text-gray-500 text-xs leading-relaxed">{desc}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ── Nos villas ───────────────────────────────────────────────────── */}
        <section className="py-16 px-5 sm:px-8" style={{ background: CREAM }}>
          <div className="max-w-5xl mx-auto">
            <Reveal>
              <h2 className="text-2xl sm:text-3xl font-bold text-center mb-2" style={{ color: DARK }}>
                Nos villas pour enseignants — F3, F4 et F4 R+1
              </h2>
              <p className="text-center text-gray-500 text-sm mb-10 max-w-xl mx-auto">
                Trois typologies clé en main à Thiès, adaptées à chaque situation familiale et budgétaire.
              </p>
            </Reveal>
            <div className="grid sm:grid-cols-3 gap-6">
              {VILLAS_STATIC.map((v, i) => {
                const prixReel = prices[v.typo] ?? prices[v.typo.replace('_', '')] ?? v.prixFallback;
                const imgReel  = villaImages[v.pageKey] || v.img;
                return (
                <Reveal key={v.slug} delay={i * 0.07}>
                  <div className="rounded-2xl bg-white border border-gray-100 overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col h-full">
                    {imgReel && (
                      <div className="relative overflow-hidden" style={{ aspectRatio: '16/9' }}>
                        <img src={imgReel} alt={`${v.label} pour enseignants au Sénégal — Programme CPI CHUES Thiès`}
                          loading="lazy" className="w-full h-full object-cover hover:scale-105 transition-transform duration-500" />
                        <span className="absolute top-3 left-3 px-3 py-1 rounded-full text-xs font-semibold"
                          style={{ background: v.tagColor, color: 'white' }}>
                          {v.tag}
                        </span>
                      </div>
                    )}
                    {!imgReel && (
                      <div className="flex items-center justify-center" style={{ aspectRatio: '16/9', background: `${v.tagColor}15` }}>
                        <span className="px-3 py-1 rounded-full text-xs font-semibold"
                          style={{ background: v.tagColor, color: 'white' }}>
                          {v.tag}
                        </span>
                      </div>
                    )}
                    <div className="p-5 flex-1 flex flex-col">
                      <h3 className="text-base font-bold mb-0.5" style={{ color: DARK }}>{v.label}</h3>
                      <p className="text-xs text-gray-500 mb-3">{v.sub}</p>
                      <p className="text-lg font-extrabold mb-4" style={{ color: BURGUNDY }}>
                        {fmt(prixReel)} <span className="text-sm font-normal text-gray-400">FCFA</span>
                      </p>
                      <ul className="space-y-1.5 mb-5 flex-1">
                        {v.points.map(p => (
                          <li key={p} className="flex items-center gap-2 text-xs text-gray-600">
                            <CheckCircle2 size={13} style={{ color: BURGUNDY, flexShrink: 0 }} /> {p}
                          </li>
                        ))}
                      </ul>
                      <Link to={`/villas/${v.slug}`}
                        className="flex items-center justify-center gap-2 w-full py-3 rounded-xl text-sm font-bold text-white transition-opacity hover:opacity-90"
                        style={{ background: BURGUNDY }}>
                        Voir la {v.label} <ArrowRight size={14} />
                      </Link>
                    </div>
                  </div>
                </Reveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── Parcelles viabilisées ─────────────────────────────────────────── */}
        <section className="py-16 px-5 sm:px-8 bg-white">
          <div className="max-w-4xl mx-auto">
            <Reveal>
              <div className="rounded-2xl p-8 sm:p-10 flex flex-col sm:flex-row gap-8 items-start"
                style={{ background: `linear-gradient(135deg, ${DARK} 0%, #3a0f1f 100%)` }}>
                <div className="flex-1 text-white">
                  <h2 className="text-xl sm:text-2xl font-bold mb-3">
                    Parcelles viabilisées pour enseignants à Thiès
                  </h2>
                  <p className="text-white/75 text-sm leading-relaxed mb-5">
                    Vous préférez construire selon vos plans ? Le programme CPI propose des parcelles
                    viabilisées à Ngolfagnick avec eau, électricité, assainissement et titre foncier individuel.
                    Idéal pour les enseignants souhaitant personnaliser leur habitat.
                  </p>
                  <ul className="space-y-2 mb-6">
                    {[
                      'Branchements eau & électricité inclus',
                      'Titre foncier individuel par acte notarié',
                      'Plans de construction personnalisables',
                      "Accompagnement maître d'œuvre disponible",
                    ].map(p => (
                      <li key={p} className="flex items-center gap-2 text-sm text-white/80">
                        <CheckCircle2 size={14} style={{ color: GOLD }} /> {p}
                      </li>
                    ))}
                  </ul>
                  <Link to="/parcelles"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-bold transition-opacity hover:opacity-90"
                    style={{ background: GOLD, color: DARK, boxShadow: `0 6px 24px ${GOLD}60` }}>
                    Voir les parcelles <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Comment ça marche ────────────────────────────────────────────── */}
        <section className="py-16 px-5 sm:px-8" style={{ background: CREAM }}>
          <div className="max-w-4xl mx-auto">
            <Reveal>
              <h2 className="text-2xl sm:text-3xl font-bold text-center mb-2" style={{ color: DARK }}>
                Comment devenir propriétaire en tant qu'enseignant au Sénégal ?
              </h2>
              <p className="text-center text-gray-500 text-sm mb-10 max-w-xl mx-auto">
                Un processus en 4 étapes, accompagné par nos conseillers de l'inscription à la remise des clés.
              </p>
            </Reveal>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {STEPS.map(({ icon: Icon, n, title, desc }, i) => (
                <Reveal key={n} delay={i * 0.07}>
                  <div className="text-center">
                    <div className="w-14 h-14 rounded-2xl mx-auto mb-4 flex items-center justify-center"
                      style={{ background: BURGUNDY }}>
                      <Icon size={24} color="white" />
                    </div>
                    <span className="block text-xs font-bold mb-1 tracking-widest" style={{ color: GOLD }}>ÉTAPE {n}</span>
                    <h3 className="font-bold text-sm mb-2" style={{ color: DARK }}>{title}</h3>
                    <p className="text-xs text-gray-500 leading-relaxed">{desc}</p>
                  </div>
                </Reveal>
              ))}
            </div>
            <div className="flex flex-wrap gap-4 justify-center mt-10">
              <Link to="/inscription"
                className="inline-flex items-center gap-2 px-7 py-4 rounded-full font-bold text-sm shadow text-white transition-opacity hover:opacity-90"
                style={{ background: BURGUNDY }}>
                <UserPlus size={16} /> Je suis enseignant — m'inscrire
              </Link>
              <Link to="/financement"
                className="inline-flex items-center gap-2 px-7 py-4 rounded-full font-semibold text-sm border"
                style={{ borderColor: BURGUNDY, color: BURGUNDY }}>
                <Banknote size={16} /> Vérifier mon financement bancaire
              </Link>
            </div>
          </div>
        </section>

        {/* ── Financement bancaire ─────────────────────────────────────────────── */}
        <section className="py-16 px-5 sm:px-8 bg-white">
          <div className="max-w-4xl mx-auto">
            <Reveal>
              <h2 className="text-2xl sm:text-3xl font-bold text-center mb-3" style={{ color: DARK }}>
                Financement bancaire pour les enseignants du Sénégal
              </h2>
              <p className="text-center text-gray-500 text-sm mb-10 max-w-2xl mx-auto">
                Nos banques partenaires assurent le financement du programme. Elles proposent aux enseignants un crédit
                immobilier avec des conditions adaptées aux fonctionnaires de l'Éducation nationale.
              </p>
            </Reveal>
            <div className="grid sm:grid-cols-3 gap-6 mb-8">
              {[
                { label: 'Durée du crédit', value: "Jusqu'à 20 ans", icon: Clock },
                { label: 'Apport initial',  value: '500 000 FCFA',   icon: Banknote },
                { label: 'Garantie',        value: 'Titre foncier individuel', icon: ShieldCheck },
              ].map(({ label, value, icon: Icon }, i) => (
                <Reveal key={label} delay={i * 0.07}>
                  <div className="rounded-xl border border-gray-100 p-6 text-center">
                    <Icon size={28} className="mx-auto mb-3" style={{ color: BURGUNDY }} />
                    <div className="text-lg font-extrabold mb-1" style={{ color: DARK }}>{value}</div>
                    <div className="text-xs text-gray-500">{label}</div>
                  </div>
                </Reveal>
              ))}
            </div>
            <div className="text-center">
              <Link to="/financement"
                className="inline-flex items-center gap-2 px-7 py-4 rounded-full font-bold text-sm text-white shadow transition-opacity hover:opacity-90"
                style={{ background: BURGUNDY }}>
                En savoir plus sur le financement bancaire <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </section>

        {/* ── FAQ ──────────────────────────────────────────────────────────── */}
        <section className="py-16 px-5 sm:px-8" style={{ background: CREAM }}>
          <div className="max-w-3xl mx-auto">
            <Reveal>
              <h2 className="text-2xl sm:text-3xl font-bold text-center mb-2" style={{ color: DARK }}>
                Questions fréquentes — Logement enseignant Sénégal
              </h2>
              <p className="text-center text-gray-500 text-sm mb-10">
                Tout ce que vous devez savoir sur le programme CPI × CHUES pour les enseignants.
              </p>
            </Reveal>
            <div className="space-y-3">
              {FAQ_ITEMS.map(({ q, a }, i) => (
                <Reveal key={i}>
                  <div className="rounded-xl bg-white border border-gray-100 overflow-hidden">
                    <button
                      className="w-full flex items-center justify-between gap-4 px-6 py-4 text-left"
                      onClick={() => setOpenFaq(openFaq === i ? null : i)}>
                      <span className="font-semibold text-sm" style={{ color: DARK }}>{q}</span>
                      <ChevronDown size={16} className="flex-shrink-0 text-gray-400 transition-transform"
                        style={{ transform: openFaq === i ? 'rotate(180deg)' : 'none' }} />
                    </button>
                    {openFaq === i && (
                      <div className="px-6 pb-5 text-sm text-gray-600 leading-relaxed border-t border-gray-50 pt-4">
                        {a}
                      </div>
                    )}
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ── Couverture nationale — toutes les régions du Sénégal ── */}
        <section className="py-16 px-5 sm:px-8 bg-white">
          <div className="max-w-5xl mx-auto">
            <Reveal>
              <h2 className="text-2xl sm:text-3xl font-bold text-center mb-2" style={{ color: DARK }}>
                Pour les enseignants de toutes les régions du Sénégal
              </h2>
              <p className="text-center text-gray-500 text-sm mb-10 max-w-2xl mx-auto">
                L'inscription est 100 % en ligne. Que vous soyez à Dakar, Ziguinchor, Saint-Louis ou Kédougou,
                vous pouvez accéder au programme CPI × CHUES depuis votre région.
              </p>
            </Reveal>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-3">
              {REGIONS_SN.map((r) => {
                const slug = r.nom.toLowerCase()
                  .normalize('NFD').replace(/[̀-ͯ]/g, '')
                  .replace(/\s+/g, '-');
                return (
                  <Reveal key={r.nom}>
                    <Link to={`/logement-enseignant-${slug}`}
                      className="rounded-xl border border-gray-100 bg-[#faf9f7] p-3 text-center hover:border-red-900 transition-colors block">
                      <MapPin size={14} className="mx-auto mb-1" style={{ color: BURGUNDY }} />
                      <p className="font-bold text-xs" style={{ color: DARK }}>{r.nom}</p>
                      <p className="text-[10px] text-gray-400 mt-0.5">{r.enseignants} enseignants</p>
                    </Link>
                  </Reveal>
                );
              })}
            </div>
            <Reveal>
              <p className="text-center text-xs text-gray-400 mt-8">
                Nos banques partenaires disposent d'agences dans les 14 régions du Sénégal pour traiter votre dossier de financement.
              </p>
            </Reveal>
          </div>
        </section>

        {/* ── CTA final ────────────────────────────────────────────────────── */}
        <section className="py-16 px-5 sm:px-8"
          style={{ background: `linear-gradient(135deg, ${DARK} 0%, #3a0f1f 100%)` }}>
          <div className="max-w-3xl mx-auto text-center text-white">
            <Reveal>
              <h2 className="text-2xl sm:text-3xl font-bold mb-4">
                Prêt à devenir propriétaire en tant qu'enseignant ?
              </h2>
              <p className="text-white/75 mb-8 text-sm sm:text-base max-w-xl mx-auto">
                Rejoignez les enseignants sénégalais qui font confiance au programme CPI × CHUES.
                Inscrivez-vous en 5 minutes et un conseiller vous contacte sous 48h.
              </p>
              <div className="flex flex-wrap gap-4 justify-center">
                <Link to="/inscription"
                  className="inline-flex items-center gap-2 px-7 py-4 rounded-full font-bold text-sm shadow-lg transition-transform hover:scale-105"
                  style={{ background: GOLD, color: DARK, boxShadow: `0 8px 32px ${GOLD}60` }}>
                  <UserPlus size={16} /> Je m'inscris maintenant
                </Link>
                <Link to="/contact"
                  className="inline-flex items-center gap-2 px-7 py-4 rounded-full font-semibold text-sm border border-white/30 hover:bg-white/10 transition-colors">
                  <Phone size={16} /> Parler à un conseiller
                </Link>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Maillage interne SEO ─────────────────────────────────────────── */}
        <section className="py-10 px-5 sm:px-8 bg-white border-t border-gray-100">
          <div className="max-w-4xl mx-auto">
            <p className="text-xs text-gray-400 text-center mb-4 uppercase tracking-widest">Explorer le programme</p>
            <div className="flex flex-wrap justify-center gap-3">
              {[
                { to: '/villas/f3',                   label: 'Villa F3 pour enseignants' },
                { to: '/villas/f4',                   label: 'Villa F4 RDC' },
                { to: '/villas/f4-r1',                label: 'Villa F4 R+1' },
                { to: '/parcelles',                   label: 'Parcelles viabilisées' },
                { to: '/financement',                 label: 'Financement bancaire' },
                { to: '/simulateur',                  label: 'Simulateur de prêt' },
                { to: '/faq',                         label: 'FAQ programme' },
                { to: '/contact',                     label: 'Contacter CPI' },
              ].map(({ to, label }) => (
                <Link key={to} to={to}
                  className="px-4 py-2 rounded-full border text-xs text-gray-600 hover:border-red-900 hover:text-red-900 transition-colors"
                  style={{ borderColor: '#e5e7eb' }}>
                  {label}
                </Link>
              ))}
            </div>
          </div>
        </section>

      </main>

      <Footer />
      <WhatsAppButton />
    </>
  );
}
