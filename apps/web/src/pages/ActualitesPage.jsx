import React, { useState, useEffect, useCallback } from 'react';
import { Helmet } from 'react-helmet';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { BookOpen, Calendar, Eye, Tag, Pin, Search, ChevronRight, Newspaper, AlertCircle, RefreshCw } from 'lucide-react';
import pb from '@/lib/pocketbaseClient.js';
import Header from '@/components/Header.jsx';
import Footer from '@/components/Footer.jsx';
import { HERO_OVERLAY, BURGUNDY, GOLD } from '@/lib/motion.js';

const CATEGORIES_ALL = ['Toutes', 'Annonce', 'Actualité', 'Promotion', 'Événement', 'Mise à jour', 'Communiqué'];

export const slugify = (str = '') =>
  str.toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/* Mapper un enregistrement PocketBase → objet article normalisé */
function mapArticle(a) {
  let tags = [];
  try {
    if (Array.isArray(a.tags)) tags = a.tags.filter(Boolean);
    else if (typeof a.tags === 'string' && a.tags.trim())
      tags = a.tags.split(',').map(s => s.trim()).filter(Boolean);
  } catch { tags = []; }

  return {
    id:              a.id,
    titre:           a.titre          || 'Sans titre',
    categorie:       a.categorie      || 'Actualité',
    statut:          a.statut         || 'publie',
    auteur:          a.auteur         || 'CPI',
    resume:          a.resume         || '',
    contenu:         a.contenu        || '',
    vues:            a.vues           || 0,
    created:         a.created,
    publie_le:       a.publie_le      || a.created,
    epingle:         a.epingle        || false,
    tags,
    image_couverture: a.image_couverture || a.image_url || '',
    slug:            a.slug           || '',
  };
}

const CAT_COLORS = {
  'Annonce':      { bg: '#FFF3E0', color: '#E65100' },
  'Actualité':    { bg: '#E3F2FD', color: '#1565C0' },
  'Promotion':    { bg: '#F3E5F5', color: '#6A1B9A' },
  'Événement':    { bg: '#E8F5E9', color: '#2E7D32' },
  'Mise à jour':  { bg: '#FBE9E7', color: '#BF360C' },
  'Communiqué':   { bg: '#E8EAF6', color: '#283593' },
};

