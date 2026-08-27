
import React, { useState, useEffect, useRef } from 'react';
import { Helmet } from 'react-helmet';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence, useInView, useScroll, useTransform } from 'framer-motion';
import {
  ClipboardCheck,
  FileText,
  ShieldCheck,
  FileSignature,
  HardHat,
  Key,
  Clock,
  ArrowRight,
} from 'lucide-react';
import Header from '@/components/Header.jsx';
import Footer from '@/components/Footer.jsx';
import WhatsAppButton from '@/components/WhatsAppButton.jsx';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import pb from '@/lib/pocketbaseClient.js';
import { HERO_OVERLAY } from '@/lib/motion.js';

/* ── Data ── */
const steps = [
  {
    id: 1,
    title: 'Inscription en ligne',
    icon: ClipboardCheck,
    duration: 'Immédiat',
    details: [
      "Vérification de l'adhésion CHUES",
      'Création de votre compte personnel',
      'Choix du type de bien (Parcelle ou Villa)',
      'Soumission de la demande initiale',
    ],
  },
  {
    id: 2,
    title: 'Constitution du dossier',
    icon: FileText,
    duration: '1 à 2 semaines',
    details: [
      'Copie de la CNI ou du Passeport',
      'Certificat de résidence',
      '3 derniers bulletins de salaire',
      'Accréditif CHUES',
    ],
  },
  {
    id: 3,
    title: 'Validation et transmission bancaire',
    icon: ShieldCheck,
    duration: '2 à 4 semaines',
    details: [
      "Validation des pièces par l'équipe CPI",
      'Transmission sécurisée à la banque partenaire',
      "Étude de capacité de financement (Offre AM SA KER)",
      'Décision de la banque partenaire',
      'Note : CPI ne perçoit aucun paiement. La banque partenaire prélève 1% de frais de dossier.',
    ],
  },
  {
    id: 4,
    title: 'Signature du contrat',
    icon: FileSignature,
    duration: '1 à 2 semaines',
    details: [
      'Virement de la banque partenaire directement à CPI Immobilier',
      'Signature du contrat de crédit avec la banque partenaire',
      'Dépôt du contrat de réservation',
      'Remise du reçu de paiement',
      "Délivrance de l'attestation de vente",
    ],
  },
  {
    id: 5,
    title: 'Suivi de chantier',
    icon: HardHat,
    duration: 'Selon le projet',
    details: [
      'Démarrage officiel des travaux',
      'Suivi en temps réel depuis le tableau de bord',
      'Photos aux étapes clés (fondations, murs, toiture, finitions)',
      'Notifications automatiques à chaque avancée',
      '7 phases de construction documentées',
    ],
  },
  {
    id: 6,
    title: 'Livraison et remise des clés',
    icon: Key,
    duration: "À l'achèvement",
    details: [
      'Visite officielle de réception',
      'Vérification de la conformité du bien',
      'Remise officielle des clés',
      'Accompagnement et support post-livraison',
    ],
  },
];

const faqs = [
  {
    question: 'Dois-je payer des frais pour déposer mon dossier sur CPI ?',
    answer:
      'Non, le dépôt de dossier sur la plateforme CPI est totalement gratuit. Cependant, si votre financement est approuvé, la banque partenaire prélève directement 1% de frais de dossier sur le montant accordé.',
  },
  {
    question: 'Combien de temps prend le processus complet ?',
    answer:
      "Le processus complet prend généralement entre 18 et 36 mois. La phase administrative (validation et financement) dure environ 4 à 8 semaines, suivie de la phase de construction.",
  },
  {
    question: "Comment suivre l'avancement de mon chantier ?",
    answer:
      "Vous disposez d'un tableau de bord personnel avec une timeline en temps réel. Vous y recevrez des notifications automatiques et des photos à chaque étape clé de la construction.",
  },
  {
    question: 'Que se passe-t-il si la banque partenaire refuse mon financement ?',
    answer:
      "Votre dossier reste actif chez CPI. Nous vous accompagnons pour explorer d'autres options, comme un financement sur fonds propres ou une nouvelle soumission ultérieure.",
  },
  {
    question: "Puis-je m'inscrire si je suis enseignant en diaspora ?",
    answer:
      "Absolument. Le passeport est accepté à la place de la CNI, ainsi qu'un justificatif de domicile étranger. Notre équipe est disponible via WhatsApp pour vous assister à distance.",
  },
  {
    question: 'Que se passe-t-il en cas de retard de livraison ?',
    answer:
      "Nos contrats incluent des clauses de livraison strictes. En cas de retard non justifié, des pénalités s'appliquent conformément à la législation sénégalaise en vigueur.",
  },
];

