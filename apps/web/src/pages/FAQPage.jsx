
import React, { useState, useEffect, useRef } from 'react';
import { Helmet } from 'react-helmet';
import { MessageCircle, Mail, Plus, Minus, Search } from 'lucide-react';
import { motion, AnimatePresence, useInView } from 'framer-motion';
import Header from '@/components/Header.jsx';
import Footer from '@/components/Footer.jsx';
import WhatsAppButton from '@/components/WhatsAppButton.jsx';
import pb from '@/lib/pocketbaseClient.js';

/* ── Static data ── */
const staticFaqs = {
  INSCRIPTION: [
    {
      q: 'Qui peut bénéficier de ce programme immobilier ?',
      a: "Ce programme est exclusivement réservé aux enseignants du Sénégal (secteur public et privé reconnu), qu'ils soient en activité ou à la retraite. L'adhésion à la CHUES est obligatoire pour bénéficier des avantages du programme.",
    },
    {
      q: 'Comment s\'inscrire au programme ?',
      a: "L'inscription se fait entièrement en ligne via notre plateforme. Cliquez sur 'S'inscrire', créez votre compte personnel, choisissez le type de bien souhaité et soumettez votre demande initiale.",
    },
    {
      q: 'L\'inscription est-elle payante ?',
      a: 'Non, la création de votre compte et le dépôt de votre dossier sur la plateforme CPI sont totalement gratuits. Des frais de dossier de 1% seront prélevés par la banque partenaire uniquement si votre financement est approuvé.',
    },
  ],
  'BIENS ET PROGRAMMES': [
    {
      q: 'Quels types de biens sont proposés ?',
      a: 'Nous proposons des parcelles viabilisées (prêtes à construire) ainsi que des villas clés en main (F3, F4) développées spécifiquement pour répondre aux besoins des enseignants.',
    },
    {
      q: 'Les terrains disposent-ils d\'un titre foncier ?',
      a: "Oui, la sécurité juridique est absolue. Tous nos programmes sont garantis par un Titre Foncier (TF) global qui sera morcelé et muté à votre nom lors de l'acquisition.",
    },
  ],
  'FINANCEMENT BANCAIRE': [
    {
      q: 'Quelles sont les conditions de financement avec la banque partenaire ?',
      a: "Grâce à notre partenariat exclusif via l'offre AM SA KER, les enseignants bénéficient de taux d'intérêt préférentiels, de durées de remboursement allongées (jusqu'à 25 ans) et de conditions d'apport initial assouplies.",
    },
    {
      q: 'Comment est calculée ma capacité d\'emprunt ?',
      a: "La banque partenaire réalise une étude personnalisée basée sur vos revenus domiciliés, votre âge et votre taux d'endettement actuel afin de déterminer le montant maximum qui peut vous être accordé en toute sécurité.",
    },
  ],
};

/* ── Letter-by-letter animated title ── */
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
              visible: { y: 0, opacity: 1, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } },
            }}
          >
            {word}
          </motion.span>
        </span>
      ))}
    </motion.h1>
  );
};

