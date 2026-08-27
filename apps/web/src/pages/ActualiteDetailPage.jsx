import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { Link, useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft, Calendar, Eye, Tag, Pin, User, ChevronRight,
  Newspaper, Share2, X, ChevronLeft, Play, ImageIcon, ArrowRight,
  ExternalLink, Clock
} from 'lucide-react';
import pb from '@/lib/pocketbaseClient.js';
import Header from '@/components/Header.jsx';
import Footer from '@/components/Footer.jsx';
import { slugify } from '@/pages/ActualitesPage.jsx';
import { BURGUNDY, GOLD } from '@/lib/motion.js';

const CAT_COLORS = {
  'Annonce':      { bg: '#FFF3E0', color: '#E65100' },
  'Actualité':    { bg: '#E3F2FD', color: '#1565C0' },
  'Promotion':    { bg: '#F3E5F5', color: '#6A1B9A' },
  'Événement':    { bg: '#E8F5E9', color: '#2E7D32' },
  'Mise à jour':  { bg: '#FBE9E7', color: '#BF360C' },
  'Communiqué':   { bg: '#E8EAF6', color: '#283593' },
};

/* ── Pas de données demo — toutes les données viennent du back-office ── */

/* ── normalizeMediaList ──────────────────────────────────────────────────────
   Accepte tous les formats possibles que PocketBase peut renvoyer :
   - tableau JS           → ["url1","url2"]
   - chaîne JSON          → '["url1","url2"]'
   - chaîne newlines      → "url1\nurl2"
   - chaîne virgules      → "url1,url2"
   - valeur vide / null   → []
   ────────────────────────────────────────────────────────────────────────── */
function normalizeMediaList(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value.map(v => String(v).trim()).filter(Boolean);
  if (typeof value === 'string') {
    const str = value.trim();
    if (!str) return [];
    // JSON array string → parse first
    if (str.startsWith('[')) {
      try {
        const parsed = JSON.parse(str);
        if (Array.isArray(parsed)) return parsed.map(v => String(v).trim()).filter(Boolean);
      } catch {}
    }
    // Newline-separated
    if (str.includes('\n')) return str.split('\n').map(s => s.trim()).filter(Boolean);
    // Comma-separated (but not a URL — URLs contain commas only inside query strings)
    if (str.includes(',') && !str.startsWith('http')) return str.split(',').map(s => s.trim()).filter(Boolean);
    // Single value
    return str ? [str] : [];
  }
  return [];
}

/* ── Helpers ─────────────────────────────────────────────────────────────── */
function mapArticle(a) {
  const gallery = normalizeMediaList(a.gallery);
  const videos  = normalizeMediaList(a.videos);

  return {
    id: a.id,
    titre: a.titre || 'Sans titre',
    categorie: a.categorie || 'Actualité',
    statut: a.statut || 'publie',
    auteur: a.auteur || 'CPI Admin',
    resume: a.resume || '',
    contenu: a.contenu || '',
    vues: a.vues || 0,
    created: a.created,
    publie_le: a.publie_le || a.created,
    epingle: a.epingle || false,
    tags: Array.isArray(a.tags) ? a.tags : [],
    image_couverture: a.image_couverture || a.image_url || '',
    slug: a.slug || '',
    gallery,
    videos,
  };
}

function handleShare(titre) {
  if (navigator.share) {
    navigator.share({ title: titre, url: window.location.href }).catch(() => {});
  } else {
    navigator.clipboard.writeText(window.location.href).catch(() => {});
    // small visual feedback could be added here
  }
}

/* ── YouTube embed URL ───────────────────────────────────────────────────── */
function toYouTubeEmbed(url = '') {
  try {
    if (!url.trim()) return null;
    const u = new URL(url);
    let videoId = null;
    if (u.hostname.includes('youtu.be')) {
      videoId = u.pathname.slice(1).split('?')[0];
    } else if (u.hostname.includes('youtube.com')) {
      videoId = u.searchParams.get('v');
      if (!videoId && u.pathname.startsWith('/embed/')) {
        videoId = u.pathname.replace('/embed/', '').split('?')[0];
      }
    } else if (u.hostname.includes('vimeo.com')) {
      return `https://player.vimeo.com/video/${u.pathname.split('/').filter(Boolean).pop()}`;
    }
    return videoId ? `https://www.youtube.com/embed/${videoId}` : null;
  } catch { return null; }
}

