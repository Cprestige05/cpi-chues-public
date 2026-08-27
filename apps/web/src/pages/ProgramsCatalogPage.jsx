
import React, { useState, useEffect, useRef } from 'react';
import { Helmet } from 'react-helmet';
import { Link, useSearchParams } from 'react-router-dom';
import { programUrl } from '@/lib/utils.js';
import { Search, MapPin, Home, AlertCircle, SlidersHorizontal } from 'lucide-react';
import { motion, useInView, AnimatePresence, useScroll, useTransform } from 'framer-motion';
import pb from '@/lib/pocketbaseClient.js';
import { useAuth } from '@/contexts/AuthContext.jsx';
import { useDebounce } from '@/hooks/useDebounce.js';

import Header from '@/components/Header.jsx';
import Footer from '@/components/Footer.jsx';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import OptimizedImage from '@/components/OptimizedImage.jsx';

/* ─────────────────────────────────────────────
   Animation variants
───────────────────────────────────────────── */
const cardVariants = {
  hidden: { opacity: 0, y: 36 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.52, ease: 'easeOut', delay: i * 0.07 }
  }),
  exit: { opacity: 0, y: -16, transition: { duration: 0.25 } }
};

const filterBarVariants = {
  hidden: { opacity: 0, y: -28 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.55, ease: 'easeOut' } }
};

const heroBannerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.14 } }
};

const heroItem = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.65, ease: 'easeOut' } }
};

/* ─────────────────────────────────────────────
   Skeleton card (enhanced pulse)
───────────────────────────────────────────── */
const SkeletonCard = ({ delay = 0 }) => (
  <motion.div
    initial={{ opacity: 0 }}
    animate={{ opacity: [0.45, 0.85, 0.45] }}
    transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut', delay }}
    className="h-[480px] bg-white rounded-2xl border border-[#E2E6F0] shadow-sm overflow-hidden"
  >
    <div className="h-56 bg-gradient-to-r from-[#EDF0F7] via-[#E2E6F0] to-[#EDF0F7] bg-[length:200%_100%] animate-[shimmer_1.8s_infinite]" />
    <div className="p-8 space-y-4">
      <div className="h-6 rounded-lg bg-gradient-to-r from-[#EDF0F7] via-[#E2E6F0] to-[#EDF0F7] w-3/4" />
      <div className="h-4 rounded-lg bg-gradient-to-r from-[#EDF0F7] via-[#E2E6F0] to-[#EDF0F7] w-1/2" />
      <div className="h-4 rounded-lg bg-gradient-to-r from-[#EDF0F7] via-[#E2E6F0] to-[#EDF0F7] w-2/3" />
      <div className="mt-8 h-12 rounded-xl bg-gradient-to-r from-[#EDF0F7] via-[#E2E6F0] to-[#EDF0F7]" />
    </div>
  </motion.div>
);

