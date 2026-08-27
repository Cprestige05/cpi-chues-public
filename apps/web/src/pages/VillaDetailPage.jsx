/**
 * VillaDetailPage — /villas/f3 | /villas/f4 | /villas/f4-r1
 * Page détail villa enrichie : plan, fiche technique, inclus, localisation,
 * avancement chantier, témoignages, documents, visite virtuelle + full dynamic.
 */
import React, { useEffect, useState, useRef } from 'react';
import { formatXOF } from '@/lib/utils';
import { Helmet } from 'react-helmet';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, useInView } from 'framer-motion';
import {
  BedDouble, Maximize2, ShieldCheck, Banknote, ArrowRight,
  CheckCircle2, Building2, Landmark, Star, Home,
  ChevronRight, ChevronLeft, Phone, X, ChevronDown,
  Layers, MapPin, Clock, Users, TreePine, Bath,
  LayoutGrid, ArrowUpRight, Download, Video, Play, HardHat,
  TrendingUp, Quote, Award, FileDown, Wrench, Globe,
  CalendarCheck, User, BarChart3, Info, ZoomIn,
  ExternalLink, FileText, Package, Mail,
} from 'lucide-react';
import Header from '@/components/Header.jsx';
import Footer from '@/components/Footer.jsx';
import WhatsAppButton from '@/components/WhatsAppButton.jsx';
import pb from '@/lib/pocketbaseClient.js';
import { trackEvent } from '@/lib/analytics.js';
import { fadeUp, stagger, BURGUNDY, GOLD, GOLD_DARK, DARK, CREAM } from '@/lib/motion.js';

/* ── Slug mapping ──────────────────────────────────────────────────────── */
const SLUG_TO_TYPO = { f3: 'F3', f4: 'F4', 'f4-r1': 'F4_R1' };
const TYPO_TO_SLUG = { F3: 'f3', F4: 'f4', F4_R1: 'f4-r1' };

/* ── Shared static content (same across all villas) ────────────────────── */
const SHARED_INCLUS = [
  'Gros œuvre complet (fondations, murs porteurs, dalle, poteaux)',
  'Second œuvre (cloisons intérieures, enduits)',
  'Peinture intérieure et extérieure',
  'Menuiserie aluminium (portes et fenêtres)',
  'Sanitaires complets (lavabo, WC, douche ou baignoire)',
  'Clôture en parpaing enduit',
  'Portail métallique sécurisé',
  'Terrasse couverte',
  'Branchements eau, électricité et assainissement',
  'Titre foncier individuel par acte notarié',
];
const SHARED_NON_INCLUS = [
  'Climatisation — option disponible sur demande',
  'Cuisine équipée (électroménager)',
  'Aménagement paysager du jardin',
  'Mobilier et décoration intérieure',
];
const SHARED_LOCALISATION = {
  zone:   'Ngolfagnick, Thiès — Sénégal',
  desc:   "Situé dans la commune de Ngolfagnick, à environ 5 km du centre-ville de Thiès, le programme CPI bénéficie d'un environnement calme, résidentiel et en plein développement.",
  image:  '',
  points: [
    { label: 'Route nationale N2',  value: '5 min'  },
    { label: 'Centre-ville Thiès',  value: '10 min' },
    { label: 'Écoles et lycées',    value: '10 min' },
    { label: 'Marché et commerces', value: '5 min'  },
    { label: 'Centre de santé',     value: '15 min' },
    { label: 'Gare ferroviaire',    value: '20 min' },
  ],
};
const SHARED_CHANTIER = {
  pct:       5,
  etape:     'Travaux de fondation',
  livraison: 'Estimée fin 2026',
  desc:      "Le programme est en cours de démarrage. Les travaux de fondation sont lancés sur les premières parcelles. Chaque acquéreur reçoit des mises à jour régulières.",
  photo:     null,
};
const SHARED_TEMOIGNAGES = [
  {
    nom:      'Moussa Diallo',
    fonction: 'Enseignant — Lycée de Thiès',
    texte:    "J'ai signé mon contrat en 2024. Le processus a été clair, l'équipe m'a accompagné à chaque étape. Je recommande sans hésiter.",
    photo:    '',
  },
  {
    nom:      'Aminata Sow',
    fonction: 'Professeure — École primaire de Thiès',
    texte:    "La banque partenaire a traité mon dossier rapidement. La villa correspond exactement à la maquette présentée. Très satisfaite du programme CPI.",
    photo:    '',
  },
];