/* ── Lightbox ────────────────────────────────────────────────────────────── */
function Lightbox({ images, startIndex, onClose }) {
  const [idx, setIdx] = useState(startIndex);
  const prev = () => setIdx(i => (i - 1 + images.length) % images.length);
  const next = () => setIdx(i => (i + 1) % images.length);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowLeft')  prev();
      if (e.key === 'ArrowRight') next();
      if (e.key === 'Escape')     onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 z-[999] flex items-center justify-center"
        style={{ background: 'rgba(0,0,0,0.95)' }}
        onClick={onClose}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-10 h-10 rounded-full flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 transition-all z-10"
        >
          <X size={20} />
        </button>
        {images.length > 1 && (
          <>
            <button
              onClick={(e) => { e.stopPropagation(); prev(); }}
              className="absolute left-4 w-10 h-10 rounded-full flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 transition-all"
            >
              <ChevronLeft size={22} />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); next(); }}
              className="absolute right-4 w-10 h-10 rounded-full flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 transition-all"
            >
              <ChevronRight size={22} />
            </button>
          </>
        )}
        <motion.img
          key={idx}
          initial={{ scale: 0.92, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.25 }}
          src={images[idx]}
          alt={`Photo ${idx + 1}`}
          className="max-w-[90vw] max-h-[85vh] object-contain rounded-xl shadow-2xl"
          onClick={e => e.stopPropagation()}
        />
        {images.length > 1 && (
          <div className="absolute bottom-4 flex items-center gap-1.5">
            {images.map((_, i) => (
              <button
                key={i}
                onClick={(e) => { e.stopPropagation(); setIdx(i); }}
                className="w-2 h-2 rounded-full transition-all"
                style={{ background: i === idx ? '#fff' : 'rgba(255,255,255,0.3)' }}
              />
            ))}
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  );
}

