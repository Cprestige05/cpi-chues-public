/**
 * LogementRegionPage — /logement-enseignant-[region]
 * Landing pages SEO longue traîne pour chaque région du Sénégal.
 * Ex : /logement-enseignant-dakar, /logement-enseignant-saint-louis, etc.
 */
import React, { useRef, useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { Link, useParams, Navigate } from 'react-router-dom';
import { motion, useInView } from 'framer-motion';
import {
  Home, CheckCircle2, ArrowRight, Banknote, ShieldCheck,
  Users, MapPin, Phone, UserPlus, FileText, KeyRound, Building2,
} from 'lucide-react';
import Header from '@/components/Header.jsx';
import Footer from '@/components/Footer.jsx';
import WhatsAppButton from '@/components/WhatsAppButton.jsx';
import { fadeUp, BURGUNDY, GOLD, DARK, CREAM } from '@/lib/motion.js';
import pb from '@/lib/pocketbaseClient.js';

/* ── Reveal ────────────────────────────────────────────────────────────────── */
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

/* ── Données par région ─────────────────────────────────────────────────────── */
const REGIONS = {
  dakar: {
    nom: 'Dakar',
    slug: 'dakar',
    enseignants: '42 000',
    intro: "Vous êtes enseignant à Dakar et souhaitez devenir propriétaire ? Le programme CPI × CHUES vous permet d'acquérir une villa clé en main ou une parcelle viabilisée à Ngolfagnick, Thiès — à seulement 70 km de Dakar — avec un financement bancaire adapté aux fonctionnaires de l'éducation nationale.",
    avantage: "Dakar, première région du Sénégal avec plus de 42 000 enseignants, est à 70 km de Thiès via l'autoroute A1. Un investissement immobilier idéal pour les enseignants dakarois cherchant à quitter le marché locatif.",
    cbao: "La banque partenaire dispose de nombreuses agences à Dakar (Plateau, Sacré-Cœur, Almadies, Grand-Yoff…) pour instruire votre dossier rapidement.",
    keywords: "logement enseignant Dakar, villa enseignant Dakar Sénégal, maison fonctionnaire Dakar, programme immobilier CHUES Dakar, acheter villa Dakar enseignant, crédit CBAO enseignant Dakar, terrain enseignant Dakar, propriété enseignant Dakar Thiès, villa F3 enseignant Dakar, villa F4 enseignant Dakar, villa F4 R+1 enseignant Dakar, prix villa enseignant Dakar, crédit immobilier enseignant Dakar, inscription CHUES Dakar, comment acheter villa Dakar enseignant, devenir propriétaire enseignant Dakar",
  },
  thies: {
    nom: 'Thiès',
    slug: 'thies',
    enseignants: '18 000',
    intro: "Vous êtes enseignant dans la région de Thiès ? Le programme CPI × CHUES est implanté à Ngolfagnick, en plein cœur de votre région. Villas clé en main F3, F4, F4 R+1 et parcelles viabilisées — à quelques kilomètres du centre-ville de Thiès.",
    avantage: "Thiès accueille le site du programme CPI : Ngolfagnick, à 5 km du centre-ville. Les enseignants thiessois bénéficient d'un emplacement idéal, au carrefour des routes nationales, proche des écoles, commerces et hôpitaux.",
    cbao: "L'agence bancaire partenaire de Thiès traite les dossiers de financement immobilier des enseignants. Nos conseillers CPI vous accompagnent directement sur place.",
    keywords: "logement enseignant Thiès, villa enseignant Thiès Sénégal, maison enseignant Thiès, programme CPI Thiès, acheter villa Thiès enseignant, Ngolfagnick enseignant, terrain Thiès enseignant, financement bancaire Thiès, villa F3 enseignant Thiès, villa F4 enseignant Thiès, villa F4 R+1 enseignant Thiès, prix villa enseignant Thiès, crédit immobilier enseignant Thiès, inscription CHUES Thiès, comment acheter villa Thiès enseignant, devenir propriétaire enseignant Thiès",
  },
  diourbel: {
    nom: 'Diourbel',
    slug: 'diourbel',
    enseignants: '14 000',
    intro: "Enseignant dans la région de Diourbel — Touba, Mbacké, Bambey — vous pouvez accéder au programme CPI × CHUES. Inscription 100 % en ligne, dossier de financement à l'agence de votre choix, et livraison clé en main à Ngolfagnick, Thiès.",
    avantage: "Diourbel compte plus de 14 000 enseignants. Le programme CPI est accessible depuis Diourbel via l'axe Diourbel–Thiès (environ 1h30). Un investissement patrimonial sécurisé, loin du marché locatif sous tension.",
    cbao: "Nos banques partenaires sont présentes à Diourbel, Touba et Mbacké pour traiter les dossiers de financement immobilier des enseignants.",
    keywords: "logement enseignant Diourbel, villa enseignant Diourbel Sénégal, maison fonctionnaire Diourbel, programme immobilier CHUES Diourbel, acheter villa Thiès enseignant Diourbel, crédit CBAO enseignant Diourbel, logement fonctionnaire Touba, villa F3 enseignant Diourbel, villa F4 enseignant Diourbel, villa F4 R+1 enseignant Diourbel, prix villa enseignant Diourbel, crédit immobilier enseignant Diourbel, inscription CHUES Diourbel, comment acheter villa Diourbel enseignant, devenir propriétaire enseignant Diourbel",
  },
  'saint-louis': {
    nom: 'Saint-Louis',
    slug: 'saint-louis',
    enseignants: '12 000',
    intro: "Vous enseignez à Saint-Louis ou dans sa région ? Le programme CPI × CHUES vous offre la possibilité de devenir propriétaire à Thiès — inscription en ligne depuis Saint-Louis, dossier de financement à l'agence locale, remise des clés à Ngolfagnick.",
    avantage: "Saint-Louis, ville historique et pôle éducatif majeur du Sénégal, compte plus de 12 000 enseignants. Investir à Thiès via le programme CPI CHUES, c'est sécuriser un patrimoine solide avec titre foncier individuel garanti.",
    cbao: "La banque partenaire dispose d'agences à Saint-Louis ville et dans les communes environnantes pour l'instruction de votre dossier de financement bancaire enseignant.",
    keywords: "logement enseignant Saint-Louis, villa enseignant Saint-Louis Sénégal, maison fonctionnaire Saint-Louis, programme immobilier CHUES Saint-Louis, acheter villa enseignant Saint-Louis, crédit CBAO enseignant Saint-Louis, propriété enseignant Saint-Louis Thiès, villa F3 enseignant Saint-Louis, villa F4 enseignant Saint-Louis, villa F4 R+1 enseignant Saint-Louis, prix villa enseignant Saint-Louis, crédit immobilier enseignant Saint-Louis, inscription CHUES Saint-Louis, comment acheter villa Saint-Louis enseignant, devenir propriétaire enseignant Saint-Louis",
  },
  kaolack: {
    nom: 'Kaolack',
    slug: 'kaolack',
    enseignants: '11 000',
    intro: "Enseignant à Kaolack, Nioro, Guinguinéo ? Le programme CPI × CHUES vous permet d'accéder à la propriété sans quitter votre poste. Inscription en ligne, financement bancaire depuis votre agence locale, livraison à Ngolfagnick, Thiès.",
    avantage: "Kaolack, carrefour commercial du Sénégal, compte plus de 11 000 enseignants. Le programme CPI CHUES offre une alternative solide au marché locatif de Kaolack avec un investissement immobilier sécurisé.",
    cbao: "La banque partenaire est implantée à Kaolack et Nioro du Rip. Vos démarches de financement immobilier enseignant peuvent se faire directement dans votre agence Kaolack.",
    keywords: "logement enseignant Kaolack, villa enseignant Kaolack Sénégal, maison fonctionnaire Kaolack, programme immobilier CHUES Kaolack, acheter villa enseignant Kaolack, crédit CBAO enseignant Kaolack, propriété enseignant Kaolack Thiès, villa F3 enseignant Kaolack, villa F4 enseignant Kaolack, villa F4 R+1 enseignant Kaolack, prix villa enseignant Kaolack, crédit immobilier enseignant Kaolack, inscription CHUES Kaolack, comment acheter villa Kaolack enseignant, devenir propriétaire enseignant Kaolack",
  },
  ziguinchor: {
    nom: 'Ziguinchor',
    slug: 'ziguinchor',
    enseignants: '8 000',
    intro: "Vous êtes enseignant en Casamance — Ziguinchor, Bignona, Oussouye ? Le programme CPI × CHUES est accessible depuis toutes les régions du Sénégal. Inscrivez-vous en ligne et constituez votre dossier de financement à l'agence de Ziguinchor.",
    avantage: "Les enseignants de Casamance peuvent investir dans un programme sécurisé à Thiès, loin de l'incertitude du marché immobilier local. Titre foncier individuel, bien livré clé en main, financement garanti par la banque partenaire.",
    cbao: "La banque partenaire est présente à Ziguinchor pour traiter les dossiers de financement immobilier. Nos conseillers vous accompagnent à distance par WhatsApp tout au long du processus.",
    keywords: "logement enseignant Ziguinchor, villa enseignant Casamance Sénégal, maison fonctionnaire Ziguinchor, programme immobilier CHUES Ziguinchor, acheter villa enseignant Ziguinchor, crédit CBAO enseignant Ziguinchor, logement enseignant Bignona, villa F3 enseignant Ziguinchor, villa F4 enseignant Ziguinchor, villa F4 R+1 enseignant Ziguinchor, prix villa enseignant Ziguinchor, crédit immobilier enseignant Ziguinchor, inscription CHUES Ziguinchor, comment acheter villa Ziguinchor enseignant, devenir propriétaire enseignant Ziguinchor",
  },
  louga: {
    nom: 'Louga',
    slug: 'louga',
    enseignants: '9 000',
    intro: "Enseignant dans la région de Louga — Linguère, Kébémer, Louga ville ? Accédez au programme CPI × CHUES depuis chez vous. Inscription en ligne, dossier de financement à l'agence Louga, propriété à Ngolfagnick, Thiès.",
    avantage: "La région de Louga, avec plus de 9 000 enseignants, est à environ 2h30 de Thiès. Le programme CPI CHUES constitue une opportunité unique de construction patrimoniale hors du marché locatif nord-sénégalais.",
    cbao: "Nos banques partenaires disposent d'agences à Louga pour instruire les dossiers de crédit immobilier des enseignants de la région.",
    keywords: "logement enseignant Louga, villa enseignant Louga Sénégal, maison fonctionnaire Louga, programme immobilier CHUES Louga, acheter villa enseignant Louga, crédit CBAO enseignant Louga, propriété enseignant Louga Thiès, logement enseignant Linguère, villa F3 enseignant Louga, villa F4 enseignant Louga, villa F4 R+1 enseignant Louga, prix villa enseignant Louga, crédit immobilier enseignant Louga, inscription CHUES Louga, comment acheter villa Louga enseignant, devenir propriétaire enseignant Louga",
  },
  fatick: {
    nom: 'Fatick',
    slug: 'fatick',
    enseignants: '7 000',
    intro: "Vous enseignez dans la région de Fatick — Fatick, Foundiougne, Gossas ? Le programme CPI × CHUES vous permet de devenir propriétaire à Thiès. Inscription en ligne, financement bancaire adapté, titre foncier individuel.",
    avantage: "La région de Fatick, pôle éducatif du Sine, compte plus de 7 000 enseignants. Investir dans le programme CPI CHUES à Ngolfagnick, c'est sécuriser un bien immobilier dans un site stratégique à 120 km de Fatick.",
    cbao: "La banque partenaire est présente à Fatick pour l'instruction de votre dossier de financement immobilier. Vos démarches se font depuis votre région, sans déplacement à Thiès.",
    keywords: "logement enseignant Fatick, villa enseignant Fatick Sénégal, maison fonctionnaire Fatick, programme immobilier CHUES Fatick, acheter villa enseignant Fatick, crédit CBAO enseignant Fatick, propriété enseignant Fatick Thiès, villa F3 enseignant Fatick, villa F4 enseignant Fatick, villa F4 R+1 enseignant Fatick, prix villa enseignant Fatick, crédit immobilier enseignant Fatick, inscription CHUES Fatick, comment acheter villa Fatick enseignant, devenir propriétaire enseignant Fatick",
  },
  kolda: {
    nom: 'Kolda',
    slug: 'kolda',
    enseignants: '6 000',
    intro: "Enseignant à Kolda, Vélingara, Médina Yoro Foulah ? Investissez dans votre avenir grâce au programme CPI × CHUES. Inscription 100 % en ligne depuis Kolda, financement bancaire, villa clé en main à Ngolfagnick, Thiès.",
    avantage: "La région de Kolda, en Haute-Casamance, compte plus de 6 000 enseignants. Le programme CPI CHUES offre aux enseignants du sud une opportunité d'investissement patrimonial sécurisé dans une zone en plein développement.",
    cbao: "La banque partenaire est implantée à Kolda pour le traitement des dossiers de financement immobilier des fonctionnaires. Nos conseillers vous accompagnent intégralement à distance.",
    keywords: "logement enseignant Kolda, villa enseignant Kolda Sénégal, maison fonctionnaire Kolda, programme immobilier CHUES Kolda, acheter villa enseignant Kolda, crédit CBAO enseignant Kolda, propriété enseignant Kolda Thiès, villa F3 enseignant Kolda, villa F4 enseignant Kolda, villa F4 R+1 enseignant Kolda, prix villa enseignant Kolda, crédit immobilier enseignant Kolda, inscription CHUES Kolda, comment acheter villa Kolda enseignant, devenir propriétaire enseignant Kolda",
  },
  tambacounda: {
    nom: 'Tambacounda',
    slug: 'tambacounda',
    enseignants: '5 000',
    intro: "Enseignant à Tambacounda, Bakel, Goudiry ou Koumpentoum ? Le programme CPI × CHUES est accessible depuis votre région. Inscription en ligne, dossier de financement à l'agence Tambacounda, propriété sécurisée à Thiès.",
    avantage: "Tambacounda, grande région de l'est sénégalais, compte plus de 5 000 enseignants. Acheter une villa à Thiès via le programme CPI CHUES est un choix stratégique pour constituer un patrimoine immobilier stable.",
    cbao: "Nos banques partenaires sont présentes à Tambacounda pour instruire les dossiers de financement immobilier enseignant. Nos équipes vous guident à distance via WhatsApp.",
    keywords: "logement enseignant Tambacounda, villa enseignant Tambacounda Sénégal, maison fonctionnaire Tambacounda, programme immobilier CHUES Tambacounda, crédit CBAO enseignant Tambacounda, propriété enseignant Thiès Tambacounda, villa F3 enseignant Tambacounda, villa F4 enseignant Tambacounda, villa F4 R+1 enseignant Tambacounda, prix villa enseignant Tambacounda, crédit immobilier enseignant Tambacounda, inscription CHUES Tambacounda, comment acheter villa Tambacounda enseignant, devenir propriétaire enseignant Tambacounda",
  },
  matam: {
    nom: 'Matam',
    slug: 'matam',
    enseignants: '5 000',
    intro: "Vous enseignez dans la région de Matam — Matam, Kanel, Ranérou ? Le programme CPI × CHUES vous ouvre l'accès à la propriété. Inscription en ligne, financement bancaire, villa ou parcelle à Ngolfagnick, Thiès.",
    avantage: "La région de Matam, au nord-est du Sénégal, compte plus de 5 000 enseignants. Investir dans le programme CPI CHUES à Thiès, c'est bâtir un patrimoine solide avec titre foncier individuel, quelle que soit la distance.",
    cbao: "La banque partenaire est présente dans la région de Matam pour le traitement de votre dossier de financement. L'ensemble de la procédure peut se faire à distance avec l'aide de nos conseillers.",
    keywords: "logement enseignant Matam, villa enseignant Matam Sénégal, maison fonctionnaire Matam, programme immobilier CHUES Matam, crédit CBAO enseignant Matam, propriété enseignant Matam Thiès, logement enseignant Kanel, villa F3 enseignant Matam, villa F4 enseignant Matam, villa F4 R+1 enseignant Matam, prix villa enseignant Matam, crédit immobilier enseignant Matam, inscription CHUES Matam, comment acheter villa Matam enseignant, devenir propriétaire enseignant Matam",
  },
  kaffrine: {
    nom: 'Kaffrine',
    slug: 'kaffrine',
    enseignants: '5 000',
    intro: "Enseignant dans la région de Kaffrine — Kaffrine, Birkelane, Koungheul, Malem-Hoddar ? Le programme CPI × CHUES vous permet d'acquérir un bien immobilier sécurisé à Thiès grâce au financement bancaire.",
    avantage: "La région de Kaffrine, jeune région du Sénégal, compte plus de 5 000 enseignants. Le programme CPI CHUES offre une voie concrète pour accéder à la propriété avec titre foncier individuel et financement bancaire dédié.",
    cbao: "Nos banques partenaires dispose d'une présence dans la région de Kaffrine pour accompagner les enseignants dans leurs démarches de financement immobilier.",
    keywords: "logement enseignant Kaffrine, villa enseignant Kaffrine Sénégal, maison fonctionnaire Kaffrine, programme immobilier CHUES Kaffrine, crédit CBAO enseignant Kaffrine, propriété enseignant Thiès Kaffrine, villa F3 enseignant Kaffrine, villa F4 enseignant Kaffrine, villa F4 R+1 enseignant Kaffrine, prix villa enseignant Kaffrine, crédit immobilier enseignant Kaffrine, inscription CHUES Kaffrine, comment acheter villa Kaffrine enseignant, devenir propriétaire enseignant Kaffrine",
  },
  sedhiou: {
    nom: 'Sédhiou',
    slug: 'sedhiou',
    enseignants: '4 000',
    intro: "Vous êtes enseignant dans la région de Sédhiou — Sédhiou, Bounkiling, Goudomp ? Rejoignez le programme CPI × CHUES depuis votre région. Inscription 100 % en ligne, financement bancaire, villa clé en main à Thiès.",
    avantage: "Sédhiou, région en plein développement de la Casamance, compte plus de 4 000 enseignants. Le programme CPI CHUES représente une opportunité unique d'investissement patrimonial sécurisé pour les enseignants du sud du Sénégal.",
    cbao: "La banque partenaire est présente dans la région de Sédhiou pour instruire les dossiers de financement immobilier des enseignants. Nos conseillers vous accompagnent intégralement à distance.",
    keywords: "logement enseignant Sédhiou, villa enseignant Sédhiou Sénégal, maison fonctionnaire Sédhiou, programme immobilier CHUES Sédhiou, crédit CBAO enseignant Sédhiou, propriété enseignant Thiès Sédhiou, logement enseignant Bounkiling, villa F3 enseignant Sédhiou, villa F4 enseignant Sédhiou, villa F4 R+1 enseignant Sédhiou, prix villa enseignant Sédhiou, crédit immobilier enseignant Sédhiou, inscription CHUES Sédhiou, comment acheter villa Sédhiou enseignant, devenir propriétaire enseignant Sédhiou",
  },
  kedougou: {
    nom: 'Kédougou',
    slug: 'kedougou',
    enseignants: '2 000',
    intro: "Enseignant dans la région de Kédougou — Kédougou, Saraya, Salémata ? Le programme CPI × CHUES est fait pour vous. Inscrivez-vous en ligne depuis Kédougou et accédez à la propriété avec le financement bancaire.",
    avantage: "Kédougou, à l'extrême est du Sénégal, compte plus de 2 000 enseignants. Le programme CPI CHUES permet aux enseignants de cette région éloignée de bâtir un patrimoine immobilier solide à Thiès, à travers une procédure 100 % en ligne.",
    cbao: "Nos banques partenaires sont présentes à Kédougou pour le traitement des dossiers de financement. Nos conseillers vous guident à distance via WhatsApp, de l'inscription à la signature notariale.",
    keywords: "logement enseignant Kédougou, villa enseignant Kédougou Sénégal, maison fonctionnaire Kédougou, programme immobilier CHUES Kédougou, crédit CBAO enseignant Kédougou, propriété enseignant Thiès Kédougou, villa F3 enseignant Kédougou, villa F4 enseignant Kédougou, villa F4 R+1 enseignant Kédougou, prix villa enseignant Kédougou, crédit immobilier enseignant Kédougou, inscription CHUES Kédougou, comment acheter villa Kédougou enseignant, devenir propriétaire enseignant Kédougou",
  },
};

/* ── Offres villas ──────────────────────────────────────────────────────────── */
const VILLAS = [
  { slug: 'f3',   label: 'Villa F3',     surface: '85 m²',  chambres: 2, prix: '29 700 000 FCFA', tag: 'Entrée de gamme', color: '#6366f1' },
  { slug: 'f4',   label: 'Villa F4 RDC', surface: '110 m²', chambres: 3, prix: '35 400 000 FCFA', tag: 'La plus demandée', color: BURGUNDY },
  { slug: 'f4-r1', label: 'Villa F4 R+1', surface: '130 m²', chambres: 4, prix: '48 200 000 FCFA', tag: 'Grande famille', color: '#0f766e' },
];

const STEPS = [
  { icon: UserPlus,   n: '1', title: 'Inscription',  desc: 'Créez votre dossier en ligne en 5 minutes depuis n\'importe quelle région du Sénégal.' },
  { icon: FileText,   n: '2', title: 'Dossier de financement', desc: 'Nos conseillers vous accompagnent pour constituer votre dossier de financement bancaire.' },
  { icon: ShieldCheck, n: '3', title: 'Réservation', desc: 'Versez 500 000 FCFA pour bloquer votre bien. Un contrat de réservation est signé immédiatement.' },
  { icon: KeyRound,   n: '4', title: 'Livraison',    desc: 'Recevez vos clés et votre titre foncier individuel par acte notarié à Ngolfagnick, Thiès.' },
];

/* ════════════════════════════════════════════════════════════════════════════ */
export default function LogementRegionPage({ region: regionProp }) {
  const { region: regionParam } = useParams();
  const region = regionProp || regionParam;
  const [heroImg, setHeroImg] = useState('https://res.cloudinary.com/dhh5g4a2h/image/upload/f_auto,q_auto/v1776947849/Famille_africaine_devant_leur_maison_moderne_xobzb4.png');

  const data = REGIONS[region];

  // Rediriger vers la page pilier si la région n'est pas reconnue
  if (!data) return <Navigate to="/logement-enseignant-senegal" replace />;

  const canonicalUrl = `https://cpi-chues.com/logement-enseignant-${data.slug}`;
  const pageTitle = `Logement Enseignant ${data.nom} : Villa F3, F4 & Parcelle CHUES Thiès`;
  const metaDesc = `Programme immobilier CPI × CHUES pour les ${data.enseignants} enseignants de ${data.nom} : villas F3, F4, F4 R+1 et parcelles viabilisées à Thiès. Financement bancaire, titre foncier individuel garanti. Membres CHUES prioritaires.`;

  const faqItems = [
    { q: `Je suis enseignant à ${data.nom} — puis-je accéder au programme CPI CHUES ?`, a: `Absolument. Le programme CPI × CHUES est ouvert à tous les enseignants membres CHUES du Sénégal, quelle que soit leur région d'affectation. L'inscription se fait entièrement en ligne depuis ${data.nom}. Le bien se situe à Ngolfagnick, Thiès.` },
    { q: `Comment constituer mon dossier de financement depuis ${data.nom} ?`, a: `${data.cbao} Vous pouvez également soumettre votre dossier via notre plateforme en ligne — nos conseillers relayent votre dossier à la banque partenaire de votre choix.` },
    { q: 'Quel est le prix des villas du programme CPI CHUES ?', a: 'Les villas démarrent à 29 700 000 FCFA pour la Villa F3 (85 m², 2 chambres), 35 400 000 FCFA pour la Villa F4 RDC (110 m², 3 chambres), et 48 200 000 FCFA pour la Villa F4 R+1 (130 m², 4 chambres). Parcelles dès 8 500 000 FCFA.' },
    { q: 'Le titre foncier est-il individuel et sécurisé ?', a: "Oui. Chaque acquéreur reçoit un titre foncier individuel établi par acte notarié. C'est la garantie fondamentale du programme CPI : votre propriété est sécurisée légalement et transmissible à vos héritiers." },
    { q: 'Puis-je visiter les villas sans me déplacer à Thiès ?', a: "CPI peut vous envoyer une visite vidéo en direct par WhatsApp si vous ne pouvez pas vous déplacer. Le chantier est aussi suivi depuis votre tableau de bord personnel avec photos et vidéos à chaque étape de la construction." },
  ];

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqItems.map(({ q, a }) => ({
      '@type': 'Question', name: q,
      acceptedAnswer: { '@type': 'Answer', text: a },
    })),
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Accueil', item: 'https://cpi-chues.com/' },
      { '@type': 'ListItem', position: 2, name: 'Logement enseignant Sénégal', item: 'https://cpi-chues.com/logement-enseignant-senegal' },
      { '@type': 'ListItem', position: 3, name: `Logement enseignant ${data.nom}`, item: canonicalUrl },
    ],
  };

  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: pageTitle,
    description: metaDesc,
    url: canonicalUrl,
    image: [heroImg],
    author: { '@type': 'Organization', name: 'CPI — Compagnie Prestige Immobilier' },
    publisher: {
      '@type': 'Organization',
      name: 'CPI CHUES',
      logo: { '@type': 'ImageObject', url: 'https://cpi-chues.com/logos/cpi-logo.png' },
    },
    datePublished: '2026-06-01',
    dateModified: '2026-06-01',
    about: { '@type': 'Place', name: `Région de ${data.nom}, Sénégal` },
  };

  const orgJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': 'https://cpi-chues.com/#organization',
    name: 'CPI — Compagnie Prestige Immobilier',
    url: 'https://cpi-chues.com',
    logo: { '@type': 'ImageObject', url: 'https://cpi-chues.com/logos/cpi-logo.png', width: 512, height: 512 },
    telephone: '+221776649400',
    email: 'cpi@cpi-immobilier.com',
    address: { '@type': 'PostalAddress', streetAddress: 'Route de Ngor, Lot N°8', addressLocality: 'Dakar', addressCountry: 'SN' },
    sameAs: ['https://cpi.sn', 'https://fr-fr.facebook.com/immobilierCPI/'],
  };

  return (
    <>
      <Helmet>
        <title>{pageTitle}</title>
        <meta name="description" content={metaDesc} />
        <meta name="keywords" content={data.keywords} />
        <link rel="canonical" href={canonicalUrl} />
        <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
        <meta property="og:type" content="article" />
        <meta property="og:site_name" content="CPI Immobilier Sénégal" />
        <meta property="og:locale" content="fr_SN" />
        <meta property="og:title" content={pageTitle} />
        <meta property="og:description" content={metaDesc} />
        <meta property="og:url" content={canonicalUrl} />
        <meta property="og:image" content={heroImg} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content={`Programme logement enseignant ${data.nom} — CPI CHUES Thiès`} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={pageTitle} />
        <meta name="twitter:description" content={metaDesc} />
        <meta name="twitter:image" content={heroImg} />
        <script type="application/ld+json">{JSON.stringify(faqJsonLd)}</script>
        <script type="application/ld+json">{JSON.stringify(breadcrumbJsonLd)}</script>
        <script type="application/ld+json">{JSON.stringify(articleJsonLd)}</script>
        <script type="application/ld+json">{JSON.stringify(orgJsonLd)}</script>
      </Helmet>

      <Header />

      <main id="main-content" tabIndex={-1}>

        {/* ── Hero ─────────────────────────────────────────────────────────── */}
        <section className="relative overflow-hidden pt-28 pb-16 px-5 sm:px-8"
          style={{ background: `linear-gradient(135deg, ${DARK} 0%, #3a0f1f 100%)` }}>
          <div className="absolute inset-0 opacity-10"
            style={{ backgroundImage: `url(${heroImg})`, backgroundSize: 'cover', backgroundPosition: 'center' }} />
          <div className="relative max-w-4xl mx-auto text-center text-white">
            <Reveal>
              <span className="inline-block px-4 py-1 rounded-full text-xs font-semibold mb-4 tracking-widest uppercase"
                style={{ background: GOLD + '22', color: GOLD, border: `1px solid ${GOLD}44` }}>
                Programme CHUES × CPI — Région {data.nom}
              </span>
              <h1 className="text-3xl sm:text-5xl font-extrabold leading-tight mb-5">
                Logement enseignant<br className="hidden sm:block" /> à {data.nom}
              </h1>
              <p className="text-lg sm:text-xl text-white/80 max-w-2xl mx-auto mb-8 leading-relaxed">
                {data.intro}
              </p>
              <div className="flex flex-wrap gap-4 justify-center">
                <Link to="/inscription"
                  className="inline-flex items-center gap-2 px-7 py-4 rounded-full font-bold text-sm shadow-lg transition-transform hover:scale-105"
                  style={{ background: GOLD, color: DARK, boxShadow: `0 8px 32px ${GOLD}60` }}>
                  <UserPlus size={16} /> Je m'inscris depuis {data.nom}
                </Link>
                <Link to="/villas"
                  className="inline-flex items-center gap-2 px-7 py-4 rounded-full font-semibold text-sm border border-white/30 text-white hover:bg-white/10 transition-colors">
                  <Home size={16} /> Voir les villas
                </Link>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Avantage région ──────────────────────────────────────────────── */}
        <section className="py-14 px-5 sm:px-8 bg-white">
          <div className="max-w-4xl mx-auto">
            <Reveal>
              <h2 className="text-2xl sm:text-3xl font-bold mb-4" style={{ color: DARK }}>
                Pourquoi les enseignants de {data.nom} choisissent le programme CPI CHUES ?
              </h2>
              <p className="text-gray-600 leading-relaxed mb-6">{data.avantage}</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { icon: Users,       label: 'Enseignants', val: data.enseignants },
                  { icon: ShieldCheck, label: 'Titre foncier', val: 'Individuel' },
                  { icon: Banknote,    label: 'Financement', val: 'Jusqu\'à 25 ans' },
                  { icon: Home,        label: 'Inscription', val: '100 % en ligne' },
                ].map(({ icon: Icon, label, val }) => (
                  <div key={label} className="rounded-2xl p-4 text-center border border-gray-100 shadow-sm">
                    <Icon size={22} className="mx-auto mb-2" style={{ color: BURGUNDY }} />
                    <div className="font-bold text-sm" style={{ color: DARK }}>{val}</div>
                    <div className="text-xs text-gray-400 mt-0.5">{label}</div>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Villas ───────────────────────────────────────────────────────── */}
        <section className="py-14 px-5 sm:px-8" style={{ background: CREAM }}>
          <div className="max-w-5xl mx-auto">
            <Reveal>
              <h2 className="text-2xl sm:text-3xl font-bold text-center mb-2" style={{ color: DARK }}>
                Villas disponibles pour les enseignants de {data.nom}
              </h2>
              <p className="text-center text-gray-500 mb-10 text-sm">
                3 typologies clé en main à Ngolfagnick, Thiès — financement bancaire disponible
              </p>
            </Reveal>
            <div className="grid sm:grid-cols-3 gap-6">
              {VILLAS.map((v, i) => (
                <Reveal key={v.slug} delay={i * 0.08}>
                  <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col">
                    <div className="p-5 flex-1">
                      <span className="inline-block px-2 py-0.5 rounded-full text-xs font-bold text-white mb-3"
                        style={{ background: v.color }}>{v.tag}</span>
                      <h3 className="font-bold text-lg mb-1" style={{ color: DARK }}>{v.label}</h3>
                      <p className="text-sm text-gray-400 mb-3">{v.surface} · {v.chambres} chambres</p>
                      <p className="font-bold text-lg" style={{ color: BURGUNDY }}>{v.prix}</p>
                    </div>
                    <div className="px-5 pb-5">
                      <Link to={`/villas/${v.slug}`}
                        className="flex items-center justify-center gap-2 w-full py-3 rounded-xl text-sm font-bold text-white transition-all"
                        style={{ background: v.color }}>
                        Voir la {v.label} <ArrowRight size={14} />
                      </Link>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
            <Reveal className="text-center mt-8">
              <Link to="/parcelles"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border font-semibold text-sm transition-colors hover:bg-gray-50"
                style={{ borderColor: BURGUNDY, color: BURGUNDY }}>
                Voir aussi les parcelles viabilisées dès 8 500 000 FCFA <ArrowRight size={14} />
              </Link>
            </Reveal>
          </div>
        </section>

        {/* ── Financement bancaire ─────────────────────────────────────────────── */}
        <section className="py-14 px-5 sm:px-8 bg-white">
          <div className="max-w-4xl mx-auto">
            <Reveal>
              <h2 className="text-2xl sm:text-3xl font-bold mb-4" style={{ color: DARK }}>
                Financement bancaire pour les enseignants de {data.nom}
              </h2>
              <p className="text-gray-600 leading-relaxed mb-6">{data.cbao}</p>
              <div className="grid sm:grid-cols-3 gap-4 mb-6">
                {[
                  { label: "Durée max", val: '25 ans' },
                  { label: 'Apport', val: '500 000 FCFA' },
                  { label: 'Frais CPI', val: 'Aucun' },
                ].map(({ label, val }) => (
                  <div key={label} className="rounded-2xl p-5 text-center border border-gray-100">
                    <div className="font-extrabold text-2xl mb-1" style={{ color: BURGUNDY }}>{val}</div>
                    <div className="text-xs text-gray-400">{label}</div>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-3">
                <Link to="/financement"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold text-white"
                  style={{ background: BURGUNDY }}>
                  Détails du financement bancaire <ArrowRight size={14} />
                </Link>
                <Link to="/simulateur"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold border"
                  style={{ borderColor: BURGUNDY, color: BURGUNDY }}>
                  Simulateur de crédit
                </Link>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Étapes ───────────────────────────────────────────────────────── */}
        <section className="py-14 px-5 sm:px-8" style={{ background: CREAM }}>
          <div className="max-w-4xl mx-auto">
            <Reveal>
              <h2 className="text-2xl sm:text-3xl font-bold text-center mb-10" style={{ color: DARK }}>
                4 étapes pour devenir propriétaire depuis {data.nom}
              </h2>
            </Reveal>
            <div className="grid sm:grid-cols-4 gap-6">
              {STEPS.map(({ icon: Icon, n, title, desc }, i) => (
                <Reveal key={n} delay={i * 0.08}>
                  <div className="text-center">
                    <div className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3 text-white font-bold"
                      style={{ background: BURGUNDY }}>{n}</div>
                    <h3 className="font-bold mb-1 text-sm" style={{ color: DARK }}>{title}</h3>
                    <p className="text-xs text-gray-500 leading-relaxed">{desc}</p>
                  </div>
                </Reveal>
              ))}
            </div>
            <Reveal className="text-center mt-10">
              <Link to="/comment-ca-marche"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold text-white"
                style={{ background: BURGUNDY }}>
                Voir le processus complet <ArrowRight size={14} />
              </Link>
            </Reveal>
          </div>
        </section>

        {/* ── FAQ région ───────────────────────────────────────────────────── */}
        <section className="py-14 px-5 sm:px-8 bg-white">
          <div className="max-w-3xl mx-auto">
            <Reveal>
              <h2 className="text-2xl sm:text-3xl font-bold mb-8 text-center" style={{ color: DARK }}>
                Questions fréquentes — enseignants de {data.nom}
              </h2>
            </Reveal>
            <div className="space-y-3">
              {faqItems.map(({ q, a }, i) => (
                <FaqItem key={i} question={q} answer={a} />
              ))}
            </div>
          </div>
        </section>

        {/* ── Maillage interne — autres régions ────────────────────────────── */}
        <section className="py-12 px-5 sm:px-8" style={{ background: CREAM }}>
          <div className="max-w-5xl mx-auto">
            <Reveal>
              <h2 className="text-lg font-bold mb-6 text-center" style={{ color: DARK }}>
                Programme disponible dans toutes les régions du Sénégal
              </h2>
              <div className="flex flex-wrap gap-2 justify-center">
                {Object.values(REGIONS).filter(r => r.slug !== data.slug).map(r => (
                  <Link key={r.slug} to={`/logement-enseignant-${r.slug}`}
                    className="px-4 py-2 rounded-full text-xs font-semibold border transition-colors hover:bg-white"
                    style={{ borderColor: GOLD + '66', color: DARK }}>
                    {r.nom}
                  </Link>
                ))}
              </div>
              <div className="text-center mt-6">
                <Link to="/logement-enseignant-senegal"
                  className="text-sm font-semibold underline"
                  style={{ color: BURGUNDY }}>
                  ← Retour au guide complet logement enseignant Sénégal
                </Link>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── CTA final ────────────────────────────────────────────────────── */}
        <section className="py-16 px-5 sm:px-8 text-white text-center"
          style={{ background: `linear-gradient(135deg, ${DARK}, #3a0f1f)` }}>
          <Reveal>
            <h2 className="text-2xl sm:text-3xl font-extrabold mb-3">
              Prêt à devenir propriétaire depuis {data.nom} ?
            </h2>
            <p className="text-white/70 mb-8 max-w-xl mx-auto">
              {data.enseignants} enseignants dans votre région. Rejoignez ceux qui ont déjà franchi le pas.
              Inscription gratuite, sans engagement, en 5 minutes.
            </p>
            <div className="flex flex-wrap gap-4 justify-center">
              <Link to="/inscription"
                className="inline-flex items-center gap-2 px-8 py-4 rounded-full font-bold text-sm transition-transform hover:scale-105"
                style={{ background: GOLD, color: DARK }}>
                <UserPlus size={16} /> S'inscrire maintenant — Gratuit
              </Link>
              <a href="https://wa.me/221776649400" target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-8 py-4 rounded-full font-semibold text-sm border border-white/30 hover:bg-white/10 transition-colors">
                <Phone size={16} /> WhatsApp +221 77 664 94 00
              </a>
            </div>
          </Reveal>
        </section>

      </main>

      <Footer />
      <WhatsAppButton />
    </>
  );
}

/* ── FAQ Item ──────────────────────────────────────────────────────────────── */
function FaqItem({ question, answer }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
      <button onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left font-semibold text-sm"
        style={{ color: DARK }}>
        {question}
        <span className="shrink-0 text-lg" style={{ color: BURGUNDY }}>{open ? '−' : '+'}</span>
      </button>
      {open && (
        <div className="px-5 pb-4 text-sm text-gray-600 leading-relaxed border-t border-gray-50">
          {answer}
        </div>
      )}
    </div>
  );
}
