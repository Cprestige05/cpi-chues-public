/**
 * sitemap.js — Sitemap XML dynamique généré depuis PocketBase
 *
 * Toute modification dans l'éditeur de contenu (photo hero, galerie,
 * vidéo, prix, nouveau article…) se reflète automatiquement.
 *
 * Cache en mémoire : 1 h (évite de surcharger PocketBase)
 * Servi par nginx via proxy_pass → http://127.0.0.1:3001/sitemap.xml
 */

import { Router } from 'express';
import pb from '../utils/pocketbaseClient.js';
import logger from '../utils/logger.js';

const router = Router();

const SITE = 'https://cpi-chues.com';

const ACCENT_MAP = {'à':'a','â':'a','ä':'a','á':'a','ã':'a','è':'e','é':'e','ê':'e','ë':'e','î':'i','ï':'i','í':'i','ì':'i','ô':'o','ö':'o','ó':'o','ò':'o','õ':'o','ù':'u','û':'u','ü':'u','ú':'u','ç':'c','ñ':'n','ý':'y'};
const slugifyProg = (titre) => {
  if (!titre) return '';
  return titre.toLowerCase().split('').map(c => ACCENT_MAP[c] ?? c).join('')
    .replace(/[()[\]]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
};
const CACHE_TTL = 60 * 60 * 1000; // 1 heure

/* ── Cache mémoire simple ─────────────────────────────────────────────── */
let cache = { xml: null, at: 0 };

/* ── Helper : échappe les caractères XML ──────────────────────────────── */
const esc = (s) =>
  String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/* ── Helper : formate une date ISO en YYYY-MM-DD ─────────────────────── */
const ymd = (d) => {
  try { return new Date(d).toISOString().slice(0, 10); }
  catch { return '2026-04-28'; }
};

/* ── Helper : détecte et construit une URL d'image valide ────────────── */
const imgUrl = (raw, collectionId, recordId) => {
  if (!raw) return null;
  // URL absolue déjà (Unsplash, externe…)
  if (raw.startsWith('http')) return raw;
  // Nom de fichier PocketBase → URL publique
  if (collectionId && recordId && raw.trim())
    return `${SITE}/hcgi/platform/api/files/${collectionId}/${recordId}/${encodeURIComponent(raw)}`;
  return null;
};

/* ── Blocs XML ───────────────────────────────────────────────────────── */
const urlBlock = ({ loc, lastmod, changefreq, priority, images = [], videos = [] }) => {
  const imgBlocks = images
    .filter(Boolean)
    .slice(0, 10) // max 10 images par URL (spec Google)
    .map(
      ({ url, title, caption }) => `
    <image:image>
      <image:loc>${esc(url)}</image:loc>
      ${title  ? `<image:title>${esc(title)}</image:title>` : ''}
      ${caption ? `<image:caption>${esc(caption)}</image:caption>` : ''}
    </image:image>`
    )
    .join('');

  const vidBlocks = videos
    .filter(Boolean)
    .slice(0, 3)
    .map(
      ({ thumbnailUrl, title, description, contentUrl, playerUrl, publicationDate }) => `
    <video:video>
      <video:thumbnail_loc>${esc(thumbnailUrl)}</video:thumbnail_loc>
      <video:title>${esc(title)}</video:title>
      <video:description>${esc(description)}</video:description>
      ${contentUrl  ? `<video:content_loc>${esc(contentUrl)}</video:content_loc>`   : ''}
      ${playerUrl   ? `<video:player_loc>${esc(playerUrl)}</video:player_loc>`      : ''}
      ${publicationDate ? `<video:publication_date>${esc(publicationDate)}</video:publication_date>` : ''}
      <video:family_friendly>yes</video:family_friendly>
    </video:video>`
    )
    .join('');

  return `
  <url>
    <loc>${esc(loc)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>${imgBlocks}${vidBlocks}
  </url>`;
};

/* ── Convertit youtu.be/ID → URL player YouTube ──────────────────────── */
const toPlayerUrl = (raw) => {
  if (!raw) return null;
  const yt1 = raw.match(/youtu\.be\/([A-Za-z0-9_-]{8,12})/);
  if (yt1) return `https://www.youtube.com/embed/${yt1[1]}`;
  const yt2 = raw.match(/youtube\.com\/watch\?(?:.*&)?v=([A-Za-z0-9_-]{8,12})/);
  if (yt2) return `https://www.youtube.com/embed/${yt2[1]}`;
  const yt3 = raw.match(/youtube\.com\/shorts\/([A-Za-z0-9_-]{8,12})/);
  if (yt3) return `https://www.youtube.com/embed/${yt3[1]}`;
  const vm  = raw.match(/vimeo\.com\/(\d+)/);
  if (vm)  return `https://player.vimeo.com/video/${vm[1]}`;
  if (raw.startsWith('http')) return raw;
  return null;
};

/* ── Génération du sitemap ────────────────────────────────────────────── */
async function generateSitemap() {
  const today = ymd(new Date());

  /* ── 1. pages_content — toutes les villas ─────────────────────────── */
  const [villaContent, actualites, programmes, biens] = await Promise.all([
    pb.collection('pages_content').getFullList({
      filter: '(page_name = "villa_F3" || page_name = "villa_F4" || page_name = "villa_F4_R1")',
      sort: 'page_name,order',
    }).catch(() => []),
    pb.collection('actualites').getFullList({
      sort: '-date_publication',
      fields: 'id,collectionId,slug,titre,image_principale,date_publication,updated',
    }).catch(() => []),
    pb.collection('programmes').getFullList({
      sort: '-created',
      fields: 'id,collectionId,slug,nom,image_couverture,updated',
    }).catch(() => []),
    pb.collection('biens').getFullList({
      filter: 'categorie = "villa"',
      fields: 'id,collectionId,typologie,prix,statut,image_principale,updated',
    }).catch(() => []),
  ]);

  /* Index pages_content par (page_name, section_name) */
  const pci = {};
  for (const s of villaContent) {
    const key = `${s.page_name}::${s.section_name}`;
    pci[key] = s;
  }

  const getSection = (page, section) => pci[`${page}::${section}`] || null;

  /* ── Helper : images d'une villa depuis le CMS ────────────────────── */
  const villaImages = (page, label, locKey) => {
    const hero    = getSection(page, 'hero');
    const heroUrl = imgUrl(hero?.image_url, hero?.collectionId, hero?.id);
    const images  = [];
    if (heroUrl) {
      images.push({ url: heroUrl, title: `${label} — vue principale — Programme CPI CHUES Thiès`, caption: `${label} clé en main pour enseignants du Sénégal — Ngolfagnick Thiès` });
    }
    for (let i = 1; i <= 6; i++) {
      const g   = getSection(page, `gallery_${i}`);
      const url = imgUrl(g?.image_url, g?.collectionId, g?.id);
      if (url) images.push({ url, title: `${label} — photo ${i} — CPI CHUES enseignants`, caption: `Intérieur ${label} — programme immobilier CHUES Thiès Sénégal` });
    }
    return images;
  };

  /* ── Helper : vidéos d'une villa depuis le CMS ───────────────────── */
  const villaVideos = (page, heroUrl, label) => {
    const videos = [];
    const keys   = ['video', ...Array.from({ length: 5 }, (_, i) => `video_${i + 1}`)];
    for (const k of keys) {
      const s   = getSection(page, k);
      if (!s) continue;
      const rawUrl = (s.image_url || '').trim() || (s.description || '').trim();
      const player = toPlayerUrl(rawUrl);
      if (!player) continue;
      videos.push({
        thumbnailUrl: heroUrl || `${SITE}/logos/cpi-logo.png`,
        title:       s.title || `Visite vidéo ${label}`,
        description: s.description?.trim() || `Visite vidéo de la ${label} — Programme CPI CHUES Ngolfagnick Thiès`,
        playerUrl:   player,
        publicationDate: today,
      });
    }
    return videos;
  };

  /* ── Données villa par type ───────────────────────────────────────── */
  const villaTypes = [
    { slug: 'f3',   page: 'villa_F3',   label: 'Villa F3 pour enseignants au Sénégal'          },
    { slug: 'f4',   page: 'villa_F4',   label: "Villa F4 RDC pour familles d'enseignants"      },
    { slug: 'f4-r1', page: 'villa_F4_R1', label: 'Villa F4 R+1 pour enseignants grandes familles' },
  ];

  /* ── Date de dernière modif villa ─────────────────────────────────── */
  const villaLastmod = (page) => {
    const sections = villaContent.filter(s => s.page_name === page);
    if (!sections.length) return today;
    const latest = sections.reduce((acc, s) => {
      const d = s.updated || s.created;
      return d > acc ? d : acc;
    }, '');
    return ymd(latest) || today;
  };

  /* ── Blocs URL villa ──────────────────────────────────────────────── */
  const villaBlocks = villaTypes.map(({ slug, page, label }) => {
    const images = villaImages(page, label);
    const hero   = images[0]?.url || `${SITE}/logos/cpi-logo.png`;
    const videos = villaVideos(page, hero, label);
    return urlBlock({
      loc:        `${SITE}/villas/${slug}`,
      lastmod:    villaLastmod(page),
      changefreq: 'weekly',
      priority:   '0.9',
      images,
      videos,
    });
  });

  /* ── Blocs URL actualités ────────────────────────────────────────── */
  const actualiteBlocks = actualites.slice(0, 100).map((a) => {
    const imgU = imgUrl(a.image_principale, a.collectionId, a.id);
    return urlBlock({
      loc:        `${SITE}/actualites/${esc(a.slug || a.id)}`,
      lastmod:    ymd(a.date_publication || a.updated),
      changefreq: 'monthly',
      priority:   '0.6',
      images:     imgU ? [{ url: imgU, title: esc(a.titre), caption: `Actualité CPI CHUES — ${esc(a.titre)}` }] : [],
    });
  });

  /* ── Blocs URL programmes ────────────────────────────────────────── */
  const programmeBlocks = programmes.slice(0, 50).map((p) => {
    const imgU = imgUrl(p.image_couverture, p.collectionId, p.id);
    return urlBlock({
      loc:        `${SITE}/programmes/${esc(slugifyProg(p.titre || p.title || p.nom) || p.id)}`,
      lastmod:    ymd(p.updated),
      changefreq: 'weekly',
      priority:   '0.8',
      images:     imgU ? [{ url: imgU, title: esc(p.nom), caption: `Programme immobilier CPI CHUES — ${esc(p.nom)}` }] : [],
    });
  });

  /* ── Page parcelles — image depuis pages_content ─────────────────── */
  const parcelleHero = await pb.collection('pages_content')
    .getFirstListItem('page_name = "parcelles" && section_name = "hero"')
    .catch(() => null);
  const parcelleHeroUrl = imgUrl(parcelleHero?.image_url, parcelleHero?.collectionId, parcelleHero?.id)
    || 'https://res.cloudinary.com/dhh5g4a2h/image/upload/v1777296506/ChatGPT_Image_21_avr._2026_16_24_20_cdw7zw.png';

  /* ── Assemblage final ─────────────────────────────────────────────── */
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"
        xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">

  <!-- ═══ PAGE PILIER — Logement enseignant Sénégal ═══ -->
${urlBlock({
  loc:        `${SITE}/logement-enseignant-senegal`,
  lastmod:    today,
  changefreq: 'weekly',
  priority:   '1.0',
  images: [
    { url: 'https://res.cloudinary.com/dhh5g4a2h/image/upload/v1776947849/Famille_africaine_devant_leur_maison_moderne_xobzb4.png', title: 'Programme logement enseignants Sénégal — CPI × CHUES Thiès', caption: 'Villas et parcelles viabilisées à Ngolfagnick, Thiès pour les enseignants membres CHUES' },
    { url: 'https://res.cloudinary.com/dhh5g4a2h/image/upload/v1776770076/Famille_africaine_devant_une_maison_moderne_mlbhdo.png', title: 'Villa enseignant Sénégal — Programme CPI CHUES financement CBAO', caption: 'Villas clé en main et parcelles à Ngolfagnick — accès propriété pour les enseignants' },
  ],
})}

  <!-- ═══ ACCUEIL ═══ -->
${urlBlock({
  loc:        `${SITE}/`,
  lastmod:    today,
  changefreq: 'daily',
  priority:   '1.0',
  images: [
    { url: 'https://res.cloudinary.com/dhh5g4a2h/image/upload/v1776947849/Maison_moderne_et_famille_souriante_y8szh0.png', title: 'CPI CHUES — Programme immobilier pour enseignants du Sénégal', caption: 'Villas clé en main et parcelles viabilisées à Ngolfagnick, Thiès — financement CBAO' },
    { url: 'https://res.cloudinary.com/dhh5g4a2h/image/upload/v1776770076/Famille_africaine_devant_une_maison_moderne_mlbhdo.png', title: 'Famille enseignante devant sa villa CPI CHUES à Thiès', caption: 'Programme CPI × CHUES — propriété accessible aux enseignants du Sénégal' },
  ],
})}

  <!-- ═══ LISTE VILLAS ═══ -->
${urlBlock({
  loc:        `${SITE}/villas`,
  lastmod:    today,
  changefreq: 'weekly',
  priority:   '0.9',
  images: villaTypes.map(({ page, label }) => {
    const hero = getSection(page, 'hero');
    const url  = imgUrl(hero?.image_url, hero?.collectionId, hero?.id);
    return url ? { url, title: `${label} — Programme CPI CHUES`, caption: `${label} clé en main Ngolfagnick Thiès` } : null;
  }).filter(Boolean),
})}

  <!-- ═══ DÉTAILS VILLAS (dynamique) ═══ -->
${villaBlocks.join('\n')}

  <!-- ═══ PARCELLES ═══ -->
${urlBlock({
  loc:        `${SITE}/parcelles`,
  lastmod:    today,
  changefreq: 'weekly',
  priority:   '0.9',
  images: [{ url: parcelleHeroUrl, title: 'Parcelles viabilisées pour enseignants à Thiès — Programme CHUES', caption: 'Lots viabilisés Ngolfagnick — eau, électricité, titre foncier — CPI CHUES' }],
})}

${urlBlock({ loc: `${SITE}/parcelle-construction`, lastmod: today, changefreq: 'weekly',   priority: '0.8' })}

  <!-- ═══ FINANCEMENT ═══ -->
${urlBlock({
  loc:        `${SITE}/financement`,
  lastmod:    today,
  changefreq: 'monthly',
  priority:   '0.9',
  images: [{ url: `${SITE}/logos/cpi-logo.png`, title: 'Financement CBAO pour enseignants du Sénégal — CPI CHUES', caption: "Crédit immobilier CBAO jusqu'à 20 ans — taux préférentiel fonctionnaires" }],
})}
${urlBlock({ loc: `${SITE}/financement-cbao`, lastmod: today, changefreq: 'monthly', priority: '0.5' })}

  <!-- ═══ SIMULATEUR ═══ -->
${urlBlock({ loc: `${SITE}/simulateur`,      lastmod: today, changefreq: 'monthly', priority: '0.8' })}

  <!-- ═══ PROGRAMMES ═══ -->
${urlBlock({ loc: `${SITE}/programmes`,      lastmod: today, changefreq: 'weekly',  priority: '0.8' })}
${programmeBlocks.join('\n')}

  <!-- ═══ COMMENT ÇA MARCHE ═══ -->
${urlBlock({ loc: `${SITE}/comment-ca-marche`, lastmod: today, changefreq: 'monthly', priority: '0.7' })}

  <!-- ═══ ACTUALITÉS ═══ -->
${urlBlock({ loc: `${SITE}/actualites`, lastmod: today, changefreq: 'daily', priority: '0.8' })}
${actualiteBlocks.join('\n')}

  <!-- ═══ À PROPOS & CONTACT ═══ -->
${urlBlock({ loc: `${SITE}/about`,   lastmod: today, changefreq: 'monthly', priority: '0.7', images: [{ url: 'https://res.cloudinary.com/dhh5g4a2h/image/upload/v1776770961/IMG-20260407-WA0032_lawm4g.jpg', title: 'CPI — Compagnie Prestige Immobilier — Promoteur enseignants Sénégal', caption: "CPI Immobilier, promoteur spécialisé logements enseignants du Sénégal depuis 2014" }] })}
${urlBlock({ loc: `${SITE}/contact`, lastmod: today, changefreq: 'monthly', priority: '0.8' })}
${urlBlock({ loc: `${SITE}/faq`,     lastmod: today, changefreq: 'monthly', priority: '0.7' })}

  <!-- ═══ PAGES RÉGIONALES — longue traîne ═══ -->
${[
  ['dakar',       '0.8'],
  ['thies',       '0.8'],
  ['diourbel',    '0.7'],
  ['saint-louis', '0.7'],
  ['kaolack',     '0.7'],
  ['ziguinchor',  '0.7'],
  ['louga',       '0.7'],
  ['fatick',      '0.6'],
  ['kolda',       '0.6'],
  ['tambacounda', '0.6'],
  ['matam',       '0.6'],
  ['kaffrine',    '0.6'],
  ['sedhiou',     '0.6'],
  ['kedougou',    '0.6'],
].map(([slug, priority]) => urlBlock({ loc: `${SITE}/logement-enseignant-${slug}`, lastmod: today, changefreq: 'monthly', priority })).join('\n')}

  <!-- ═══ LÉGAL ═══ -->
${urlBlock({ loc: `${SITE}/mentions-legales`, lastmod: today, changefreq: 'yearly', priority: '0.3' })}
${urlBlock({ loc: `${SITE}/confidentialite`,  lastmod: today, changefreq: 'yearly', priority: '0.3' })}
${urlBlock({ loc: `${SITE}/cgu`,              lastmod: today, changefreq: 'yearly', priority: '0.3' })}

</urlset>`;

  return xml;
}

/* ── Route GET /sitemap.xml ───────────────────────────────────────────── */
router.get('/sitemap.xml', async (req, res) => {
  try {
    const now = Date.now();
    if (!cache.xml || now - cache.at > CACHE_TTL) {
      logger.info('Sitemap: generating fresh XML from PocketBase…');
      cache.xml = await generateSitemap();
      cache.at  = now;
      logger.info('Sitemap: generated OK');
    }
    res
      .set('Content-Type', 'application/xml; charset=utf-8')
      .set('Cache-Control', 'public, max-age=3600')
      .send(cache.xml);
  } catch (err) {
    logger.error('Sitemap generation error:', err);
    // Fallback : renvoie une version minimale plutôt qu'une erreur 500
    res
      .set('Content-Type', 'application/xml; charset=utf-8')
      .status(200)
      .send(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://cpi-chues.com/</loc><priority>1.0</priority></url>
</urlset>`);
  }
});

/* ── Route POST /sitemap/purge — invalide le cache immédiatement ─────── */
router.post('/sitemap/purge', (req, res) => {
  cache = { xml: null, at: 0 };
  logger.info('Sitemap cache purged');
  res.json({ ok: true, message: 'Sitemap cache purged — prochain GET regénère depuis PocketBase' });
});

export default router;
