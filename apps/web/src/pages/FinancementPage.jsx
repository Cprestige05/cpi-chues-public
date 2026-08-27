import React, { useState, useRef } from 'react';
import { Helmet } from 'react-helmet';
import { Link } from 'react-router-dom';
import { motion, useInView } from 'framer-motion';
import {
  ArrowRight, Banknote, Building2, KeyRound, ShieldCheck,
  Percent, Clock, FileText, UserPlus, FolderOpen, Send,
  CheckCircle2, ChevronDown, Landmark, Info
} from 'lucide-react';
import Header from '@/components/Header.jsx';
import Footer from '@/components/Footer.jsx';
import WhatsAppButton from '@/components/WhatsAppButton.jsx';
import pb from '@/lib/pocketbaseClient.js';
import { fadeUp, stagger, BURGUNDY, GOLD, GOLD_DARK, DARK, CREAM } from '@/lib/motion.js';

/* ── Helpers ──────────────────────────────────────────────────────────── */
const fmt = (n) => new Intl.NumberFormat('fr-FR').format(Math.round(n)) + ' FCFA';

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

/* ── Simulator (conservé pour compatibilité future) ──────────────────────── */
const Simulator = ({ defaultRate = 6.8 }) => {
  const [price,    setPrice]    = useState(15_000_000);
  const [apport,   setApport]   = useState(0);
  const [duration, setDuration] = useState(20);
  const [rate,     setRate]     = useState(defaultRate);

  /* Synchronise avec le taux CMS dès qu'il arrive (chargement async) */
  React.useEffect(() => {
    setRate(defaultRate);
  }, [defaultRate]);

  /* ── Calculs ── */
  const principal = Math.max(0, price - apport);
  const n         = Math.max(1, duration * 12);            // au moins 1 mois
  const r         = (rate > 0) ? (rate / 100 / 12) : 0;   // 0 si taux nul

  /* Formule annuité constante ; si taux = 0 → remboursement linéaire */
  const monthly       = r > 0
    ? principal * r / (1 - Math.pow(1 + r, -n))
    : principal / n;
  const totalCost     = monthly * n;
  const totalInterest = Math.max(0, totalCost - principal);

  /* Pourcentage de la barre de progression du slider (0 % → 10 %) */
  const sliderPct = (rate / 10) * 100;

  const inputCls = `w-full border border-gray-200 rounded-xl px-4 py-3 text-sm
    focus:outline-none focus:ring-2 focus:ring-[#1400FF]/30 focus:border-[#1400FF] transition-all`;

  return (
    <div className="bg-white rounded-3xl p-8 shadow-lg" style={{ border: `1px solid ${GOLD}30` }}>

      {/* En-tête */}
      <div className="flex items-center gap-3 mb-8">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center"
          style={{ background: `${GOLD}20` }}>
          <Banknote size={20} style={{ color: GOLD }} />
        </div>
        <div>
          <h3 className="font-bold text-lg" style={{ color: DARK }}>Simulateur de mensualité</h3>
          <p className="text-gray-400 text-xs">Estimation indicative — taux partenaire</p>
        </div>
      </div>

      {/* Champs numériques */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-6">
        <div>
          <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
            Prix du bien (FCFA)
          </label>
          <input
            type="number" step="500000" min="1000000"
            value={price}
            onChange={e => setPrice(Math.max(0, Number(e.target.value)))}
            className={inputCls}
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
            Apport personnel (FCFA)
          </label>
          <input
            type="number" step="500000" min="0"
            value={apport}
            onChange={e => setApport(Math.max(0, Number(e.target.value)))}
            className={inputCls}
          />
        </div>

        {/* Slider durée */}
        <div>
          <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
            Durée :&nbsp;
            <span className="font-bold" style={{ color: BURGUNDY }}>{duration} ans</span>
          </label>
          <input
            type="range" min="5" max="25" step="1"
            value={duration}
            onChange={e => setDuration(Number(e.target.value))}
            className="w-full h-2 rounded-full appearance-none cursor-pointer"
            style={{ accentColor: BURGUNDY }}
          />
          <div className="flex justify-between text-xs text-gray-400 mt-1">
            <span>5 ans</span><span>25 ans</span>
          </div>
        </div>

        {/* Slider taux — 0 % → 10 %, défaut 6,8 % */}
        <div>
          <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
            Taux annuel :&nbsp;
            <span className="font-bold" style={{ color: BURGUNDY }}>
              {rate % 1 === 0 ? rate : rate.toFixed(1)} %
            </span>
          </label>
          <div className="relative">
            <input
              type="range" min="0" max="10" step="0.1"
              value={rate}
              onChange={e => setRate(Number(e.target.value))}
              className="w-full h-2 rounded-full appearance-none cursor-pointer"
              style={{ accentColor: BURGUNDY }}
            />
            {/* Bulle de valeur positionnée dynamiquement */}
            <div
              className="absolute -top-7 text-[11px] font-bold px-1.5 py-0.5 rounded-md text-white pointer-events-none"
              style={{
                left: `calc(${sliderPct}% - ${sliderPct * 0.28}px)`,
                background: BURGUNDY,
                transform: 'translateX(-50%)',
                transition: 'left 0s',
              }}>
              {rate % 1 === 0 ? rate : rate.toFixed(1)} %
            </div>
          </div>
          <div className="flex justify-between text-xs text-gray-400 mt-2">
            <span>0 %</span>
            <span className="text-gray-300 text-[10px]">taux annuel</span>
            <span>10 %</span>
          </div>
        </div>
      </div>

      {/* Résultats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
        {[
          { label: 'Montant financé',   value: fmt(principal),     big: false },
          { label: 'Mensualité',         value: fmt(monthly),       big: true  },
          { label: 'Coût des intérêts', value: fmt(totalInterest), big: false },
        ].map(({ label, value, big }) => (
          <div key={label}
            className={`rounded-2xl p-5 text-center transition-all ${big ? 'shadow-md' : ''}`}
            style={{
              background: big ? `${BURGUNDY}08` : '#F4F6FB',
              outline:    big ? `2px solid ${BURGUNDY}30` : 'none',
            }}>
            <p className="text-xs text-gray-500 font-medium uppercase tracking-wider mb-1">{label}</p>
            <p className={`font-bold ${big ? 'text-2xl' : 'text-lg'}`}
              style={{ color: big ? BURGUNDY : DARK }}>{value}</p>
          </div>
        ))}
      </div>

      {/* Barre visuelle de répartition capital / intérêts */}
      {principal > 0 && totalCost > 0 && (
        <div className="mb-5">
          <div className="flex justify-between text-[11px] text-gray-400 mb-1">
            <span>Capital : {Math.round((principal / totalCost) * 100)} %</span>
            <span>Intérêts : {Math.round((totalInterest / totalCost) * 100)} %</span>
          </div>
          <div className="w-full h-2.5 rounded-full overflow-hidden flex" style={{ background: '#EDF0F7' }}>
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: `${Math.round((principal / totalCost) * 100)}%`, background: BURGUNDY }} />
            <div
              className="h-full flex-1 transition-all duration-300"
              style={{ background: GOLD }} />
          </div>
        </div>
      )}

      {/* Note légale */}
      <div className="flex items-start gap-2 p-3 rounded-xl text-xs" style={{ background: `${GOLD}10`, color: '#666' }}>
        <Info size={13} className="mt-0.5 flex-shrink-0" style={{ color: GOLD }} />
        Simulation indicative uniquement. Le taux réel et les conditions sont fixés par la banque partenaire après analyse de votre dossier.
      </div>
    </div>
  );
};