/* ── Full static data per villa type ──────────────────────────────────── */
const STATIC = {
  F3: {
    label:     'Villa F3',
    subtitle:  'Rez-de-chaussée · 85 m² · 2 chambres',
    tag:       'Entrée de gamme',
    tagColor:  '#1400FF',
    heroImage: '',
    gallery: [
      '',
      '',
      '',
      '',
      '',
      '',
    ],
    description: "La Villa F3 est la solution idéale pour un premier accès à la propriété. Conçue pour les jeunes familles et les enseignants en début de carrière, elle offre une distribution fonctionnelle sur un seul niveau avec toutes les commodités modernes. Compacte sans être étriquée, elle maximise chaque mètre carré pour un confort de vie quotidien optimal.",
    features: [
      'Séjour / salle à manger lumineux (20 m²)',
      '2 chambres confortables (12 et 14 m²)',
      '1 salle de bain complète avec baignoire',
      'WC séparé du séjour',
      'Cuisine intégrée semi-équipée (10 m²)',
      'Terrasse couverte 12 m²',
      'Clôture + portail sécurisé',
      'Branchements eau & électricité',
      'Titre foncier individuel garanti',
      'Peinture intérieure et extérieure',
    ],
    specs: [
      { label: 'Surface bâtie', value: '85 m²',           icon: Maximize2   },
      { label: 'Chambres',      value: '2',                icon: BedDouble   },
      { label: 'Salle de bain', value: '1',                icon: Bath        },
      { label: 'Niveau',        value: 'Rez-de-chaussée',  icon: Layers      },
      { label: 'Terrasse',      value: '12 m²',            icon: TreePine    },
      { label: 'Clôture',       value: 'Oui, sécurisée',   icon: ShieldCheck },
    ],
    fiche: [
      { label: 'Surface bâtie',    value: '85 m²'                  },
      { label: 'Surface terrain',  value: '~150 m²'                },
      { label: 'Chambres',         value: '2'                      },
      { label: 'Salles de bain',   value: '1'                      },
      { label: 'Niveaux',          value: '1 (Rez-de-chaussée)'   },
      { label: 'Terrasse',         value: '12 m²'                  },
      { label: 'Jardin',           value: 'Non'                    },
      { label: 'Parking',          value: '1 place (sur terrain)'  },
      { label: 'Clôture',          value: 'Oui, parpaing enduit'   },
      { label: 'Portail',          value: 'Métallique sécurisé'    },
      { label: 'Type de toiture',  value: 'Terrasse accessible'    },
      { label: 'Matériaux',        value: 'Béton armé, parpaing'   },
      { label: 'Finitions',        value: 'Standard'               },
    ],
    inclus:    SHARED_INCLUS,
    nonInclus: SHARED_NON_INCLUS,
    pourquoi: [
      { icon: Users,       title: 'Profil idéal',        desc: "Enseignant en début de carrière ou jeune couple souhaitant accéder à la propriété." },
      { icon: Home,        title: 'Confort quotidien',   desc: "Distribution optimisée pour une famille de 2 à 4 personnes, tout sur un seul niveau." },
      { icon: TrendingUp,  title: 'Valeur patrimoniale', desc: "Bien avec titre foncier : transmissible, revendable et valorisable avec le temps." },
      { icon: ArrowUpRight, title: 'Évolutivité',        desc: "Structure en béton armé prévue pour recevoir un étage selon vos besoins futurs." },
    ],
    localisation:  SHARED_LOCALISATION,
    chantier:      SHARED_CHANTIER,
    temoignages:   SHARED_TEMOIGNAGES,
    advantages: [
      { title: 'Idéale pour démarrer',    desc: "L'accès à la propriété le plus accessible du programme pour les jeunes enseignants." },
      { title: 'Charges réduites',        desc: "Surface optimisée pour réduire les coûts d'entretien et de consommation énergétique." },
      { title: 'Extension possible',      desc: "La structure prévoit la possibilité d'ajouter un étage ultérieurement selon les besoins." },
      { title: 'Livraison rapide',        desc: 'Construction plus rapide grâce à la surface réduite — délai estimé à 12–18 mois.' },
    ],
    faqs: [
      { q: 'La Villa F3 peut-elle être agrandie ?',     a: "Oui, la structure de la Villa F3 est conçue pour supporter un R+1. L'extension est possible après livraison, sous réserve d'autorisation." },
      { q: 'Quelle est la surface de chaque chambre ?', a: "La première chambre fait environ 14 m² et la deuxième 12 m². Toutes deux disposent d'une fenêtre avec vue sur l'extérieur." },
      { q: 'Le parking est-il inclus ?',                a: "Un espace de stationnement privatif est prévu dans l'emprise du terrain, accessible depuis le portail sécurisé." },
      { q: 'Peut-on personnaliser les finitions ?',     a: 'Des options de personnalisation (carrelage, peinture, menuiserie) sont disponibles en supplément avant le démarrage des travaux.' },
    ],
    nextSlug: 'f4',    nextLabel: 'Villa F4 RDC',
    prevSlug: 'f4-r1', prevLabel: 'Villa F4 R+1',
  },

  F4: {
    label:     'Villa F4 RDC',
    subtitle:  'Plain-pied · 110 m² · 3 chambres',
    tag:       'La plus demandée',
    tagColor:  BURGUNDY,
    heroImage: '',
    gallery: [
      '',
      '',
      '',
      '',
      '',
      '',
    ],
    description: "La Villa F4 RDC est le modèle phare du catalogue CPI — et pour cause. Avec ses 110 m² sur un seul niveau, elle offre une vie de famille idéale : une suite parentale indépendante, deux chambres pour les enfants, un double salon lumineux et une cuisine généreuse. Tout a été pensé pour la commodité et le confort au quotidien.",
    features: [
      'Double séjour / salle à manger (28 m²)',
      '1 suite parentale avec salle de bain privative (16 m²)',
      '2 chambres enfants (12 m² chacune)',
      '2 salles de bain complètes',
      'WC séparé invités',
      'Cuisine semi-équipée ouverte (14 m²)',
      'Terrasse couverte + jardin privatif',
      'Clôture + portail automatique',
      'Branchements eau & électricité',
      'Titre foncier individuel garanti',
      'Peinture intérieure et extérieure',
      'Menuiserie aluminium toutes fenêtres',
    ],
    specs: [
      { label: 'Surface bâtie',  value: '110 m²',      icon: Maximize2   },
      { label: 'Chambres',       value: '3',            icon: BedDouble   },
      { label: 'Salles de bain', value: '2',            icon: Bath        },
      { label: 'Niveau',         value: 'Plain-pied',   icon: Layers      },
      { label: 'Jardin',         value: 'Privatif',     icon: TreePine    },
      { label: 'Suite parentale', value: 'Oui + SDB',   icon: ShieldCheck },
    ],
    fiche: [
      { label: 'Surface bâtie',    value: '110 m²'                 },
      { label: 'Surface terrain',  value: '~180 m²'                },
      { label: 'Chambres',         value: '3'                      },
      { label: 'Salles de bain',   value: '2'                      },
      { label: 'Niveaux',          value: '1 (Plain-pied)'        },
      { label: 'Terrasse',         value: '15 m²'                  },
      { label: 'Jardin',           value: 'Privatif'               },
      { label: 'Parking',          value: '1 place (sur terrain)'  },
      { label: 'Clôture',          value: 'Oui, parpaing enduit'   },
      { label: 'Portail',          value: 'Automatique coulissant' },
      { label: 'Type de toiture',  value: 'Terrasse accessible'    },
      { label: 'Matériaux',        value: 'Béton armé, parpaing'   },
      { label: 'Finitions',        value: 'Standard++'             },
    ],
    inclus: [
      ...SHARED_INCLUS,
      'Suite parentale avec salle de bain privative',
      'Portail automatique coulissant',
      'Jardin privatif délimité',
    ],
    nonInclus: SHARED_NON_INCLUS,
    pourquoi: [
      { icon: Users,       title: 'Pour toute la famille',   desc: "Le modèle parfait pour une famille de 4 à 6 personnes cherchant confort et espace." },
      { icon: Home,        title: 'Vie de plain-pied',       desc: "Aucun escalier — accessibilité totale pour tous les membres de la famille, y compris les seniors." },
      { icon: TrendingUp,  title: 'Le plus populaire',       desc: "+60% des inscrits choisissent la F4 RDC pour son rapport équilibre espace/prix." },
      { icon: ShieldCheck, title: 'Suite parentale privée',  desc: "Zone parentale indépendante pour plus d'intimité, loin des chambres des enfants." },
    ],
    localisation:  SHARED_LOCALISATION,
    chantier:      SHARED_CHANTIER,
    temoignages:   SHARED_TEMOIGNAGES,
    advantages: [
      { title: 'La plus populaire',       desc: "+ de 60% des inscriptions choisissent ce modèle pour l'équilibre idéal espace / prix." },
      { title: 'Suite parentale indép.',  desc: "La chambre des parents est isolée des chambres enfants pour plus d'intimité." },
      { title: 'Vie de plain-pied',       desc: "Aucun escalier — parfaite accessibilité pour toute la famille, y compris seniors." },
      { title: 'Grand jardin privatif',   desc: "Espace extérieur généreux pour les enfants et les moments en famille." },
    ],
    faqs: [
      { q: 'La cuisine est-elle ouverte ou fermée ?', a: "La cuisine de la Villa F4 RDC est semi-ouverte sur le séjour, créant un espace de vie convivial. Une option cuisine fermée est disponible avant démarrage des travaux." },
      { q: 'Le portail est-il automatique ?',          a: "Oui, un portail automatique coulissant est inclus dans la Villa F4 RDC, actionnable à distance." },
      { q: "L'ajout d'un étage est-il possible ?",    a: "Oui, la structure de la F4 RDC prévoit la possibilité d'une surélévation ultérieure sous réserve d'autorisation administrative." },
      { q: 'Quelle est la taille du jardin ?',        a: "La surface du jardin dépend de l'emplacement dans la résidence. En moyenne, l'espace extérieur représente 30 à 50 m² en plus de la surface bâtie." },
    ],
    nextSlug: 'f4-r1', nextLabel: 'Villa F4 R+1',
    prevSlug: 'f3',    prevLabel: 'Villa F3',
  },

  F4_R1: {
    label:     'Villa F4 R+1',
    subtitle:  'Duplex · 130 m² · 3 chambres sur 2 niveaux',
    tag:       'Premium',
    tagColor:  '#5D1615',
    heroImage: '',
    gallery: [
      '',
      '',
      '',
      '',
      '',
      '',
    ],
    description: "La Villa F4 R+1 est notre modèle premium, conçu pour les familles qui ne veulent faire aucun compromis. Sur deux niveaux, elle sépare harmonieusement la zone de vie (RDC) de l'espace nuit (étage). Dressing, terrasse privée, deux salles de bain complètes, finitions haut de gamme : chaque détail a été pensé pour un standing supérieur.",
    features: [
      'RDC : séjour double (30 m²), cuisine ouverte (15 m²)',
      'RDC : chambre invité / bureau avec WC privatif',
      'Étage : suite parentale avec dressing (20 m²) + SDB',
      "2 chambres supplémentaires à l'étage (12 m² chacune)",
      '2 salles de bain complètes + WC invités',
      "Balcon à l'étage avec vue dégagée (10 m²)",
      'Grande terrasse couverte RDC (15 m²) + jardin',
      'Clôture + portail automatique sécurisé',
      'Escalier en béton avec rampe en acier inoxydable',
      'Menuiserie aluminium double vitrage',
      'Carrelage grès cérame toutes pièces',
      'Titre foncier individuel garanti',
    ],
    specs: [
      { label: 'Surface bâtie',  value: '130 m²',           icon: Maximize2   },
      { label: 'Chambres',       value: '3 + bureau',        icon: BedDouble   },
      { label: 'Salles de bain', value: '2 complètes',       icon: Bath        },
      { label: 'Niveaux',        value: 'RDC + Étage',       icon: Layers      },
      { label: 'Balcon',         value: '10 m²',             icon: TreePine    },
      { label: 'Dressing',       value: 'Oui (suite parent.)', icon: Star      },
    ],
    fiche: [
      { label: 'Surface bâtie',    value: '130 m²'                 },
      { label: 'Surface terrain',  value: '~200 m²'                },
      { label: 'Chambres',         value: '3 + bureau/chambre'     },
      { label: 'Salles de bain',   value: '2 complètes'            },
      { label: 'Niveaux',          value: 'RDC + Étage (R+1)'     },
      { label: 'Terrasse RDC',     value: '15 m²'                  },
      { label: 'Balcon étage',     value: '10 m² (privatif)'       },
      { label: 'Jardin',           value: 'Privatif'               },
      { label: 'Parking',          value: '1–2 places'             },
      { label: 'Clôture',          value: 'Oui, parpaing enduit'   },
      { label: 'Portail',          value: 'Automatique sécurisé'   },
      { label: 'Type de toiture',  value: 'Toit terrasse étage'    },
      { label: 'Matériaux',        value: 'Béton armé, double vitrage' },
      { label: 'Finitions',        value: 'Premium — grès cérame'  },
    ],
    inclus: [
      ...SHARED_INCLUS,
      'Suite parentale avec dressing aménagé',
      'Menuiserie aluminium double vitrage',
      'Carrelage grès cérame toutes pièces',
      'Escalier béton avec rampe inox',
      'Balcon privatif à l\'étage',
      'Portail automatique coulissant',
    ],
    nonInclus: SHARED_NON_INCLUS,
    pourquoi: [
      { icon: Award,      title: 'Standing premium',       desc: "Finitions haut de gamme, double vitrage, grès cérame — un confort qui se voit et se ressent." },
      { icon: Home,       title: 'Séparation jour / nuit', desc: "Le RDC accueille la vie sociale, l'étage est entièrement dédié au repos et à l'intimité." },
      { icon: TrendingUp, title: 'Valeur patrimoniale',    desc: "Le bien le plus valorisant du catalogue. Idéal pour la revente ou la location future." },
      { icon: Users,      title: 'Famille nombreuse',      desc: "Conçue pour 5 à 7 personnes avec des espaces nettement délimités pour parents et enfants." },
    ],
    localisation:  SHARED_LOCALISATION,
    chantier:      SHARED_CHANTIER,
    temoignages:   SHARED_TEMOIGNAGES,
    advantages: [
      { title: 'Standing premium',        desc: 'Finitions haut de gamme, double vitrage, grès cérame — pour un confort supérieur.' },
      { title: 'Séparation jour / nuit',  desc: "Le RDC accueille la vie sociale, l'étage est dédié au repos et à l'intimité." },
      { title: 'Terrasse privative',      desc: "Un espace extérieur à l'étage, accessible uniquement depuis la suite parentale." },
      { title: 'Valeur patrimoniale',     desc: 'La F4 R+1 est le bien le plus valorisant du catalogue pour la revente future.' },
    ],
    faqs: [
      { q: 'Le dressing est-il inclus dans le prix ?',       a: "Oui, la suite parentale de la Villa F4 R+1 est livrée avec un dressing aménagé (penderie, tiroirs) inclus dans le prix." },
      { q: 'Le double vitrage est-il standard ?',            a: "Oui, la menuiserie aluminium double vitrage est incluse dans la dotation standard de la F4 R+1, conformément aux spécifications premium." },
      { q: 'Peut-on voir un appartement témoin ?',           a: "Une visite de site est organisable sur rendez-vous. Contactez-nous pour planifier une visite à Ngolfagnick, Thiès." },
      { q: 'Quel est le délai de livraison de la F4 R+1 ?', a: "La Villa F4 R+1 requiert généralement 18 à 24 mois de construction après signature du contrat et déblocage des fonds." },
    ],
    nextSlug: 'f3', nextLabel: 'Villa F3',
    prevSlug: 'f4', prevLabel: 'Villa F4 RDC',
  },
};

/* ── Helpers ─────────────────────────────────────────────────────────── */
const fmt  = (v)   => v ? new Intl.NumberFormat('fr-FR').format(v) : '—';
const tryJ = (str) => { try { return JSON.parse(str); } catch { return null; } };

/* ── Convertit n'importe quelle URL vidéo en URL d'embed iframe ─────────
   Gère : youtu.be/ID  |  youtube.com/watch?v=ID  |  youtube.com/embed/ID
          vimeo.com/ID  |  player.vimeo.com/video/ID
   Retourne null si l'URL n'est pas reconnue.                              */
const toEmbedUrl = (raw) => {
  if (!raw) return null;
  const url = raw.trim();
  // Déjà un embed YouTube
  if (url.includes('youtube.com/embed/')) return url;
  // Déjà un embed Vimeo
  if (url.includes('player.vimeo.com/video/')) return url;
  // youtu.be/ID
  const ytShort = url.match(/youtu\.be\/([A-Za-z0-9_-]{8,12})/);
  if (ytShort) return `https://www.youtube.com/embed/${ytShort[1]}`;
  // youtube.com/watch?v=ID
  const ytWatch = url.match(/youtube\.com\/watch\?(?:.*&)?v=([A-Za-z0-9_-]{8,12})/);
  if (ytWatch) return `https://www.youtube.com/embed/${ytWatch[1]}`;
  // youtube.com/shorts/ID
  const ytShorts = url.match(/youtube\.com\/shorts\/([A-Za-z0-9_-]{8,12})/);
  if (ytShorts) return `https://www.youtube.com/embed/${ytShorts[1]}`;
  // vimeo.com/ID
  const vimeo = url.match(/vimeo\.com\/(\d+)/);
  if (vimeo) return `https://player.vimeo.com/video/${vimeo[1]}`;
  // URL générique d'iframe (commence par http)
  if (url.startsWith('http')) return url;
  return null;
};

/* ── Reveal ──────────────────────────────────────────────────────────── */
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