function ArticleCard({ article: a, getSlug, index, featured }) {
  const slug     = getSlug(a);
  const catStyle = CAT_COLORS[a.categorie] || { bg: '#F5F5F5', color: '#757575' };
  const dateStr  = new Date(a.publie_le || a.created).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
  const readTime = Math.max(1, Math.ceil(((a.contenu || '') + (a.resume || '')).split(/\s+/).length / 200));

  if (featured) {
    return (
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }}>
        <Link to={`/actualites/${slug}`}
          className="group block rounded-3xl overflow-hidden bg-white border border-gray-100 hover:shadow-2xl hover:border-gray-200 transition-all duration-300">
          <div className="grid grid-cols-1 md:grid-cols-[45%_55%]">
            {/* Image */}
            <div className="relative overflow-hidden" style={{ minHeight:'280px', background:`linear-gradient(135deg,${BURGUNDY}20,${GOLD}30)` }}>
              {a.image_couverture ? (
                <img src={a.image_couverture} alt={a.titre}
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                  loading="eager" fetchpriority="high" />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center">
                  <Newspaper size={64} style={{ color:`${BURGUNDY}25` }} />
                </div>
              )}
              <div className="absolute inset-0" style={{ background:'linear-gradient(to top, rgba(21,14,61,0.55) 0%, transparent 65%)' }} />
              {a.epingle && (
                <div className="absolute top-4 left-4 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-amber-400 text-white shadow-lg">
                  <Pin size={11} /> Épinglé
                </div>
              )}
              <div className="absolute bottom-4 left-4">
                <span className="px-3 py-1.5 rounded-full text-xs font-bold shadow-md" style={{ background:catStyle.bg, color:catStyle.color }}>
                  {a.categorie}
                </span>
              </div>
            </div>
            {/* Contenu */}
            <div className="p-8 flex flex-col justify-between">
              <div>
                <div className="flex items-center flex-wrap gap-3 text-xs text-gray-400 mb-4">
                  <span className="flex items-center gap-1.5"><Calendar size={11}/>{dateStr}</span>
                  <span className="w-1 h-1 rounded-full bg-gray-300"/>
                  <span>{readTime} min de lecture</span>
                  {a.vues > 0 && <><span className="w-1 h-1 rounded-full bg-gray-300"/><span className="flex items-center gap-1"><Eye size={11}/>{a.vues}</span></>}
                </div>
                <h3 className="font-black text-gray-900 text-xl leading-tight mb-3 group-hover:text-[#1400FF] transition-colors line-clamp-3">
                  {a.titre}
                </h3>
                {a.resume && <p className="text-sm text-gray-500 leading-relaxed line-clamp-3">{a.resume}</p>}
              </div>
              <div className="flex items-center justify-between mt-6 pt-5 border-t border-gray-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-black"
                    style={{ background:`linear-gradient(135deg,${BURGUNDY},#D38918)` }}>
                    {(a.auteur||'C')[0].toUpperCase()}
                  </div>
                  <span className="text-xs font-semibold text-gray-600">{a.auteur||'CPI'}</span>
                </div>
                <span className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold text-white transition-all group-hover:gap-2.5"
                  style={{ background:BURGUNDY }}>
                  Lire l'article <ChevronRight size={13}/>
                </span>
              </div>
            </div>
          </div>
        </Link>
      </motion.div>
    );
  }

  return (
    <motion.div initial={{ opacity:0, y:16 }} animate={{ opacity:1, y:0 }} transition={{ delay: index * 0.05 }}>
      <Link to={`/actualites/${slug}`}
        className="group block rounded-2xl overflow-hidden bg-white border border-gray-100 hover:shadow-xl hover:border-gray-200 hover:-translate-y-1 transition-all duration-300 h-full flex flex-col">
        {/* Image */}
        <div className="relative overflow-hidden flex-shrink-0"
          style={{ height:'180px', background:`linear-gradient(135deg,${BURGUNDY}15,${GOLD}20)` }}>
          {a.image_couverture ? (
            <img src={a.image_couverture} alt={a.titre}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"/>
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Newspaper size={44} style={{ color:`${BURGUNDY}25` }}/>
            </div>
          )}
          <div className="absolute inset-0" style={{ background:'linear-gradient(to top,rgba(0,0,0,0.45) 0%,transparent 55%)' }}/>
          {a.epingle && (
            <div className="absolute top-3 left-3 flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-bold bg-amber-400 text-white shadow-md">
              <Pin size={9}/> Épinglé
            </div>
          )}
          <div className="absolute top-3 right-3">
            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold shadow-sm" style={{ background:catStyle.bg, color:catStyle.color }}>
              {a.categorie}
            </span>
          </div>
          <div className="absolute bottom-3 left-3">
            <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-black/50 text-white backdrop-blur-sm">
              {readTime} min
            </span>
          </div>
        </div>

        {/* Contenu */}
        <div className="p-5 flex flex-col flex-1">
          <h3 className="font-bold text-gray-900 text-sm leading-snug mb-2 line-clamp-2 group-hover:text-[#1400FF] transition-colors">
            {a.titre}
          </h3>
          {a.resume && <p className="text-xs text-gray-500 line-clamp-2 mb-3 leading-relaxed flex-1">{a.resume}</p>}

          <div className="flex items-center justify-between mt-auto pt-3 border-t border-gray-50">
            <div className="flex items-center gap-2 text-[10px] text-gray-400">
              <span className="flex items-center gap-1"><Calendar size={10}/>{dateStr}</span>
              {a.vues > 0 && <span className="flex items-center gap-1 ml-1"><Eye size={10}/>{a.vues}</span>}
            </div>
            <span className="flex items-center gap-1 text-xs font-bold transition-all group-hover:gap-2" style={{ color:BURGUNDY }}>
              Lire <ChevronRight size={12}/>
            </span>
          </div>

          {a.tags?.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-3 pt-3 border-t border-gray-50">
              {a.tags.slice(0,3).map((t,i) => (
                <span key={i} className="px-2 py-0.5 bg-gray-50 text-gray-400 text-[10px] rounded-md flex items-center gap-1 border border-gray-100">
                  <Tag size={8}/> {t}
                </span>
              ))}
            </div>
          )}
        </div>
      </Link>
    </motion.div>
  );
}