/* ── Animated step number (count up) ── */
const CountUpNumber = ({ n, inView }) => {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    if (!inView) return;
    let start = 0;
    const duration = 600;
    const step = Math.ceil(duration / (n * 16));
    const timer = setInterval(() => {
      start += 1;
      setDisplay(start);
      if (start >= n) clearInterval(timer);
    }, step);
    return () => clearInterval(timer);
  }, [inView, n]);
  return <span>{display}</span>;
};

/* ── Single timeline step ── */
const TimelineStep = ({ step, index }) => {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-100px' });
  const isEven = index % 2 === 0;
  const Icon = step.icon;

  return (
    <div ref={ref} className="relative flex flex-col md:flex-row items-center gap-8 md:gap-0">

      {/* Content card — alternates left/right */}
      <motion.div
        className={`md:w-[calc(50%-3rem)] w-full relative z-10 ${isEven ? 'md:order-1 md:pr-12' : 'md:order-3 md:pl-12'}`}
        initial={{ opacity: 0, x: isEven ? -60 : 60 }}
        animate={inView ? { opacity: 1, x: 0 } : {}}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="bg-white p-8 md:p-10 rounded-3xl shadow-xl border border-[#E2E6F0] relative overflow-hidden group hover:border-[#D38918]/50 transition-colors">
          {/* Giant background number */}
          <div className="absolute -right-4 -bottom-8 text-[150px] font-display font-bold text-[#1400FF] opacity-5 select-none pointer-events-none leading-none">
            {step.id}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-6 mb-8 relative z-10">
            <motion.div
              className="w-16 h-16 rounded-2xl bg-[#1400FF] text-white flex items-center justify-center shrink-0 shadow-lg cursor-pointer"
              whileHover={{ rotate: [0, -15, 15, -8, 8, 0], scale: 1.1, transition: { duration: 0.5 } }}
            >
              <Icon className="w-8 h-8" />
            </motion.div>
            <div>
              <h3 className="text-3xl font-display font-bold text-gray-900 mb-2">{step.title}</h3>
              <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#D38918]/20 text-[#1400FF] text-sm font-bold">
                <Clock size={14} /> {step.duration}
              </span>
            </div>
          </div>

          <ul className="space-y-4 relative z-10">
            {step.details.map((detail, idx) => (
              <motion.li
                key={idx}
                className="text-base text-gray-600 flex items-start gap-3"
                initial={{ opacity: 0, x: 10 }}
                animate={inView ? { opacity: 1, x: 0 } : {}}
                transition={{ delay: 0.25 + idx * 0.07, duration: 0.4 }}
              >
                <div className="w-2 h-2 rounded-full bg-[#D38918] mt-2 shrink-0" />
                <span className="leading-relaxed">{detail}</span>
              </motion.li>
            ))}
          </ul>
        </div>
      </motion.div>

      {/* Center bubble with count-up */}
      <motion.div
        className="md:order-2 relative z-20 flex shrink-0 w-20 h-20 rounded-full bg-[#1400FF] text-white shadow-2xl border-4 border-[#F4F6FB] items-center justify-center"
        initial={{ scale: 0, opacity: 0 }}
        animate={inView ? { scale: 1, opacity: 1 } : {}}
        transition={{ type: 'spring', stiffness: 280, damping: 18, delay: 0.15 }}
      >
        <span className="text-3xl font-display font-bold text-[#D38918]">
          <CountUpNumber n={step.id} inView={inView} />
        </span>
      </motion.div>

      {/* Empty spacer for alternating layout */}
      <div className={`hidden md:block md:w-[calc(50%-3rem)] ${isEven ? 'md:order-3' : 'md:order-1'}`} />
    </div>
  );
};