/* ── Custom FAQ accordion item ── */
const FAQItem = ({ item, index, isOpen, onToggle }) => {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-60px' });

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 32 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.55, delay: index * 0.07, ease: [0.22, 1, 0.36, 1] }}
      className={`rounded-xl overflow-hidden shadow-sm transition-colors duration-300 border-l-4 ${
        isOpen ? 'border-[#1400FF] bg-white shadow-md' : 'border-transparent bg-[#F4F6FB]'
      }`}
    >
      <button
        onClick={onToggle}
        className="w-full text-left p-6 flex items-center justify-between gap-4 group"
        aria-expanded={isOpen}
      >
        <span className="font-display font-bold text-xl md:text-2xl text-gray-900 flex-1 pr-2">{item.q}</span>
        <motion.div
          className="w-9 h-9 rounded-full bg-[#D38918]/20 flex items-center justify-center shrink-0"
          animate={{ rotate: isOpen ? 45 : 0 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        >
          <Plus className="w-5 h-5 text-[#1400FF]" />
        </motion.div>
      </button>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            key="content"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="text-gray-600 text-lg leading-relaxed px-6 pb-6 pt-2 border-t border-[#E2E6F0] mx-0">
              {item.a}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

/* ── Page ── */
const FAQPage = () => {
  const [pageContent, setPageContent] = useState({});
  const [faqItems, setFaqItems] = useState(null);
  const [loadingFaq, setLoadingFaq] = useState(true);
  const [activeCategory, setActiveCategory] = useState('INSCRIPTION');
  const [openIndex, setOpenIndex] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  useEffect(() => {
    pb.collection('pages_content')
      .getFullList({ filter: 'page_name = "faq"', $autoCancel: false })
      .then((records) => {
        const content = {};
        records.forEach((r) => { content[r.section_name] = r; });
        setPageContent(content);
      })
      .catch(() => {});

    const fetchFaqs = async () => {
      try {
        const records = await pb.collection('faq_items').getFullList({
          filter: 'actif=true',
          sort: 'ordre',
          $autoCancel: false,
        });
        if (records.length > 0) {
          const grouped = records.reduce((acc, item) => {
            const cat = item.categorie || 'GÉNÉRAL';
            if (!acc[cat]) acc[cat] = [];
            acc[cat].push({ q: item.question, a: item.reponse });
            return acc;
          }, {});
          setFaqItems(grouped);
          setActiveCategory(Object.keys(grouped)[0]);
        } else {
          setFaqItems(staticFaqs);
          setActiveCategory(Object.keys(staticFaqs)[0]);
        }
      } catch (error) {
        console.error('Error fetching FAQs:', error);
        setFaqItems(staticFaqs);
        setActiveCategory(Object.keys(staticFaqs)[0]);
      } finally {
        setLoadingFaq(false);
      }
    };
    fetchFaqs();
  }, []);

  const displayFaqs = faqItems || staticFaqs;
  const categories = Object.keys(displayFaqs);

  /* Filter by search */
  const currentItems = displayFaqs[activeCategory] || [];
  const filteredItems = searchQuery.trim()
    ? Object.values(displayFaqs)
        .flat()
        .filter(
          (item) =>
            item.q.toLowerCase().includes(searchQuery.toLowerCase()) ||
            item.a.toLowerCase().includes(searchQuery.toLowerCase())
        )
    : currentItems;

  const handleToggle = (i) => setOpenIndex(openIndex === i ? null : i);

  const ctaRef = useRef(null);
  const ctaInView = useInView(ctaRef, { once: true, margin: '-60px' });

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: Object.values(displayFaqs).flat().map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Accueil', item: 'https://cpi-chues.com/' },
      { '@type': 'ListItem', position: 2, name: 'FAQ' },
    ],
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6FB]">
      <Helmet>
        <title>FAQ immobilier enseignants Sénégal | CPI CHUES</title>
        <meta name="description" content="Toutes vos questions sur le programme CPI CHUES : éligibilité, financement bancaire, villas, parcelles, titre foncier et suivi de chantier au Sénégal." />
        <link rel="canonical" href="https://cpi-chues.com/faq" />
        <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
        <meta name="keywords" content="FAQ immobilier enseignant Sénégal, questions programme CHUES, aide achat villa Sénégal, éligibilité programme CPI, financement bancaire conditions, titre foncier questions, inscription programme enseignant, suivi chantier CPI, comment acheter logement enseignant, financement fonctionnaire Sénégal, CHUES cotisation conditions, délai livraison villa CPI" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="CPI Immobilier Sénégal" />
        <meta property="og:locale" content="fr_SN" />
        <meta property="og:title" content="FAQ — Questions fréquentes | CPI Immobilier CHUES" />
        <meta property="og:description" content="Toutes les réponses sur le programme immobilier CHUES : inscription, financement bancaire, types de biens et suivi de chantier." />
        <meta property="og:url" content="https://cpi-chues.com/faq" />
        <meta property="og:image" content="https://res.cloudinary.com/dhh5g4a2h/image/upload/f_auto,q_auto/v1776947849/Maison_moderne_et_famille_souriante_y8szh0.png" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content="FAQ — Questions fréquentes CPI Immobilier CHUES" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="FAQ — Questions fréquentes | CPI Immobilier CHUES" />
        <meta name="twitter:description" content="Toutes les réponses sur le programme immobilier CHUES : inscription, financement bancaire, types de biens et suivi de chantier." />
        <meta name="twitter:image" content="https://res.cloudinary.com/dhh5g4a2h/image/upload/f_auto,q_auto/v1776947849/Maison_moderne_et_famille_souriante_y8szh0.png" />
        <script type="application/ld+json">{JSON.stringify(faqJsonLd)}</script>
        <script type="application/ld+json">{JSON.stringify(breadcrumbJsonLd)}</script>
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebPage",
          "name": "FAQ immobilier enseignants Sénégal — CPI CHUES",
          "url": "https://cpi-chues.com/faq",
          "speakable": {
            "@type": "SpeakableSpecification",
            "cssSelector": ["h1", "h2", ".faq-answer"]
          },
          "breadcrumb": { "@type": "BreadcrumbList", "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Accueil", "item": "https://cpi-chues.com/" },
            { "@type": "ListItem", "position": 2, "name": "FAQ", "item": "https://cpi-chues.com/faq" }
          ]}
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

      <main id="main-content" tabIndex={-1} className="flex-grow" style={{ paddingTop: '88px' }}>

        {/* ── Hero ── */}
        <section className="bg-gradient-to-br from-[#1400FF] to-[#0C00A8] min-h-[80vh] flex items-center py-24 md:py-28 relative overflow-hidden">
          {pageContent['hero_background']?.image_url && (
            <img
              src={pageContent['hero_background'].image_url}
              alt="Support et aide"
              className="absolute inset-0 w-full h-full object-cover opacity-20 mix-blend-overlay"
              loading="eager"
            />
          )}
          <div
            className="absolute inset-0 opacity-10"
            style={{ backgroundImage: 'radial-gradient(#D38918 2px, transparent 2px)', backgroundSize: '30px 30px' }}
          />
          <div className="w-full max-w-4xl mx-auto px-4 text-center relative z-10">
            <AnimatedTitle
              text={pageContent['hero']?.title || 'Questions fréquentes'}
              className="text-5xl md:text-6xl font-bold text-white mb-6 font-display"
            />
            <motion.p
              className="text-xl text-white/80 leading-relaxed max-w-2xl mx-auto font-light"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            >
              {pageContent['hero']?.description ||
                'Tout ce que vous devez savoir sur le programme CPI CHUES, le financement bancaire et votre parcours vers la propriété.'}
            </motion.p>

            {/* Animated expanding search bar */}
            <motion.div
              className="mt-10 flex items-center mx-auto bg-white/10 backdrop-blur-sm rounded-full border border-white/30 overflow-hidden"
              initial={{ opacity: 0, width: '60%' }}
              animate={{ opacity: 1, width: searchFocused ? '80%' : '60%' }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            >
              <Search className="ml-5 w-5 h-5 text-white/60 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setOpenIndex(null); }}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setSearchFocused(false)}
                placeholder="Rechercher une question..."
                className="flex-1 bg-transparent text-white placeholder-white/50 px-4 py-4 outline-none text-base"
              />
              <AnimatePresence>
                {searchQuery && (
                  <motion.button
                    initial={{ opacity: 0, scale: 0.7 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.7 }}
                    transition={{ duration: 0.2 }}
                    onClick={() => setSearchQuery('')}
                    className="mr-4 text-white/60 hover:text-white transition-colors"
                  >
                    <Minus size={16} />
                  </motion.button>
                )}
              </AnimatePresence>
            </motion.div>
          </div>
        </section>

        {/* ── FAQ Content ── */}
        <section className="py-20">
          <div className="max-w-4xl mx-auto px-4">

            {/* Category tabs with animated indicator — hidden when searching */}
            <AnimatePresence>
              {!searchQuery && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.3 }}
                  className="overflow-hidden"
                >
                  <div className="flex flex-wrap gap-0 border-b border-[#E2E6F0] mb-12 relative">
                    {categories.map((cat) => (
                      <button
                        key={cat}
                        onClick={() => { setActiveCategory(cat); setOpenIndex(null); }}
                        className={`pb-4 px-2 mr-6 text-base font-semibold uppercase tracking-wider transition-colors relative ${
                          activeCategory === cat ? 'text-[#1400FF]' : 'text-gray-500 hover:text-gray-900'
                        }`}
                      >
                        {cat}
                        {activeCategory === cat && (
                          <motion.div
                            layoutId="active-tab-underline"
                            className="absolute bottom-0 left-0 w-full h-[3px] bg-[#D38918] rounded-t-md"
                            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                          />
                        )}
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Search results label */}
            <AnimatePresence>
              {searchQuery && (
                <motion.p
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="text-gray-500 mb-8 text-sm"
                >
                  {filteredItems.length} résultat{filteredItems.length !== 1 ? 's' : ''} pour «{' '}
                  <span className="text-[#1400FF] font-semibold">{searchQuery}</span> »
                </motion.p>
              )}
            </AnimatePresence>

            {loadingFaq ? (
              <div className="flex justify-center py-20">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#1400FF]"></div>
              </div>
            ) : (
              <AnimatePresence mode="wait">
                <motion.div
                  key={searchQuery ? `search-${searchQuery}` : activeCategory}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-4"
                >
                  {filteredItems.length === 0 ? (
                    <p className="text-gray-500 text-center py-12 text-lg">Aucune question trouvée.</p>
                  ) : (
                    filteredItems.map((item, qIndex) => (
                      <FAQItem
                        key={`${activeCategory}-${qIndex}-${item.q.slice(0, 20)}`}
                        item={item}
                        index={qIndex}
                        isOpen={openIndex === qIndex}
                        onToggle={() => handleToggle(qIndex)}
                      />
                    ))
                  )}
                </motion.div>
              </AnimatePresence>
            )}

            {/* Injected banner */}
            <motion.div
              className="mt-16 relative h-40 rounded-2xl overflow-hidden shadow-lg group"
              initial={{ opacity: 0, scale: 0.97 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            >
              {pageContent['cta_image']?.image_url && (
                <img
                  src={pageContent['cta_image'].image_url}
                  alt="Financement et suivi de chantier"
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  loading="lazy"
                />
              )}
              <div className="absolute inset-0 bg-[#1400FF]/75 flex items-center justify-center p-8 text-center">
                <h3 className="text-white font-display font-bold text-2xl md:text-3xl max-w-2xl mx-auto">
                  Un accompagnement total : de l'accord de prêt à la remise des clés.
                </h3>
              </div>
            </motion.div>
          </div>
        </section>

        {/* ── CTA Section ── */}
        <section className="bg-[#1A1A1A] text-white text-center py-24 border-t-4 border-[#D38918]" ref={ctaRef}>
          <div className="max-w-4xl mx-auto px-4">
            <motion.h2
              className="text-4xl md:text-5xl font-bold mb-6 font-display"
              initial={{ opacity: 0, y: 30 }}
              animate={ctaInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.6 }}
            >
              {pageContent['cta']?.title || "Votre question n'est pas dans la liste ?"}
            </motion.h2>
            <motion.p
              className="text-xl text-white/70 mb-12 leading-relaxed font-light"
              initial={{ opacity: 0, y: 20 }}
              animate={ctaInView ? { opacity: 1, y: 0 } : {}}
              transition={{ delay: 0.15, duration: 0.6 }}
            >
              {pageContent['cta']?.description || "L'équipe CPI répond à toutes vos questions par WhatsApp ou email."}
            </motion.p>

            <motion.div
              className="flex flex-col sm:flex-row items-center justify-center gap-6"
              initial={{ opacity: 0, y: 20 }}
              animate={ctaInView ? { opacity: 1, y: 0 } : {}}
              transition={{ delay: 0.3, duration: 0.6 }}
            >
              {/* Pulsing WhatsApp button */}
              <motion.div
                animate={{
                  boxShadow: [
                    '0 0 0 0 rgba(20,0,255,0)',
                    '0 0 0 14px rgba(20,0,255,0.25)',
                    '0 0 0 0 rgba(20,0,255,0)',
                  ],
                }}
                transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                className="rounded-xl w-full sm:w-auto"
              >
                <a
                  href="https://wa.me/221776649400"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto flex items-center justify-center gap-3 px-10 py-5 bg-[#1400FF] text-white hover:bg-[#7A1515] font-bold rounded-xl transition-all duration-300 active:scale-[0.98] shadow-xl text-lg"
                >
                  <MessageCircle size={24} />
                  Contactez-nous sur WhatsApp
                </a>
              </motion.div>

              <a
                href="mailto:cpi@cpi-immobilier.com"
                className="w-full sm:w-auto flex items-center justify-center gap-3 px-10 py-5 bg-transparent border-2 border-white/30 text-white hover:bg-white hover:text-[#1A1A1A] font-bold rounded-xl transition-all duration-300 active:scale-[0.98] text-lg"
              >
                <Mail size={24} />
                Envoyer un email
              </a>
            </motion.div>
          </div>
        </section>

      </main>

      <WhatsAppButton />
      <Footer />
    </div>
  );
};

export default FAQPage;