/* ── Disbursement steps — 4 tranches (static fallback) ─────────────────── */
const TRANCHES_VILLA_FB = [
  { num: 1, pct: 35, label: 'Avance de démarrage',                      desc: "35% du financement versé par la banque partenaire à CPI Immobilier à la signature du contrat et au démarrage du chantier.",                                      color: BURGUNDY,  icon: Banknote   },
  { num: 2, pct: 30, label: 'Élévation des murs, poteaux, dalle et toiture', desc: "30% versé une fois les murs montés, les poteaux réalisés, la dalle terminée et la toiture posée.",                                              color: BURGUNDY,      icon: Building2  },
  { num: 3, pct: 30, label: 'Seconde œuvre',                              desc: "30% versé pendant les travaux de finition : menuiseries, plomberie, électricité, carrelage, peinture et équipements.",                              color: BURGUNDY, icon: KeyRound   },
  { num: 4, pct: 5,  label: 'Remise des clés',                            desc: "5% final versé au moment de la réception officielle et de la remise des clés.",                                                                      color: BURGUNDY, icon: ShieldCheck },
];

/* ── Parcelle steps — 5 étapes (static fallback) ─────────────────────── */
const PARCELLE_STEPS_FB = [
  { num: 1, label: 'Inscription sur la plateforme',    desc: "Le client crée son compte, complète ses informations personnelles et soumet les documents requis.",                                            color: BURGUNDY,  icon: UserPlus   },
  { num: 2, label: 'Crédit conso partenaire sous 48h',       desc: "Le dossier est étudié et validé par la banque. Le traitement prend un délai maximum de 48 heures.",                                           color: BURGUNDY,      icon: Clock      },
  { num: 3, label: 'Signature du contrat de réservation', desc: "Une fois le financement accepté, le client signe son contrat de réservation pour sécuriser sa parcelle.",                                  color: BURGUNDY, icon: FileText   },
  { num: 4, label: 'Régularisation foncière par CPI',  desc: "CPI Immobilier prend en charge l'ensemble des démarches administratives et foncières nécessaires.",                                           color: BURGUNDY, icon: Building2  },
  { num: 5, label: 'Remise du titre foncier',           desc: "À la fin des formalités foncières, le titre foncier est remis personnellement au nom de l'enseignant.",                                     color: BURGUNDY, icon: ShieldCheck },
];