/* ── Animated vertical connecting line ── */
const AnimatedLine = () => {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start center', 'end center'] });
  const scaleY = useTransform(scrollYProgress, [0, 1], [0, 1]);

  return (
    <div ref={ref} className="hidden md:block absolute left-1/2 top-0 bottom-0 w-1 -translate-x-1/2 overflow-hidden">
      {/* Track line */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#D38918]/10 via-[#D38918]/20 to-[#D38918]/10 rounded-full" />
      {/* Animated fill */}
      <motion.div
        className="absolute top-0 left-0 right-0 origin-top rounded-full bg-gradient-to-b from-[#D38918] to-[#1400FF]"
        style={{ scaleY, height: '100%' }}
      />
    </div>
  );
};

/* ── Letter-by-letter title ── */
const AnimatedTitle = ({ text, className }) => {
  const words = text.split(' ');
  return (
    <motion.h1
      className={className}
      initial="hidden"
      animate="visible"
      variants={{ visible: { transition: { staggerChildren: 0.08 } } }}
    >
      {words.map((word, wi) => (
        <span key={wi} className="inline-block overflow-hidden mr-3 md:mr-4">
          <motion.span
            className="inline-block"
            variants={{
              hidden: { y: '110%', opacity: 0 },
              visible: { y: 0, opacity: 1, transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] } },
            }}
          >
            {word}
          </motion.span>
        </span>
      ))}
    </motion.h1>
  );
};

