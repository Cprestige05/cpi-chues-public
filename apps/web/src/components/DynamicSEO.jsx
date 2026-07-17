/**
 * DynamicSEO — Composant Helmet universel alimenté par le CMS PocketBase
 *
 * Usage minimal (nouvelle page) :
 *   <DynamicSEO
 *     pageName="villa_F3"          // clé pages_content (optionnel)
 *     title="Villa F3 pour enseignants | CPI CHUES"
 *     description="..."
 *     canonical="https://cpi-chues.com/villas/f3"
 *     breadcrumb={[
 *       { name: 'Accueil', url: '/' },
 *       { name: 'Villas',  url: '/villas' },
 *       { name: 'Villa F3' },
 *     ]}
 *   />
 *
 * Si `pageName` est fourni, le composant lit automatiquement depuis le CMS :
 *   - hero.image_url       → og:image, og:image:alt
 *   - gallery_1…gallery_6  → ImageGallery JSON-LD (Google Images)
 *   - video / video_1…5    → VideoObject JSON-LD (Google Vidéo)
 *
 * Sans `pageName`, seuls les props statiques sont utilisés.
 *
 * Le composant est 100 % passif (lecture seule), compatible React 18 + Helmet.
 */

import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet';
import pb from '@/lib/pocketbaseClient.js';

const SITE = 'https://cpi-chues.com';
const LOGO = `${SITE}/logos/cpi.png`;

/* ── Convertit n'importe quelle URL vidéo en URL d'embed ──────────────── */
const toEmbedUrl = (raw) => {
  if (!raw) return null;
  const url = raw.trim();
  if (url.includes('youtube.com/embed/') || url.includes('player.vimeo.com/video/')) return url;
  const yt1 = url.match(/youtu\.be\/([A-Za-z0-9_-]{8,12})/);
  if (yt1) return `https://www.youtube.com/embed/${yt1[1]}`;
  const yt2 = url.match(/youtube\.com\/watch\?(?:.*&)?v=([A-Za-z0-9_-]{8,12})/);
  if (yt2) return `https://www.youtube.com/embed/${yt2[1]}`;
  const yt3 = url.match(/youtube\.com\/shorts\/([A-Za-z0-9_-]{8,12})/);
  if (yt3) return `https://www.youtube.com/embed/${yt3[1]}`;
  const vm = url.match(/vimeo\.com\/(\d+)/);
  if (vm) return `https://player.vimeo.com/video/${vm[1]}`;
  if (url.startsWith('http')) return url;
  return null;
};

/* ── Hooks données CMS ────────────────────────────────────────────────── */
function useCMSImages(pageName) {
  const [data, setData] = useState({ heroImg: null, gallery: [], videos: [] });

  useEffect(() => {
    if (!pageName) return;
    pb.collection('pages_content')
      .getFullList({
        filter: `page_name = "${pageName}"`,
        sort: 'section_name',
        $autoCancel: false,
      })
      .then((sections) => {
        const idx = {};
        sections.forEach((s) => { idx[s.section_name] = s; });

        // Hero image
        const heroImg = idx['hero']?.image_url || null;

        // Galerie (gallery_1 … gallery_6)
        const gallery = [1, 2, 3, 4, 5, 6]
          .map((i) => {
            const s = idx[`gallery_${i}`];
            return s?.image_url ? { url: s.image_url, title: s.title || '', caption: s.description || '' } : null;
          })
          .filter(Boolean);

        // Vidéos (video, video_1 … video_5)
        const videoKeys = ['video', ...Array.from({ length: 5 }, (_, i) => `video_${i + 1}`)];
        const videos = videoKeys
          .map((k) => {
            const s = idx[k];
            if (!s) return null;
            const rawUrl = (s.image_url || '').trim() || (s.description || '').trim();
            const embedUrl = toEmbedUrl(rawUrl);
            if (!embedUrl) return null;
            return { title: s.title || 'Vidéo', embedUrl, subtitle: s.image_url ? (s.description || '') : '' };
          })
          .filter(Boolean);

        setData({ heroImg, gallery, videos });
      })
      .catch(() => {});
  }, [pageName]);

  return data;
}