/* ══════════════════════════════════════════════════════════════════════════ */
export default function ActualiteDetailPage() {
  const { slug } = useParams();
  const [article,  setArticle]  = useState(null);
  const [related,  setRelated]  = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [lightbox, setLightbox] = useState({ open: false, idx: 0 });

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;

    (async () => {
      setLoading(true);
      setNotFound(false);
      setArticle(null);
      setRelated([]);

      const findInList = (list) =>
        list.find(a => a.slug === slug || slugify(a.titre) === slug || a.id === slug);

      try {
        /* IMPORTANT : le proxy Hostinger bloque les paramètres filter= (400).
           On récupère TOUS les enregistrements et on filtre côté client. */
        /* Le proxy Hostinger bloque filter= ET sort= → pas de params SDK sensibles */
        const result = await pb.collection('news').getFullList({
          $autoCancel: false,
        });

        // Garder uniquement les articles publiés, mapper
        const all = result
          .map(mapArticle)
          .filter(a => a.statut === 'publie');

        // Trouver l'article correspondant au slug/id de l'URL
        const found = all.find(
          a => a.id === slug || a.slug === slug || slugify(a.titre) === slug
        ) || null;

        if (cancelled) return;

        if (found) {
          setArticle(found);
          // Articles liés — même catégorie, hors article courant (client-side)
          setRelated(
            all.filter(a => a.id !== found.id && a.categorie === found.categorie).slice(0, 3)
          );
          // Incrémenter compteur de vues (fire-and-forget)
          pb.collection('news')
            .update(found.id, { vues: (found.vues || 0) + 1 }, { $autoCancel: false })
            .catch(() => {});
        } else {
          // Article non trouvé dans le back-office → 404 propre
          setNotFound(true);
        }
      } catch (err) {
        if (cancelled) return;
        console.error('[ActualiteDetailPage] fetch error:', err);
        // Erreur réseau → 404 propre (pas de fallback demo)
        setNotFound(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => { cancelled = true; };
  }, [slug]);

  /* ── Loading ──────────────────────────────────────────────── */
  if (loading) {
    return (
      <>
        <Header />
        <div className="min-h-screen flex items-center justify-center bg-gray-50 pt-20">
          <div className="text-center">
            <div className="w-10 h-10 rounded-full border-4 border-gray-200 border-t-[#1400FF] animate-spin mx-auto mb-4" />
            <p className="text-gray-500 text-sm">Chargement de l'article…</p>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  /* ── Not found ────────────────────────────────────────────── */
  if (notFound || !article) {
    return (
      <>
        <Header />
        <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 pt-20 px-5">
          <Newspaper size={64} className="text-gray-300 mb-4" />
          <h1 className="text-2xl font-bold text-gray-800 mb-2">Article introuvable</h1>
          <p className="text-gray-500 mb-6 text-center max-w-sm">
            L'article que vous recherchez n'existe pas ou a été supprimé.
          </p>
          <Link
            to="/actualites"
            className="flex items-center gap-2 px-6 py-3 rounded-xl text-white font-semibold transition-all hover:shadow-lg"
            style={{ background: BURGUNDY }}
          >
            <ArrowLeft size={16} /> Retour aux actualités
          </Link>
        </div>
        <Footer />
      </>
    );
  }

  const catStyle     = CAT_COLORS[article.categorie] || { bg: '#F5F5F5', color: '#757575' };
  const dateStr      = new Date(article.publie_le || article.created)
    .toLocaleDateString('fr-FR', { dateStyle: 'long' });
  const readTime     = Math.max(1, Math.ceil((article.contenu || '').split(/\s+/).length / 200));

  // galleryImages = uniquement les photos de la galerie (pas la couverture)
  const galleryImages = (article.gallery || []).filter(Boolean);
  // lightboxImages = couverture + galerie (pour navigation dans le lightbox)
  const lightboxImages = [
    ...(article.image_couverture ? [article.image_couverture] : []),
    ...galleryImages,
  ].filter(Boolean);

  const embedVideos = (article.videos || []).map(toYouTubeEmbed).filter(Boolean);

  return (
    <>
      <Helmet>
        <title>{article.titre} | CPI Immobilier</title>
        <meta name="description" content={article.resume || `${article.titre} — CPI Immobilier`} />
        <link rel="canonical" href={`https://cpi-chues.com/actualites/${article.slug}`} />
        <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
        <meta name="keywords" content={`${article.titre}, actualité CPI Immobilier, news programme enseignants Sénégal, CPI CHUES actualité, immobilier enseignant Thiès, programme logement enseignant Sénégal${(article.tags || []).length ? ', ' + article.tags.join(', ') : ''}`} />
        <meta property="og:title"       content={article.titre} />
        <meta property="og:description" content={article.resume} />
        <meta property="og:type"        content="article" />
        <meta property="og:url"         content={`https://cpi-chues.com/actualites/${article.slug}`} />
        <meta property="og:locale"      content="fr_SN" />
        <meta property="og:site_name"   content="CPI Immobilier Sénégal" />
        {article.publie_le && <meta property="article:published_time" content={article.publie_le} />}
        {article.updated   && <meta property="article:modified_time"  content={article.updated} />}
        {article.auteur    && <meta property="article:author"         content={article.auteur} />}
        <meta property="article:section"           content="Immobilier Sénégal" />
        <meta property="article:publisher"         content="https://fr-fr.facebook.com/immobilierCPI/" />
        {(article.tags || []).map(t => <meta key={t} property="article:tag" content={t} />)}
        <meta property="og:image" content={article.image_couverture || 'https://cpi-chues.com/logos/cpi-logo.png'} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content={article.titre} />
        <meta name="twitter:card"        content="summary_large_image" />
        <meta name="twitter:title"       content={article.titre} />
        <meta name="twitter:description" content={article.resume || article.titre} />
        <meta name="twitter:image" content={article.image_couverture || 'https://cpi-chues.com/logos/cpi-logo.png'} />
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'NewsArticle',
          headline: article.titre,
          description: article.resume || article.titre,
          image: article.image_couverture ? [article.image_couverture] : ['https://cpi-chues.com/logos/cpi-logo.png'],
          datePublished: article.publie_le || article.created,
          dateModified: article.updated || article.publie_le || article.created,
          author: { '@type': 'Person', name: article.auteur || 'CPI Immobilier' },
          publisher: {
            '@type': 'Organization',
            name: 'CPI — Compagnie Prestige Immobilier',
            logo: { '@type': 'ImageObject', url: 'https://cpi-chues.com/logos/cpi-logo.png' },
          },
          url: `https://cpi-chues.com/actualites/${article.slug}`,
          mainEntityOfPage: { '@type': 'WebPage', '@id': `https://cpi-chues.com/actualites/${article.slug}` },
        })}</script>
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Accueil', item: 'https://cpi-chues.com/' },
            { '@type': 'ListItem', position: 2, name: 'Actualités', item: 'https://cpi-chues.com/actualites' },
            { '@type': 'ListItem', position: 3, name: article.titre },
          ],
        })}</script>
      </Helmet>
      <Header />

      {/* ── Hero / Cover ────────────────────────────────────────────────────── */}
      <div className="relative pt-16" style={{ background: `linear-gradient(135deg, #150E3D, #1E0A4A)` }}>
        <div
          className="absolute top-0 left-0 right-0 h-[2px]"
          style={{ background: `linear-gradient(90deg, transparent, ${GOLD}, transparent)`, opacity: 0.6 }}
        />
        {article.image_couverture ? (
          <div
            className="relative h-72 sm:h-96 lg:h-[480px] overflow-hidden cursor-zoom-in"
            onClick={() => lightboxImages.length > 0 && setLightbox({ open: true, idx: 0 })}
          >
            <img
              src={article.image_couverture}
              alt={article.titre}
              className="w-full h-full object-cover"
              style={{ opacity: 0.55 }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#150E3D] via-[#150E3D]/40 to-transparent" />
            {/* Hint overlay */}
            <div className="absolute top-4 right-4 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium text-white/80" style={{ background: 'rgba(0,0,0,0.4)' }}>
              <ImageIcon size={12} /> Cliquer pour agrandir
            </div>
            {/* Bottom gradient metadata */}
            <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-10">
              <div className="max-w-3xl mx-auto">
                <Link
                  to="/actualites"
                  className="inline-flex items-center gap-1.5 text-white/55 hover:text-white text-sm mb-4 transition-colors"
                  onClick={e => e.stopPropagation()}
                >
                  <ArrowLeft size={14} /> Retour aux actualités
                </Link>
                <div className="flex flex-wrap items-center gap-2 mb-3">
                  <span className="px-3 py-1 rounded-full text-xs font-bold" style={{ background: catStyle.bg, color: catStyle.color }}>
                    {article.categorie}
                  </span>
                  {article.epingle && (
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-amber-400/20 text-amber-300 border border-amber-400/30">
                      <Pin size={10} /> Épinglé
                    </span>
                  )}
                </div>
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white leading-snug drop-shadow-sm">
                  {article.titre}
                </h1>
              </div>
            </div>
          </div>
        ) : (
          <div className="relative pt-12 pb-10 px-5">
            <div
              className="absolute inset-0 opacity-[0.04]"
              style={{ backgroundImage: 'radial-gradient(circle, #fff 1px, transparent 1px)', backgroundSize: '28px 28px' }}
            />
            <div className="max-w-3xl mx-auto relative">
              <Link
                to="/actualites"
                className="inline-flex items-center gap-1.5 text-white/55 hover:text-white text-sm mb-6 transition-colors"
              >
                <ArrowLeft size={14} /> Retour aux actualités
              </Link>
              <div className="flex flex-wrap items-center gap-2 mb-4">
                <span className="px-3 py-1 rounded-full text-xs font-bold" style={{ background: catStyle.bg, color: catStyle.color }}>
                  {article.categorie}
                </span>
                {article.epingle && (
                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-amber-400/20 text-amber-300 border border-amber-400/30">
                    <Pin size={10} /> Épinglé
                  </span>
                )}
              </div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white leading-snug">
                {article.titre}
              </h1>
            </div>
          </div>
        )}
      </div>

      {/* ── Main content ─────────────────────────────────────────────────────── */}
      <main id="main-content" tabIndex={-1} className="max-w-3xl mx-auto px-5 py-10">

        {/* ── Meta bar ──────────────────────────────────────────────────────── */}
        <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500 mb-8 pb-6 border-b border-gray-100">
          <span className="flex items-center gap-1.5"><User size={14} /> {article.auteur}</span>
          <span className="flex items-center gap-1.5"><Calendar size={14} /> {dateStr}</span>
          <span className="flex items-center gap-1.5"><Clock size={14} /> {readTime} min de lecture</span>
          {article.vues > 0 && (
            <span className="flex items-center gap-1.5">
              <Eye size={14} /> {article.vues} vue{article.vues > 1 ? 's' : ''}
            </span>
          )}
          <button
            onClick={() => handleShare(article.titre)}
            className="ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 hover:border-[#1400FF] hover:text-[#1400FF] transition-all text-xs font-medium"
          >
            <Share2 size={13} /> Partager
          </button>
        </div>

        {/* ── Résumé ───────────────────────────────────────────────────────── */}
        {article.resume && (
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-lg text-gray-600 font-medium leading-relaxed mb-8 pl-4 border-l-4"
            style={{ borderColor: BURGUNDY }}
          >
            {article.resume}
          </motion.p>
        )}

        {/* ── Corps de l'article ───────────────────────────────────────────── */}
        {article.contenu ? (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="prose-custom mb-10"
          >
            {article.contenu.split('\n').map((para, i) => {
              const trimmed = para.trim();
              if (!trimmed) return <div key={i} className="h-3" />;
              // Headings: lignes commençant par ## ou #
              if (trimmed.startsWith('## ')) {
                return <h2 key={i} className="text-xl font-bold text-gray-900 mt-8 mb-3">{trimmed.slice(3)}</h2>;
              }
              if (trimmed.startsWith('# ')) {
                return <h1 key={i} className="text-2xl font-bold text-gray-900 mt-8 mb-3">{trimmed.slice(2)}</h1>;
              }
              return (
                <p key={i} className="text-gray-700 leading-[1.85] mb-4 text-[16px]">{trimmed}</p>
              );
            })}
          </motion.div>
        ) : (
          <div className="mb-10 p-6 rounded-xl bg-gray-50 text-gray-400 text-sm italic text-center">
            Contenu complet non disponible.
          </div>
        )}

        {/* ── Galerie photos ───────────────────────────────────────────────── */}
        {/* N'affiche que les images de la galerie (pas la couverture déjà visible dans le hero) */}
        {galleryImages.length > 0 && (
          <div className="mb-10">
            <h2 className="text-base font-bold text-gray-800 mb-4 flex items-center gap-2">
              <ImageIcon size={16} style={{ color: BURGUNDY }} />
              Galerie photos
              <span className="text-xs font-normal text-gray-400">
                ({galleryImages.length} photo{galleryImages.length > 1 ? 's' : ''})
              </span>
            </h2>
            <div className={`grid gap-3 ${
              galleryImages.length === 1 ? 'grid-cols-1' :
              galleryImages.length === 2 ? 'grid-cols-2' :
              galleryImages.length === 3 ? 'grid-cols-3' :
              'grid-cols-2 sm:grid-cols-3'
            }`}>
              {galleryImages.map((img, i) => {
                // Dans le lightbox, la couverture est à l'index 0 si elle existe
                const lightboxIdx = article.image_couverture ? i + 1 : i;
                return (
                  <motion.div
                    key={i}
                    whileHover={{ scale: 1.02 }}
                    transition={{ duration: 0.2 }}
                    className="relative overflow-hidden rounded-xl cursor-zoom-in group"
                    style={{ aspectRatio: '4/3' }}
                    onClick={() => setLightbox({ open: true, idx: lightboxIdx })}
                  >
                    <img
                      src={img}
                      alt={`Photo galerie ${i + 1}`}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      onError={e => { e.currentTarget.parentElement.style.display = 'none'; }}
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-all flex items-center justify-center">
                      <ImageIcon size={20} className="text-white opacity-0 group-hover:opacity-100 transition-opacity drop-shadow" />
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── Vidéos ───────────────────────────────────────────────────────── */}
        {embedVideos.length > 0 && (
          <div className="mb-10">
            <h2 className="text-base font-bold text-gray-800 mb-4 flex items-center gap-2">
              <Play size={16} style={{ color: BURGUNDY }} />
              Vidéo{embedVideos.length > 1 ? 's' : ''}
            </h2>
            <div className="space-y-5">
              {embedVideos.map((src, i) => (
                <div
                  key={i}
                  className="rounded-2xl overflow-hidden shadow-md"
                  style={{ aspectRatio: '16/9' }}
                >
                  <iframe
                    src={src}
                    title={`Vidéo ${i + 1}`}
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    loading="lazy"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Tags ──────────────────────────────────────────────────────────── */}
        {article.tags?.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-8">
            {article.tags.map((t, i) => (
              <span
                key={i}
                className="flex items-center gap-1 px-3 py-1.5 bg-gray-100 text-gray-600 text-xs font-medium rounded-full hover:bg-gray-200 transition-colors"
              >
                <Tag size={11} /> {t}
              </span>
            ))}
          </div>
        )}

        {/* ── CTA ───────────────────────────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="rounded-2xl p-7 mb-10 text-center relative overflow-hidden"
          style={{ background: `linear-gradient(135deg, ${BURGUNDY}10, ${GOLD}18)`, border: `1px solid ${BURGUNDY}25` }}
        >
          <div
            className="absolute -top-8 -right-8 w-32 h-32 rounded-full opacity-10"
            style={{ background: BURGUNDY }}
          />
          <p className="font-bold text-gray-900 text-lg mb-2">Intéressé par nos programmes ?</p>
          <p className="text-sm text-gray-600 mb-5 max-w-sm mx-auto leading-relaxed">
            Rejoignez les enseignants du Sénégal qui accèdent à la propriété grâce au programme CPI, CHUES et nos banques partenaires.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              to="/inscription"
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-white text-sm font-bold transition-all hover:shadow-lg hover:opacity-90"
              style={{ background: BURGUNDY }}
            >
              Déposer ma candidature <ArrowRight size={14} />
            </Link>
            <Link
              to="/financement"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold border transition-all hover:shadow-sm"
              style={{ borderColor: `${BURGUNDY}30`, color: BURGUNDY }}
            >
              Simuler mon financement <ExternalLink size={13} />
            </Link>
          </div>
        </motion.div>

        {/* ── Articles similaires ───────────────────────────────────────────── */}
        {related.length > 0 && (
          <div className="mb-10">
            <h2 className="text-lg font-bold text-gray-900 mb-5">Articles similaires</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {related.map(rel => {
                const relSlug   = rel.slug || slugify(rel.titre) || rel.id;
                const relCatSty = CAT_COLORS[rel.categorie] || { bg: '#F5F5F5', color: '#757575' };
                return (
                  <Link
                    key={rel.id}
                    to={`/actualites/${relSlug}`}
                    className="group flex gap-4 p-4 rounded-xl bg-white border border-gray-100 hover:border-gray-200 hover:shadow-md transition-all"
                  >
                    <div
                      className="w-16 h-16 rounded-xl flex-shrink-0 overflow-hidden flex items-center justify-center"
                      style={{ background: `${BURGUNDY}10` }}
                    >
                      {rel.image_couverture
                        ? <img src={rel.image_couverture} alt={rel.titre} className="w-full h-full object-cover" onError={e => { e.currentTarget.style.display='none'; }} />
                        : <Newspaper size={22} style={{ color: `${BURGUNDY}40` }} />
                      }
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="text-xs font-medium px-2 py-0.5 rounded-full" style={{ background: relCatSty.bg, color: relCatSty.color }}>
                        {rel.categorie}
                      </span>
                      <p className="text-sm font-semibold text-gray-800 mt-1 line-clamp-2 group-hover:text-[#1400FF] transition-colors">
                        {rel.titre}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        {/* ── Retour ───────────────────────────────────────────────────────── */}
        <div className="pt-6 border-t border-gray-100">
          <Link
            to="/actualites"
            className="inline-flex items-center gap-2 text-gray-500 hover:text-[#1400FF] font-medium text-sm transition-colors"
          >
            <ArrowLeft size={15} /> Retour à toutes les actualités
          </Link>
        </div>
      </main>

      {/* ── Lightbox ──────────────────────────────────────────────────────── */}
      {lightbox.open && lightboxImages.length > 0 && (
        <Lightbox
          images={lightboxImages}
          startIndex={lightbox.idx}
          onClose={() => setLightbox({ open: false, idx: 0 })}
        />
      )}

      <Footer />
    </>
  );
}