const STEPS = [
  { icon: UserPlus,   title: 'Inscription',       desc: 'Créez votre dossier en ligne via la plateforme CPI et rejoignez le programme.' },
  { icon: FolderOpen, title: 'Constitution du dossier', desc: 'Rassemblez les pièces requises (identité, bulletins de salaire, accréditif CHUES).' },
  { icon: Landmark,   title: 'Dépôt bancaire',        desc: "Le dossier est transmis à l'une de nos banques partenaires pour étude et validation." },
  { icon: CheckCircle2,'title': 'Accord de principe', desc: 'La banque partenaire émet un accord et fixe les conditions définitives (taux, durée, mensualité).' },
  { icon: FileText,   title: 'Signature du contrat', desc: 'Signature tripartite CPI–CHUES–Banque partenaire et démarrage officiel du financement.' },
  { icon: Send,       title: 'Déblocage des fonds', desc: 'La banque partenaire vire les fonds directement à CPI Immobilier selon le calendrier convenu.' },
];


/* ── Parse helper ─────────────────────────────────────────────────────── */
const parseTranche = (dyn, fb) => {
  const rawTitle = dyn?.title || `${fb.pct}% — ${fb.label}`;
  const pctStr = rawTitle.split('—')[0].trim();
  const pct = parseInt(pctStr, 10) || fb.pct;
  const label = rawTitle.includes('—') ? rawTitle.split('—').slice(1).join('—').trim() : fb.label;
  return { ...fb, pct, label, desc: dyn?.description || fb.desc };
};
const parseStep = (dyn, fb) => {
  const rawTitle = dyn?.title || `${fb.num} — ${fb.label}`;
  const label = rawTitle.includes('—') ? rawTitle.split('—').slice(1).join('—').trim() : fb.label;
  const rawDesc = dyn?.description || fb.desc;
  const lines = rawDesc.split('\n');
  const delaiLine = lines.find(l => /^D[eé]lai\s*:/i.test(l.trim()));
  const desc = lines.filter(l => !/^D[eé]lai\s*:/i.test(l.trim())).join('\n').trim();
  const delai = delaiLine ? delaiLine.replace(/^D[eé]lai\s*:\s*/i, '').trim() : null;
  // Numérotation uniforme bleue (charte) — on ignore toute couleur stockée en CMS.
  const color = fb.color;
  return { ...fb, label, desc, delai, color };
};