/* ════════════════════════════════════════════════════════════════════════ */
export default function DynamicSEO({
  /* Contenu de la page */
  pageName   = null,       // clé pages_content (ex: "villa_F3", "parcelles")
  title      = 'CPI CHUES — Immobilier pour enseignants du Sénégal',
  description = 'Villas clé en main et parcelles viabilisées à Thiès pour les enseignants du Sénégal. Financement CBAO, titre foncier individuel. Programme CPI × CHUES.',
  keywords   = 'logement enseignant Sénégal, villa enseignant Thiès, programme immobilier CHUES, financement CBAO enseignants',
  canonical  = null,       // URL canonique complète (ex: "https://cpi-chues.com/villas/f3")
  ogType     = 'website',

  /* Image statique de fallback (si pas de CMS ou avant chargement) */
  staticImage = null,
  imageAlt    = null,

  /* Fil d'Ariane */
  breadcrumb = [],         // [{ name, url? }, …] — dernier élément sans url

  /* JSON-LD supplémentaire (objet ou tableau d'objets) */
  extraJsonLd = null,
}) {
  const { heroImg, gallery, videos } = useCMSImages(pageName);

  /* Image finale : CMS > prop statique > logo */
  const ogImage    = heroImg || staticImage || LOGO;
  const ogImageAlt = imageAlt || title;
  const canonUrl   = canonical || SITE;

  /* Breadcrumb JSON-LD */
  const breadcrumbLd = breadcrumb.length > 0
    ? {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Accueil', item: SITE + '/' },
          ...breadcrumb.map((item, i) => ({
            '@type': 'ListItem',
            position: i + 2,
            name: item.name,
            ...(item.url ? { item: item.url.startsWith('http') ? item.url : SITE + item.url } : {}),
          })),
        ],
      }
    : null;

  /* ImageGallery JSON-LD (déclenché dès qu'on a ≥ 1 image de galerie) */
  const galleryLd = gallery.length > 0
    ? {
        '@context': 'https://schema.org',
        '@type': 'ImageGallery',
        name: `Galerie — ${title}`,
        url: canonUrl,
        image: gallery.map((g, i) => ({
          '@type': 'ImageObject',
          url: g.url,
          name: g.title || `${title} — photo ${i + 1}`,
          description: g.caption || title,
        })),
      }
    : null;

  /* VideoObject JSON-LD */
  const videoLd = videos.length === 0
    ? null
    : videos.length === 1
    ? {
        '@context': 'https://schema.org',
        '@type': 'VideoObject',
        name: videos[0].title,
        description: videos[0].subtitle || title,
        thumbnailUrl: ogImage,
        embedUrl: videos[0].embedUrl,
        uploadDate: new Date().toISOString().slice(0, 10),
        publisher: {
          '@type': 'Organization',
          name: 'CPI CHUES',
          logo: { '@type': 'ImageObject', url: LOGO },
        },
      }
    : {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: `Vidéos — ${title}`,
        itemListElement: videos.map((v, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          item: {
            '@type': 'VideoObject',
            name: v.title,
            description: v.subtitle || title,
            thumbnailUrl: ogImage,
            embedUrl: v.embedUrl,
            uploadDate: new Date().toISOString().slice(0, 10),
          },
        })),
      };

  return (
    <Helmet>
      <title>{title}</title>
      <meta name="description" content={description} />
      {keywords && <meta name="keywords" content={keywords} />}
      {canonical && <link rel="canonical" href={canonUrl} />}

      {/* Open Graph */}
      <meta property="og:type"        content={ogType} />
      <meta property="og:site_name"   content="CPI CHUES — Immobilier Sénégal" />
      <meta property="og:title"       content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url"         content={canonUrl} />
      <meta property="og:image"       content={ogImage} />
      <meta property="og:image:width"  content="1200" />
      <meta property="og:image:height" content="675" />
      <meta property="og:image:alt"    content={ogImageAlt} />
      <meta property="og:locale"       content="fr_SN" />

      {/* Twitter Card */}
      <meta name="twitter:card"        content="summary_large_image" />
      <meta name="twitter:title"       content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image"       content={ogImage} />
      <meta name="twitter:image:alt"   content={ogImageAlt} />

      {/* Breadcrumb */}
      {breadcrumbLd && (
        <script type="application/ld+json">{JSON.stringify(breadcrumbLd)}</script>
      )}

      {/* Galerie */}
      {galleryLd && (
        <script type="application/ld+json">{JSON.stringify(galleryLd)}</script>
      )}

      {/* Vidéos */}
      {videoLd && (
        <script type="application/ld+json">{JSON.stringify(videoLd)}</script>
      )}

      {/* JSON-LD supplémentaire (ex: RealEstateListing, FAQPage…) */}
      {extraJsonLd && (
        Array.isArray(extraJsonLd)
          ? extraJsonLd.map((ld, i) => (
              <script key={i} type="application/ld+json">{JSON.stringify(ld)}</script>
            ))
          : <script type="application/ld+json">{JSON.stringify(extraJsonLd)}</script>
      )}
    </Helmet>
  );
}