/* ── Page component ── */
const CommentCaMarchePage = () => {
  const [pageContent, setPageContent] = useState({});
  const timelineRef = useRef(null);

  useEffect(() => {
    pb.collection('pages_content')
      .getFullList({ filter: 'page_name = "comment-ca-marche"', $autoCancel: false })
      .then((records) => {
        const content = {};
        records.forEach((r) => { content[r.section_name] = r; });
        setPageContent(content);
      })
      .catch(() => {});
  }, []);

  // Build dynamic steps — respecte is_active sur etape_N_titre
  const dynamicSteps = steps.map((staticStep, idx) => {
    const n = idx + 1;
    const titreRec   = pageContent[`etape_${n}_titre`];
    const detailsRec = pageContent[`etape_${n}_details`];
    // Si le record existe ET est désactivé → on masque toute l'étape
    if (titreRec?.is_active === false) return null;
    return {
      ...staticStep,
      title:    titreRec?.title       || staticStep.title,
      duration: titreRec?.description || staticStep.duration,
      details:  detailsRec?.is_active === false
                  ? staticStep.details
                  : (detailsRec?.description
                      ? detailsRec.description.split('\n').filter(Boolean)
                      : staticStep.details),
    };
  }).filter(Boolean);

  const faqKeys = [1,2,3,4,5,6];
  const dynamicFaqs = faqKeys
    .map(n => pageContent[`faq_${n}_q`])
    .filter(r => r && r.is_active !== false)  // respecte is_active
    .map(r => ({ question: r.title || '', answer: r.description || '' }));
  const displayFaqs = dynamicFaqs.length > 0 ? dynamicFaqs : faqs;

  const rolesRef = useRef(null);
  const rolesInView = useInView(rolesRef, { once: true, margin: '-60px' });

  return (
    <div className="min-h-screen flex flex-col pt-24 lg:pt-28 bg-[#F4F6FB]">
      <Helmet>
        <title>Comment devenir propriétaire enseignant | CPI CHUES</title>
        <meta name="description" content="6 étapes pour devenir propriétaire avec CPI × CHUES : inscription en ligne, dossier CBAO, validation, contrat, suivi chantier, remise des clés à Thiès." />
        <link rel="canonical" href="https://cpi-chues.com/comment-ca-marche" />
        <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
        <meta name="keywords" content="comment acheter villa Sénégal, étapes achat immobilier enseignant, inscription programme CHUES, dossier CBAO fonctionnaire, réservation villa enseignant Sénégal, suivi chantier CPI, remise clés villa Thiès, achat immobilier pas à pas Sénégal, guide achat logement enseignant, titre foncier procédure Sénégal, processus achat villa CHUES, programme Ngolfagnick étapes" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="CPI Immobilier Sénégal" />
        <meta property="og:locale" content="fr_SN" />
        <meta property="og:title" content="Comment ça marche — Programme CPI CHUES" />
        <meta property="og:description" content="Les étapes clés du programme immobilier CPI CHUES pour les enseignants du Sénégal, de l'inscription à la remise des clés." />
        <meta property="og:url" content="https://cpi-chues.com/comment-ca-marche" />
        <meta property="og:image" content="https://res.cloudinary.com/dhh5g4a2h/image/upload/f_auto,q_auto/v1776770961/IMG-20260407-WA0032_lawm4g.jpg" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content="Processus d'achat immobilier CPI CHUES pour enseignants du Sénégal" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Comment ça marche — Programme CPI CHUES" />
        <meta name="twitter:description" content="Les étapes clés du programme immobilier CPI CHUES pour les enseignants du Sénégal, de l'inscription à la remise des clés." />
        <meta name="twitter:image" content="https://res.cloudinary.com/dhh5g4a2h/image/upload/f_auto,q_auto/v1776770961/IMG-20260407-WA0032_lawm4g.jpg" />
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Accueil', item: 'https://cpi-chues.com/' },
            { '@type': 'ListItem', position: 2, name: 'Comment ça marche' },
          ],
        })}</script>
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'HowTo',
          name: "Comment devenir propriétaire via le programme CPI CHUES",
          description: "Les étapes pour acquérir une villa ou une parcelle CPI CHUES en tant qu'enseignant du Sénégal, de l'inscription à la remise des clés.",
          totalTime: 'P18M',
          supply: [
            { '@type': 'HowToSupply', name: "Carte nationale d'identité ou Passeport" },
            { '@type': 'HowToSupply', name: 'Accréditif CHUES' },
            { '@type': 'HowToSupply', name: '3 derniers bulletins de salaire' },
            { '@type': 'HowToSupply', name: 'Certificat de résidence' },
          ],
          step: steps.map((s, i) => ({
            '@type': 'HowToStep',
            position: i + 1,
            name: s.title,
            text: s.details.join(' '),
            url: `https://cpi-chues.com/comment-ca-marche#etape-${s.id}`,
          })),
        })}</script>
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: faqs.map(f => ({
            '@type': 'Question',
            name: f.question,
            acceptedAnswer: { '@type': 'Answer', text: f.answer },
          })),
        })}</script>
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'Organization',
          '@id': 'https://cpi-chues.com/#organization',
          name: 'CPI — Compagnie Prestige Immobilier',
          url: 'https://cpi-chues.com',
          logo: { '@type': 'ImageObject', url: 'https://cpi-chues.com/logos/cpi-logo.png', width: 512, height: 512 },
          telephone: '+221776649400',
          email: 'cpi@cpi-immobilier.com',
          address: { '@type': 'PostalAddress', streetAddress: 'Route de Ngor, Lot N°8', addressLocality: 'Dakar', addressCountry: 'SN' },
          sameAs: ['https://cpi.sn', 'https://fr-fr.facebook.com/immobilierCPI/', 'https://sn.linkedin.com/company/compagnieprestigeimmobilier'],
        })}</script>
      </Helmet>
      <Header />

      <main id="main-content" tabIndex={-1} className="flex-grow">
        {/* ── Hero ── */}
        <section className="min-h-[80vh] flex items-center relative overflow-hidden" style={{ background: '#150E3D' }}>
          <div className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: pageContent['hero_background']?.image_url ? `url(${pageContent['hero_background'].image_url})` : 'none' }} />
          <div className="absolute inset-0" style={{ background: HERO_OVERLAY }} />
          <div className="absolute inset-0 opacity-[0.04]"
            style={{ backgroundImage: 'linear-gradient(#D38918 1px,transparent 1px),linear-gradient(90deg,#D38918 1px,transparent 1px)', backgroundSize: '60px 60px' }}
          />
          <div className="max-w-4xl mx-auto px-4 text-center relative z-10 w-full py-24">
            <AnimatedTitle
              text={pageContent['hero']?.title || "De l'inscription à la remise des clés"}
              className="text-5xl md:text-6xl lg:text-7xl font-bold text-white mb-6 font-display leading-tight"
            />
            <motion.p
              className="text-xl text-white/80 leading-relaxed max-w-3xl mx-auto font-light"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            >
              {pageContent['hero']?.description || '6 étapes claires, un processus transparent, une équipe à vos côtés.'}
            </motion.p>
          </div>
        </section>

        {/* ── Visual Timeline ── */}
        <section className="py-24 relative" ref={timelineRef}>
          <div className="max-w-5xl mx-auto px-4">
            <div className="relative">
              <AnimatedLine />
              <div className="space-y-16 md:space-y-24">
                {dynamicSteps.map((step, index) => (
                  <TimelineStep key={step.id} step={step} index={index} />
                ))}
              </div>
            </div>

            {/* Full-width delivery image */}
            <motion.div
              className="mt-20 relative h-64 rounded-2xl overflow-hidden shadow-2xl group max-w-5xl mx-auto"
              initial={{ opacity: 0, scale: 0.96 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            >
              {pageContent['engagement_image']?.image_url && (
                <img
                  src={pageContent['engagement_image'].image_url}
                  alt="Livraison du projet"
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  loading="lazy"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#1400FF]/80 via-[#1400FF]/30 to-transparent flex items-end p-8">
                <div>
                  <h3 className="text-white font-display font-bold text-3xl mb-2 drop-shadow-md">
                    Votre nouvelle vie commence ici
                  </h3>
                  <p className="text-white/90 text-lg font-medium drop-shadow-sm">Livraison clés en main garantie.</p>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* ── Rôles CPI / CHUES / CBAO ── */}
        <section style={{ background: '#150E3D' }} className="py-24" ref={rolesRef}>
          <div className="max-w-6xl mx-auto px-4">
            <motion.div
              className="flex flex-col items-center justify-center gap-4 mb-16 text-center"
              initial={{ opacity: 0, y: 30 }}
              animate={rolesInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.6 }}
            >
              <ShieldCheck className="w-12 h-12" style={{ color: '#D38918' }} />
              <h2 className="text-4xl md:text-5xl font-bold font-display" style={{ color: '#D38918' }}>
                {pageContent['roles_title']?.title || 'Rôles clairs entre CPI Immobilier, CHUES et la banque partenaire'}
              </h2>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {[
                {
                  key: 'roles_cpi',
                  title: 'Le rôle de CPI Immobilier',
                  items: [
                    'Inscription et vérification des dossiers',
                    'Transmission sécurisée à la banque partenaire',
                    'Dépôt des documents officiels après signature',
                    'Suivi de la construction et livraison du bien',
                    'Plateforme de communication et tableau de bord',
                  ],
                },
                {
                  key: 'roles_chues',
                  title: 'Le rôle de la CHUES',
                  items: [
                    'Adhésion des enseignants au programme CHUES',
                    'Accompagnement des membres tout au long du processus',
                    "Validation de l'adhésion CHUES pour l'accès au financement",
                    'Liaison entre les enseignants, CPI et la banque partenaire',
                    'Suivi et support post-acquisition pour les membres',
                  ],
                },
                {
                  key: 'roles_cbao',
                  title: 'Le rôle de la banque partenaire',
                  items: [
                    'Étude et approbation du financement',
                    'Transfert des fonds sur le compte du demandeur',
                    'Gestion des remboursements et des mensualités',
                    'Facturation des frais de dossier (1%)',
                    'Relation bancaire directe post-approbation',
                  ],
                },
              ].filter(panel => pageContent[panel.key]?.is_active !== false)
               .map((panel, pi) => {
                const dynTitle = pageContent[panel.key]?.title || panel.title;
                const dynDesc  = pageContent[panel.key]?.description;
                const dynItems = dynDesc ? dynDesc.split('\n').filter(Boolean) : panel.items;
                return (
                  <motion.div
                    key={pi}
                    className="rounded-3xl p-8"
                    style={{ background:'linear-gradient(145deg,#7a2228,#5a1018)', border:'1px solid rgba(255,255,255,0.10)', boxShadow:'0 4px 32px rgba(0,0,0,0.25)' }}
                    initial={{ opacity: 0, y: 40 }}
                    animate={rolesInView ? { opacity: 1, y: 0 } : {}}
                    transition={{ delay: pi * 0.15, duration: 0.6 }}
                  >
                    <h3
                      className="text-2xl font-bold mb-8 font-display pb-4"
                      style={{ color: '#D38918', borderBottom: '1px solid rgba(211,137,24,0.3)' }}
                    >
                      {dynTitle}
                    </h3>
                    <ul className="space-y-5">
                      {dynItems.map((item, i) => (
                        <li key={i} className="flex items-start gap-3" style={{ color:'rgba(255,255,255,0.85)' }}>
                          <div className="w-5 h-5 rounded-full flex items-center justify-center mt-0.5 shrink-0"
                            style={{ background:'rgba(211,137,24,0.20)', border:'1px solid rgba(211,137,24,0.40)' }}>
                            <div className="w-1.5 h-1.5 rounded-full" style={{ background:'#D38918' }}/>
                          </div>
                          <span className="text-sm leading-relaxed">{item}</span>
                        </li>
                      ))}
                    </ul>
                  </motion.div>
                );
              })}
            </div>

            <motion.p
              className="text-sm italic text-center mt-12 max-w-3xl mx-auto p-6 rounded-xl"
              style={{ color: 'rgba(255,255,255,0.5)', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}
              initial={{ opacity: 0 }}
              animate={rolesInView ? { opacity: 1 } : {}}
              transition={{ delay: 0.5, duration: 0.5 }}
            >
              CPI Immobilier n'intervient pas dans la gestion financière des remboursements. Une fois le crédit accordé,
              la relation bancaire et les remboursements sont directement gérés avec la banque partenaire, tandis que la CHUES
              accompagne ses membres tout au long du processus.
            </motion.p>
          </div>
        </section>

        {/* ── CTA Section with pulsing button ── */}
        <section className="relative overflow-hidden text-white" style={{ background:'linear-gradient(135deg,#150E3D 0%,#1400FF 60%,#0C00A8 100%)' }}>
          <div className="absolute inset-0 opacity-[0.04]" style={{ backgroundImage:'radial-gradient(#D38918 1px,transparent 1px)', backgroundSize:'32px 32px' }}/>
          <div className="relative max-w-4xl mx-auto px-4 py-24 text-center">
            <motion.h2
              className="text-4xl md:text-5xl font-bold mb-8 font-display"
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
            >
              {pageContent['cta']?.title || "Prêt à franchir le pas ?"}
            </motion.h2>
            <motion.p
              className="text-xl text-white/80 mb-12 max-w-2xl mx-auto font-light"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.15, duration: 0.6 }}
            >
              {pageContent['cta']?.description ||
                "Commencez votre projet dès aujourd'hui en explorant nos programmes ou en réservant votre parcelle."}
            </motion.p>
            <motion.div
              className="flex flex-col sm:flex-row justify-center gap-6"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.3, duration: 0.6 }}
            >
              {/* Pulsing primary CTA */}
              <motion.div
                animate={{ boxShadow: ['0 0 0 0 rgba(211,137,24,0)', '0 0 0 16px rgba(211,137,24,0.2)', '0 0 0 0 rgba(211,137,24,0)'] }}
                transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                className="rounded-xl"
              >
                <Link
                  to="/reserve-parcelle"
                  className="inline-flex items-center justify-center px-10 py-5 rounded-xl bg-[#D38918] text-[#280500] font-bold hover:bg-[#b5965d] transition-all duration-300 active:scale-[0.98] shadow-xl text-lg gap-2"
                >
                  Réserver une parcelle <ArrowRight size={20} />
                </Link>
              </motion.div>
              <Link
                to="/programmes"
                className="inline-flex items-center justify-center px-10 py-5 rounded-xl bg-transparent border-2 border-white text-white font-bold hover:bg-white hover:text-[#1400FF] transition-all duration-300 active:scale-[0.98] text-lg"
              >
                Voir les programmes
              </Link>
            </motion.div>
          </div>
        </section>
      </main>

      <WhatsAppButton />
      <Footer />
    </div>
  );
};

export default CommentCaMarchePage;
