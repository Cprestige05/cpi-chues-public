import React, { useRef, useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { Link } from 'react-router-dom';
import { motion, useInView, useScroll, useTransform } from 'framer-motion';
import {
  BedDouble, Maximize2, ShieldCheck, Banknote, ArrowRight,
  CheckCircle2, Building2, Clock, Star, MapPin, Phone,
  ChevronDown, Home, Layers, ChevronRight
} from 'lucide-react';
import Header from '@/components/Header.jsx';
import Footer from '@/components/Footer.jsx';
import WhatsAppButton from '@/components/WhatsAppButton.jsx';
import pb from '@/lib/pocketbaseClient.js';
import { fadeUp, stagger, BURGUNDY, GOLD, GOLD_DARK, DARK, CREAM, HERO_OVERLAY } from '@/lib/motion.js';

/* ── Reveal ────────────────────────────────────────────────────────────── */
const Reveal = ({ children, className = '', delay = 0 }) => {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-50px' });
  return (
    <motion.div ref={ref} custom={delay} variants={fadeUp}
      initial="hidden" animate={inView ? 'visible' : 'hidden'} className={className}>
      {children}
    </motion.div>
  );
};

/* ── Villa catalogue data ─────────────────────────────────────────────── */
const VILLAS = [
  {
    slug: 'f3',
    typo: 'F3',
    pageKey: 'villa_F3',
    label: 'Villa F3',
    tag: 'Entrée de gamme',
    tagColor: BURGUNDY,
    rooms: '2 chambres',
    surface: '85 m²',
    level: 'Rez-de-chaussée',
    desc: 'Compacte et fonctionnelle, la Villa F3 offre tout le confort essentiel pour un premier accès à la propriété. Idéale pour les jeunes couples ou enseignants en début de carrière.',
    image: '',
    highlights: ['Séjour lumineux', '2 chambres', 'Terrasse couverte', 'Clôture + portail'],
  },
  {
    slug: 'f4',
    typo: 'F4',
    pageKey: 'villa_F4',
    label: 'Villa F4 RDC',
    tag: 'La plus demandée',
    tagColor: BURGUNDY,
    rooms: '3 chambres',
    surface: '110 m²',
    level: 'Plain-pied',
    desc: "Notre bestseller. Espace de vie généreux avec suite parentale et deux chambres enfants — parfaite pour une famille de 4 à 5 personnes vivant sur un seul niveau.",
    image: '',
    highlights: ['Suite parentale', '3 chambres', 'Double salon', 'Jardin privatif'],
    featured: true,
  },
  {
    slug: 'f4-r1',
    typo: 'F4_R1',
    pageKey: 'villa_F4_R1',
    label: 'Villa F4 R+1',
    tag: 'Premium',
    tagColor: BURGUNDY,
    rooms: '3 ch. + bureau',
    surface: '130 m²',
    level: 'Duplex — 2 niveaux',
    desc: 'Le summum du confort. Avec son étage, sa terrasse privative et son dressing, la F4 R+1 offre des espaces généreux et une vue dégagée pour les familles ambitieuses.',
    image: '',
    highlights: ['Terrasse à l\'étage', 'Dressing suite', '2 salles de bain', 'Finitions premium'],
  },
];

const INCLUDED = [
  { icon: ShieldCheck, label: 'Titre foncier',      desc: 'Propriété garantie par acte notarié' },
  { icon: Building2,   label: 'Clé en main',        desc: 'Livraison complète prête à habiter' },
  { icon: Banknote,    label: 'Financement bancaire',   desc: 'Accompagnement bancaire personnalisé' },
  { icon: MapPin,      label: 'Sites balisés',      desc: 'Zones urbanisées avec voirie' },
  { icon: Layers,      label: 'Viabilisé',          desc: 'Eau, électricité, assainissement' },
  { icon: Star,        label: 'Garantie',           desc: 'Suivi construction par CPI' },
];

const fmt = (n) => n ? new Intl.NumberFormat('fr-FR').format(n) : null;

/* ── Villa Card ───────────────────────────────────────────────────────── */
/* Strip CMS metadata markers (--- key: value ...) that may appear in description */
const cleanDesc = (raw) => {
  if (!raw) return '';
  // Remove everything from the first '---' separator onward
  const cut = raw.split('---')[0].trim();
  return cut || raw;
};

const VillaCard = ({ villa, prix, index, dyn = {} }) => {
  const tag        = dyn.card?.title       || villa.tag;
  const desc       = cleanDesc(dyn.card?.description) || villa.desc;
  const image      = dyn.card?.image_url   || villa.image;
  const highlights = dyn.highlights?.description
    ? dyn.highlights.description.split('\n').map(s => s.trim()).filter(Boolean)
    : villa.highlights;

  return (
    <Reveal delay={index * 0.1}>
      <Link to={`/villas/${villa.slug}`} className="block group">
        <motion.div
          whileHover={{ y: -6 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          className="bg-white rounded-3xl overflow-hidden shadow-lg h-full flex flex-col"
          style={{
            border: villa.featured ? `2px solid ${BURGUNDY}` : '1px solid #E2E6F0',
            boxShadow: villa.featured ? `0 8px 40px ${BURGUNDY}20` : undefined,
          }}>

          {/* Featured badge */}
          {villa.featured && (
            <div className="flex items-center justify-center gap-1.5 py-2 text-xs font-bold text-white uppercase tracking-widest"
              style={{ background: BURGUNDY }}>
              <Star size={11} fill="white" /> La plus populaire
            </div>
          )}

          {/* Image */}
          <div className="relative h-60 overflow-hidden">
            {image ? (
              <img src={image} alt={villa.label}
                width="600" height="400"
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" loading="lazy"/>
            ) : (
              <div className="w-full h-full flex items-center justify-center"
                style={{ background:`linear-gradient(135deg,${villa.tagColor}15,${villa.tagColor}30)` }}>
                <Home size={48} style={{ color:`${villa.tagColor}40` }}/>
              </div>
            )}
            <div className="absolute inset-0" style={{ background:'linear-gradient(to top,rgba(21,14,61,0.75) 0%,transparent 55%)' }}/>
            {/* Tag badge */}
            <div className="absolute top-4 left-4">
              <span className="px-3 py-1.5 rounded-xl text-xs font-bold text-white shadow-md"
                style={{ background:villa.tagColor }}>
                {tag}
              </span>
            </div>
            {/* Surface + niveau badges bottom */}
            <div className="absolute bottom-4 left-4 flex gap-2">
              <span className="flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold text-white bg-black/50 backdrop-blur-sm">
                <Maximize2 size={10}/> {villa.surface}
              </span>
              <span className="flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold text-white bg-black/50 backdrop-blur-sm">
                <BedDouble size={10}/> {villa.rooms}
              </span>
            </div>
          </div>

          {/* Content */}
          <div className="p-6 flex flex-col flex-1">
            <h3 className="text-xl font-bold mb-2" style={{ color: DARK }}>{villa.label}</h3>
            <p className="text-gray-500 text-sm leading-relaxed mb-4">{desc}</p>

            {/* Highlights */}
            <div className="flex flex-wrap gap-1.5 mb-5">
              {highlights.map((h, i) => (
                <span key={i} className="flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium border"
                  style={{ background:`${villa.tagColor}08`, color:villa.tagColor, borderColor:`${villa.tagColor}25` }}>
                  <CheckCircle2 size={10} className="flex-shrink-0"/> {h}
                </span>
              ))}
            </div>

            {/* Price */}
            {prix ? (
              <div className="mt-auto pt-4 border-t border-gray-100">
                <p className="text-xs text-gray-400 mb-0.5">Prix à partir de</p>
                <p className="text-2xl font-bold" style={{ color: DARK }}>
                  {fmt(prix)} <span className="text-sm font-normal text-gray-400">FCFA</span>
                </p>
              </div>
            ) : (
              <div className="mt-auto pt-4 border-t border-gray-100">
                <p className="text-sm text-gray-400 italic">Prix sur demande</p>
              </div>
            )}

            {/* CTA */}
            <motion.div
              whileHover={{ gap:'12px' }}
              className="flex items-center justify-between mt-4 py-3.5 px-5 rounded-2xl font-bold text-sm text-white transition-all shadow-lg"
              style={{ background:villa.tagColor, boxShadow:`0 4px 16px ${villa.tagColor}45` }}>
              <span>Voir la villa</span>
              <ChevronRight size={16} className="transition-transform duration-200 group-hover:translate-x-1.5"/>
            </motion.div>
          </div>
        </motion.div>
      </Link>
    </Reveal>
  );
};

/* ── Static décaissements fallback (4 tranches) ──────────────────────── */
const DECAISSEMENTS_FALLBACK = [
  { pct: '35%', label: '1ᵉʳ versement', desc: "À la signature du contrat et au démarrage du chantier — avance de démarrage", color: BURGUNDY },
  { pct: '30%', label: '2ᵉ versement',  desc: "Élévation des murs, poteaux, dalle et toiture — mise hors d'eau", color: BURGUNDY },
  { pct: '30%', label: '3ᵉ versement',  desc: "Seconde œuvre : menuiseries, plomberie, électricité et carrelage", color: BURGUNDY },
  { pct: '5%',  label: '4ᵉ versement',  desc: "À la remise des clés et réception définitive du logement", color: BURGUNDY },
];

/* ════════════════════════════════════════════════════════════════════════ */
export default function VillasPage() {
  const [prices, setPrices] = useState({});
  const [villaContent, setVillaContent] = useState({});
  const [decContent, setDecContent] = useState({});
  const [villaHeroImages, setVillaHeroImages] = useState({});  // { villa_F3: url, ... }
  const heroRef = useRef(null);
  const { scrollY } = useScroll();
  const heroY = useTransform(scrollY, [0, 500], [0, 100]);

  useEffect(() => {
    Promise.all([
      pb.collection('biens').getFullList({ $autoCancel: false }).catch(() => []),
      pb.collection('pages_content').getFullList({ filter: 'page_name = "villas"', sort: 'order', $autoCancel: false }).catch(() => []),
      pb.collection('pages_content').getFullList({ filter: 'page_name = "financement_cbao"', sort: 'order', $autoCancel: false }).catch(() => []),
      pb.collection('pages_content').getFullList({
        filter: '(page_name = "villa_F3" || page_name = "villa_F4" || page_name = "villa_F4_R1") && section_name = "hero"',
        $autoCancel: false,
      }).catch(() => []),
    ]).then(([biens, villaSections, decSections, heroSections]) => {
      const map = {};
      biens.forEach(b => {
        const k = b.typologie || b.typology || b.bienType;
        if (!map[k] || b.prix < map[k]) map[k] = b.prix;
      });
      setPrices(map);

      const vc = {};
      villaSections.forEach(s => { vc[s.section_name] = s; });
      setVillaContent(vc);

      const dc = {};
      decSections.forEach(s => { dc[s.section_name] = s; });
      setDecContent(dc);

      const hi = {};
      heroSections.forEach(r => { if (r.image_url) hi[r.page_name] = r.image_url; });
      setVillaHeroImages(hi);
    });
  }, []);

  // ── Badges "inclus dans chaque villa" pilotés par CMS (inclus_1…6) ──
  const resolvedIncluded = INCLUDED.map((fb, i) => {
    const rec = villaContent[`inclus_${i + 1}`];
    if (rec?.is_active === false) return null; // désactivé → masqué
    return { icon: fb.icon, label: rec?.title || fb.label, desc: rec?.description || fb.desc };
  }).filter(Boolean);

  return (
    <>
      <Helmet>
        <title>Villas enseignants Thiès — F3, F4, F4 R+1 | CPI</title>
        <meta name="description" content="Villas enseignants à Thiès — F3 dès 29,7M, F4 dès 35,4M, F4 R+1 dès 48,2M FCFA. Clé en main, titre foncier individuel, financement bancaire 25 ans." />
        <meta name="keywords" content="villa à vendre Thiès, villa enseignant Sénégal, villa clé en main Ngolfagnick, villa F3 Thiès, villa F4 Thiès, villa F4 R+1 Thiès, maison enseignant Sénégal, logement enseignant Dakar, logement enseignant Saint-Louis, logement enseignant Ziguinchor, achat villa fonctionnaire Sénégal, programme CHUES villa, titre foncier villa Sénégal, financement bancaire villa, villa programme Ngolfagnick" />
        <link rel="canonical" href="https://cpi-chues.com/villas" />
        <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="CPI Immobilier Sénégal" />
        <meta property="og:title" content="Villas pour enseignants — F3, F4, F4 R+1 clé en main | CPI CHUES" />
        <meta property="og:description" content="Villas clé en main à Ngolfagnick, Thiès pour les enseignants du Sénégal. F3 dès 29,7M, F4 dès 35,4M, F4 R+1 dès 48,2M FCFA. Titre foncier garanti." />
        <meta property="og:url" content="https://cpi-chues.com/villas" />
        <meta property="og:image" content="https://res.cloudinary.com/dhh5g4a2h/image/upload/f_auto,q_auto/v1776947849/Famille_africaine_devant_leur_maison_moderne_xobzb4.png" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="675" />
        <meta property="og:image:alt" content="Villa pour enseignants du Sénégal — Programme CPI CHUES Thiès" />
        <meta property="og:locale" content="fr_SN" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Villas pour enseignants — CPI CHUES Thiès Sénégal" />
        <meta name="twitter:description" content="F3 85m², F4 110m², F4 R+1 130m² clé en main à Thiès. Financement bancaire, titre foncier individuel." />
        <meta name="twitter:image" content="https://res.cloudinary.com/dhh5g4a2h/image/upload/f_auto,q_auto/v1776947849/Famille_africaine_devant_leur_maison_moderne_xobzb4.png" />
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Accueil', item: 'https://cpi-chues.com/' },
            { '@type': 'ListItem', position: 2, name: 'Villas pour enseignants', item: 'https://cpi-chues.com/villas' },
          ],
        })}</script>
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          name: 'Villas pour enseignants — Programme CPI CHUES Thiès',
          description: 'Catalogue des villas clé en main disponibles à Ngolfagnick, Thiès pour les enseignants membres CHUES.',
          url: 'https://cpi-chues.com/villas',
          itemListElement: [
            {
              '@type': 'ListItem', position: 1,
              item: {
                '@type': 'House',
                name: 'Villa F3 — 85 m² — 2 chambres',
                url: 'https://cpi-chues.com/villas/f3',
                description: 'Villa F3 clé en main 85 m², 2 chambres, séjour 20 m², cuisine, 2 SDB. Titre foncier individuel. Dès 29 700 000 FCFA.',
                image: 'https://images.unsplash.com/photo-1570129477492-45c003edd2be?q=80&w=1200',
                numberOfRooms: 2,
                floorSize: { '@type': 'QuantitativeValue', value: 85, unitCode: 'MTK' },
                offers: { '@type': 'Offer', price: '29700000', priceCurrency: 'XOF', availability: 'https://schema.org/InStock' },
              },
            },
            {
              '@type': 'ListItem', position: 2,
              item: {
                '@type': 'House',
                name: 'Villa F4 RDC — 110 m² — 3 chambres',
                url: 'https://cpi-chues.com/villas/f4',
                description: 'Villa F4 plain-pied 110 m², 3 chambres dont suite parentale, double séjour, jardin privatif. Dès 35 400 000 FCFA.',
                image: 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?q=80&w=1200',
                numberOfRooms: 3,
                floorSize: { '@type': 'QuantitativeValue', value: 110, unitCode: 'MTK' },
                offers: { '@type': 'Offer', price: '35400000', priceCurrency: 'XOF', availability: 'https://schema.org/InStock' },
              },
            },
            {
              '@type': 'ListItem', position: 3,
              item: {
                '@type': 'House',
                name: 'Villa F4 R+1 — 130 m² — 4 chambres',
                url: 'https://cpi-chues.com/villas/f4-r1',
                description: 'Villa F4 R+1 deux niveaux 130 m², 4 chambres, terrasse, idéale pour grande famille. Dès 48 200 000 FCFA.',
                image: 'https://images.unsplash.com/photo-1613490493576-7fde63acd811?q=80&w=1200',
                numberOfRooms: 4,
                floorSize: { '@type': 'QuantitativeValue', value: 130, unitCode: 'MTK' },
                offers: { '@type': 'Offer', price: '48200000', priceCurrency: 'XOF', availability: 'https://schema.org/InStock' },
              },
            },
          ],
        })}</script>
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: [
            { '@type': 'Question', name: 'Quel est le prix des villas pour enseignants à Thiès ?',
              acceptedAnswer: { '@type': 'Answer', text: 'Les villas CPI CHUES démarrent à 29 700 000 FCFA pour la Villa F3 (85 m²), 35 400 000 FCFA pour la Villa F4 RDC (110 m²) et 48 200 000 FCFA pour la Villa F4 R+1 (130 m²). Chaque villa est livrée clé en main avec titre foncier individuel.' }},
            { '@type': 'Question', name: 'Comment financer une villa enseignant avec la banque partenaire ?',
              acceptedAnswer: { '@type': 'Answer', text: "La banque partenaire propose l'offre AM SA KER : crédit immobilier à taux préférentiel avec prélèvement direct sur salaire, jusqu'à 25 ans. Un apport de 500 000 FCFA suffit pour réserver. Les enseignants membres CHUES sont prioritaires." }},
            { '@type': 'Question', name: 'Les villas sont-elles prêtes à habiter à la livraison ?',
              acceptedAnswer: { '@type': 'Answer', text: "Oui, toutes les villas CPI sont livrées clé en main : carrelage, peinture, menuiseries, sanitaires, branchements eau et électricité, clôture et portail. Aucun travaux à prévoir." }},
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
      <WhatsAppButton />

      <main id="main-content" tabIndex={-1} style={{ background: CREAM }}>

        {/* ── Hero ──────────────────────────────────────────────────────── */}
        <section ref={heroRef} className="relative min-h-[80vh] flex items-center overflow-hidden" style={{ background: DARK }}>
          {/* Parallax bg */}
          <motion.div
            className="absolute inset-0 scale-110 bg-cover bg-center"
            style={{
              backgroundImage: villaContent['hero_background']?.image_url ? `url(${villaContent['hero_background'].image_url})` : 'none',
              backgroundSize: 'cover', backgroundPosition: 'center', y: heroY,
            }}>
            <div className="absolute inset-0" style={{ background: HERO_OVERLAY }} />
          </motion.div>

          {/* Gold dot grid */}
          <div className="absolute inset-0 opacity-[0.04]"
            style={{ backgroundImage: 'radial-gradient(#D38918 1px, transparent 1px)', backgroundSize: '28px 28px' }} />

          <div className="relative max-w-7xl mx-auto px-5 sm:px-8 py-32 w-full">
            <motion.div variants={stagger} initial="hidden" animate="visible" className="max-w-3xl">
              <motion.span variants={fadeUp}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold mb-6"
                style={{ background: `${BURGUNDY}33`, border: `1px solid ${GOLD}44`, color: GOLD }}>
                <Home size={14} /> Catalogue Villas 2025
              </motion.span>

              <motion.h1 variants={fadeUp}
                className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-[1.1] mb-6">
                Des villas <span style={{ color: GOLD }}>clés en main</span><br />
                pour les enseignants
              </motion.h1>

              <motion.p variants={fadeUp} className="text-white/60 text-lg max-w-xl leading-relaxed mb-10">
                F3, F4 RDC ou F4 R+1 — choisissez la villa adaptée à votre famille avec un financement bancaire à taux préférentiel sur 25 ans.
              </motion.p>

              {/* KPIs */}
              <motion.div variants={fadeUp} className="flex flex-wrap gap-3">
                {[
                  { label: 'Types de villas', value: '3' },
                  { label: 'Financement bancaire', value: 'Préférentiel' },
                  { label: 'Durée max', value: '25 ans' },
                  { label: 'Clé en main', value: '100%' },
                ].map(({ label, value }) => (
                  <div key={label} className="px-5 py-3 rounded-xl text-center"
                    style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)' }}>
                    <p className="text-xl font-bold text-white">{value}</p>
                    <p className="text-[10px] text-white/70 uppercase tracking-wider mt-0.5">{label}</p>
                  </div>
                ))}
              </motion.div>
            </motion.div>
          </div>

          {/* Scroll cue */}
          <motion.div animate={{ y: [0, 8, 0] }} transition={{ repeat: Infinity, duration: 2 }}
            className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1">
            <span className="text-white/60 text-xs">Choisir ma villa</span>
            <ChevronDown size={16} className="text-white/60" />
          </motion.div>
        </section>

        {/* ── Villa cards ───────────────────────────────────────────────── */}
        <section className="py-20 px-5 sm:px-8" style={{ background: CREAM }}>
          <div className="max-w-7xl mx-auto">
            <Reveal className="text-center mb-14">
              <span className="inline-block px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest mb-4"
                style={{ background: `${BURGUNDY}15`, color: BURGUNDY }}>
                3 modèles disponibles
              </span>
              <h2 className="text-3xl sm:text-4xl font-bold mb-4" style={{ color: DARK }}>
                Choisissez votre villa
              </h2>
              <p className="text-gray-500 max-w-xl mx-auto leading-relaxed">
                Cliquez sur un modèle pour voir tous les détails, la galerie photos, le plan de financement et réserver.
              </p>
            </Reveal>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
              {VILLAS.filter(villa => {
                const rec = villaContent[`card_${villa.slug.replace('-', '_')}`];
                return rec?.is_active !== false; // masqué si l'admin désactive la carte
              }).map((villa, i) => {
                const cmsCard = villaContent[`card_${villa.slug.replace('-', '_')}`];
                const heroImg = villaHeroImages[villa.pageKey] || '';
                return (
                <VillaCard
                  key={villa.slug}
                  villa={{ ...villa, image: heroImg }}
                  prix={prices[villa.typo]}
                  index={i}
                  dyn={{
                    card: cmsCard ? { ...cmsCard, image_url: cmsCard.image_url || heroImg } : { image_url: heroImg },
                    highlights: villaContent[`card_${villa.slug.replace('-', '_')}_highlights`],
                  }}
                />
                );
              })}
            </div>

            {/* Compare CTA */}
            <Reveal className="text-center mt-10">
              <p className="text-gray-400 text-sm">
                Vous hésitez ?{' '}
                <a href="tel:+221338202507" className="font-semibold hover:underline" style={{ color: BURGUNDY }}>
                  Appelez un conseiller — +221 33 820 25 07
                </a>
              </p>
            </Reveal>
          </div>
        </section>

        {/* ── Included in all villas ────────────────────────────────────── */}
        <section className="py-20 px-5 sm:px-8" style={{ background: 'white' }}>
          <div className="max-w-6xl mx-auto">
            <Reveal className="text-center mb-12">
              <span className="inline-block px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest mb-4"
                style={{ background: `${GOLD}20`, color: GOLD_DARK }}>
                Inclus dans chaque villa
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold" style={{ color: DARK }}>
                Ce qui est compris dans votre achat
              </h2>
            </Reveal>

            <motion.div variants={stagger} initial="hidden" whileInView="visible" viewport={{ once: true, margin: '-40px' }}
              className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {resolvedIncluded.map((item, i) => (
                <motion.div key={i} variants={fadeUp} custom={i}
                  whileHover={{ y: -4, boxShadow: '0 8px 24px rgba(0,0,0,0.08)' }}
                  transition={{ duration: 0.2 }}
                  className="flex flex-col items-center text-center p-5 rounded-2xl border border-gray-100 bg-white">
                  <div className="p-2.5 rounded-xl mb-3" style={{ background: `${BURGUNDY}10` }}>
                    <item.icon size={18} style={{ color: BURGUNDY }} />
                  </div>
                  <div className="font-bold text-sm text-gray-800 mb-1">{item.label}</div>
                  <div className="text-xs text-gray-400 leading-relaxed">{item.desc}</div>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </section>

        {/* ── Décaissements ─────────────────────────────────────────────── */}
        <section className="py-20 px-5 sm:px-8" style={{ background: DARK }}>
          <div className="max-w-5xl mx-auto">
            <Reveal className="text-center mb-12">
              <span className="inline-block px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest mb-4"
                style={{ background: `${GOLD}20`, color: GOLD }}>
                Financement bancaire
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-white mb-3">
                Plan de décaissements
              </h2>
              <p className="text-white/50 text-sm max-w-lg mx-auto">
                Pour les villas, la banque partenaire vire les fonds en 4 tranches directement à CPI Immobilier selon l'avancement du chantier.
              </p>
            </Reveal>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {DECAISSEMENTS_FALLBACK.map((fallback, i) => {
                const key = `decaissement_${i + 1}`;
                const dyn = decContent[key];
                const rawTitle = dyn?.title || `${fallback.pct} — ${fallback.label}`;
                const pct = rawTitle.split('—')[0].trim();
                const labelText = rawTitle.includes('—') ? rawTitle.split('—').slice(1).join('—').trim() : fallback.label;
                const descText = dyn?.description || fallback.desc;
                return (
                  <Reveal key={i} delay={i * 0.1}>
                    <div className="p-7 rounded-2xl text-center"
                      style={{ background: 'rgba(255,255,255,0.05)', border: `1px solid ${fallback.color}33`, borderTop: `3px solid ${fallback.color}` }}>
                      <div className="text-5xl font-black mb-3" style={{ color: fallback.color }}>{pct}</div>
                      <div className="font-bold text-white mb-2">{labelText}</div>
                      <div className="text-sm text-white/50 leading-relaxed">{descText}</div>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── Programme context ─────────────────────────────────────────── */}
        <section className="py-16 px-5 sm:px-8" style={{ background: CREAM }}>
          <div className="max-w-4xl mx-auto">
            <Reveal>
              <div className="bg-white rounded-3xl p-8 shadow-sm flex items-start gap-5"
                style={{ border: `1px solid ${BURGUNDY}20` }}>
                <div className="w-12 h-12 rounded-xl flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                  style={{ background: '#E2231A' }}>CBAO</div>
                <div>
                  <p className="font-bold mb-2 text-lg" style={{ color: DARK }}>
                    Financement par nos banques partenaires
                  </p>
                  <p className="text-sm text-gray-600 leading-relaxed mb-3">
                    Programme réservé aux membres CHUES et au personnel de l'Éducation. Taux préférentiel négocié, durée jusqu'à <strong>25 ans</strong>, sans apport obligatoire. La banque partenaire libère les fonds en 4 tranches selon l'avancement certifié du chantier.
                  </p>
                  <Link to="/financement" className="inline-flex items-center gap-1.5 text-sm font-bold hover:underline" style={{ color: BURGUNDY }}>
                    En savoir plus sur le financement <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── CTA ───────────────────────────────────────────────────────── */}
        <section className="py-24 px-5 sm:px-8 relative overflow-hidden" style={{ background: DARK }}>
          <div className="absolute inset-0 opacity-30"
            style={{ background: `radial-gradient(ellipse at 50% 100%, ${BURGUNDY} 0%, transparent 65%)` }} />
          <div className="relative max-w-2xl mx-auto text-center">
            <Reveal>
              <h2 className="text-4xl font-bold text-white mb-5">
                Prêt à choisir votre villa ?
              </h2>
              <p className="text-white/60 mb-10 leading-relaxed">
                Déposez votre candidature en ligne. Notre équipe vous contacte sous 48h pour vous accompagner de l'inscription à la remise des clés.
              </p>
              <div className="flex flex-wrap gap-4 justify-center">
                <Link to="/inscription">
                  <motion.span whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                    className="inline-flex items-center gap-2 px-8 py-4 rounded-xl font-bold text-white cursor-pointer"
                    style={{ background: BURGUNDY, boxShadow: `0 8px 32px ${BURGUNDY}60` }}>
                    S'inscrire maintenant <ArrowRight size={17} />
                  </motion.span>
                </Link>
                <a href="tel:+221338202507">
                  <motion.span whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                    className="inline-flex items-center gap-2 px-8 py-4 rounded-xl font-bold text-white/80 cursor-pointer"
                    style={{ border: '1px solid rgba(255,255,255,0.2)' }}>
                    <Phone size={16} /> Parler à un conseiller
                  </motion.span>
                </a>
              </div>
            </Reveal>
          </div>
        </section>

      </main>

      <Footer />
    </>
  );
}