/* ════════════════════════════════════════════════════════════════════════ */
export default function FinancementPage() {
  const [activeTab,    setActiveTab]    = useState('villa');
  const [finContent,   setFinContent]   = useState({});
  const [acqContent,   setAcqContent]   = useState({});
  const [pageContent,  setPageContent]  = useState({});

  React.useEffect(() => {
    Promise.all([
      pb.collection('pages_content').getFullList({ filter: 'page_name = "financement_cbao"', sort: 'order', $autoCancel: false }).catch(() => []),
      pb.collection('pages_content').getFullList({ filter: 'page_name = "acquisition_cbao"', sort: 'order', $autoCancel: false }).catch(() => []),
      pb.collection('pages_content').getFullList({ filter: 'page_name = "financement"',      sort: 'order', $autoCancel: false }).catch(() => []),
    ]).then(([dec, acq, page]) => {
      const fc = {}; dec.forEach(s  => { fc[s.section_name] = s; }); setFinContent(fc);
      const ac = {}; acq.forEach(s  => { ac[s.section_name] = s; }); setAcqContent(ac);
      const pc = {}; page.forEach(s => { pc[s.section_name] = s; }); setPageContent(pc);
    });
  }, []);

  /* Resolved tranches + steps — respecte is_active */
  const villaTranches  = TRANCHES_VILLA_FB.map((fb, i) => {
    const dyn = finContent[`decaissement_${i + 1}`];
    if (dyn?.is_active === false) return null;
    return parseTranche(dyn, fb);
  }).filter(Boolean);
  const parcellleSteps = PARCELLE_STEPS_FB.map((fb, i) => {
    const dyn = acqContent[`etape_${i + 1}`];
    if (dyn?.is_active === false) return null;
    return parseStep(dyn, fb);
  }).filter(Boolean);

  /* Hero from CMS (financement page_name) with hardcoded fallbacks — respecte is_active */
  const heroTitre      = pageContent['hero_titre']?.is_active === false      ? '' : (pageContent['hero_titre']?.title         || 'Un crédit immobilier taillé pour vous');
  const heroSousTitre  = pageContent['hero_sous_titre']?.is_active === false ? '' : (pageContent['hero_sous_titre']?.title    || "Programme exclusif réservé aux membres CHUES. Taux préférentiel, démarches simplifiées, accompagnement de A à Z.");
  const heroBackground = pageContent['hero_background']?.is_active === false ? '' : (pageContent['hero_background']?.image_url || '');
  const heroStats = [
    { key: 'hero_stat_taux',       label: 'Financement',  valueFb: 'Taux préférentiel' },
    { key: 'hero_stat_villas',     label: 'Villas',       valueFb: "Jusqu'à 25 ans" },
    { key: 'hero_stat_parcelles',  label: 'Parcelles',    valueFb: "Jusqu'à 25 ans" },
    { key: 'hero_stat_partenaire', label: 'Partenaire',   valueFb: 'CBAO Group' },
  ].filter(({ key }) => pageContent[key]?.is_active !== false)
   .map(({ key, label, valueFb }) => ({
     label: pageContent[key]?.description || label,
     value: pageContent[key]?.title       || valueFb,
   }));

  /* Processus (6 étapes) — respecte is_active */
  const resolvedSteps = STEPS.map((fb, i) => {
    const rec = pageContent[`processus_${i + 1}`];
    if (rec?.is_active === false) return null;
    return { ...fb, title: rec?.title || fb.title, desc: rec?.description || fb.desc };
  }).filter(Boolean);


  return (
    <>
      <Helmet>
        <title>Financement bancaire enseignants — Crédit immobilier CPI</title>
        <meta name="description" content="Crédit immobilier CBAO pour enseignants du Sénégal — offre AM SA KER : taux préférentiel, prélèvement sur salaire, jusqu'à 25 ans. Aucun frais CPI." />
        <link rel="canonical" href="https://cpi-chues.com/financement" />
        <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
        <meta name="keywords" content="crédit immobilier enseignant Sénégal, financement bancaire fonctionnaire, offre AM SA KER de la banque partenaire, prêt immobilier fonctionnaire Sénégal, crédit logement enseignant Dakar, crédit logement enseignant Saint-Louis, prélèvement salaire crédit immobilier, financement 25 ans villa Sénégal, taux préférentiel enseignant Sénégal, Attijariwafa Bank Sénégal logement, conditions crédit CBAO, éligibilité financement CHUES" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="CPI Immobilier Sénégal" />
        <meta property="og:locale" content="fr_SN" />
        <meta property="og:title" content="Financement bancaire pour enseignants — CPI Immobilier" />
        <meta property="og:description" content="Crédit immobilier à taux préférentiel pour enseignants du Sénégal. Offre AM SA KER CBAO, jusqu'à 25 ans, prélèvement direct sur salaire." />
        <meta property="og:url" content="https://cpi-chues.com/financement" />
        <meta property="og:image" content="https://res.cloudinary.com/dhh5g4a2h/image/upload/f_auto,q_auto/v1776770076/Famille_africaine_devant_une_maison_moderne_mlbhdo.png" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content="Financement bancaire pour enseignants du Sénégal — CPI Immobilier" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Financement bancaire pour enseignants — CPI Immobilier" />
        <meta name="twitter:description" content="Crédit immobilier à taux préférentiel pour enseignants du Sénégal. Offre AM SA KER CBAO, jusqu'à 25 ans." />
        <meta name="twitter:image" content="https://res.cloudinary.com/dhh5g4a2h/image/upload/f_auto,q_auto/v1776770076/Famille_africaine_devant_une_maison_moderne_mlbhdo.png" />
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Accueil', item: 'https://cpi-chues.com/' },
            { '@type': 'ListItem', position: 2, name: 'Financement bancaire' },
          ],
        })}</script>
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'FinancialProduct',
          name: "Offre AM SA KER — Crédit immobilier CBAO pour enseignants",
          description: "Crédit immobilier à taux préférentiel pour les fonctionnaires de l'éducation nationale du Sénégal. Prélèvement direct sur salaire, durée jusqu'à 25 ans.",
          url: 'https://cpi-chues.com/financement',
          provider: {
            '@type': 'BankOrCreditUnion',
            name: 'CBAO Attijariwafa Bank',
            url: 'https://www.cbao.sn',
          },
          feesAndCommissionsSpecification: "1% de frais de dossier prélevé par la banque partenaire sur le montant accordé.",
          category: 'Crédit immobilier',
          areaServed: { '@type': 'Country', name: 'Sénégal' },
          eligibleCustomerType: "Fonctionnaire de l'éducation nationale, membre CHUES",
        })}</script>
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: [
            { '@type': 'Question', name: 'Quel taux propose la banque partenaire pour les enseignants ?',
              acceptedAnswer: { '@type': 'Answer', text: "Nos banques partenaires proposent des taux préférentiels pour les fonctionnaires de l'éducation nationale du Sénégal (par exemple l'offre AM SA KER de la CBAO), avec prélèvement direct sur salaire et une durée allant jusqu'à 25 ans." }},
            { '@type': 'Question', name: 'Quel apport faut-il pour bénéficier du financement bancaire ?',
              acceptedAnswer: { '@type': 'Answer', text: "Un apport personnel de 500 000 FCFA est recommandé pour réserver votre bien. Le reste du financement est pris en charge par le crédit de la banque partenaire selon votre capacité de remboursement." }},
            { '@type': 'Question', name: 'Y a-t-il des frais de dossier chez CPI ?',
              acceptedAnswer: { '@type': 'Answer', text: "CPI ne prélève aucun frais. Les seuls frais sont ceux de la banque partenaire (environ 1% du montant accordé) et les frais notariaux habituels pour la rédaction du titre foncier." }},
          ],
        })}</script>
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'Organization',
          '@id': 'https://cpi-chues.com/#organization',
          name: 'CPI — Compagnie Prestige Immobilier',
          url: 'https://cpi-chues.com',
          logo: 'https://cpi-chues.com/logos/cpi-logo.png',
          telephone: '+221776649400',
          address: { '@type': 'PostalAddress', addressLocality: 'Dakar', addressCountry: 'SN' },
        })}</script>
      </Helmet>

      <Header />

      <main id="main-content" tabIndex={-1} style={{ background: CREAM }}>

        {/* ── Hero ─────────────────────────────────────────────────────── */}
        <section className="relative min-h-[80vh] flex items-center pt-32 pb-20 px-5 sm:px-8 overflow-hidden" style={{ background: DARK }}>
          <div className="absolute inset-0 opacity-[0.04]"
            style={{ backgroundImage: `linear-gradient(${GOLD} 1px,transparent 1px),linear-gradient(90deg,${GOLD} 1px,transparent 1px)`, backgroundSize: '60px 60px' }} />
          <div className="absolute inset-0 opacity-20"
            style={{ background: `radial-gradient(ellipse at 20% 50%, ${BURGUNDY} 0%, transparent 55%)` }} />

          <div className="relative w-full max-w-6xl mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              <motion.div variants={stagger} initial="hidden" animate="visible">
                <motion.span variants={fadeUp}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold mb-6"
                  style={{ background: `${BURGUNDY}33`, border: `1px solid ${GOLD}44`, color: GOLD }}>
                  <Landmark size={14} /> Financement bancaire partenaire
                </motion.span>
                <motion.h1 variants={fadeUp}
                  className="text-4xl sm:text-5xl font-bold text-white leading-[1.1] mb-6">
                  {heroTitre.includes('taillé') ? <>Un crédit immobilier<br /><span style={{ color: GOLD }}>taillé pour vous</span></> : heroTitre}
                </motion.h1>
                <motion.p variants={fadeUp} className="text-white/70 text-lg max-w-lg leading-relaxed mb-8">
                  {heroSousTitre}
                </motion.p>
                <motion.div variants={fadeUp} className="flex flex-wrap gap-3">
                  {heroStats.map(({ label, value }) => (
                    <div key={label} className="px-4 py-3 rounded-xl text-center"
                      style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)' }}>
                      <p className="text-white/70 text-xs mb-0.5">{label}</p>
                      <p className="font-bold text-sm" style={{ color: GOLD }}>{value}</p>
                    </div>
                  ))}
                </motion.div>
              </motion.div>

              {/* CBAO visual */}
              <motion.div initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.7, delay: 0.2 }}>
                <div className="relative rounded-3xl overflow-hidden h-72">
                  <img src={heroBackground}
                    alt="Financement bancaire pour enseignants du Sénégal — Offre AM SA KER"
                    className="w-full h-full object-cover"
                    loading="eager" fetchpriority="high" />
                  <div className="absolute inset-0" style={{ background: `linear-gradient(to top, ${DARK}CC 0%, transparent 50%)` }} />
                  <div className="absolute bottom-5 left-5 right-5">
                    <div className="flex items-center gap-3 p-4 rounded-2xl backdrop-blur-md"
                      style={{ background: 'rgba(21,14,61,0.8)', border: '1px solid rgba(255,255,255,0.1)' }}>
                      <div className="w-8 h-8 rounded flex items-center justify-center font-bold text-white text-xs" style={{ background: '#E2231A' }}>CBAO</div>
                      <div>
                        <p className="text-white font-bold text-sm">CBAO Attijariwafa Bank</p>
                        <p className="text-white/50 text-xs">Partenaire bancaire officiel CPI</p>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* ── Type comparison tabs ──────────────────────────────────────── */}
        <section className="py-20 px-5 sm:px-8" style={{ background: 'white' }}>
          <div className="max-w-5xl mx-auto">
            <Reveal className="text-center mb-10">
              <h2 className="text-3xl font-bold mb-3" style={{ color: DARK }}>Modalités par type de bien</h2>
            </Reveal>

            <div className="flex justify-center gap-3 mb-8">
              {[{ key: 'villa', label: 'Villas (F3 / F4)' }, { key: 'parcelle', label: 'Parcelles' }].map(t => (
                <motion.button key={t.key} onClick={() => setActiveTab(t.key)} whileTap={{ scale: 0.96 }}
                  className="px-6 py-3 rounded-xl font-bold text-sm transition-all"
                  style={{
                    background: activeTab === t.key ? BURGUNDY : '#F4F6FB',
                    color: activeTab === t.key ? 'white' : '#666',
                    border: `2px solid ${activeTab === t.key ? BURGUNDY : '#E5E5E5'}`,
                  }}>
                  {t.label}
                </motion.button>
              ))}
            </div>

            {activeTab === 'villa' ? (
              <Reveal>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  {villaTranches.map(({ num, pct, label, desc, color, icon: Icon }) => (
                    <div key={num} className="p-6 rounded-2xl border border-gray-100 bg-white shadow-sm"
                      style={{ borderTop: `4px solid ${color}` }}>
                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white"
                          style={{ background: color }}>
                          <Icon size={18} />
                        </div>
                        <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Tranche {num}</span>
                      </div>
                      <p className="text-5xl font-bold mb-2" style={{ color }}>{pct}%</p>
                      <p className="font-bold mb-2" style={{ color: DARK }}>{label}</p>
                      <p className="text-gray-500 text-sm leading-relaxed">{desc}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-6 p-5 rounded-2xl flex items-start gap-3"
                  style={{ background: `${GOLD}12`, border: `1px solid ${GOLD}30` }}>
                  <Info size={16} className="mt-0.5 flex-shrink-0" style={{ color: GOLD }} />
                  <p className="text-sm text-gray-600">
                    <strong>Pour les villas :</strong> La banque partenaire vire les fonds en 4 tranches progressives directement à CPI Immobilier, selon l'avancement réel du chantier certifié. Vous remboursez vos mensualités selon le calendrier de la banque partenaire.
                  </p>
                </div>
              </Reveal>
            ) : (
              <Reveal>
                {/* Description */}
                <div className="mb-8 p-5 rounded-2xl flex items-start gap-3"
                  style={{ background: `${GOLD}12`, border: `1px solid ${GOLD}30` }}>
                  <Info size={16} className="mt-0.5 flex-shrink-0" style={{ color: GOLD }} />
                  <p className="text-sm text-gray-600">
                    <strong>Pour les parcelles :</strong> Le client s'inscrit sur la plateforme, soumet son dossier et bénéficie d'un traitement sous 48 heures par la banque partenaire. Une fois le financement validé, le contrat de réservation est signé, CPI Immobilier prend en charge toute la régularisation foncière et le titre foncier est remis au nom du client à la fin des formalités.
                  </p>
                </div>

                {/* 5 étapes — même design que les tranches villa */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
                  {parcellleSteps.map(({ num, label, desc, delai, color, icon: Icon }) => (
                    <div key={num} className="p-6 rounded-2xl border border-gray-100 bg-white shadow-sm flex flex-col"
                      style={{ borderTop: `4px solid ${color}` }}>
                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white flex-shrink-0"
                          style={{ background: color }}>
                          <Icon size={18} />
                        </div>
                        <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Étape {num}</span>
                      </div>
                      <p className="text-4xl font-black mb-2 leading-none"
                        style={{ color, fontVariantNumeric: 'tabular-nums' }}>
                        {String(num).padStart(2, '0')}
                      </p>
                      <p className="font-bold mb-2 leading-snug" style={{ color: DARK }}>{label}</p>
                      <p className="text-gray-500 text-sm leading-relaxed flex-1">{desc}</p>
                      {delai && (
                        <div className="mt-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold self-start"
                          style={{ background: `${GOLD}18`, color: GOLD_DARK, border: `1px solid ${GOLD}30` }}>
                          ⏱ {delai}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </Reveal>
            )}
          </div>
        </section>

        {/* ── Steps ────────────────────────────────────────────────────── */}
        <section className="py-20 px-5 sm:px-8" style={{ background: DARK }}>
          <div className="max-w-5xl mx-auto">
            <Reveal className="text-center mb-14">
              <span className="inline-block px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest mb-4"
                style={{ background: `${GOLD}20`, color: GOLD }}>
                Le processus
              </span>
              <h2 className="text-3xl font-bold text-white mb-3">Comment obtenir votre crédit ?</h2>
              <p className="text-white/50 max-w-lg mx-auto">6 étapes claires et accompagnées pour obtenir votre financement bancaire</p>
            </Reveal>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {resolvedSteps.map(({ icon: Icon, title, desc }, i) => (
                <Reveal key={title} delay={i * 0.07}>
                  <motion.div className="p-6 rounded-2xl group"
                    style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}
                    whileHover={{ borderColor: `${GOLD}40`, backgroundColor: 'rgba(255,255,255,0.07)' }}>
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-9 h-9 rounded-lg flex items-center justify-center"
                        style={{ background: `${BURGUNDY}40` }}>
                        <Icon size={16} style={{ color: GOLD }} />
                      </div>
                      <span className="text-xs font-bold text-white/60 uppercase tracking-wider">Étape {i + 1}</span>
                    </div>
                    <h3 className="font-bold text-white mb-2">{title}</h3>
                    <p className="text-white/50 text-sm leading-relaxed">{desc}</p>
                  </motion.div>
                </Reveal>
              ))}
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
                Prêt à démarrer<br /><span style={{ color: GOLD }}>votre financement ?</span>
              </h2>
              <p className="text-white/60 mb-10 leading-relaxed">
                Inscrivez-vous maintenant pour constituer votre dossier. Notre équipe vous guidera à chaque étape jusqu'à l'obtention de votre crédit immobilier.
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
                    Parler à un conseiller
                  </motion.span>
                </Link>
              </div>
            </Reveal>
          </div>
        </section>

      </main>

      <WhatsAppButton />
      <Footer />
    </>
  );
}