/* ─────────────────────────────────────────────
   ProgramsCatalogPage
───────────────────────────────────────────── */
const ProgramsCatalogPage = () => {
  const { isAdmin } = useAuth();
  const [searchParams] = useSearchParams();

  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [allPrograms, setAllPrograms] = useState([]);
  const [hasMore, setHasMore] = useState(true);
  const isFetchingRef = useRef(false);

  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebounce(searchQuery, 300);
  const [typeFilter, setTypeFilter] = useState('Tous');
  const [regionFilter, setRegionFilter] = useState('Toutes');
  const [pagesContent, setPagesContent] = useState(null);

  // Parallax hero
  const heroRef = useRef(null);
  const { scrollY } = useScroll();
  const heroBgY = useTransform(scrollY, [0, 500], [0, 100]);

  // Filter bar in-view
  const filterRef = useRef(null);
  const filterInView = useInView(filterRef, { once: true });

  useEffect(() => {
    const programmeParam = searchParams.get("programme");
    if (programmeParam === 'ngolfagnick') {
      setSearchQuery('Ngolfagnick');
    }
  }, [searchParams]);

  useEffect(() => {
    const fetchContent = async () => {
      try {
        const records = await pb.collection('pages_content').getFullList({
          filter: 'page_name = "programmes" && is_active = true',
          $autoCancel: false
        });
        const contentMap = {};
        records.forEach(record => {
          contentMap[record.section_name] = record;
        });
        setPagesContent(contentMap);
      } catch (error) {
        console.error("Error fetching pages content:", error);
      }
    };

    fetchContent();
  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadPrograms = async () => {
      if (isFetchingRef.current) return;
      isFetchingRef.current = true;
      setLoading(true);
      setError(null);

      let attempt = 0;
      const maxAttempts = 3;

      while (attempt < maxAttempts) {
        try {
          const res = await pb.collection('programs').getList(page, 12, {
            sort: '-created',
            $autoCancel: false
          });

          if (isMounted) {
            setAllPrograms(prev => {
              const newItems = res.items.filter(item => !prev.some(p => p.id === item.id));
              return page === 1 ? res.items : [...prev, ...newItems];
            });
            setHasMore(res.page < res.totalPages);
            setError(null);
          }
          break;
        } catch (err) {
          attempt++;
          if (attempt >= maxAttempts) {
            if (isMounted) {
              setError("Erreur de connexion. Impossible de charger les programmes.");
            }
          } else {
            await new Promise(resolve => setTimeout(resolve, 1000 * Math.pow(2, attempt - 1)));
          }
        }
      }

      if (isMounted) {
        setLoading(false);
        isFetchingRef.current = false;
      }
    };

    loadPrograms();

    return () => {
      isMounted = false;
      isFetchingRef.current = false;
    };
  }, [page]);

  const filteredPrograms = allPrograms.filter(p => {
    if (!isAdmin && p.status === 'Complet') return false;

    const matchSearch = !debouncedSearch ||
      (p.titre || '').toLowerCase().includes(debouncedSearch.toLowerCase()) ||
      (p.localisation || '').toLowerCase().includes(debouncedSearch.toLowerCase());

    let matchType = true;
    if (typeFilter !== 'Tous') {
      // Use includes() so a program typed "Parcelles et Villas" matches both filters
      const normalizedProgramType = (p.type || '').trim().toLowerCase();
      const normalizedSelectedType = typeFilter.trim().toLowerCase().replace(/s$/, ''); // 'villas'→'villa', 'parcelles'→'parcelle'
      matchType = normalizedProgramType.includes(normalizedSelectedType);
    }

    const matchRegion = regionFilter === 'Toutes' || p.region === regionFilter;

    return matchSearch && matchType && matchRegion;
  });

  const regions = [...new Set(allPrograms.map(p => p.region).filter(Boolean))];

  // Key for AnimatePresence to re-trigger card animations on filter change
  const gridKey = `${debouncedSearch}-${typeFilter}-${regionFilter}`;

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6FB]">
      <Helmet>
        <title>Programmes immobiliers enseignants Sénégal | CPI</title>
        <meta name="description" content="Catalogue CPI CHUES : villas F3, F4, F4 R+1 et terrains viabilisés à Thiès pour enseignants du Sénégal. Financement bancaire, titre foncier garanti." />
        <link rel="canonical" href="https://cpi-chues.com/programmes" />
        <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
        <meta name="keywords" content="programmes immobiliers enseignants Sénégal, catalogue immobilier CPI CHUES, villas enseignants Thiès, terrains enseignants Thiès, programme Ngolfagnick enseignants, villa F3 enseignant Sénégal, villa F4 enseignant Sénégal, parcelle viabilisée programme CHUES, financement bancaire programme immobilier, achat logement fonctionnaire Sénégal, titre foncier programme CPI, promoteur immobilier enseignants, logement enseignant Dakar, logement enseignant Saint-Louis, logement enseignant Ziguinchor" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="CPI Immobilier Sénégal" />
        <meta property="og:locale" content="fr_SN" />
        <meta property="og:title" content="Programmes immobiliers pour enseignants | CPI CHUES" />
        <meta property="og:description" content="Villas et parcelles viabilisées à Thiès pour enseignants du Sénégal. Financement bancaire, titre foncier garanti." />
        <meta property="og:url" content="https://cpi-chues.com/programmes" />
        <meta property="og:image" content="https://res.cloudinary.com/dhh5g4a2h/image/upload/f_auto,q_auto/v1776770076/Famille_africaine_devant_une_maison_moderne_mlbhdo.png" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content="Programmes immobiliers CPI CHUES — Villas et parcelles pour enseignants" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Programmes immobiliers pour enseignants | CPI CHUES" />
        <meta name="twitter:description" content="Villas et parcelles viabilisées à Thiès pour enseignants du Sénégal. Financement bancaire, titre foncier garanti." />
        <meta name="twitter:image" content="https://res.cloudinary.com/dhh5g4a2h/image/upload/f_auto,q_auto/v1776770076/Famille_africaine_devant_une_maison_moderne_mlbhdo.png" />
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Accueil', item: 'https://cpi-chues.com/' },
            { '@type': 'ListItem', position: 2, name: 'Programmes immobiliers' },
          ],
        })}</script>
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          name: "Programmes immobiliers CPI CHUES pour enseignants du Sénégal",
          description: "Catalogue des villas et parcelles viabilisées à Thiès, exclusivement pour les enseignants membres CHUES.",
          url: 'https://cpi-chues.com/programmes',
          itemListElement: [
            {
              '@type': 'ListItem', position: 1,
              item: { '@type': 'House', name: 'Villa F3 — 85 m²', url: 'https://cpi-chues.com/villas/f3',
                description: 'Villa F3 clé en main 85 m², 2 chambres, titre foncier. À partir de 29 700 000 FCFA.' },
            },
            {
              '@type': 'ListItem', position: 2,
              item: { '@type': 'House', name: 'Villa F4 RDC — 110 m²', url: 'https://cpi-chues.com/villas/f4',
                description: 'Villa F4 plain-pied 110 m², 3 chambres, suite parentale. À partir de 35 400 000 FCFA.' },
            },
            {
              '@type': 'ListItem', position: 3,
              item: { '@type': 'House', name: 'Villa F4 R+1 — 130 m²', url: 'https://cpi-chues.com/villas/f4-r1',
                description: 'Villa F4 R+1 130 m² sur deux niveaux, 4 chambres. À partir de 48 200 000 FCFA.' },
            },
            {
              '@type': 'ListItem', position: 4,
              item: { '@type': 'LandLot', name: 'Parcelles viabilisées — Ngolfagnick, Thiès', url: 'https://cpi-chues.com/parcelles',
                description: 'Lots viabilisés 200 à 225 m² avec eau, électricité et titre foncier individuel.' },
            },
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

      <main id="main-content" tabIndex={-1} className="flex-1" style={{ paddingTop: '88px' }}>

        {/* ── Hero banner ── */}
        <section ref={heroRef} className="text-white min-h-[80vh] flex items-center py-32 relative overflow-hidden" style={{ background: '#150E3D' }}>
          {/* Parallax tint overlay */}
          <motion.div
            style={{ background: 'radial-gradient(ellipse at 30% 50%, #1400FF 0%, transparent 60%)', y: heroBgY }}
            className="absolute inset-0 opacity-20 pointer-events-none"
          />
          <div className="absolute inset-0 opacity-[0.04] pointer-events-none"
            style={{ backgroundImage: 'linear-gradient(#D38918 1px,transparent 1px),linear-gradient(90deg,#D38918 1px,transparent 1px)', backgroundSize: '60px 60px' }} />
          {/* Decorative gold ring */}
          <div className="absolute -bottom-24 -right-24 w-80 h-80 rounded-full border-[40px] border-[#D38918]/10 pointer-events-none" />
          <div className="absolute -top-16 -left-16 w-64 h-64 rounded-full border-[32px] border-[#D38918]/10 pointer-events-none" />

          <motion.div
            className="container w-full mx-auto px-4 text-center max-w-3xl relative z-10"
            variants={heroBannerVariants}
            initial="hidden"
            animate="visible"
          >
            <motion.div variants={heroItem} className="inline-flex items-center gap-2 py-1.5 px-5 rounded-full bg-white/10 backdrop-blur-md border border-[#D38918]/50 text-white/90 text-sm font-medium mb-6 tracking-widest uppercase">
              <span className="w-2 h-2 rounded-full bg-[#D38918] animate-pulse" />
              Programme CHUES
            </motion.div>

            <motion.h1
              variants={heroItem}
              className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6 font-display leading-tight"
            >
              {pagesContent?.hero?.title || "Trouvez le bien qui vous correspond"}
            </motion.h1>

            <motion.p
              variants={heroItem}
              className="text-lg text-white/80 mb-12 font-light"
            >
              {pagesContent?.hero?.description || "Explorez notre catalogue de parcelles viabilisées et de villas à travers le Sénégal."}
            </motion.p>

            {/* Filter bar — slide down */}
            <motion.div
              ref={filterRef}
              variants={filterBarVariants}
              initial="hidden"
              animate={filterInView ? 'visible' : 'hidden'}
              className="bg-white p-3 rounded-2xl shadow-2xl flex flex-col sm:flex-row gap-3 border border-[#D38918]/30"
            >
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                <Input
                  placeholder="Rechercher un programme, une ville..."
                  className="pl-12 h-14 border-0 bg-transparent text-gray-900 focus-visible:ring-0 text-base"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                />
              </div>
              <div className="w-px bg-gray-200 hidden sm:block my-2" />
              <Select value={regionFilter} onValueChange={setRegionFilter}>
                <SelectTrigger className="h-14 border-0 sm:w-[200px] bg-transparent text-gray-900 focus:ring-0 text-base">
                  <SelectValue placeholder="Région" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Toutes">Toutes les régions</SelectItem>
                  {regions.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                </SelectContent>
              </Select>
            </motion.div>
          </motion.div>
        </section>

        {/* ── Active filters indicator ── */}
        <AnimatePresence>
          {(typeFilter !== 'Tous' || regionFilter !== 'Toutes' || debouncedSearch) && (
            <motion.div
              key="active-filters"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="bg-[#1400FF]/5 border-b border-[#1400FF]/10 overflow-hidden"
            >
              <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-3 flex-wrap">
                <SlidersHorizontal size={16} className="text-[#1400FF]" />
                <span className="text-sm text-[#1400FF] font-medium">Filtres actifs :</span>
                {typeFilter !== 'Tous' && (
                  <span className="px-3 py-1 rounded-full bg-[#1400FF] text-white text-xs font-semibold">{typeFilter}</span>
                )}
                {regionFilter !== 'Toutes' && (
                  <span className="px-3 py-1 rounded-full bg-[#D38918] text-white text-xs font-semibold">{regionFilter}</span>
                )}
                {debouncedSearch && (
                  <span className="px-3 py-1 rounded-full bg-gray-700 text-white text-xs font-semibold">"{debouncedSearch}"</span>
                )}
                <button
                  className="ml-auto text-xs text-[#1400FF] underline underline-offset-2 hover:no-underline font-medium"
                  onClick={() => { setSearchQuery(''); setTypeFilter('Tous'); setRegionFilter('Toutes'); }}
                >
                  Tout effacer
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Cards grid ── */}
        <section className="max-w-7xl mx-auto px-4 py-16">
          {error && !loading ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center py-16 px-6 bg-red-50 rounded-3xl border border-red-200 max-w-2xl mx-auto shadow-sm"
            >
              <AlertCircle className="w-16 h-16 text-red-600 mx-auto mb-4" />
              <h3 className="text-2xl font-bold mb-3 text-red-900">Impossible de charger les données</h3>
              <p className="text-red-700 mb-8 text-lg">{error}</p>
              <Button
                onClick={() => setPage(page)}
                size="lg"
                className="bg-red-600 text-white hover:bg-red-700 active:scale-[0.98] transition-all"
              >
                Réessayer
              </Button>
            </motion.div>

          ) : loading && allPrograms.length === 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <SkeletonCard key={i} delay={(i - 1) * 0.1} />
              ))}
            </div>

          ) : filteredPrograms.length === 0 && !loading ? (
            <AnimatePresence mode="wait">
              <motion.div
                key="empty"
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.92 }}
                transition={{ duration: 0.4 }}
                className="text-center py-20 bg-white rounded-3xl border border-[#E2E6F0] max-w-3xl mx-auto shadow-sm"
              >
                <motion.div
                  animate={{ y: [0, -10, 0] }}
                  transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
                >
                  <Home className="w-20 h-20 text-gray-300 mx-auto mb-6" />
                </motion.div>
                <h3 className="text-2xl font-bold mb-3 text-gray-900">Aucun programme trouvé</h3>
                <p className="text-gray-600 text-lg mb-8">
                  Vos critères de recherche ne correspondent à aucun programme actuel.
                </p>
                <Button
                  variant="outline"
                  size="lg"
                  className="border-[#1400FF] text-[#1400FF] hover:bg-[#1400FF] hover:text-white transition-all duration-300"
                  onClick={() => { setSearchQuery(''); setTypeFilter('Tous'); setRegionFilter('Toutes'); }}
                >
                  Réinitialiser les filtres
                </Button>
              </motion.div>
            </AnimatePresence>

          ) : (
            <AnimatePresence mode="wait" key={gridKey}>
              <motion.div
                key={gridKey}
                initial="hidden"
                animate="visible"
                exit={{ opacity: 0 }}
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
              >
                {filteredPrograms.map((program, i) => {
                  const title = program.titre;
                  const location = program.localisation;
                  const image = program.image_couverture || program.image;
                  const price = program.prix_mensuel || program.price;

                  return (
                    <motion.div
                      key={program.id}
                      custom={i}
                      variants={cardVariants}
                      layout
                    >
                      <Link
                        to={programUrl(program)}
                        className="group flex flex-col bg-white rounded-2xl overflow-hidden border border-[#E2E6F0] hover:border-[#D38918]/50 shadow-sm hover:shadow-2xl transition-shadow duration-500 h-full"
                      >
                        <div className="relative h-56 bg-gray-100 overflow-hidden">
                          <motion.div
                            className="w-full h-full"
                            whileHover={{ scale: 1.08 }}
                            transition={{ duration: 0.55, ease: 'easeOut' }}
                          >
                            <OptimizedImage
                              src={image ? pb.files.getUrl(program, image) : '/placeholder-property.jpg'}
                              alt={title}
                              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                              className="w-full h-full object-cover"
                            />
                          </motion.div>
                          <div className="absolute top-4 right-4">
                            <span
                              className={`inline-flex items-center px-4 py-1.5 rounded-full text-xs font-bold text-white shadow-md backdrop-blur-sm ${program.status === 'Complet' ? 'bg-red-600' : 'bg-green-600'}`}
                            >
                              {program.status}
                            </span>
                          </div>
                          {/* Gold gradient overlay on hover */}
                          <div className="absolute inset-0 bg-gradient-to-t from-[#1400FF]/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-400" />
                        </div>

                        <div className="p-8 flex flex-col flex-1">
                          <h3 className="text-2xl font-display font-bold mb-4 text-gray-900 group-hover:text-[#1400FF] transition-colors line-clamp-2">
                            {title}
                          </h3>

                          <div className="flex items-center gap-3 text-sm text-gray-600 mb-8">
                            <MapPin size={18} className="text-[#D38918] flex-shrink-0" />
                            <span>{location}{program.region ? `, ${program.region}` : ''}</span>
                          </div>

                          <div className="flex items-center justify-between mb-6 mt-auto">
                            <span className="text-sm text-gray-500 uppercase tracking-wider font-medium">À partir de</span>
                            <span className="text-xl font-bold text-[#1400FF]">
                              {price ? `${price.toLocaleString('fr-FR')} XOF` : 'Sur devis'}
                            </span>
                          </div>

                          <div className="w-full py-3.5 rounded-xl border-2 border-[#1400FF] text-[#1400FF] font-bold text-center group-hover:bg-[#1400FF] group-hover:text-white transition-all duration-300">
                            Découvrir ce programme
                          </div>
                        </div>
                      </Link>
                    </motion.div>
                  );
                })}
              </motion.div>
            </AnimatePresence>
          )}

          {/* Loading more skeletons */}
          {loading && allPrograms.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mt-8">
              {[1, 2, 3].map((i) => (
                <SkeletonCard key={i} delay={(i - 1) * 0.1} />
              ))}
            </div>
          )}

          {/* Load more button */}
          {hasMore && !loading && !error && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="mt-16 text-center"
            >
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.97 }}>
                <Button
                  onClick={() => setPage(p => p + 1)}
                  variant="outline"
                  size="lg"
                  className="border-2 border-[#D38918] text-[#1400FF] hover:bg-[#F4F6FB] font-bold px-10 py-6 h-auto rounded-xl transition-all duration-300"
                >
                  Charger plus de programmes
                </Button>
              </motion.div>
            </motion.div>
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default ProgramsCatalogPage;