export default function ActualitesPage() {
  const [articles,  setArticles]  = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [fetchError, setFetchError] = useState(false);
  const [search,    setSearch]    = useState('');
  const [catFilter, setCatFilter] = useState('Toutes');
  const [heroCms,   setHeroCms]   = useState({});

  /* ── Fetch articles publiés depuis PocketBase ──
       IMPORTANT : le proxy Hostinger bloque les paramètres filter= dans la
       query string (400). On récupère TOUS les enregistrements et on filtre
       côté client pour ne garder que statut = "publie". ── */
  const fetchArticles = useCallback(async () => {
    setLoading(true);
    setFetchError(false);
    try {
      /* Le proxy Hostinger bloque filter= ET sort= dans la query string.
         On passe AUCUN paramètre sensible côté SDK → tout est fait côté client. */
      const result = await pb.collection('news').getFullList({
        $autoCancel: false,
      });

      // Filtre + tri côté client
      const published = result
        .map(mapArticle)
        .filter(a => a.statut === 'publie')
        .sort((a, b) => {
          // épinglés d'abord
          if (b.epingle !== a.epingle) return b.epingle ? 1 : -1;
          // puis par date de publication desc
          const da = new Date(a.publie_le || a.created || 0).getTime();
          const db = new Date(b.publie_le || b.created || 0).getTime();
          return db - da;
        });

      setArticles(published);
    } catch (err) {
      console.error('[ActualitesPage] fetch error:', err);
      setFetchError(true);
      setArticles([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    pb.collection('pages_content').getFullList({
      filter: 'page_name = "actualites"', sort: 'order', $autoCancel: false,
    }).then(rows => {
      const m = {}; rows.forEach(r => { m[r.section_name] = r; }); setHeroCms(m);
    }).catch(() => {});

    fetchArticles();

    /* ── Abonnement temps réel — toute modification dans le back-office
          (création, mise à jour statut, modification titre/image…)
          est immédiatement reflétée sur la page publique ── */
    let unsubscribed = false;
    pb.collection('news').subscribe('*', (e) => {
      if (unsubscribed) return;
      if (e.action === 'create' || e.action === 'update' || e.action === 'delete') {
        // Recharger la liste complète pour être sûr du filtre statut="publie"
        fetchArticles();
      }
    }).catch(() => {}); // subscription silencieuse si offline

    return () => {
      unsubscribed = true;
      pb.collection('news').unsubscribe('*').catch(() => {});
    };
  }, [fetchArticles]);

  const getSlug = (a) => a.slug || slugify(a.titre) || a.id;

  const filtered = articles.filter(a => {
    const matchSearch = !search.trim()
      || a.titre.toLowerCase().includes(search.toLowerCase())
      || a.resume.toLowerCase().includes(search.toLowerCase());
    const matchCat = catFilter === 'Toutes' || a.categorie === catFilter;
    return matchSearch && matchCat;
  });

  const pinned  = filtered.filter(a => a.epingle);
  const regular = filtered.filter(a => !a.epingle);

  return (
    <>
      <Helmet>
        <title>Actualités CPI — Programme enseignants Sénégal</title>
        <meta name="description" content="Actualités CPI Immobilier : avancement chantier Ngolfagnick, nouvelles offres villas et parcelles pour enseignants du Sénégal, événements CHUES." />
        <link rel="canonical" href="https://cpi-chues.com/actualites" />
        <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
        <meta name="keywords" content="actualités CPI Immobilier, news programme enseignants Sénégal, annonces CPI CHUES, avancement chantier Ngolfagnick, offres immobilières enseignants Thiès, événements CPI immobilier Sénégal, publications promoteur enseignants, nouvelles programme CHUES 2026, actualité logement enseignant Sénégal, information villa parcelle Thiès" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="CPI Immobilier Sénégal" />
        <meta property="og:locale" content="fr_SN" />
        <meta property="og:title" content="Actualités | CPI Immobilier CHUES" />
        <meta property="og:description" content="Dernières nouvelles et offres de CPI Immobilier pour les enseignants du Sénégal." />
        <meta property="og:url" content="https://cpi-chues.com/actualites" />
        <meta property="og:image" content="https://res.cloudinary.com/dhh5g4a2h/image/upload/f_auto,q_auto/v1776770076/Famille_africaine_devant_une_maison_moderne_mlbhdo.png" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content="Actualités CPI Immobilier — Programme enseignants Sénégal" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Actualités | CPI Immobilier CHUES" />
        <meta name="twitter:description" content="Dernières nouvelles et offres de CPI Immobilier pour les enseignants du Sénégal." />
        <meta name="twitter:image" content="https://res.cloudinary.com/dhh5g4a2h/image/upload/f_auto,q_auto/v1776770076/Famille_africaine_devant_une_maison_moderne_mlbhdo.png" />
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Accueil', item: 'https://cpi-chues.com/' },
            { '@type': 'ListItem', position: 2, name: 'Actualités' },
          ],
        })}</script>
        {articles.length > 0 && (
          <script type="application/ld+json">{JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'CollectionPage',
            name: 'Actualités CPI Immobilier — Programme enseignants Sénégal',
            description: 'Annonces, avancement chantier, nouvelles offres et événements du programme immobilier CPI CHUES pour les enseignants du Sénégal.',
            url: 'https://cpi-chues.com/actualites',
            publisher: {
              '@type': 'Organization',
              name: 'CPI — Compagnie Prestige Immobilier',
              logo: { '@type': 'ImageObject', url: 'https://cpi-chues.com/logos/cpi-logo.png' },
            },
            mainEntity: {
              '@type': 'ItemList',
              numberOfItems: articles.length,
              itemListElement: articles.slice(0, 10).map((a, i) => ({
                '@type': 'ListItem',
                position: i + 1,
                url: `https://cpi-chues.com/actualites/${a.slug}`,
                name: a.titre,
              })),
            },
          })}</script>
        )}
      </Helmet>
      <Header />

      {/* ── Hero ─────────────────────────────────────────────── */}
      <section
        className="relative min-h-[80vh] flex items-center overflow-hidden"
        style={{ background: '#150E3D' }}
      >
        {/* Image de fond CMS */}
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${heroCms['hero_background']?.image_url || ''})` }}
        />
        {/* Overlay bordeaux */}
        <div className="absolute inset-0" style={{ background: HERO_OVERLAY }} />
        {/* Dot grid */}
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{ backgroundImage: 'radial-gradient(circle, #fff 1px, transparent 1px)', backgroundSize: '28px 28px' }}
        />
        {/* Gold top line */}
        <div
          className="absolute top-0 left-0 right-0 h-[2px]"
          style={{ background: `linear-gradient(90deg, transparent, ${GOLD}, transparent)`, opacity: 0.6 }}
        />
        <div className="max-w-4xl mx-auto px-5 text-center relative z-10 w-full py-24">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <div
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full mb-5 text-sm font-medium"
              style={{ background: `${BURGUNDY}30`, border: `1px solid ${BURGUNDY}60`, color: GOLD }}
            >
              <Newspaper size={14} /> Actualités &amp; Publications
            </div>
            <h1 className="text-4xl sm:text-5xl font-bold text-white mb-4 leading-tight">
              {heroCms['hero']?.title || <>Nos <span style={{ color: GOLD }}>Actualités</span></>}
            </h1>
            <p className="text-white/60 text-lg max-w-2xl mx-auto leading-relaxed">
              {heroCms['hero']?.description || 'Restez informé des dernières nouvelles, annonces et offres de CPI Immobilier'}
            </p>
          </motion.div>
        </div>
      </section>

      {/* ── Stats bar ── */}
      <div style={{ background:'#150E3D' }}>
        <div className="max-w-6xl mx-auto px-5 py-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { label:'Articles publiés', value: articles.length, icon: BookOpen, color: GOLD },
              { label:'Catégories', value: CATEGORIES_ALL.length - 1, icon: Tag, color:'#1400FF' },
              { label:'Dernière mise à jour', value: articles[0] ? new Date(articles[0].publie_le||articles[0].created).toLocaleDateString('fr-FR',{month:'short',year:'numeric'}) : '—', icon: Calendar, color:'#86efac' },
            ].map(({ label, value, icon: Icon, color }) => (
              <div key={label} className="flex items-center gap-3 px-4 py-3 rounded-2xl"
                style={{ background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.08)' }}>
                <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                  style={{ background:'rgba(255,255,255,0.08)' }}>
                  <Icon size={15} style={{ color }} />
                </div>
                <div>
                  <p className="text-white font-black text-sm leading-none">{value}</p>
                  <p className="text-white/70 text-[10px] font-medium mt-0.5">{label}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Sticky filters ────────────────────────────────────── */}
      <div className="sticky top-[64px] z-30 bg-white/98 backdrop-blur-md border-b border-gray-100 shadow-sm">
        <div className="max-w-6xl mx-auto px-5 py-3.5 flex flex-col sm:flex-row items-center gap-3">
          <div className="relative w-full sm:w-auto sm:flex-1 sm:max-w-xs">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Rechercher un article..."
              className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-[#1400FF] focus:ring-1 focus:ring-[#1400FF]/20"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES_ALL.map(cat => (
              <button
                key={cat}
                onClick={() => setCatFilter(cat)}
                className="px-3 py-1.5 rounded-full text-xs font-medium transition-all border"
                style={catFilter === cat
                  ? { background: BURGUNDY, color: '#fff', borderColor: BURGUNDY }
                  : { background: '#fff', color: '#6b7280', borderColor: '#e5e7eb' }
                }
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Articles grid ─────────────────────────────────────── */}
      <main id="main-content" tabIndex={-1} className="max-w-6xl mx-auto px-5 py-12">
        {loading ? (
          /* Squelettes de chargement */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map(i => (
              <div key={i} className="rounded-2xl overflow-hidden bg-white border border-gray-100 animate-pulse">
                <div className="h-40 bg-gray-200" />
                <div className="p-5 space-y-3">
                  <div className="h-4 bg-gray-200 rounded w-3/4" />
                  <div className="h-3 bg-gray-100 rounded w-full" />
                  <div className="h-3 bg-gray-100 rounded w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : fetchError ? (
          /* Erreur connexion back-office */
          <div className="text-center py-20">
            <AlertCircle size={52} className="mx-auto mb-4 text-red-300" />
            <p className="text-gray-700 text-lg font-semibold">Impossible de charger les actualités</p>
            <p className="text-gray-400 text-sm mt-1">Vérifiez votre connexion ou réessayez dans quelques instants.</p>
            <button
              onClick={fetchArticles}
              className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white"
              style={{ background: BURGUNDY }}
            >
              <RefreshCw size={14} /> Réessayer
            </button>
          </div>
        ) : filtered.length === 0 && articles.length === 0 ? (
          /* Aucun article publié dans le back-office */
          <div className="text-center py-20">
            <Newspaper size={52} className="mx-auto mb-4 text-gray-300" />
            <p className="text-gray-500 text-lg font-medium">Aucune actualité publiée</p>
            <p className="text-gray-400 text-sm mt-1">Les prochaines publications apparaîtront ici dès leur mise en ligne.</p>
          </div>
        ) : filtered.length === 0 ? (
          /* Filtre/recherche sans résultat */
          <div className="text-center py-20">
            <BookOpen size={52} className="mx-auto mb-4 text-gray-300" />
            <p className="text-gray-500 text-lg font-medium">Aucun article trouvé</p>
            <p className="text-gray-400 text-sm mt-1">Essayez de modifier votre recherche ou filtre</p>
            <button
              onClick={() => { setSearch(''); setCatFilter('Toutes'); }}
              className="mt-4 px-5 py-2 rounded-xl text-sm font-medium text-white"
              style={{ background: BURGUNDY }}
            >
              Réinitialiser
            </button>
          </div>
        ) : (
          <>
            {/* Épinglés */}
            {pinned.length > 0 && (
              <div className="mb-10">
                <p className="text-xs font-bold uppercase tracking-widest mb-4 flex items-center gap-2" style={{ color: GOLD }}>
                  <Pin size={12} /> Articles épinglés
                </p>
                <div className="space-y-4">
                  {pinned.map((a, i) => (
                    <ArticleCard key={a.id} article={a} getSlug={getSlug} index={i} featured />
                  ))}
                </div>
              </div>
            )}

            {/* Réguliers */}
            {regular.length > 0 && (
              <div>
                {pinned.length > 0 && (
                  <p className="text-xs font-bold uppercase tracking-widest mb-4" style={{ color: 'rgba(0,0,0,0.3)' }}>
                    Toutes les actualités
                  </p>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {regular.map((a, i) => (
                    <ArticleCard key={a.id} article={a} getSlug={getSlug} index={i} />
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </main>

      <Footer />
    </>
  );
}