/* ── Lightbox ────────────────────────────────────────────────────────── */
const Lightbox = ({ images, index, onClose, onPrev, onNext }) => {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft') onPrev();
      else if (e.key === 'ArrowRight') onNext();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, onPrev, onNext]);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-[200] bg-black/95 flex items-center justify-center"
      onClick={onClose}>
      <button onClick={e => { e.stopPropagation(); onClose(); }}
        aria-label="Fermer la galerie photo"
        className="absolute top-5 right-5 w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-white hover:bg-white/20 transition-colors">
        <X size={20} />
      </button>
      <button onClick={e => { e.stopPropagation(); onPrev(); }}
        aria-label="Photo précédente"
        className="absolute left-4 w-12 h-12 rounded-full bg-white/10 flex items-center justify-center text-white hover:bg-white/20 transition-colors">
        <ChevronLeft size={24} />
      </button>
      <motion.img key={index} src={images[index]} alt={`Photo ${index + 1} de la villa`}
        initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.25 }}
        className="max-h-[85vh] max-w-[85vw] object-contain rounded-2xl shadow-2xl"
        onClick={e => e.stopPropagation()} />
      <button onClick={e => { e.stopPropagation(); onNext(); }}
        aria-label="Photo suivante"
        className="absolute right-4 w-12 h-12 rounded-full bg-white/10 flex items-center justify-center text-white hover:bg-white/20 transition-colors">
        <ChevronRight size={24} />
      </button>
      <p className="absolute bottom-6 text-white/70 text-sm">{index + 1} / {images.length}</p>
    </motion.div>
  );
};

/* ════════════════════════════════════════════════════════════════════════ */
export default function VillaDetailPage() {
  const { type } = useParams();
  const navigate = useNavigate();
  const typo     = SLUG_TO_TYPO[type];

  useEffect(() => { if (!typo) navigate('/villas', { replace: true }); }, [typo, navigate]);

  const st = STATIC[typo] || STATIC.F4;

  const [bien,           setBien]           = useState(null);
  const [content,        setContent]        = useState({});
  const [lightbox,       setLightbox]       = useState(null);
  const [planLb,         setPlanLb]         = useState(null); // 'rdc' | 'etage'
  const [faqOpen,        setFaqOpen]        = useState(null);
  const [waNumber,       setWaNumber]       = useState('221776649400');
  const [allVillaImages, setAllVillaImages] = useState({}); // page_name → image_url
  const [allVillaBiens,  setAllVillaBiens]  = useState([]); // liste biens villas

  /* ── Fetch ── */
  useEffect(() => {
    if (!typo) return;
    let ok = true;
    setBien(null); setContent({});

    Promise.all([
      pb.collection('biens').getFirstListItem(`typologie = "${typo}"`, { $autoCancel: false }).catch(() => null),
      pb.collection('pages_content').getFullList({ filter: `page_name = "villa_${typo}"`, sort: 'order', $autoCancel: false }).catch(() => []),
      pb.collection('pages_content').getFirstListItem('page_name = "contact" && section_name = "contact_phones"', { $autoCancel: false }).catch(() => null),
      pb.collection('pages_content').getFullList({ filter: 'page_name = "financement_cbao"', sort: 'order', $autoCancel: false }).catch(() => []),
      // Images hero de toutes les villas (pour la section "Nos autres villas")
      pb.collection('pages_content').getFullList({
        filter: '(page_name = "villa_F3" || page_name = "villa_F4" || page_name = "villa_F4_R1") && section_name = "hero"',
        $autoCancel: false,
      }).catch(() => []),
      // Tous les biens villas pour titres/prix réels
      pb.collection('biens').getFullList({
        filter: 'typologie = "F3" || typologie = "F4" || typologie = "F4_R1"',
        sort: 'typologie',
        $autoCancel: false,
      }).catch(() => []),
    ]).then(([b, sections, phones, decSections, heroPages, allBiens]) => {
      if (!ok) return;
      setBien(b);
      // Images hero par villa
      const imgMap = {};
      (heroPages || []).forEach(r => { if (r.image_url) imgMap[r.page_name] = r.image_url; });
      setAllVillaImages(imgMap);
      // Biens groupés par typologie (on garde le premier trouvé)
      setAllVillaBiens(allBiens || []);
      const idx = {};
      (sections   || []).forEach(s => { idx[s.section_name] = s; });
      (decSections|| []).forEach(s => { idx[s.section_name] = s; });
      setContent(idx);
      if (phones?.description) {
        const waLine = phones.description.split('\n').filter(Boolean).find(l => l.includes('77')) || '';
        const clean  = waLine.replace(/[\s+\-().]/g, '');
        if (clean.length >= 9) setWaNumber(clean);
      }
    });
    return () => { ok = false; };
  }, [typo]);

  if (!typo) return null;

  /* ── Dynamic values with static fallback ── */
  const heroTitle  = content.hero?.title       || st.label;
  const heroSub    = content.hero?.description || st.subtitle;
  const heroImg    = content.hero?.image_url   || st.heroImage;
  const descText   = content.description?.description || st.description;

  const galImages = [1,2,3,4,5,6]
    .map(i => content[`gallery_${i}`]?.image_url).filter(Boolean).length
    ? [1,2,3,4,5,6].map(i => content[`gallery_${i}`]?.image_url).filter(Boolean)
    : st.gallery;

  const featuresRaw = content.features?.description || '';
  const features    = featuresRaw.trim()
    ? featuresRaw.split('·').map(s => s.trim()).filter(Boolean)
    : st.features;

  /* specs + advantages + faqs */
  const dbSpecs      = tryJ(content.specs?.description);
  const dbAdvantages = tryJ(content.advantages?.description);
  const dbFaqs       = tryJ(content.faqs?.description);
  const specsData     = (dbSpecs      && dbSpecs.length > 0)      ? dbSpecs.map((s,i) => ({ ...s, icon: st.specs[i]?.icon || st.specs[0]?.icon })) : st.specs;
  const advantagesData= (dbAdvantages && dbAdvantages.length > 0) ? dbAdvantages : st.advantages;
  const faqsData      = (dbFaqs       && dbFaqs.length > 0)       ? dbFaqs       : st.faqs;

  /* fiche technique — "Label | Valeur" per line */
  const ficheRaw  = content['fiche_technique']?.description;
  const ficheRows = ficheRaw
    ? ficheRaw.split('\n').filter(Boolean).map(l => {
        const [label, value] = l.split('|').map(s => s.trim());
        return { label: label || l, value: value || '—' };
      })
    : st.fiche;

  /* inclus / non inclus */
  const inclusData    = content['inclus_prix']?.description?.split('\n').filter(Boolean) || st.inclus;
  const nonInclusData = content['non_inclus']?.description?.split('\n').filter(Boolean)  || st.nonInclus;

  /* pourquoi choisir — "Title|Description" per line */
  const pourquoiRaw  = content['pourquoi_villa']?.description;
  const pourquoiData = pourquoiRaw
    ? pourquoiRaw.split('\n').filter(Boolean).map((l, i) => {
        const [title, desc] = l.split('|').map(s => s.trim());
        return { title: title || l, desc: desc || '', icon: st.pourquoi[i]?.icon || TrendingUp };
      })
    : st.pourquoi;

  /* plan architectural */
  const planRdcUrl   = content['plan_rdc']?.image_url   || null;
  const planEtageUrl = content['plan_etage']?.image_url || null;
  const planRdcDl    = content['plan_rdc']?.description?.trim()   || null; // download URL if set in description
  const planEtageDl  = content['plan_etage']?.description?.trim() || null;

  /* localisation — first line = general desc, rest = "Label | Valeur" */
  const locRaw    = content['localisation'];
  const locZone   = locRaw?.title || st.localisation.zone;
  const locImg    = locRaw?.image_url || st.localisation.image;
  const locLines  = (locRaw?.description || '').split('\n').filter(Boolean);
  const locDesc   = locLines[0] || st.localisation.desc;
  const locPoints = locLines.length > 1
    ? locLines.slice(1).map(l => {
        const [label, value] = l.split('|').map(s => s.trim());
        return { label: label || l, value: value || '' };
      })
    : st.localisation.points;

  /* avancement chantier — title: "XX% — Étape", description: details\nLivraison : date */
  const chantierRaw   = content['chantier'];
  const chantierTitle = chantierRaw?.title || `${st.chantier.pct}% — ${st.chantier.etape}`;
  const chantierPct   = parseInt(chantierTitle.split('—')[0]) || st.chantier.pct;
  const chantierEtape = chantierTitle.includes('—') ? chantierTitle.split('—').slice(1).join('—').trim() : st.chantier.etape;
  const chantierAllLines  = (chantierRaw?.description || (`${st.chantier.desc}\nLivraison : ${st.chantier.livraison}`)).split('\n');
  const livraisonLine     = chantierAllLines.find(l => /^livraison/i.test(l.trim()));
  const chantierDesc      = chantierAllLines.filter(l => !/^livraison/i.test(l.trim())).join(' ').trim();
  const livraisonDate     = livraisonLine ? livraisonLine.replace(/^livraison\s*:\s*/i, '').trim() : st.chantier.livraison;
  const chantierPhoto     = chantierRaw?.image_url || st.chantier.photo;

  /* ── Vidéos ────────────────────────────────────────────────────────────
     Identifiants supportés (dans l'éditeur de contenu) :
       video       → vidéo unique  (rétro-compat + cas le plus simple)
       video_1 … video_5 → plusieurs vidéos
     Dans chaque section :
       • URL de l'image  → URL de la vidéo (YouTube, Vimeo…)  ← champ principal
       • Description     → URL de la vidéo si image_url vide  ← fallback
       • Titre           → titre affiché sous le player
  ─────────────────────────────────────────────────────────────────────── */
  const videosData = (() => {
    const keys = ['video', ...Array.from({ length: 5 }, (_, i) => `video_${i + 1}`)];
    return keys.map(k => {
      const sec = content[k];
      if (!sec) return null;
      // L'URL vidéo peut être dans image_url (champ "URL de l'image") OU description
      const rawUrl  = (sec.image_url || '').trim() || (sec.description || '').trim();
      const embedUrl = toEmbedUrl(rawUrl);
      // Si l'URL est dans image_url, la description devient le sous-titre
      const subtitle = (sec.image_url && sec.description?.trim()) ? sec.description.trim() : '';
      return embedUrl ? { title: sec.title || 'Vidéo', subtitle, embedUrl } : null;
    }).filter(Boolean);
  })();
  const hasVideos = videosData.length > 0;

  /* témoignages — title: "Nom — Fonction", description: texte, image_url: photo */
  const temoignageData = (() => {
    const db = [1,2,3].map(i => {
      const t = content[`temoignage_${i}`];
      if (!t) return null;
      const [nom, fonction] = (t.title || '').split('—').map(s => s.trim());
      return { nom: nom || '', fonction: fonction || '', texte: t.description || '', photo: t.image_url || '' };
    }).filter(Boolean);
    return db.length > 0 ? db : st.temoignages;
  })();

  /* documents téléchargeables — title: nom, image_url: URL de téléchargement */
  const documentData = [1,2,3,4,5].map(i => {
    const d = content[`document_${i}`];
    return d ? { titre: d.title || `Document ${i}`, url: d.image_url || '#', desc: d.description || '' } : null;
  }).filter(Boolean);

  const prix    = bien?.prix     || 0;
  const statut  = bien?.statut   || 'disponible';
  const stock   = bien?.stock_disponible ?? 0;
  const isAvail = statut === 'disponible';
  const waMsg   = encodeURIComponent(`Bonjour, je suis intéressé(e) par la ${heroTitle}. Pouvez-vous me donner plus d'informations ?`);

  /* CTA overrides */
  const ctaTitle = content['cta']?.title || `Intéressé par la ${heroTitle} ?`;
  const ctaDesc  = content['cta']?.description || "Réservez dès aujourd'hui avec seulement 500 000 FCFA de dépôt. Notre équipe vous accompagne jusqu'à la remise des clés.";

  return (
    <>
      <Helmet>
        <title>
          {typo === 'F3'
            ? 'Villa F3 pour enseignants au Sénégal | Programme CPI CHUES'
            : typo === 'F4'
            ? "Villa F4 RDC pour familles d'enseignants au Sénégal | CPI CHUES"
            : 'Villa F4 R+1 pour enseignants et grandes familles | CPI CHUES'}
        </title>
        <meta name="description" content={
          typo === 'F3'
            ? 'Villa F3 85 m² clé en main à Thiès pour les enseignants du Sénégal. 2 chambres, titre foncier, financement CBAO. Programme CPI × CHUES — Ngolfagnick.'
            : typo === 'F4'
            ? "Villa F4 RDC 110 m² pour familles d'enseignants sénégalais. 3 chambres, suite parentale, jardin privatif. Programme CHUES Thiès — financement CBAO disponible."
            : 'Villa F4 R+1 130 m² sur deux niveaux pour enseignants et grandes familles. 4 chambres, terrasse, titre foncier individuel. Programme CPI CHUES Ngolfagnick Thiès.'
        } />
        <meta name="keywords" content={`villa ${type} enseignant Sénégal, maison enseignant Thiès, logement CHUES ${type}, programme immobilier CHUES, villa Ngolfagny enseignant, financement CBAO villa, achat villa enseignant Sénégal, villa ${type} Thiès Sénégal`} />
        <link rel="canonical" href={`https://cpi-chues.com/villas/${type}`} />
        <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
        <meta property="og:type" content="product" />
        <meta property="og:site_name" content="CPI Immobilier Sénégal" />
        <meta property="og:locale" content="fr_SN" />
        <meta property="og:title" content={`${heroTitle} pour enseignants — Programme CHUES Thiès | CPI`} />
        <meta property="og:description" content={descText.slice(0, 200)} />
        <meta property="og:url" content={`https://cpi-chues.com/villas/${type}`} />
        <meta property="og:image" content={heroImg || 'https://cpi-chues.com/logos/cpi-logo.png'} />
        <meta property="og:image:width" content="1600" />
        <meta property="og:image:height" content="900" />
        <meta property="og:image:alt" content={`${heroTitle} — Programme CPI CHUES Thiès Sénégal`} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={`${heroTitle} pour enseignants — Programme CHUES Thiès`} />
        <meta name="twitter:description" content={descText.slice(0, 160)} />
        <meta name="twitter:image" content={heroImg || 'https://cpi-chues.com/logos/cpi-logo.png'} />
        {/* RealEstateListing JSON-LD */}
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "RealEstateListing",
          "name": `${heroTitle} pour enseignants — Programme CPI CHUES Ngolfagnick Thiès`,
          "description": descText.slice(0, 300),
          "url": `https://cpi-chues.com/villas/${type}`,
          "image": [heroImg || 'https://cpi-chues.com/logos/cpi-logo.png', ...galImages.slice(0, 3)],
          "offers": {
            "@type": "Offer",
            "price": typo === 'F3' ? 29700000 : typo === 'F4' ? 35400000 : 48200000,
            "priceCurrency": "XOF",
            "availability": "https://schema.org/InStock"
          },
          "address": {
            "@type": "PostalAddress",
            "streetAddress": "Ngolfagnick",
            "addressLocality": "Thiès",
            "addressRegion": "Thiès",
            "addressCountry": "SN"
          },
          "geo": { "@type": "GeoCoordinates", "latitude": 14.79, "longitude": -16.93 },
          "numberOfRooms": typo === 'F3' ? 2 : typo === 'F4' ? 3 : 4,
          "floorSize": { "@type": "QuantitativeValue", "value": typo === 'F3' ? 85 : typo === 'F4' ? 110 : 130, "unitCode": "MTK" },
          "amenityFeature": [
            { "@type": "LocationFeatureSpecification", "name": "Titre foncier individuel", "value": true },
            { "@type": "LocationFeatureSpecification", "name": "Financement CBAO", "value": true },
            { "@type": "LocationFeatureSpecification", "name": "Livraison clé en main", "value": true },
            { "@type": "LocationFeatureSpecification", "name": "Clôture sécurisée", "value": true }
          ]
        })}</script>
        {/* VideoObject JSON-LD — si des vidéos sont configurées dans le CMS */}
        {videosData.length > 0 && (
          <script type="application/ld+json">{JSON.stringify(
            videosData.length === 1
              ? {
                  "@context": "https://schema.org",
                  "@type": "VideoObject",
                  "name": videosData[0].title,
                  "description": videosData[0].subtitle || `Visite vidéo de la ${heroTitle} — Programme CPI CHUES Ngolfagnick Thiès`,
                  "thumbnailUrl": heroImg || 'https://cpi-chues.com/logos/cpi-logo.png',
                  "embedUrl": videosData[0].embedUrl,
                  "uploadDate": "2026-04-28",
                  "publisher": {
                    "@type": "Organization",
                    "name": "CPI CHUES",
                    "logo": { "@type": "ImageObject", "url": "https://cpi-chues.com/logos/cpi-logo.png" }
                  }
                }
              : {
                  "@context": "https://schema.org",
                  "@type": "ItemList",
                  "name": `Vidéos ${heroTitle} — Programme CPI CHUES`,
                  "itemListElement": videosData.map((vid, idx) => ({
                    "@type": "ListItem",
                    "position": idx + 1,
                    "item": {
                      "@type": "VideoObject",
                      "name": vid.title,
                      "description": vid.subtitle || `Visite vidéo de la ${heroTitle} — CPI CHUES Thiès`,
                      "thumbnailUrl": heroImg || 'https://cpi-chues.com/logos/cpi-logo.png',
                      "embedUrl": vid.embedUrl,
                      "uploadDate": "2026-04-28"
                    }
                  }))
                }
          )}</script>
        )}
        {/* FAQPage JSON-LD — rich snippets dans les résultats Google */}
        {faqsData && faqsData.length > 0 && (
          <script type="application/ld+json">{JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            "mainEntity": faqsData.map(f => ({
              "@type": "Question",
              "name": f.q,
              "acceptedAnswer": { "@type": "Answer", "text": f.a },
            })),
          })}</script>
        )}
        {/* BreadcrumbList JSON-LD */}
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Accueil", "item": "https://cpi-chues.com/" },
            { "@type": "ListItem", "position": 2, "name": "Villas pour enseignants", "item": "https://cpi-chues.com/villas" },
            { "@type": "ListItem", "position": 3, "name": heroTitle, "item": `https://cpi-chues.com/villas/${type}` }
          ]
        })}</script>
        {/* ImageObject JSON-LD — galerie pour Google Images */}
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "ImageGallery",
          "name": `Galerie photos ${heroTitle} — Programme CPI CHUES Thiès`,
          "description": `Photos de la ${heroTitle} du programme immobilier CPI CHUES pour les enseignants du Sénégal`,
          "url": `https://cpi-chues.com/villas/${type}`,
          "image": galImages.map((url, i) => ({
            "@type": "ImageObject",
            "url": url,
            "name": `${heroTitle} — photo ${i + 1} — Programme CPI CHUES Thiès`,
            "description": i === 0
              ? `Vue extérieure de la ${heroTitle} — Programme immobilier enseignants Sénégal`
              : `Intérieur de la ${heroTitle} — CPI CHUES Ngolfagnick Thiès`
          }))
        })}</script>
      </Helmet>

      <Header />

      {/* ── Image lightbox ── */}
      <AnimatePresence>
        {lightbox !== null && (
          <Lightbox images={galImages} index={lightbox}
            onClose={() => setLightbox(null)}
            onPrev={() => setLightbox(i => (i - 1 + galImages.length) % galImages.length)}
            onNext={() => setLightbox(i => (i + 1) % galImages.length)} />
        )}
      </AnimatePresence>

      {/* ── Plan lightbox ── */}
      <AnimatePresence>
        {planLb && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] bg-black/95 flex flex-col items-center justify-center gap-4 p-4"
            onClick={() => setPlanLb(null)}>
            <button onClick={e => { e.stopPropagation(); setPlanLb(null); }}
              className="absolute top-5 right-5 w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-white hover:bg-white/20">
              <X size={20} />
            </button>
            <motion.img
              key={planLb}
              src={planLb === 'rdc' ? planRdcUrl : planEtageUrl}
              alt={planLb === 'rdc' ? 'Plan RDC' : 'Plan étage'}
              initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.25 }}
              className="max-h-[80vh] max-w-[90vw] object-contain rounded-2xl shadow-2xl"
              onClick={e => e.stopPropagation()} />
            {(planLb === 'rdc' ? planRdcDl : planEtageDl) && (
              <a href={planLb === 'rdc' ? planRdcDl : planEtageDl}
                download onClick={e => e.stopPropagation()}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white"
                style={{ background: BURGUNDY }}>
                <Download size={15} /> Télécharger ce plan
              </a>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <main id="main-content" tabIndex={-1}>

        {/* ══════════════════════════════════════════════════════════════
            HERO
        ══════════════════════════════════════════════════════════════ */}
        <section className="relative min-h-[80vh] flex items-end overflow-hidden">
          <div className="absolute inset-0">
            {heroImg ? (
              <img src={heroImg} alt={heroTitle} className="w-full h-full object-cover" loading="eager" fetchpriority="high"
                onError={e => { e.currentTarget.style.display = 'none'; }} />
            ) : (
              <div className="w-full h-full" style={{ background: `linear-gradient(135deg, ${DARK} 0%, ${BURGUNDY} 100%)` }} />
            )}
            <div className="absolute inset-0" style={{ background: 'linear-gradient(to top, rgba(21,14,61,0.95) 0%, rgba(21,14,61,0.5) 45%, rgba(0,0,0,0.1) 100%)' }} />
          </div>

          <div className="absolute top-24 left-5 sm:left-8 z-10 flex items-center gap-1.5 text-white/60 text-sm">
            <Link to="/" className="hover:text-white transition-colors">Accueil</Link>
            <ChevronRight size={14} />
            <Link to="/villas" className="hover:text-white transition-colors">Villas</Link>
            <ChevronRight size={14} />
            <span className="text-white font-medium">{heroTitle}</span>
          </div>

          <div className="relative z-10 w-full max-w-6xl mx-auto px-5 sm:px-8 pb-16 pt-24">
            <motion.div variants={stagger} initial="hidden" animate="visible">
              <motion.span variants={fadeUp}
                className="inline-block text-xs font-bold px-3 py-1.5 rounded-full text-white mb-4"
                style={{ background: content['hero']?.image_url || st.tagColor }}>
                {content['hero_tag']?.title || st.tag}
              </motion.span>
              <motion.h1 variants={fadeUp} className="text-5xl sm:text-6xl font-bold text-white mb-3 leading-tight">
                {heroTitle}
              </motion.h1>
              <motion.p variants={fadeUp} className="text-white/70 text-xl mb-8">{heroSub}</motion.p>

              <motion.div variants={fadeUp} className="flex flex-wrap items-end gap-6">
                {prix > 0 ? (
                  <div>
                    <p className="text-white/50 text-xs uppercase tracking-widest mb-1">Prix à partir de</p>
                    <p className="text-4xl font-bold text-white">
                      {fmt(prix)} <span className="text-xl font-normal text-white/60">FCFA</span>
                    </p>
                  </div>
                ) : (
                  <div>
                    <p className="text-white/50 text-xs uppercase tracking-widest mb-1">Tarif</p>
                    <p className="text-2xl font-bold text-white/80">Sur demande</p>
                  </div>
                )}
                <div className="flex flex-wrap gap-3 pb-1">
                  <Link to={isAvail ? `/reserve-villa?type=${typo}` : '/inscription'}
                    className="flex items-center gap-2 px-6 py-3.5 rounded-xl font-bold text-sm text-white transition-all hover:-translate-y-0.5"
                    style={{ background: BURGUNDY, boxShadow: `0 4px 20px ${BURGUNDY}60` }}>
                    <ArrowRight size={16} /> {isAvail ? 'Réserver cette villa' : 'Pré-inscription'}
                  </Link>
                  <a href={`https://wa.me/${waNumber}?text=${waMsg}`} target="_blank" rel="noopener noreferrer"
                    onClick={() => trackEvent('Clic WhatsApp', { source: `villa-${typo}` })}
                    className="flex items-center gap-2 px-6 py-3.5 rounded-xl font-bold text-sm text-white transition-all hover:bg-white/15"
                    style={{ border: '1px solid rgba(255,255,255,0.3)' }}>
                    <Phone size={15} /> WhatsApp
                  </a>
                </div>
              </motion.div>

              {stock > 0 && stock <= 5 && (
                <motion.p variants={fadeUp} className="mt-4 text-amber-300 text-sm font-medium">
                  ⚠️ Plus que {stock} lot{stock > 1 ? 's' : ''} disponible{stock > 1 ? 's' : ''}
                </motion.p>
              )}
            </motion.div>
          </div>
        </section>

        {/* ══════════════════════════════════════════════════════════════
            SPECS STRIP (quick overview)
        ══════════════════════════════════════════════════════════════ */}
        <section className="py-5" style={{ background: DARK }}>
          <div className="max-w-6xl mx-auto px-5 sm:px-8">
            <div className="grid grid-cols-3 md:grid-cols-6 gap-4">
              {specsData.map(({ label, value, icon: Icon }) => (
                <div key={label} className="flex flex-col items-center text-center py-3">
                  {Icon && <Icon size={16} className="mb-1.5" style={{ color: GOLD }} />}
                  <p className="text-white/70 text-[10px] uppercase tracking-widest mb-0.5">{label}</p>
                  <p className="font-bold text-white text-sm">{value}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ══════════════════════════════════════════════════════════════
            FICHE TECHNIQUE DÉTAILLÉE
        ══════════════════════════════════════════════════════════════ */}
        <section className="py-20 px-5 sm:px-8" style={{ background: CREAM }}>
          <div className="max-w-5xl mx-auto">
            <Reveal className="mb-10">
              <span className="inline-block text-xs font-bold uppercase tracking-widest mb-2" style={{ color: GOLD_DARK }}>Fiche technique</span>
              <h2 className="text-3xl font-bold" style={{ color: DARK }}>Caractéristiques détaillées</h2>
            </Reveal>
            <Reveal>
              <div className="bg-white rounded-3xl overflow-hidden shadow-sm" style={{ border: `1px solid rgba(211,137,24,0.2)` }}>
                {/* Header bar */}
                <div className="px-8 py-5 flex items-center gap-3" style={{ background: DARK }}>
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: `${GOLD}25` }}>
                    <FileText size={15} style={{ color: GOLD }} />
                  </div>
                  <p className="font-bold text-white">{heroTitle} — Fiche technique complète</p>
                  {bien?.reference && <span className="ml-auto text-xs font-mono px-2 py-1 rounded" style={{ background: 'rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.5)' }}>Réf. {bien.reference}</span>}
                </div>
                {/* Rows */}
                <div className="divide-y" style={{ borderColor: 'rgba(211,137,24,0.12)' }}>
                  {ficheRows.reduce((acc, row, i) => {
                    if (i % 2 === 0) acc.push([row]);
                    else acc[acc.length - 1].push(row);
                    return acc;
                  }, []).map((pair, ri) => (
                    <div key={ri} className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x" style={{ borderColor: 'rgba(211,137,24,0.12)' }}>
                      {pair.map(({ label, value }) => (
                        <div key={label} className="flex items-center justify-between px-8 py-4 hover:bg-[#F4F6FB]/50 transition-colors">
                          <span className="text-sm font-medium text-gray-500">{label}</span>
                          <span className="text-sm font-bold ml-4 text-right" style={{ color: DARK }}>{value}</span>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ══════════════════════════════════════════════════════════════
            DESCRIPTION + ÉQUIPEMENTS INCLUS
        ══════════════════════════════════════════════════════════════ */}
        <section className="py-20" style={{ background: 'white' }}>
          <div className="max-w-6xl mx-auto px-5 sm:px-8">
            <div className="grid md:grid-cols-2 gap-14 items-start">
              <Reveal>
                <span className="inline-block text-xs font-bold uppercase tracking-widest mb-3" style={{ color: GOLD_DARK }}>Description</span>
                <h2 className="text-3xl font-bold mb-5" style={{ color: DARK }}>Une villa pensée pour votre famille</h2>
                <p className="text-gray-600 text-base leading-relaxed mb-8">{descText}</p>
                <div className="space-y-3">
                  {[
                    { icon: ShieldCheck, text: content['garantie_1']?.title || 'Titre foncier individuel garanti par acte notarié' },
                    { icon: Landmark,    text: content['garantie_2']?.title || 'Financement bancaire partenaire — taux préférentiel' },
                    { icon: MapPin,      text: content['garantie_3']?.title || 'Programme Ngolfagnick, Thiès — sites balisés' },
                    { icon: Building2,   text: content['garantie_4']?.title || 'Construction supervisée par CPI Immobilier' },
                    { icon: Banknote,    text: content['garantie_5']?.title || 'Réservation possible dès 500 000 FCFA de dépôt' },
                  ].map(({ icon: Icon, text }) => (
                    <div key={text} className="flex items-center gap-3 text-sm text-gray-700">
                      <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: `${BURGUNDY}12` }}>
                        <Icon size={14} style={{ color: BURGUNDY }} />
                      </div>
                      {text}
                    </div>
                  ))}
                </div>
              </Reveal>

              <Reveal delay={0.1}>
                <span className="inline-block text-xs font-bold uppercase tracking-widest mb-3" style={{ color: GOLD_DARK }}>Équipements inclus</span>
                <h2 className="text-3xl font-bold mb-5" style={{ color: DARK }}>Ce qui est compris</h2>
                <ul className="space-y-2.5">
                  {features.map((f, i) => (
                    <li key={i} className="flex items-start gap-3 text-gray-600 text-sm">
                      <div className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5" style={{ background: `${GOLD}25` }}>
                        <CheckCircle2 size={12} style={{ color: BURGUNDY }} />
                      </div>
                      {f}
                    </li>
                  ))}
                </ul>
              </Reveal>
            </div>
          </div>
        </section>

        {/* ══════════════════════════════════════════════════════════════
            CE QUI EST INCLUS DANS LE PRIX
        ══════════════════════════════════════════════════════════════ */}
        <section className="py-20 px-5 sm:px-8" style={{ background: CREAM }}>
          <div className="max-w-5xl mx-auto">
            <Reveal className="text-center mb-12">
              <span className="inline-block text-xs font-bold uppercase tracking-widest mb-2" style={{ color: GOLD_DARK }}>Transparence</span>
              <h2 className="text-3xl font-bold mb-2" style={{ color: DARK }}>Ce qui est inclus dans le prix</h2>
              <p className="text-gray-500 text-sm">Aucune surprise — voilà exactement ce que comprend votre villa</p>
            </Reveal>

            <div className="grid md:grid-cols-2 gap-8">
              {/* Inclus */}
              <Reveal>
                <div className="bg-white rounded-3xl p-8 h-full shadow-sm" style={{ border: `1px solid rgba(211,137,24,0.2)` }}>
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: '#16653420' }}>
                      <CheckCircle2 size={17} style={{ color: '#166534' }} />
                    </div>
                    <h3 className="font-bold text-lg" style={{ color: DARK }}>Inclus dans le prix</h3>
                  </div>
                  <ul className="space-y-3">
                    {inclusData.map((item, i) => (
                      <li key={i} className="flex items-start gap-3 text-sm text-gray-600">
                        <div className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5" style={{ background: '#16653415' }}>
                          <CheckCircle2 size={11} style={{ color: '#166534' }} />
                        </div>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </Reveal>

              {/* Non inclus */}
              <Reveal delay={0.1}>
                <div className="rounded-3xl p-8 h-full" style={{ background: `${GOLD}08`, border: `1px solid ${GOLD}25` }}>
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: `${GOLD}20` }}>
                      <Info size={17} style={{ color: GOLD }} />
                    </div>
                    <h3 className="font-bold text-lg" style={{ color: DARK }}>Options / non inclus</h3>
                  </div>
                  <ul className="space-y-3">
                    {nonInclusData.map((item, i) => (
                      <li key={i} className="flex items-start gap-3 text-sm text-gray-600">
                        <div className="w-2 h-2 rounded-full mt-2 flex-shrink-0" style={{ background: GOLD }} />
                        {item}
                      </li>
                    ))}
                  </ul>
                  <p className="text-xs text-gray-400 mt-6 pt-5 border-t" style={{ borderColor: `${GOLD}20` }}>
                    Certaines options peuvent être ajoutées avant le démarrage des travaux. Contactez notre équipe pour un devis.
                  </p>
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        {/* ══════════════════════════════════════════════════════════════
            AVANTAGES
        ══════════════════════════════════════════════════════════════ */}
        <section className="py-20 px-5 sm:px-8" style={{ background: 'white' }}>
          <div className="max-w-5xl mx-auto">
            <Reveal className="text-center mb-12">
              <span className="inline-block text-xs font-bold uppercase tracking-widest mb-3" style={{ color: GOLD_DARK }}>Atouts</span>
              <h2 className="text-3xl font-bold" style={{ color: DARK }}>Les points forts de ce modèle</h2>
            </Reveal>
            <motion.div variants={stagger} initial="hidden" whileInView="visible" viewport={{ once: true, margin: '-60px' }}
              className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {advantagesData.map(({ title, desc }, i) => (
                <motion.div key={i} variants={fadeUp} custom={i}
                  className="bg-[#F4F6FB] p-6 rounded-2xl border border-gray-100 shadow-sm"
                  whileHover={{ y: -3, boxShadow: '0 8px 24px rgba(0,0,0,0.08)' }}>
                  <div className="flex items-start gap-4">
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: `${st.tagColor}15` }}>
                      <CheckCircle2 size={16} style={{ color: st.tagColor }} />
                    </div>
                    <div>
                      <h3 className="font-bold mb-1" style={{ color: DARK }}>{title}</h3>
                      <p className="text-gray-500 text-sm leading-relaxed">{desc}</p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </section>

        {/* ══════════════════════════════════════════════════════════════
            POURQUOI CHOISIR CETTE VILLA — profil client + valeur
        ══════════════════════════════════════════════════════════════ */}
        <section className="py-20 px-5 sm:px-8" style={{ background: DARK }}>
          <div className="max-w-5xl mx-auto">
            <Reveal className="text-center mb-12">
              <span className="inline-block text-xs font-bold uppercase tracking-widest mb-3 px-4 py-1.5 rounded-full"
                style={{ background: `${GOLD}20`, color: GOLD }}>
                Pour qui ?
              </span>
              <h2 className="text-3xl font-bold text-white mb-2">
                {content['pourquoi_villa']?.title || `Pourquoi choisir la ${st.label} ?`}
              </h2>
              <p className="text-white/70 text-sm max-w-lg mx-auto">
                {content['pourquoi_villa_sub']?.title || 'Ce modèle a été conçu pour un profil précis — et voici pourquoi il vous correspond.'}
              </p>
            </Reveal>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {pourquoiData.map(({ icon: Icon, title, desc }, i) => (
                <Reveal key={i} delay={i * 0.08}>
                  <div className="p-6 rounded-2xl h-full flex flex-col"
                    style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', borderTop: `3px solid ${GOLD}` }}>
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-4" style={{ background: `${GOLD}15` }}>
                      <Icon size={18} style={{ color: GOLD }} />
                    </div>
                    <h3 className="font-bold text-white mb-2">{title}</h3>
                    <p className="text-white/50 text-sm leading-relaxed flex-1">{desc}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ══════════════════════════════════════════════════════════════
            GALERIE PHOTOS
        ══════════════════════════════════════════════════════════════ */}
        <section className="py-20" style={{ background: 'white' }}>
          <div className="max-w-6xl mx-auto px-5 sm:px-8">
            <Reveal className="mb-10">
              <span className="inline-block text-xs font-bold uppercase tracking-widest mb-2" style={{ color: GOLD_DARK }}>Galerie</span>
              <h2 className="text-3xl font-bold" style={{ color: DARK }}>Photos de la villa</h2>
            </Reveal>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {galImages.map((img, i) => (
                <motion.div key={i}
                  className={`relative overflow-hidden rounded-2xl cursor-pointer group ${i === 0 ? 'col-span-2 md:col-span-2' : ''}`}
                  style={{ aspectRatio: i === 0 ? '16/9' : '4/3' }}
                  initial={{ opacity: 0, scale: 0.97 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.07 }}
                  onClick={() => setLightbox(i)}>
                  <img src={img} alt={`${heroTitle} ${i + 1}`}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" loading="lazy"
                    onError={e => { e.currentTarget.style.display = 'none'; }} />
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                    style={{ background: 'rgba(21,14,61,0.35)' }}>
                    <span className="bg-white text-gray-900 text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1">
                      <ArrowUpRight size={12} /> Agrandir
                    </span>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* ══════════════════════════════════════════════════════════════
            VIDÉOS (juste après la galerie — configurables depuis l'éditeur)
            Sections supportées : video | video_1 … video_5
        ══════════════════════════════════════════════════════════════ */}
        {hasVideos && (
          <section className="py-20 px-5 sm:px-8" style={{ background: CREAM }}>
            <div className="max-w-5xl mx-auto">
              <Reveal className="mb-10">
                <span className="inline-block text-xs font-bold uppercase tracking-widest mb-2" style={{ color: GOLD_DARK }}>Vidéos</span>
                <h2 className="text-3xl font-bold" style={{ color: DARK }}>
                  {videosData.length === 1 ? videosData[0].title : 'Vidéos de la villa'}
                </h2>
              </Reveal>

              <div className={`grid gap-8 ${videosData.length > 1 ? 'sm:grid-cols-2' : 'grid-cols-1'}`}>
                {videosData.map((vid, idx) => (
                  <Reveal key={idx} delay={idx * 0.08}>
                    <div className="rounded-3xl overflow-hidden shadow-lg" style={{ background: DARK }}>
                      {/* Player */}
                      <div style={{ aspectRatio: '16/9' }}>
                        <iframe
                          src={vid.embedUrl}
                          title={vid.title}
                          className="w-full h-full border-0"
                          allowFullScreen
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        />
                      </div>
                      {/* Légende */}
                      {(videosData.length > 1 || vid.subtitle) && (
                        <div className="px-5 py-4">
                          {videosData.length > 1 && (
                            <p className="text-white font-bold text-sm">{vid.title}</p>
                          )}
                          {vid.subtitle && (
                            <p className="text-white/60 text-xs mt-1">{vid.subtitle}</p>
                          )}
                        </div>
                      )}
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ══════════════════════════════════════════════════════════════
            PLAN ARCHITECTURAL
        ══════════════════════════════════════════════════════════════ */}
        <section className="py-20 px-5 sm:px-8" style={{ background: CREAM }}>
          <div className="max-w-5xl mx-auto">
            <Reveal className="text-center mb-10">
              <span className="inline-block text-xs font-bold uppercase tracking-widest mb-2" style={{ color: GOLD_DARK }}>Architecture</span>
              <h2 className="text-3xl font-bold mb-2" style={{ color: DARK }}>Plan architectural de la villa</h2>
              <p className="text-gray-500 text-sm">
                {content['plan_rdc']?.title || (typo === 'F4_R1' ? 'Plans RDC et étage avec distribution des pièces' : 'Plan RDC avec distribution des pièces')}
              </p>
            </Reveal>

            <div className={`grid gap-6 ${typo === 'F4_R1' ? 'md:grid-cols-2' : 'grid-cols-1 max-w-3xl mx-auto'}`}>
              {/* Plan RDC */}
              <Reveal>
                <div className="bg-white rounded-3xl overflow-hidden shadow-sm" style={{ border: `1px solid rgba(211,137,24,0.2)` }}>
                  <div className="px-6 py-4 flex items-center justify-between border-b" style={{ borderColor: `rgba(211,137,24,0.15)` }}>
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: `${BURGUNDY}15` }}>
                        <Building2 size={13} style={{ color: BURGUNDY }} />
                      </div>
                      <span className="font-bold text-sm" style={{ color: DARK }}>
                        {typo === 'F4_R1' ? 'Plan Rez-de-chaussée' : 'Plan architectural'}
                      </span>
                    </div>
                    {planRdcDl && (
                      <a href={planRdcDl} download
                        className="flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg transition-colors hover:opacity-80"
                        style={{ background: `${GOLD}15`, color: '#7A5C20' }}>
                        <Download size={12} /> Télécharger
                      </a>
                    )}
                  </div>
                  {planRdcUrl ? (
                    <div role="button" tabIndex={0} aria-label="Agrandir le plan RDC"
                      className="relative group cursor-pointer rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      onClick={() => setPlanLb('rdc')}
                      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setPlanLb('rdc'); } }}>
                      <img src={planRdcUrl} alt="Plan RDC"
                        className="w-full object-contain max-h-[420px] transition-transform duration-300 group-hover:scale-[1.02]" />
                      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                        style={{ background: 'rgba(21,14,61,0.2)' }}>
                        <span className="bg-white text-gray-900 text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1.5">
                          <ZoomIn size={12} /> Agrandir
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-16 px-8 text-center" style={{ background: `${CREAM}` }}>
                      <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4" style={{ background: `${BURGUNDY}10` }}>
                        <Building2 size={24} style={{ color: BURGUNDY }} />
                      </div>
                      <p className="font-bold mb-1" style={{ color: DARK }}>Plan en cours de préparation</p>
                      <p className="text-gray-400 text-sm">Le plan architectural sera disponible prochainement.</p>
                    </div>
                  )}
                  {content['plan_rdc']?.description && !planRdcDl && (
                    <div className="px-6 py-4 border-t text-xs text-gray-400" style={{ borderColor: `rgba(211,137,24,0.12)` }}>
                      {content['plan_rdc'].description}
                    </div>
                  )}
                </div>
              </Reveal>

              {/* Plan Étage — F4_R1 uniquement */}
              {typo === 'F4_R1' && (
                <Reveal delay={0.1}>
                  <div className="bg-white rounded-3xl overflow-hidden shadow-sm" style={{ border: `1px solid rgba(211,137,24,0.2)` }}>
                    <div className="px-6 py-4 flex items-center justify-between border-b" style={{ borderColor: `rgba(211,137,24,0.15)` }}>
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: `${GOLD}15` }}>
                          <Layers size={13} style={{ color: GOLD }} />
                        </div>
                        <span className="font-bold text-sm" style={{ color: DARK }}>Plan Étage (R+1)</span>
                      </div>
                      {planEtageDl && (
                        <a href={planEtageDl} download
                          className="flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg"
                          style={{ background: `${GOLD}15`, color: '#7A5C20' }}>
                          <Download size={12} /> Télécharger
                        </a>
                      )}
                    </div>
                    {planEtageUrl ? (
                      <div role="button" tabIndex={0} aria-label="Agrandir le plan étage"
                        className="relative group cursor-pointer rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        onClick={() => setPlanLb('etage')}
                        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setPlanLb('etage'); } }}>
                        <img src={planEtageUrl} alt="Plan étage"
                          className="w-full object-contain max-h-[420px] transition-transform duration-300 group-hover:scale-[1.02]" />
                        <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                          style={{ background: 'rgba(21,14,61,0.2)' }}>
                          <span className="bg-white text-gray-900 text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1.5">
                            <ZoomIn size={12} /> Agrandir
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center py-16 px-8 text-center" style={{ background: CREAM }}>
                        <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4" style={{ background: `${GOLD}10` }}>
                          <Layers size={24} style={{ color: GOLD }} />
                        </div>
                        <p className="font-bold mb-1" style={{ color: DARK }}>Plan étage en préparation</p>
                        <p className="text-gray-400 text-sm">Disponible prochainement.</p>
                      </div>
                    )}
                  </div>
                </Reveal>
              )}
            </div>
          </div>
        </section>

        {/* ══════════════════════════════════════════════════════════════
            LOCALISATION ET ENVIRONNEMENT
        ══════════════════════════════════════════════════════════════ */}
        <section className="py-20" style={{ background: 'white' }}>
          <div className="max-w-6xl mx-auto px-5 sm:px-8">
            <Reveal className="mb-10">
              <span className="inline-block text-xs font-bold uppercase tracking-widest mb-2" style={{ color: GOLD_DARK }}>Localisation</span>
              <h2 className="text-3xl font-bold" style={{ color: DARK }}>Situation et environnement</h2>
            </Reveal>

            <div className="grid md:grid-cols-2 gap-10 items-start">
              {/* Map / location image */}
              <Reveal>
                <div className="relative rounded-3xl overflow-hidden shadow-lg h-80 md:h-full min-h-[300px] group">
                  <img src={locImg} alt={locZone}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" loading="lazy" />
                  <div className="absolute inset-0" style={{ background: 'linear-gradient(to top, rgba(21,14,61,0.8) 0%, transparent 50%)' }} />
                  <div className="absolute bottom-5 left-5 right-5">
                    <div className="flex items-center gap-2 mb-1">
                      <MapPin size={14} style={{ color: GOLD }} />
                      <span className="text-white font-bold text-sm">{locZone}</span>
                    </div>
                    <p className="text-white/60 text-xs leading-relaxed">{locDesc}</p>
                  </div>
                  {content['localisation']?.description?.includes('maps') || content['localisation']?.description?.includes('google') ? (
                    <a href={content['localisation'].description.split('\n').find(l => l.includes('http'))}
                      target="_blank" rel="noopener noreferrer"
                      className="absolute top-4 right-4 flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg"
                      style={{ background: 'rgba(255,255,255,0.15)', color: 'white', backdropFilter: 'blur(8px)' }}>
                      <ExternalLink size={11} /> Voir sur Maps
                    </a>
                  ) : null}
                </div>
              </Reveal>

              {/* Proximity points */}
              <Reveal delay={0.1}>
                <div className="space-y-3">
                  <h3 className="font-bold text-xl mb-5" style={{ color: DARK }}>À proximité</h3>
                  {locPoints.map(({ label, value }, i) => (
                    <motion.div key={i}
                      className="flex items-center justify-between p-4 rounded-2xl border"
                      style={{ background: CREAM, borderColor: 'rgba(211,137,24,0.2)' }}
                      initial={{ opacity: 0, x: 20 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: i * 0.06 }}>
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: `${BURGUNDY}12` }}>
                          <MapPin size={13} style={{ color: BURGUNDY }} />
                        </div>
                        <span className="font-medium text-sm" style={{ color: DARK }}>{label}</span>
                      </div>
                      {value && (
                        <span className="text-xs font-bold px-3 py-1.5 rounded-full" style={{ background: `${GOLD}20`, color: '#7A5C20' }}>
                          {value}
                        </span>
                      )}
                    </motion.div>
                  ))}
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        {/* ══════════════════════════════════════════════════════════════
            ACCOMPAGNEMENT FINANCEMENT
        ══════════════════════════════════════════════════════════════ */}
        <section className="py-20 px-5 sm:px-8" style={{ background: DARK }}>
          <div className="max-w-5xl mx-auto">
            <Reveal className="text-center mb-12">
              <span className="inline-block text-xs font-bold uppercase tracking-widest mb-3" style={{ color: GOLD }}>
                {content['fin_badge']?.title || 'Financement bancaire'}
              </span>
              <h2 className="text-3xl font-bold text-white mb-2">
                {content['fin_titre']?.title || 'Accompagnement au financement'}
              </h2>
              <p className="text-white/50 text-sm max-w-xl mx-auto">
                {content['fin_sous_titre']?.title || 'Notre équipe vous accompagne à chaque étape pour obtenir votre financement dans les meilleures conditions.'}
              </p>
            </Reveal>
            <div className="grid md:grid-cols-2 gap-10 items-start">
              <Reveal>
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-xs flex-shrink-0"
                    style={{ background: '#E2231A' }}>CBAO</div>
                  <div>
                    <p className="font-bold text-white">CBAO Attijariwafa Bank</p>
                    <p className="text-white/50 text-sm">Partenaire bancaire officiel CPI</p>
                  </div>
                </div>
                <ul className="space-y-3 mb-6">
                  {[
                    content['fin_point_1']?.title || 'Taux préférentiel négocié par CPI',
                    content['fin_point_2']?.title || 'Durée jusqu\'à 25 ans pour les villas',
                    content['fin_point_3']?.title || 'Réponse sous 10 jours ouvrés',
                    content['fin_point_4']?.title || 'Accompagnement CPI de A à Z',
                    content['fin_point_5']?.title || 'Fonds virés directement à CPI en 4 tranches',
                  ].map(t => (
                    <li key={t} className="flex items-center gap-2.5 text-sm text-white/70">
                      <CheckCircle2 size={14} style={{ color: GOLD }} className="flex-shrink-0" />
                      {t}
                    </li>
                  ))}
                </ul>
                <Link to="/financement" className="inline-flex items-center gap-1.5 text-sm font-bold hover:underline" style={{ color: GOLD }}>
                  Tout savoir sur le financement <ArrowRight size={14} />
                </Link>
              </Reveal>

              <Reveal delay={0.1}>
                <div className="rounded-2xl p-7 space-y-4" style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}>
                  <p className="text-white/60 text-xs uppercase tracking-widest text-center mb-2">
                    {content['fin_contact_titre']?.title || 'Parlez à un conseiller'}
                  </p>
                  {[
                    { icon: Phone, label: content['fin_contact_tel']?.title    || '+221 33 820 25 07', desc: 'Du lundi au vendredi, 8h–18h',           href: 'tel:+221338202507' },
                    { icon: Mail,  label: content['fin_contact_email']?.title   || 'contact@cpi-chues.com', desc: 'Réponse sous 24h',                  href: 'mailto:contact@cpi-chues.com' },
                  ].map(({ icon: Icon, label, desc, href }) => (
                    <a key={label} href={href}
                      className="flex items-center gap-4 p-4 rounded-xl transition-colors hover:bg-white/10"
                      style={{ border: '1px solid rgba(255,255,255,0.08)' }}>
                      <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: `${GOLD}20` }}>
                        <Icon size={16} style={{ color: GOLD }} />
                      </div>
                      <div>
                        <p className="font-bold text-white text-sm">{label}</p>
                        <p className="text-white/70 text-xs">{desc}</p>
                      </div>
                    </a>
                  ))}
                  <Link to="/inscription"
                    className="flex items-center justify-center gap-2 py-3 px-5 rounded-xl font-bold text-sm text-white mt-2"
                    style={{ background: BURGUNDY }}>
                    {content['fin_contact_cta']?.title || 'Déposer ma candidature'} <ArrowRight size={14} />
                  </Link>
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        {/* ══════════════════════════════════════════════════════════════
            PLAN DE DÉCAISSEMENTS
        ══════════════════════════════════════════════════════════════ */}
        <section className="py-16 px-5 sm:px-8" style={{ background: CREAM }}>
          <div className="max-w-5xl mx-auto">
            <Reveal className="text-center mb-10">
              <h2 className="text-2xl font-bold mb-2" style={{ color: DARK }}>Plan de décaissements</h2>
              <p className="text-gray-500 text-sm">Les fonds sont libérés en 4 tranches selon l'avancement certifié du chantier</p>
            </Reveal>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { fallbackPct: '35%', fallbackLabel: '1ᵉʳ versement', fallbackDesc: 'Avance de démarrage — signature du contrat',             icon: Building2,   color: BURGUNDY,  key: 'decaissement_1' },
                { fallbackPct: '30%', fallbackLabel: '2ᵉ versement',  fallbackDesc: "Élévation des murs, poteaux, dalle et toiture",           icon: Layers,      color: GOLD,      key: 'decaissement_2' },
                { fallbackPct: '30%', fallbackLabel: '3ᵉ versement',  fallbackDesc: "Seconde œuvre : menuiseries, plomberie, électricité",      icon: Home,        color: '#150E3D', key: 'decaissement_3' },
                { fallbackPct: '5%',  fallbackLabel: '4ᵉ versement',  fallbackDesc: 'Remise des clés et réception définitive du logement',      icon: ShieldCheck, color: '#166534', key: 'decaissement_4' },
              ].map(({ fallbackPct, fallbackLabel, fallbackDesc, icon: Icon, color, key }, i) => {
                const dyn      = content[key];
                const rawTitle = dyn?.title || `${fallbackPct} — ${fallbackLabel}`;
                const pct      = rawTitle.split('—')[0].trim();
                const lbl      = rawTitle.includes('—') ? rawTitle.split('—').slice(1).join('—').trim() : fallbackLabel;
                const dsc      = dyn?.description || fallbackDesc;
                return (
                  <Reveal key={i} delay={i * 0.1}>
                    <div className="bg-white rounded-2xl p-6 text-center shadow-sm border border-gray-100" style={{ borderTop: `3px solid ${color}` }}>
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center mx-auto mb-3 text-white" style={{ background: color }}>
                        <Icon size={18} />
                      </div>
                      <div className="text-4xl font-black mb-2" style={{ color }}>{pct}</div>
                      <div className="font-bold text-gray-800 mb-1 text-sm">{lbl}</div>
                      <div className="text-xs text-gray-400 leading-relaxed">{dsc}</div>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* ══════════════════════════════════════════════════════════════
            AVANCEMENT DU CHANTIER
        ══════════════════════════════════════════════════════════════ */}
        <section className="py-20 px-5 sm:px-8" style={{ background: DARK }}>
          <div className="max-w-5xl mx-auto">
            <Reveal className="text-center mb-12">
              <span className="inline-block text-xs font-bold uppercase tracking-widest mb-3 px-4 py-1.5 rounded-full"
                style={{ background: `${GOLD}20`, color: GOLD }}>
                Chantier
              </span>
              <h2 className="text-3xl font-bold text-white mb-2">Avancement du programme</h2>
              <p className="text-white/70 text-sm">Mis à jour régulièrement par l'équipe CPI Immobilier</p>
            </Reveal>

            <div className="grid md:grid-cols-2 gap-10 items-center">
              {/* Progress + info */}
              <Reveal>
                <div className="rounded-3xl p-8" style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}>
                  {/* Percentage ring */}
                  <div className="flex items-center gap-6 mb-8">
                    <div className="relative w-28 h-28 flex-shrink-0">
                      <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                        <circle cx="50" cy="50" r="40" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="10" />
                        <motion.circle cx="50" cy="50" r="40" fill="none"
                          stroke={GOLD} strokeWidth="10" strokeLinecap="round"
                          strokeDasharray={`${2 * Math.PI * 40}`}
                          initial={{ strokeDashoffset: 2 * Math.PI * 40 }}
                          whileInView={{ strokeDashoffset: 2 * Math.PI * 40 * (1 - chantierPct / 100) }}
                          viewport={{ once: true }}
                          transition={{ duration: 1.2, ease: 'easeOut', delay: 0.2 }} />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-2xl font-black text-white">{chantierPct}%</span>
                      </div>
                    </div>
                    <div>
                      <p className="text-white/70 text-xs uppercase tracking-widest mb-1">Étape actuelle</p>
                      <p className="text-white font-bold text-lg leading-tight">{chantierEtape}</p>
                    </div>
                  </div>

                  <p className="text-white/60 text-sm leading-relaxed mb-6">{chantierDesc}</p>

                  <div className="flex items-center gap-3 p-4 rounded-2xl" style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}>
                    <CalendarCheck size={16} style={{ color: GOLD }} className="flex-shrink-0" />
                    <div>
                      <p className="text-white/70 text-xs uppercase tracking-widest">Livraison estimée</p>
                      <p className="text-white font-bold text-sm">{livraisonDate}</p>
                    </div>
                  </div>
                </div>
              </Reveal>

              {/* Chantier photo or phases */}
              <Reveal delay={0.1}>
                {chantierPhoto ? (
                  <div className="relative rounded-3xl overflow-hidden shadow-xl h-80">
                    <img src={chantierPhoto} alt="Avancement chantier"
                      className="w-full h-full object-cover" loading="lazy" />
                    <div className="absolute inset-0" style={{ background: 'linear-gradient(to top, rgba(21,14,61,0.6) 0%, transparent 60%)' }} />
                    <div className="absolute bottom-5 left-5">
                      <span className="text-xs font-bold px-3 py-1.5 rounded-full text-white" style={{ background: BURGUNDY }}>
                        📷 Photo chantier récente
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {[
                      { phase: 'Préparation & fondations', done: chantierPct >= 20 },
                      { phase: 'Élévation des murs',       done: chantierPct >= 40 },
                      { phase: 'Dalle & toiture',          done: chantierPct >= 60 },
                      { phase: 'Second œuvre & finitions', done: chantierPct >= 80 },
                      { phase: 'Réception & remise des clés', done: chantierPct >= 100 },
                    ].map(({ phase, done }, i) => (
                      <div key={i} className="flex items-center gap-4 p-4 rounded-2xl"
                        style={{ background: done ? 'rgba(211,137,24,0.1)' : 'rgba(255,255,255,0.04)', border: done ? `1px solid ${GOLD}30` : '1px solid rgba(255,255,255,0.06)' }}>
                        <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 ${done ? '' : ''}`}
                          style={{ background: done ? `${GOLD}25` : 'rgba(255,255,255,0.08)' }}>
                          {done
                            ? <CheckCircle2 size={14} style={{ color: GOLD }} />
                            : <div className="w-2.5 h-2.5 rounded-full bg-white/20" />
                          }
                        </div>
                        <span className={`text-sm font-medium ${done ? 'text-white' : 'text-white/55'}`}>{phase}</span>
                      </div>
                    ))}
                  </div>
                )}
              </Reveal>
            </div>
          </div>
        </section>

        {/* ══════════════════════════════════════════════════════════════
            TÉMOIGNAGES
        ══════════════════════════════════════════════════════════════ */}
        <section className="py-20 px-5 sm:px-8" style={{ background: CREAM }}>
          <div className="max-w-5xl mx-auto">
            <Reveal className="text-center mb-12">
              <span className="inline-block text-xs font-bold uppercase tracking-widest mb-2" style={{ color: GOLD_DARK }}>Ils nous font confiance</span>
              <h2 className="text-3xl font-bold" style={{ color: DARK }}>Témoignages</h2>
            </Reveal>

            <div className={`grid gap-6 ${temoignageData.length === 1 ? 'max-w-lg mx-auto' : temoignageData.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3'}`}>
              {temoignageData.map(({ nom, fonction, texte, photo }, i) => (
                <Reveal key={i} delay={i * 0.1}>
                  <div className="bg-white rounded-3xl p-8 shadow-sm h-full flex flex-col" style={{ border: `1px solid rgba(211,137,24,0.15)` }}>
                    <Quote size={28} className="mb-4 flex-shrink-0" style={{ color: `${GOLD}50` }} />
                    <p className="text-gray-600 text-sm leading-relaxed flex-1 mb-6">"{texte}"</p>
                    <div className="flex items-center gap-3 pt-4 border-t" style={{ borderColor: 'rgba(211,137,24,0.15)' }}>
                      {photo ? (
                        <img src={photo} alt={nom} className="w-10 h-10 rounded-full object-cover flex-shrink-0" />
                      ) : (
                        <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 text-white font-bold text-sm"
                          style={{ background: BURGUNDY }}>
                          {nom.charAt(0)}
                        </div>
                      )}
                      <div>
                        <p className="font-bold text-sm" style={{ color: DARK }}>{nom}</p>
                        <p className="text-xs text-gray-400">{fonction}</p>
                      </div>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ══════════════════════════════════════════════════════════════
            DOCUMENTS TÉLÉCHARGEABLES (only if configured)
        ══════════════════════════════════════════════════════════════ */}
        {documentData.length > 0 && (
          <section className="py-20 px-5 sm:px-8" style={{ background: 'white' }}>
            <div className="max-w-5xl mx-auto">
              <Reveal className="text-center mb-10">
                <span className="inline-block text-xs font-bold uppercase tracking-widest mb-2" style={{ color: GOLD_DARK }}>Ressources</span>
                <h2 className="text-3xl font-bold mb-2" style={{ color: DARK }}>Documents téléchargeables</h2>
                <p className="text-gray-500 text-sm">Tous les documents nécessaires à votre démarche</p>
              </Reveal>
              <Reveal>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {documentData.map(({ titre, url, desc }, i) => (
                    <a key={i} href={url} download target="_blank" rel="noopener noreferrer"
                      className="group flex items-center gap-4 p-5 rounded-2xl border transition-all hover:-translate-y-0.5 hover:shadow-md"
                      style={{ borderColor: 'rgba(211,137,24,0.2)', background: CREAM }}>
                      <div className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 transition-colors group-hover:scale-105"
                        style={{ background: `${BURGUNDY}12` }}>
                        <FileDown size={18} style={{ color: BURGUNDY }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-sm truncate" style={{ color: DARK }}>{titre}</p>
                        {desc && <p className="text-xs text-gray-400 truncate mt-0.5">{desc}</p>}
                      </div>
                      <Download size={15} className="flex-shrink-0 opacity-40 group-hover:opacity-70 transition-opacity" style={{ color: BURGUNDY }} />
                    </a>
                  ))}
                </div>
              </Reveal>
            </div>
          </section>
        )}

        {/* ══════════════════════════════════════════════════════════════
            FAQ
        ══════════════════════════════════════════════════════════════ */}
        <section className="py-20 px-5 sm:px-8" style={{ background: DARK }}>
          <div className="max-w-3xl mx-auto">
            <Reveal className="text-center mb-12">
              <h2 className="text-3xl font-bold text-white mb-2">Questions fréquentes</h2>
              <p className="text-white/70 text-sm">Spécifique à la {st.label}</p>
            </Reveal>
            <Reveal>
              <div className="rounded-2xl px-6 py-2" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
                {faqsData.map((item, i) => (
                  <div key={i} className="border-b last:border-0" style={{ borderColor: 'rgba(211,137,24,0.12)' }}>
                    <button onClick={() => setFaqOpen(faqOpen === i ? null : i)}
                      className="w-full flex items-center justify-between py-5 text-left gap-4 text-white/80 hover:text-white transition-colors font-medium">
                      <span className="text-sm">{item.q}</span>
                      <motion.span animate={{ rotate: faqOpen === i ? 180 : 0 }} transition={{ duration: 0.25 }}>
                        <ChevronDown size={16} style={{ color: GOLD }} />
                      </motion.span>
                    </button>
                    <AnimatePresence initial={false}>
                      {faqOpen === i && (
                        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}>
                          <p className="text-white/50 pb-5 text-sm leading-relaxed pr-8">{item.a}</p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
        </section>

        {/* ══════════════════════════════════════════════════════════════
            CTA FINAL
        ══════════════════════════════════════════════════════════════ */}
        <section className="py-20 px-5 sm:px-8" style={{ background: CREAM }}>
          <div className="max-w-3xl mx-auto text-center">
            <Reveal>
              <h2 className="text-3xl font-bold mb-4" style={{ color: DARK }}>{ctaTitle}</h2>
              <p className="text-gray-500 mb-8 leading-relaxed">{ctaDesc}</p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link to={isAvail ? `/reserve-villa?type=${typo}` : '/inscription'}
                  className="flex items-center justify-center gap-2 px-8 py-4 rounded-xl font-bold text-white transition-all hover:-translate-y-0.5"
                  style={{ background: BURGUNDY, boxShadow: `0 4px 20px ${BURGUNDY}40` }}>
                  <ArrowRight size={18} /> {isAvail ? 'Réserver cette villa' : 'Pré-inscription'}
                </Link>
                <a href={`https://wa.me/${waNumber}?text=${waMsg}`}
                  target="_blank" rel="noopener noreferrer"
                  onClick={() => trackEvent('Clic WhatsApp', { source: `villa-${typo}-cta-final` })}
                  className="flex items-center justify-center gap-2 px-8 py-4 rounded-xl font-bold transition-all"
                  style={{ border: `2px solid ${BURGUNDY}`, color: BURGUNDY }}>
                  <Phone size={18} /> Nous écrire sur WhatsApp
                </a>
              </div>
            </Reveal>
            <p className="mt-6 text-sm text-gray-400">
              Enseignant en région ?{' '}
              <Link to="/logement-enseignant-thies" className="font-semibold underline" style={{ color: BURGUNDY }}>
                Découvrez le programme à Thiès
              </Link>
              {' '}ou consultez{' '}
              <Link to="/actualites" className="font-semibold underline" style={{ color: BURGUNDY }}>
                nos actualités
              </Link>.
            </p>
          </div>
        </section>

        {/* ══════════════════════════════════════════════════════════════
            AUTRES VILLAS — données dynamiques depuis PocketBase
        ══════════════════════════════════════════════════════════════ */}
        <section className="py-16 px-5 sm:px-8 border-t border-gray-100" style={{ background: 'white' }}>
          <div className="max-w-6xl mx-auto">
            <Reveal className="text-center mb-8">
              <span className="inline-block text-xs font-bold uppercase tracking-widest mb-2" style={{ color: GOLD_DARK }}>
                {content['comparer_titre']?.title || 'Comparer les modèles'}
              </span>
              <h2 className="text-2xl font-bold" style={{ color: DARK }}>
                {content['autres_villas_titre']?.title || 'Nos autres villas'}
              </h2>
            </Reveal>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              {['F3', 'F4', 'F4_R1'].map(t => {
                const slug      = TYPO_TO_SLUG[t];
                const isActive  = t === typo;
                const fallback  = STATIC[t];
                // Image dynamique : depuis pages_content hero de cette villa
                const dynImg    = allVillaImages[`villa_${t}`] || fallback.heroImage;
                // Bien dynamique : trouver le bon dans allVillaBiens
                const bienCard  = allVillaBiens.find(b => b.typologie === t);
                // Titre et sous-titre
                const cardTitle = bienCard?.titre || bienCard?.nom || bienCard?.label || fallback.label;
                const cardSub   = bienCard?.surface_batie
                  ? `${bienCard.surface_batie} m² · ${bienCard.nb_chambres || ''} ch.`
                  : fallback.subtitle.split('·')[0].trim();

                return (
                  <Link key={t} to={`/villas/${slug}`}
                    className={`block rounded-2xl overflow-hidden group transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${isActive ? 'ring-2 shadow-lg' : 'border border-gray-100 shadow-sm'}`}
                    style={isActive ? { outline: `2px solid ${BURGUNDY}`, borderColor: BURGUNDY } : {}}>
                    <div className="relative h-44 overflow-hidden bg-gray-100">
                      <img
                        src={dynImg}
                        alt={cardTitle}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        loading="lazy"
                        onError={e => { e.currentTarget.style.display = 'none'; }}
                      />
                      {/* Badge "Ce modèle" sur la villa active */}
                      {isActive && (
                        <div className="absolute inset-0 flex items-center justify-center" style={{ background: `${BURGUNDY}40` }}>
                          <span className="text-white text-xs font-bold px-3 py-1.5 rounded-full" style={{ background: BURGUNDY }}>
                            Ce modèle
                          </span>
                        </div>
                      )}
                      {/* Badge type */}
                      {!isActive && (
                        <div className="absolute top-2 left-2">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full text-white"
                            style={{ background: fallback.tagColor || BURGUNDY }}>
                            {fallback.tag}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="p-4 bg-white">
                      <p className="font-bold text-sm" style={{ color: DARK }}>{cardTitle}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{cardSub}</p>
                      {bienCard?.prix && !isActive && (
                        <p className="text-xs font-semibold mt-1" style={{ color: GOLD_DARK }}>
                          À partir de {formatXOF(bienCard.prix)}
                        </p>
                      )}
                      {!isActive && (
                        <p className="text-xs font-semibold mt-2 flex items-center gap-1" style={{ color: BURGUNDY }}>
                          Voir ce modèle <ChevronRight size={12} />
                        </p>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── Prev / Next navigation ── */}
        <div className="flex border-t border-gray-100 bg-white" style={{ minHeight: '64px' }}>
          <Link to={`/villas/${st.prevSlug}`}
            className="flex-1 flex items-center gap-2 px-6 py-4 text-sm font-semibold text-gray-500 hover:text-gray-800 hover:bg-gray-50 transition-colors border-r border-gray-100">
            <ChevronLeft size={16} /> {st.prevLabel}
          </Link>
          <Link to="/villas"
            className="flex items-center gap-2 px-6 py-4 text-sm font-semibold text-gray-500 hover:text-gray-800 hover:bg-gray-50 transition-colors">
            <LayoutGrid size={16} /> Toutes les villas
          </Link>
          <Link to={`/villas/${st.nextSlug}`}
            className="flex-1 flex items-center justify-end gap-2 px-6 py-4 text-sm font-semibold text-gray-500 hover:text-gray-800 hover:bg-gray-50 transition-colors border-l border-gray-100">
            {st.nextLabel} <ChevronRight size={16} />
          </Link>
        </div>

      </main>

      <Footer />
      <WhatsAppButton />
    </>
  );
}
