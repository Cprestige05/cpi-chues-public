
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Helmet } from 'react-helmet';
import {
  Plus, Search, Loader2, Edit, Trash2, Home, AlertCircle,
  CheckCircle2, Clock, XCircle, BedDouble, Maximize2, Eye,
  Image as ImageIcon, Video, MapPin, FileText, Star, ExternalLink,
  RefreshCw, Zap, WifiOff, Grid3x3, List, BarChart3, ChevronDown, ChevronRight
} from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import pb from '@/lib/pocketbaseClient.js';

/* ─── Catalogue des biens — villas ET parcelles ────────────────────────────
   Ce module gère TOUS les biens du catalogue public :
   Villas (F3 / F4 / F4_R1) + Parcelles (PARCELLE_200 / PARCELLE_225)
──────────────────────────────────────────────────────────────────────────── */
const TYPOLOGIES = [
  {
    value: 'F3',
    label: 'Villa F3',
    category: 'Villa',
    surface: 85,
    rooms: '2 chambres',
    level: 'Rez-de-chaussée',
    prixIndicatif: 29700000,
    description: 'Séjour, 2 chambres, cuisine, salle de bain, WC, terrasse',
    badgeColor: 'bg-blue-100 text-blue-800',
  },
  {
    value: 'F4',
    label: 'Villa F4 RDC',
    category: 'Villa',
    surface: 110,
    rooms: '3 chambres',
    level: 'Plain-pied',
    prixIndicatif: 35400000,
    description: 'Séjour, 3 chambres dont suite parentale, 2 SDB, cuisine, véranda',
    badgeColor: 'bg-[#8B1A1A]/10 text-[#8B1A1A]',
  },
  {
    value: 'F4_R1',
    label: 'Villa F4 R+1',
    category: 'Villa',
    surface: 130,
    rooms: '3 chambres',
    level: 'Duplex R+1',
    prixIndicatif: 48200000,
    description: 'Villa duplex 2 niveaux, suite parentale à l\'étage, grande terrasse',
    badgeColor: 'bg-purple-100 text-purple-800',
  },
  {
    value: 'PARCELLE_200',
    label: 'Parcelle 200 m²',
    category: 'Parcelle',
    surface: 200,
    rooms: null,
    level: 'Terrain nu',
    prixIndicatif: 8500000,
    description: 'Terrain viabilisé 200 m² (20×10), titre foncier, eau + électricité',
    badgeColor: 'bg-emerald-100 text-emerald-800',
  },
  {
    value: 'PARCELLE_225',
    label: 'Parcelle 225 m²',
    category: 'Parcelle',
    surface: 225,
    rooms: null,
    level: 'Terrain nu',
    prixIndicatif: 9500000,
    description: 'Terrain viabilisé 225 m² (15×15), titre foncier, eau + électricité',
    badgeColor: 'bg-teal-100 text-teal-800',
  },
];

const TYPO_MAP = Object.fromEntries(TYPOLOGIES.map(t => [t.value, t]));

/* Mapping typologie → page_name dans pages_content */
const TYPO_TO_PAGE = {
  F3: 'villa_F3', F4: 'villa_F4', F4_R1: 'villa_F4_R1',
  PARCELLE_200: 'parcelles', PARCELLE_225: 'parcelles',
};
const IS_VILLA = (typo) => ['F3','F4','F4_R1'].includes(typo);
const IS_PARCELLE = (typo) => ['PARCELLE_200','PARCELLE_225'].includes(typo);

const CONTENT_SECTIONS_ORDER = {
  hero: 10, description: 20, features: 30,
  gallery_1: 40, gallery_2: 50, gallery_3: 60,
  gallery_4: 70, gallery_5: 80, gallery_6: 90,
  video: 100, specs: 110, advantages: 115, faqs: 120, cta: 130,
};

/* ─── Static defaults to prefill the editor when no DB content exists yet ── */
const STATIC_DEFAULTS = {
  F3: {
    specs: [
      { label: 'Surface bâtie', value: '85 m²' },
      { label: 'Chambres',      value: '2' },
      { label: 'Salle de bain', value: '1' },
      { label: 'Niveau',        value: 'Rez-de-chaussée' },
      { label: 'Terrasse',      value: '12 m²' },
      { label: 'Clôture',       value: 'Oui, sécurisée' },
    ],
    advantages: [
      { title: "Idéale pour démarrer",  desc: "L'accès à la propriété le plus accessible du programme pour les jeunes enseignants." },
      { title: "Charges réduites",      desc: "Surface optimisée pour réduire les coûts d'entretien et de consommation énergétique." },
      { title: "Extension possible",    desc: "La structure prévoit la possibilité d'ajouter un étage ultérieurement selon les besoins." },
      { title: "Livraison rapide",      desc: "Construction plus rapide grâce à la surface réduite — délai estimé à 12–18 mois." },
    ],
    faqs: [
      { q: "La Villa F3 peut-elle être agrandie ?",     a: "Oui, la structure de la Villa F3 est conçue pour supporter un R+1. L'extension est possible après livraison, sous réserve d'autorisation." },
      { q: "Quelle est la surface de chaque chambre ?", a: "La première chambre fait environ 14 m² et la deuxième 12 m². Toutes deux disposent d'une fenêtre avec vue sur l'extérieur." },
      { q: "Le parking est-il inclus ?",                a: "Un espace de stationnement privatif est prévu dans l'emprise du terrain, accessible depuis le portail sécurisé." },
      { q: "Peut-on personnaliser les finitions ?",     a: "Des options de personnalisation (carrelage, peinture, menuiserie) sont disponibles en supplément avant le démarrage des travaux." },
    ],
  },
  F4: {
    specs: [
      { label: 'Surface bâtie',   value: '110 m²' },
      { label: 'Chambres',        value: '3' },
      { label: 'Salles de bain',  value: '2' },
      { label: 'Niveau',          value: 'Plain-pied' },
      { label: 'Jardin',          value: 'Privatif' },
      { label: 'Suite parentale', value: 'Oui + SDB' },
    ],
    advantages: [
      { title: "La plus populaire",      desc: "+ de 60% des inscriptions choisissent ce modèle pour l'équilibre idéal espace / prix." },
      { title: "Suite parentale indép.", desc: "La chambre des parents est isolée des chambres enfants pour plus d'intimité." },
      { title: "Vie de plain-pied",      desc: "Aucun escalier — parfaite accessibilité pour toute la famille, y compris seniors." },
      { title: "Grand jardin privatif",  desc: "Espace extérieur généreux pour les enfants et les moments en famille." },
    ],
    faqs: [
      { q: "La cuisine est-elle ouverte ou fermée ?", a: "La cuisine de la Villa F4 RDC est semi-ouverte sur le séjour, créant un espace de vie convivial. Une option cuisine fermée est disponible avant démarrage des travaux." },
      { q: "Le portail est-il automatique ?",          a: "Oui, un portail automatique coulissant est inclus dans la Villa F4 RDC, actionnable à distance." },
      { q: "L'ajout d'un étage est-il possible ?",    a: "Oui, la structure de la F4 RDC prévoit la possibilité d'une surélévation ultérieure sous réserve d'autorisation administrative." },
      { q: "Quelle est la taille du jardin ?",        a: "La surface du jardin dépend de l'emplacement dans la résidence. En moyenne, l'espace extérieur représente 30 à 50 m² en plus de la surface bâtie." },
    ],
  },
  F4_R1: {
    specs: [
      { label: 'Surface bâtie',  value: '130 m²' },
      { label: 'Chambres',       value: '3 + bureau' },
      { label: 'Salles de bain', value: '2 complètes' },
      { label: 'Niveaux',        value: 'RDC + Étage' },
      { label: 'Balcon',         value: '10 m²' },
      { label: 'Dressing',       value: 'Oui (suite parent.)' },
    ],
    advantages: [
      { title: "Standing premium",       desc: "Finitions haut de gamme, double vitrage, grès cérame — pour un confort supérieur." },
      { title: "Séparation jour / nuit", desc: "Le RDC accueille la vie sociale, l'étage est dédié au repos et à l'intimité." },
      { title: "Terrasse privative",     desc: "Un espace extérieur à l'étage, accessible uniquement depuis la suite parentale." },
      { title: "Valeur patrimoniale",    desc: "La F4 R+1 est le bien le plus valorisant du catalogue pour la revente future." },
    ],
    faqs: [
      { q: "Le dressing est-il inclus dans le prix ?",      a: "Oui, la suite parentale de la Villa F4 R+1 est livrée avec un dressing aménagé (penderie, tiroirs) inclus dans le prix." },
      { q: "Le double vitrage est-il standard ?",           a: "Oui, la menuiserie aluminium double vitrage est incluse dans la dotation standard de la F4 R+1, conformément aux spécifications premium du modèle." },
      { q: "Peut-on voir un appartement témoin ?",         a: "Une visite de site est organisable sur rendez-vous auprès de notre équipe. Contactez-nous pour planifier une visite à Ngolfagnick, Thiès." },
      { q: "Quel est le délai de livraison de la F4 R+1 ?", a: "Compte tenu de sa complexité, la Villa F4 R+1 requiert généralement 18 à 24 mois de construction après signature du contrat et déblocage des fonds CBAO." },
    ],
  },
  PARCELLE_200: {
    specs: [
      { label: 'Surface',      value: '200 m²' },
      { label: 'Dimensions',   value: '20 × 10 m' },
      { label: 'Statut',       value: 'Terrain nu viabilisé' },
      { label: 'Titre',        value: 'Titre foncier garanti' },
      { label: 'Réseau eau',   value: 'Raccordé' },
      { label: 'Électricité',  value: 'Raccordée' },
    ],
    advantages: [
      { title: "Titre foncier sécurisé",  desc: "Chaque parcelle est livrée avec un titre foncier individuel attestant votre propriété." },
      { title: "Financement 25 ans",      desc: "Remboursement sur 25 ans via CBAO à 6,8% — mensualités accessibles pour les enseignants." },
      { title: "Terrain viabilisé",       desc: "Eau, électricité et voirie déjà réalisés — prêt à construire dès réception." },
      { title: "Plans disponibles",       desc: "Des plans de construction adaptés à 200 m² sont fournis sur demande par CPI." },
    ],
    faqs: [
      { q: "Peut-on construire immédiatement après l'achat ?",     a: "Oui, le terrain est viabilisé et le titre foncier remis à la signature — vous pouvez démarrer votre chantier dès l'obtention du permis de construire." },
      { q: "Quelle villa peut-on construire sur 200 m² ?",         a: "Une parcelle de 200 m² peut accueillir confortablement une villa F3 ou F4 plain-pied, avec jardin et parking. CPI met à disposition des plans types." },
      { q: "Le financement s'applique-t-il aussi à la construction ?", a: "Le prêt CBAO finance l'achat du terrain uniquement. La construction peut faire l'objet d'un financement complémentaire, sous réserve d'étude de dossier." },
      { q: "Quel est le délai de livraison des titres fonciers ?", a: "Le titre foncier est remis au plus tard 30 jours après la signature du contrat de vente et le premier versement." },
    ],
  },
  PARCELLE_225: {
    specs: [
      { label: 'Surface',      value: '225 m²' },
      { label: 'Dimensions',   value: '15 × 15 m' },
      { label: 'Statut',       value: 'Terrain nu viabilisé' },
      { label: 'Titre',        value: 'Titre foncier garanti' },
      { label: 'Réseau eau',   value: 'Raccordé' },
      { label: 'Électricité',  value: 'Raccordée' },
    ],
    advantages: [
      { title: "Grande surface carrée",   desc: "Le format 15×15 m offre une emprise optimale pour une villa avec jardin sur les 4 côtés." },
      { title: "Titre foncier sécurisé",  desc: "Chaque parcelle est livrée avec un titre foncier individuel attestant votre propriété." },
      { title: "Financement 25 ans",      desc: "Remboursement sur 25 ans via CBAO à 6,8% — mensualités accessibles pour les enseignants." },
      { title: "Plus-value assurée",      desc: "La parcelle 225 m² est la plus prisée du programme pour son rapport surface/prix exceptionnel." },
    ],
    faqs: [
      { q: "Quelle est la différence entre 200 et 225 m² ?",       a: "La parcelle 225 m² a un format 15×15 m (carré), offrant plus de flexibilité architecturale, tandis que la 200 m² est en 20×10 m (rectangulaire)." },
      { q: "Peut-on construire une villa F4 R+1 sur 225 m² ?",     a: "Oui, une parcelle de 225 m² peut accueillir une villa F4 R+1 avec jardin tout autour. CPI fournit des plans types sur demande." },
      { q: "Le financement s'applique-t-il aussi à la construction ?", a: "Le prêt CBAO finance l'achat du terrain. La construction peut faire l'objet d'un financement complémentaire selon votre dossier." },
      { q: "Quel est le délai de livraison des titres fonciers ?", a: "Le titre foncier est remis au plus tard 30 jours après la signature du contrat de vente et le premier versement." },
    ],
  },
};

const formatCurrency = (n) =>
  new Intl.NumberFormat('fr-SN', { style: 'currency', currency: 'XOF', maximumFractionDigits: 0 }).format(n || 0);

const getStatusBadge = (status) => {
  switch (status) {
    case 'disponible': return <Badge className="bg-emerald-500 hover:bg-emerald-600 text-white">Disponible</Badge>;
    case 'reserve':    return <Badge className="bg-amber-500 hover:bg-amber-600 text-white">Réservé</Badge>;
    case 'vendu':      return <Badge className="bg-gray-500 hover:bg-gray-600 text-white">Vendu</Badge>;
    default:           return <Badge variant="outline">{status}</Badge>;
  }
};

/* ─── Preview card — montre comment le bien apparaîtra sur le site ────────── */
const BienPreview = ({ formData, programs }) => {
  const typo = TYPO_MAP[formData.typologie];
  if (!typo) return null;
  const prog = programs.find(p => p.id === formData.programId);
  const prix = Number(formData.prix) || typo.prixIndicatif;
  const surface = Number(formData.surface) || typo.surface;
  const r = (6.8 / 100) / 12; // taux CBAO préférentiel CPI
  const n = typo.category === 'Parcelle' ? 10 * 12 : 25 * 12;
  const monthly = Math.round(prix * r / (1 - Math.pow(1 + r, -n)));

  return (
    <div className="mt-2 rounded-xl border-2 border-dashed border-[#C8A96E]/40 bg-[#F7F3EC] p-4">
      <p className="text-xs font-semibold text-[#8B6020] uppercase tracking-wider mb-3 flex items-center gap-1.5">
        <Eye size={12} /> Aperçu sur le site public
      </p>
      <div className="bg-white rounded-lg border border-[#E8DDD0] p-4 shadow-sm">
        <div className="flex items-start justify-between mb-2">
          <div>
            <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${typo.badgeColor}`}>{typo.label}</span>
            {prog && <p className="text-xs text-gray-400 mt-1">{prog.titre || prog.title}</p>}
          </div>
          <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
            formData.statut === 'disponible' ? 'bg-green-100 text-green-700' :
            formData.statut === 'reserve' ? 'bg-amber-100 text-amber-700' :
            'bg-gray-100 text-gray-600'
          }`}>
            {formData.statut === 'disponible' ? 'Disponible' : formData.statut === 'reserve' ? 'Réservé' : 'Vendu'}
          </span>
        </div>
        <div className="flex items-center gap-3 text-xs text-gray-500 mb-2">
          <span className="flex items-center gap-1"><Maximize2 size={11} /> {surface} m²</span>
          {typo.rooms && <span className="flex items-center gap-1"><BedDouble size={11} /> {typo.rooms}</span>}
          <span className="text-gray-400">{typo.level}</span>
        </div>
        <p className="text-xs text-gray-500 mb-2">{typo.description}</p>
        <p className="text-lg font-bold text-[#8B1A1A]">{formatCurrency(prix)}</p>
        <p className="text-xs text-gray-400">≈ {formatCurrency(monthly)}/mois via CBAO sur {typo.category === 'Parcelle' ? '10' : '25'} ans</p>
        {formData.lot && <p className="text-xs text-gray-400 mt-1">Lot N° {formData.numero_lot}</p>}
      </div>
    </div>
  );
};

/* ─── Page principale ─────────────────────────────────────────────────────── */
// categoryFilter: 'villa' | 'parcelle' | null (null = tous les biens)
const AdminBiensPage = ({ readOnly = false, categoryFilter = null }) => {

  const ALLOWED_TYPOLOGIES = categoryFilter === 'villa'
    ? TYPOLOGIES.filter(t => t.category === 'Villa')
    : categoryFilter === 'parcelle'
    ? TYPOLOGIES.filter(t => t.category === 'Parcelle')
    : TYPOLOGIES;

  const DEFAULT_TYPO = ALLOWED_TYPOLOGIES[0]?.value || 'F3';
  const [biens, setBiens]       = useState([]);
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [fetchError, setFetchError] = useState(false);
  const [searchTerm, setSearchTerm]       = useState('');
  const [programFilter, setProgramFilter] = useState('__all__');
  const [statutFilter, setStatutFilter]   = useState('__all__');
  const [typologieFilter, setTypologieFilter] = useState('__all__');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentBien, setCurrentBien] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSeedingVillas, setIsSeedingVillas] = useState(false);
  const [contentTab, setContentTab] = useState('commercial');
  const [contentSections, setContentSections] = useState({});
  const [contentForm, setContentForm] = useState({});
  const [dynSpecs, setDynSpecs]           = useState([]);
  const [dynAdvantages, setDynAdvantages] = useState([]);
  const [dynFaqs, setDynFaqs]             = useState([]);

  const [viewMode, setViewMode] = useState('table'); // 'table' | 'ilots'
  const [selectedIlotAdmin, setSelectedIlotAdmin] = useState(null); // null = tous

  const [formData, setFormData] = useState({
    programId: '',
    numero_lot: '',
    typologie: DEFAULT_TYPO,
    surface: String(TYPO_MAP[DEFAULT_TYPO]?.surface || ''),
    prix: String(TYPO_MAP[DEFAULT_TYPO]?.prixIndicatif || ''),
    stock_disponible: '',
    statut: 'disponible',
    image_url: '',
    ilot: '',
    orientation: '',
    notes_internes: '',
    bouton_texte: '',
  });

  /* ─── Data fetch (fetch séparés pour isolation des erreurs) ─── */
  const loadBiens = useCallback(async () => {
    try {
      // Fetch biens SANS expand pour éviter les erreurs de relation invalide
      const biensRes = await pb.collection('biens').getFullList({
        sort: 'typologie,numero_lot',
        $autoCancel: false,
      });
      // Ajouter expand manuellement si disponible (silent fail)
      const programIds = [...new Set(biensRes.map(b => b.programId).filter(Boolean))];
      const progMap = {};
      if (programIds.length > 0) {
        await Promise.allSettled(
          programIds.map(id =>
            pb.collection('programs').getOne(id, { $autoCancel: false })
              .then(p => { progMap[id] = p; })
              .catch(() => {})
          )
        );
      }
      const enriched = biensRes.map(b => ({
        ...b,
        expand: b.expand || { programId: progMap[b.programId] || null },
      }));
      setBiens(enriched);
      setFetchError(false);
    } catch (error) {
      console.error('Error fetching biens:', error);
      setFetchError(true);
      toast.error('Impossible de charger les biens depuis PocketBase. Vérifiez la connexion.');
    }
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      // Fetch programmes (indépendant des biens)
      pb.collection('programs').getFullList({ sort: 'titre', $autoCancel: false })
        .then(r => setPrograms(r))
        .catch(() => {}); // silently ignore — les biens peuvent exister sans programmes
      await loadBiens();
      setLoading(false);
    };
    fetchData();

    // Realtime: mise à jour sans expand (on fait un re-fetch léger)
    pb.collection('biens').subscribe('*', (e) => {
      if (e.action === 'create' || e.action === 'update') {
        loadBiens();
      } else if (e.action === 'delete') {
        setBiens(prev => prev.filter(b => b.id !== e.record.id));
      }
    }).catch(() => {});
    return () => pb.collection('biens').unsubscribe('*').catch(() => {});
  }, [loadBiens]);

  /* ─── Créer les 3 modèles de villas par défaut ─── */
  const handleSeedVillas = useCallback(async () => {
    setIsSeedingVillas(true);

    // Priorité 1 : programmes déjà chargés en mémoire
    let pid = programs.length > 0 ? programs[0].id : '';

    // Priorité 2 : récupérer le programId d'une villa existante
    if (!pid) {
      const existingVilla = biens.find(b => IS_VILLA(b.typologie) && b.programId);
      pid = existingVilla?.programId || '';
    }

    // Priorité 3 : re-fetch les programmes directement depuis PocketBase
    if (!pid) {
      try {
        const progs = await pb.collection('programs').getFullList({ sort: 'titre', $autoCancel: false });
        if (progs.length > 0) {
          setPrograms(progs);
          pid = progs[0].id;
        }
      } catch (e) {
        console.warn('Impossible de charger les programmes', e);
      }
    }

    if (!pid) {
      toast.error('Aucun programme trouvé. Créez d\'abord un programme dans la section "Programmes".');
      setIsSeedingVillas(false);
      return;
    }

    const seeds = TYPOLOGIES.filter(t => t.category === 'Villa').map(t => ({
      programId:        pid,
      numero_lot:       '',
      typologie:        t.value,
      surface:          t.surface,
      prix:             t.prixIndicatif,
      stock_disponible: 1,
      statut:           'disponible',
      image_url:        '',
    }));
    let created = 0;
    for (const seed of seeds) {
      try {
        // N'ajouter que si ce modèle n'existe pas encore
        const exists = biens.some(b => b.typologie === seed.typologie);
        if (!exists) {
          await pb.collection('biens').create(seed, { $autoCancel: false });
          created++;
        }
      } catch (e) {
        console.warn('Seed error:', seed.typologie, e);
      }
    }
    await loadBiens();
    setIsSeedingVillas(false);
    if (created > 0) toast.success(`${created} modèle${created > 1 ? 's' : ''} de villa initialisé${created > 1 ? 's' : ''} avec succès.`);
    else toast.info('Les 3 modèles de villas existent déjà.');
  }, [programs, biens, loadBiens]);

  /* ─── Stats (filtrées par catégorie pour cohérence avec le tableau) ─── */
  const categoryBiens = useMemo(() => {
    if (categoryFilter === 'villa')    return biens.filter(b => IS_VILLA(b.typologie));
    if (categoryFilter === 'parcelle') return biens.filter(b => IS_PARCELLE(b.typologie));
    return biens;
  }, [biens, categoryFilter]);

  const stats = useMemo(() => ({
    total:      categoryBiens.length,
    disponible: categoryBiens.filter(b => b.statut === 'disponible').length,
    reserve:    categoryBiens.filter(b => b.statut === 'reserve').length,
    vendu:      categoryBiens.filter(b => b.statut === 'vendu').length,
  }), [categoryBiens]);

  /* ─── Vue Îlots : groupement des parcelles par îlot ─── */
  const ilotGroups = useMemo(() => {
    const parcelles = biens.filter(b => IS_PARCELLE(b.typologie));
    const map = {};
    parcelles.forEach(b => {
      const k = b.ilot || '?';
      if (!map[k]) map[k] = [];
      map[k].push(b);
    });
    const result = Object.entries(map)
      .map(([ilot, lots]) => ({
        ilot,
        lots: lots.sort((a, b) => Number(a.numero_lot) - Number(b.numero_lot)),
        total:      lots.length,
        disponible: lots.filter(l => l.statut === 'disponible').length,
        reserve:    lots.filter(l => l.statut === 'reserve').length,
        vendu:      lots.filter(l => l.statut === 'vendu').length,
      }))
      .sort((a, b) => {
        const na = parseInt(a.ilot), nb = parseInt(b.ilot);
        return (!isNaN(na) && !isNaN(nb)) ? na - nb : a.ilot.localeCompare(b.ilot);
      });
    return result;
  }, [biens]);

  /* ─── Typologies villa manquantes (pour le bouton seed partiel) ─── */
  const missingVillaTypes = useMemo(() => {
    if (categoryFilter !== 'villa') return [];
    const present = new Set(biens.filter(b => IS_VILLA(b.typologie)).map(b => b.typologie));
    return TYPOLOGIES.filter(t => t.category === 'Villa' && !present.has(t.value));
  }, [biens, categoryFilter]);

  /* ─── Filtered list ─── */
  const filteredBiens = useMemo(() => biens.filter(b => {
    // Filtre par catégorie (villa ou parcelle selon le contexte de la page)
    if (categoryFilter === 'villa'    && !IS_VILLA(b.typologie))    return false;
    if (categoryFilter === 'parcelle' && !IS_PARCELLE(b.typologie)) return false;

    const s = searchTerm.toLowerCase();
    const matchSearch = !s || (
      b.numero_lot?.toLowerCase().includes(s) ||
      b.typologie?.toLowerCase().includes(s) ||
      b.expand?.programId?.titre?.toLowerCase().includes(s) ||
      TYPO_MAP[b.typologie]?.label?.toLowerCase().includes(s)
    );
    const matchProg    = programFilter === '__all__' || b.programId === programFilter;
    const matchStatut  = statutFilter === '__all__' || b.statut === statutFilter;
    const matchTypo    = typologieFilter === '__all__' || b.typologie === typologieFilter;
    return matchSearch && matchProg && matchStatut && matchTypo;
  }), [biens, searchTerm, programFilter, statutFilter, typologieFilter, categoryFilter]);

  /* ─── When typologie changes, auto-fill surface + prix indicatif ─── */
  const handleTypologieChange = (value) => {
    const typo = TYPO_MAP[value];
    setFormData(prev => ({
      ...prev,
      typologie: value,
      surface: String(typo?.surface || prev.surface),
      prix: prev.prix === '' || TYPOLOGIES.some(t => String(t.prixIndicatif) === prev.prix)
        ? String(typo?.prixIndicatif || '')
        : prev.prix,
    }));
  };

  /* ─── Load pages_content sections for a given villa typology ─── */
  const loadContent = async (typologie) => {
    const pageName = TYPO_TO_PAGE[typologie];
    const defs = STATIC_DEFAULTS[typologie] || {};
    if (!pageName) {
      setContentSections({}); setContentForm({});
      setDynSpecs(defs.specs || []);
      setDynAdvantages(defs.advantages || []);
      setDynFaqs(defs.faqs || []);
      return;
    }
    try {
      const records = await pb.collection('pages_content').getFullList({
        filter: `page_name = "${pageName}"`, sort: 'order', $autoCancel: false
      });
      const bySection = {};
      const initial = {};
      let loadedSpecs = null, loadedAdvantages = null, loadedFaqs = null;
      records.forEach(r => {
        bySection[r.section_name] = r;
        initial[r.section_name] = { title: r.title || '', description: r.description || '', image_url: r.image_url || '' };
        if (r.section_name === 'specs' && r.description) {
          try { loadedSpecs = JSON.parse(r.description); } catch {}
        }
        if (r.section_name === 'advantages' && r.description) {
          try { loadedAdvantages = JSON.parse(r.description); } catch {}
        }
        if (r.section_name === 'faqs' && r.description) {
          try { loadedFaqs = JSON.parse(r.description); } catch {}
        }
      });
      setContentSections(bySection);
      setContentForm(initial);
      setDynSpecs(loadedSpecs ?? defs.specs ?? []);
      setDynAdvantages(loadedAdvantages ?? defs.advantages ?? []);
      setDynFaqs(loadedFaqs ?? defs.faqs ?? []);
    } catch (e) {
      console.error('Error loading content:', e);
    }
  };

  const updateContent = (section, field, value) => {
    setContentForm(prev => ({
      ...prev,
      [section]: { ...(prev[section] || {}), [field]: value }
    }));
  };

  /* ─── Modal open ─── */
  const handleOpenModal = (bien = null) => {
    if (readOnly) return;
    setContentTab('commercial');
    setDynSpecs([]); setDynAdvantages([]); setDynFaqs([]);
    if (bien) {
      setCurrentBien(bien);
      setFormData({
        programId:        bien.programId || '',
        numero_lot:       bien.numero_lot || '',
        typologie:        bien.typologie || DEFAULT_TYPO,
        surface:          String(bien.surface || ''),
        prix:             String(bien.prix || ''),
        stock_disponible: String(bien.stock_disponible ?? ''),
        statut:           bien.statut || 'disponible',
        image_url:        bien.image_url || '',
        ilot:             bien.ilot || '',
        orientation:      bien.orientation || '',
        notes_internes:   bien.notes_internes || '',
        bouton_texte:     bien.bouton_texte || '',
      });
      loadContent(bien.typologie);
    } else {
      setCurrentBien(null);
      const defaultTypoObj = TYPO_MAP[DEFAULT_TYPO];
      setFormData({
        programId:        programs.length > 0 ? programs[0].id : '',
        numero_lot:       '',
        typologie:        DEFAULT_TYPO,
        surface:          String(defaultTypoObj?.surface || ''),
        prix:             String(defaultTypoObj?.prixIndicatif || ''),
        stock_disponible: '',
        statut:           'disponible',
        image_url:        '',
        ilot:             '',
        orientation:      '',
        notes_internes:   '',
        bouton_texte:     '',
      });
      loadContent(DEFAULT_TYPO);
    }
    setIsModalOpen(true);
  };

  /* ─── Submit ─── */
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (readOnly) return;
    if (!formData.programId) { toast.error('Veuillez sélectionner un programme'); return; }
    setIsSubmitting(true);
    try {
      const dataToSave = {
        ...formData,
        surface:          Number(formData.surface),
        prix:             Number(formData.prix),
        stock_disponible: Number(formData.stock_disponible) || 0,
        image_url:        formData.image_url || '',
      };
      if (currentBien) {
        await pb.collection('biens').update(currentBien.id, dataToSave, { $autoCancel: false });
      } else {
        await pb.collection('biens').create(dataToSave, { $autoCancel: false });
      }

      /* ─── Save pages_content sections ─── */
      const pageName = TYPO_TO_PAGE[formData.typologie];
      if (pageName) {
        /* Merge dynamic JSON sections into contentForm before saving */
        const contentFormToSave = {
          ...contentForm,
          specs:      { title: 'Caractéristiques', description: JSON.stringify(dynSpecs),      image_url: '' },
          advantages: { title: 'Avantages',         description: JSON.stringify(dynAdvantages), image_url: '' },
          faqs:       { title: 'FAQ',               description: JSON.stringify(dynFaqs),       image_url: '' },
        };
        for (const [sectionName, data] of Object.entries(contentFormToSave)) {
          const existing = contentSections[sectionName];
          if (existing?.id) {
            await pb.collection('pages_content').update(existing.id, {
              title: data.title || '',
              description: data.description || '',
              image_url: data.image_url || '',
            }, { $autoCancel: false });
          } else {
            await pb.collection('pages_content').create({
              page_name: pageName,
              section_name: sectionName,
              title: data.title || '',
              description: data.description || '',
              image_url: data.image_url || '',
              order: CONTENT_SECTIONS_ORDER[sectionName] || 99,
              is_active: true,
            }, { $autoCancel: false });
          }
        }
      }

      const label = TYPO_MAP[formData.typologie]?.label || formData.typologie;
      toast.success(currentBien ? `${label} mis à jour avec succès` : `${label} créé avec succès`);
      setIsModalOpen(false);
    } catch (error) {
      console.error('Error saving bien:', error);
      toast.error("Erreur lors de l'enregistrement : " + (error?.message || ''));
    } finally {
      setIsSubmitting(false);
    }
  };

  /* ─── Delete ─── */
  const handleDelete = async (id) => {
    if (readOnly) return;
    if (!window.confirm('Supprimer ce bien ? Il disparaîtra immédiatement du site.')) return;
    try {
      await pb.collection('biens').delete(id, { $autoCancel: false });
      toast.success('Bien supprimé');
    } catch (error) {
      toast.error('Erreur lors de la suppression');
    }
  };

  /* ─── Render ─── */
  return (
    <div className="flex flex-col h-full">
      <Helmet>
        <title>
          {categoryFilter === 'villa' ? 'Catalogue Villas' : categoryFilter === 'parcelle' ? 'Catalogue Parcelles' : 'Catalogue des Biens'} | SuperAdmin CPI
        </title>
      </Helmet>

      {readOnly && (
        <div className="bg-yellow-50 border-b border-yellow-200 px-6 py-3 flex items-center gap-3 text-yellow-800">
          <AlertCircle size={20} className="text-yellow-600" />
          <p className="text-sm font-medium">Mode lecture seule — Contactez un Super Administrateur pour modifier les biens.</p>
        </div>
      )}

      {/* Header */}
      <div className="bg-white border-b border-border px-8 py-6 flex items-center justify-between sticky top-0 z-10">
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            {categoryFilter === 'villa'
              ? 'Catalogue Villas'
              : categoryFilter === 'parcelle'
              ? 'Catalogue Parcelles'
              : 'Catalogue des Biens'}
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            {categoryFilter === 'villa'
              ? 'Villas F3 · F4 RDC · F4 R+1 — photos et données affichées sur /villas et la page d\'accueil'
              : categoryFilter === 'parcelle'
              ? 'Parcelles 200 m² · 225 m² — photos et données affichées sur /parcelles'
              : 'Villas (F3 / F4 / F4 R+1) et Parcelles (200 m² / 225 m²) — données affichées sur le site public'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 text-gray-500"
            onClick={() => { setLoading(true); loadBiens().then(() => setLoading(false)); }}
            title="Rafraîchir la liste"
          >
            <RefreshCw size={14} /> Rafraîchir
          </Button>
          {!readOnly && (
            <Button onClick={() => handleOpenModal()} className="gap-2 bg-[#8B1A1A] hover:bg-[#7A1515]">
              <Plus size={16} /> Ajouter un bien
            </Button>
          )}
        </div>
      </div>

      <div className="p-8 space-y-6">

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total biens', value: stats.total,      icon: Home,         color: 'bg-[#8B1A1A]/10 text-[#8B1A1A]' },
            { label: 'Disponibles', value: stats.disponible, icon: CheckCircle2, color: 'bg-emerald-100 text-emerald-600' },
            { label: 'Réservés',    value: stats.reserve,    icon: Clock,        color: 'bg-amber-100 text-amber-600' },
            { label: 'Vendus',      value: stats.vendu,      icon: XCircle,      color: 'bg-gray-100 text-gray-500' },
          ].map(({ label, value, icon: Icon, color }) => (
            <Card key={label} className="border-border shadow-sm">
              <CardContent className="p-4 flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${color}`}>
                  <Icon size={18} />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{label}</p>
                  <p className="text-2xl font-bold">{value}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Bannière erreur PocketBase */}
        {!loading && fetchError && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-5 flex items-start gap-4">
            <WifiOff size={22} className="text-red-500 mt-0.5 shrink-0" />
            <div className="flex-1">
              <p className="font-semibold text-red-700">Connexion à la base de données impossible</p>
              <p className="text-sm text-red-600 mt-1">
                PocketBase est inaccessible. Les biens ne peuvent pas être chargés. Vérifiez que le service PocketBase est démarré sur le VPS.
              </p>
              <Button
                size="sm"
                variant="outline"
                className="mt-3 gap-2 border-red-300 text-red-600 hover:bg-red-50"
                onClick={() => { setLoading(true); loadBiens().then(() => setLoading(false)); }}
              >
                <RefreshCw size={14} /> Réessayer
              </Button>
            </div>
          </div>
        )}

        {/* Bannière modèles villa manquants (visible même quand 1 ou 2 villas existent) */}
        {!loading && !fetchError && categoryFilter === 'villa' && missingVillaTypes.length > 0 && !readOnly && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 flex items-start gap-4">
            <AlertCircle size={20} className="text-amber-600 mt-0.5 shrink-0" />
            <div className="flex-1">
              <p className="font-semibold text-amber-800">
                {missingVillaTypes.length === 3
                  ? 'Aucune villa créée — catalogue public vide'
                  : `${missingVillaTypes.length} modèle${missingVillaTypes.length > 1 ? 's' : ''} de villa manquant${missingVillaTypes.length > 1 ? 's' : ''}`}
              </p>
              <p className="text-sm text-amber-700 mt-1">
                Les modèles suivants n'existent pas encore dans la base :{' '}
                <strong>{missingVillaTypes.map(t => t.label).join(', ')}</strong>.
                Ils n'apparaîtront pas sur la page <code className="bg-amber-100 px-1 rounded">/villas</code>.
              </p>
              <Button
                size="sm"
                className="mt-3 gap-2 text-white"
                style={{ background: '#8B1A1A' }}
                disabled={isSeedingVillas}
                onClick={handleSeedVillas}
              >
                {isSeedingVillas
                  ? <><Loader2 size={14} className="animate-spin" /> Création en cours…</>
                  : <><Zap size={14} /> Créer les modèles manquants ({missingVillaTypes.map(t => t.value).join(', ')})</>
                }
              </Button>
            </div>
          </div>
        )}

        {/* Note si DB vraiment vide (aucun bien dans la catégorie) */}
        {!loading && !fetchError && filteredBiens.length === 0 && (
          <div className="bg-[#F7F3EC] border border-[#C8A96E]/30 rounded-xl p-6 flex items-start gap-4">
            <AlertCircle size={20} className="text-[#8B6020] mt-0.5 shrink-0" />
            <div className="flex-1">
              <p className="font-semibold text-[#8B1A1A]">
                {categoryFilter === 'villa' ? 'Aucune villa dans le catalogue' : categoryFilter === 'parcelle' ? 'Aucune parcelle dans le catalogue' : 'Aucun bien dans le catalogue'}
              </p>
              <p className="text-sm text-gray-600 mt-1">
                {categoryFilter === 'villa'
                  ? 'La page /villas affiche les prix à partir des données enregistrées ici. Créez au moins une fiche par modèle (F3, F4, F4 R+1).'
                  : categoryFilter === 'parcelle'
                  ? 'La page /parcelles affiche les lots depuis ces données. Créez vos premières parcelles pour qu\'elles apparaissent sur le site.'
                  : 'Aucun bien disponible. Créez des villas ou parcelles ci-dessous.'}
              </p>
            </div>
          </div>
        )}

        {/* Filters + Table / Vue Îlots */}
        <Card>
          <CardHeader className="pb-4">
            {/* Toggle vue table ↔ îlots (visible seulement pour les parcelles) */}
            {categoryFilter === 'parcelle' && (
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-1 p-1 bg-gray-100 rounded-xl">
                  <button
                    onClick={() => setViewMode('table')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${viewMode === 'table' ? 'bg-white shadow-sm text-gray-800' : 'text-gray-500 hover:text-gray-700'}`}
                  >
                    <List size={13} /> Liste lots
                  </button>
                  <button
                    onClick={() => { setViewMode('ilots'); setSelectedIlotAdmin(null); }}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${viewMode === 'ilots' ? 'bg-white shadow-sm text-gray-800' : 'text-gray-500 hover:text-gray-700'}`}
                  >
                    <Grid3x3 size={13} /> Vue îlots
                  </button>
                </div>
                {viewMode === 'ilots' && (
                  <span className="text-xs text-gray-400">
                    {ilotGroups.length} îlot{ilotGroups.length > 1 ? 's' : ''} · {ilotGroups.reduce((s, g) => s + g.total, 0)} lots
                  </span>
                )}
              </div>
            )}
            <div className="flex flex-col sm:flex-row gap-3 flex-wrap">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                <Input
                  placeholder="Rechercher par lot, type ou programme…"
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={programFilter} onValueChange={setProgramFilter}>
                <SelectTrigger className="w-full sm:w-[200px]">
                  <SelectValue placeholder="Tous les programmes" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">Tous les programmes</SelectItem>
                  {programs.map(p => (
                    <SelectItem key={p.id} value={p.id}>{p.titre || p.title || p.id}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={typologieFilter} onValueChange={setTypologieFilter}>
                <SelectTrigger className="w-full sm:w-[200px]">
                  <SelectValue placeholder="Toutes typologies" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">
                    {categoryFilter === 'villa' ? 'Toutes les villas' : categoryFilter === 'parcelle' ? 'Toutes les parcelles' : 'Tous les biens'}
                  </SelectItem>
                  {(categoryFilter === null || categoryFilter === 'villa') && (
                    <SelectGroup>
                      <SelectLabel>🏠 Villas</SelectLabel>
                      <SelectItem value="F3">Villa F3 — 85 m²</SelectItem>
                      <SelectItem value="F4">Villa F4 RDC — 110 m²</SelectItem>
                      <SelectItem value="F4_R1">Villa F4 R+1 — 130 m²</SelectItem>
                    </SelectGroup>
                  )}
                  {(categoryFilter === null || categoryFilter === 'parcelle') && (
                    <SelectGroup>
                      <SelectLabel>📐 Parcelles</SelectLabel>
                      <SelectItem value="PARCELLE_200">Parcelle 200 m²</SelectItem>
                      <SelectItem value="PARCELLE_225">Parcelle 225 m²</SelectItem>
                    </SelectGroup>
                  )}
                </SelectContent>
              </Select>
              <Select value={statutFilter} onValueChange={setStatutFilter}>
                <SelectTrigger className="w-full sm:w-[150px]">
                  <SelectValue placeholder="Tous statuts" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">Tous statuts</SelectItem>
                  <SelectItem value="disponible">Disponible</SelectItem>
                  <SelectItem value="reserve">Réservé</SelectItem>
                  <SelectItem value="vendu">Vendu</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            {/* ─── VUE ÎLOTS ─── */}
            {viewMode === 'ilots' && categoryFilter === 'parcelle' && (
              <div>
                {loading ? (
                  <div className="flex items-center justify-center py-16">
                    <Loader2 className="animate-spin text-[#8B1A1A]/40" size={28} />
                  </div>
                ) : selectedIlotAdmin ? (
                  /* Détail d'un îlot */
                  <div>
                    <button
                      onClick={() => setSelectedIlotAdmin(null)}
                      className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 mb-4 font-medium"
                    >
                      ← Retour aux îlots
                    </button>
                    <div className="rounded-md border overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Lot N°</TableHead>
                            <TableHead>Surface</TableHead>
                            <TableHead>Prix</TableHead>
                            <TableHead>Orientation</TableHead>
                            <TableHead>Notes</TableHead>
                            <TableHead>Statut</TableHead>
                            {!readOnly && <TableHead className="text-right">Actions</TableHead>}
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {(ilotGroups.find(g => g.ilot === selectedIlotAdmin)?.lots || []).map(bien => (
                            <TableRow key={bien.id}>
                              <TableCell className="font-mono font-bold">{bien.numero_lot || '—'}</TableCell>
                              <TableCell>{bien.surface ? `${bien.surface} m²` : '—'}</TableCell>
                              <TableCell className="font-medium">{formatCurrency(bien.prix)}</TableCell>
                              <TableCell className="text-sm">{bien.orientation || '—'}</TableCell>
                              <TableCell className="text-sm text-gray-500 max-w-[160px] truncate">{bien.notes_internes || '—'}</TableCell>
                              <TableCell>{getStatusBadge(bien.statut)}</TableCell>
                              {!readOnly && (
                                <TableCell className="text-right">
                                  <div className="flex justify-end gap-1">
                                    <Button variant="ghost" size="icon" onClick={() => handleOpenModal(bien)} title="Modifier">
                                      <Edit size={15} />
                                    </Button>
                                    <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" onClick={() => handleDelete(bien.id)} title="Supprimer">
                                      <Trash2 size={15} />
                                    </Button>
                                  </div>
                                </TableCell>
                              )}
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </div>
                ) : (
                  /* Grille des îlots */
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
                    {ilotGroups.map(({ ilot, total, disponible, reserve, vendu }) => {
                      const dispoPct = total > 0 ? Math.round(disponible / total * 100) : 0;
                      const allDispo = disponible === total;
                      const allVendu = vendu === total;
                      return (
                        <button
                          key={ilot}
                          onClick={() => setSelectedIlotAdmin(ilot)}
                          className="flex flex-col rounded-xl border p-3 text-left hover:border-[#8B1A1A]/40 hover:shadow-md transition-all group"
                          style={{
                            borderColor: disponible > 0 ? '#bbf7d0' : reserve > 0 ? '#fde68a' : '#e5e7eb',
                            background: disponible > 0 ? '#f0fdf4' : reserve > 0 ? '#fefce8' : '#f9fafb',
                          }}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">Î.{ilot}</span>
                            <ChevronRight size={12} className="text-gray-300 group-hover:text-[#8B1A1A] transition-colors" />
                          </div>
                          <p className="text-xl font-black text-gray-800 leading-none mb-2">{total}</p>
                          <div className="w-full h-1.5 bg-gray-200 rounded-full overflow-hidden mb-2">
                            <div className="h-full rounded-full transition-all" style={{
                              width: `${dispoPct}%`,
                              background: dispoPct > 50 ? '#22c55e' : dispoPct > 0 ? '#f59e0b' : '#94a3b8',
                            }} />
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {disponible > 0 && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-green-100 text-green-700">{disponible}✓</span>
                            )}
                            {reserve > 0 && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-700">{reserve}⏳</span>
                            )}
                            {vendu > 0 && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-gray-100 text-gray-500">{vendu}✗</span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ─── VUE TABLEAU (défaut) ─── */}
            {(viewMode === 'table' || categoryFilter !== 'parcelle') && (<>
            <div className="rounded-md border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Lot</TableHead>
                    <TableHead>Programme</TableHead>
                    <TableHead>Typologie</TableHead>
                    <TableHead>Surface</TableHead>
                    <TableHead>Prix</TableHead>
                    <TableHead>Stock</TableHead>
                    <TableHead>Statut</TableHead>
                    {!readOnly && <TableHead className="text-right">Actions</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={readOnly ? 7 : 8} className="h-24 text-center">
                        <Loader2 className="animate-spin mx-auto text-[#8B1A1A]/40" size={24} />
                      </TableCell>
                    </TableRow>
                  ) : filteredBiens.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={readOnly ? 7 : 8} className="h-24 text-center text-muted-foreground">
                        Aucun bien trouvé.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredBiens.map(bien => {
                      const typo = TYPO_MAP[bien.typologie];
                      return (
                        <TableRow key={bien.id}>
                          <TableCell className="font-mono text-sm">{bien.numero_lot || '—'}</TableCell>
                          <TableCell className="text-sm">{bien.expand?.programId?.titre || <span className="text-amber-600 text-xs">Non assigné</span>}</TableCell>
                          <TableCell>
                            {typo ? (
                              <span className={`text-xs font-semibold px-2 py-1 rounded-full ${typo.badgeColor}`}>
                                {typo.label}
                              </span>
                            ) : (
                              <span className="text-xs text-gray-400">{bien.typologie}</span>
                            )}
                          </TableCell>
                          <TableCell>{bien.surface ? `${bien.surface} m²` : '—'}</TableCell>
                          <TableCell className="font-medium">{formatCurrency(bien.prix)}</TableCell>
                          <TableCell>
                            <span className={`font-semibold ${bien.stock_disponible === 0 ? 'text-red-500' : bien.stock_disponible <= 5 ? 'text-amber-500' : 'text-gray-700'}`}>
                              {bien.stock_disponible ?? '—'}
                            </span>
                          </TableCell>
                          <TableCell>{getStatusBadge(bien.statut)}</TableCell>
                          {!readOnly && (
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-1">
                                <Button variant="ghost" size="icon" onClick={() => handleOpenModal(bien)} title="Modifier">
                                  <Edit size={15} />
                                </Button>
                                <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" onClick={() => handleDelete(bien.id)} title="Supprimer">
                                  <Trash2 size={15} />
                                </Button>
                              </div>
                            </TableCell>
                          )}
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
            {filteredBiens.length > 0 && (
              <p className="text-xs text-muted-foreground mt-3 text-right">
                {filteredBiens.length} bien{filteredBiens.length > 1 ? 's' : ''} affiché{filteredBiens.length > 1 ? 's' : ''}
              </p>
            )}
            </>)} {/* fin VUE TABLEAU */}
          </CardContent>
        </Card>
      </div>

      {/* ─── Modal Ajouter / Modifier ─── */}
      {!readOnly && (
        <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
          <DialogContent className="sm:max-w-[700px] max-h-[92vh] overflow-y-auto p-0">
            <DialogHeader className="px-6 pt-6 pb-0">
              <DialogTitle className="text-[#8B1A1A] text-lg">
                {currentBien ? `Modifier — ${TYPO_MAP[formData.typologie]?.label || formData.typologie}` : 'Ajouter un bien au catalogue'}
              </DialogTitle>
              {currentBien && IS_VILLA(formData.typologie) && (
                <a href={`/villas/${formData.typologie === 'F4_R1' ? 'f4-r1' : formData.typologie.toLowerCase()}`}
                   target="_blank" rel="noopener noreferrer"
                   className="inline-flex items-center gap-1 text-xs text-[#8B1A1A] hover:underline mt-1">
                  <ExternalLink size={11} /> Voir la page villa publique
                </a>
              )}
              {currentBien && IS_PARCELLE(formData.typologie) && (
                <a href="/parcelles" target="_blank" rel="noopener noreferrer"
                   className="inline-flex items-center gap-1 text-xs text-emerald-700 hover:underline mt-1">
                  <ExternalLink size={11} /> Voir la page parcelles publique
                </a>
              )}
            </DialogHeader>

            {/* Tabs — onglets contenu/médias pour villas ET parcelles */}
            <div className="flex border-b border-border px-6 mt-4 gap-1">
              {[
                { id: 'commercial', icon: Home, label: 'Commercial' },
                ...(IS_VILLA(formData.typologie) || IS_PARCELLE(formData.typologie) ? [
                  { id: 'contenu', icon: FileText, label: 'Contenu & Textes' },
                  { id: 'medias', icon: ImageIcon, label: 'Photos & Vidéo' },
                ] : []),
              ].map(tab => (
                <button key={tab.id} type="button"
                  onClick={() => setContentTab(tab.id)}
                  className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px ${
                    contentTab === tab.id
                      ? 'border-[#8B1A1A] text-[#8B1A1A]'
                      : 'border-transparent text-gray-500 hover:text-gray-700'
                  }`}>
                  <tab.icon size={14} /> {tab.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="px-6 pb-6 pt-5 space-y-5">

              {/* ─── TAB : COMMERCIAL ─── */}
              {contentTab === 'commercial' && (<>

                {/* Programme */}
                <div className="space-y-2">
                  <Label className="font-semibold">Programme <span className="text-red-500">*</span></Label>
                  <Select value={formData.programId} onValueChange={v => setFormData(prev => ({ ...prev, programId: v }))} required>
                    <SelectTrigger><SelectValue placeholder="Sélectionner un programme" /></SelectTrigger>
                    <SelectContent>
                      {programs.length === 0
                        ? <SelectItem value="" disabled>Aucun programme disponible</SelectItem>
                        : programs.map(p => <SelectItem key={p.id} value={p.id}>{p.titre || p.title || p.id}</SelectItem>)
                      }
                    </SelectContent>
                  </Select>
                </div>

                {/* Numéro de lot + Typologie */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="font-semibold">Numéro de lot <span className="text-red-500">*</span></Label>
                    <Input placeholder="Ex : F3-VILLA" value={formData.numero_lot}
                      onChange={e => setFormData(prev => ({ ...prev, numero_lot: e.target.value }))} required />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-semibold">Typologie <span className="text-red-500">*</span></Label>
                    <Select value={formData.typologie} onValueChange={handleTypologieChange} required>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {(categoryFilter === null || categoryFilter === 'villa') && (
                          <SelectGroup>
                            <SelectLabel className="text-[#8B1A1A] font-bold">🏠 Villas</SelectLabel>
                            <SelectItem value="F3">Villa F3 — 85 m²</SelectItem>
                            <SelectItem value="F4">Villa F4 RDC — 110 m²</SelectItem>
                            <SelectItem value="F4_R1">Villa F4 R+1 — 130 m²</SelectItem>
                          </SelectGroup>
                        )}
                        {(categoryFilter === null || categoryFilter === 'parcelle') && (
                          <SelectGroup>
                            <SelectLabel className="text-emerald-700 font-bold">📐 Parcelles</SelectLabel>
                            <SelectItem value="PARCELLE_200">Parcelle 200 m²</SelectItem>
                            <SelectItem value="PARCELLE_225">Parcelle 225 m²</SelectItem>
                          </SelectGroup>
                        )}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Surface + Prix */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="font-semibold">Surface (m²) <span className="text-red-500">*</span></Label>
                    <Input type="number" min="1" value={formData.surface}
                      onChange={e => setFormData(prev => ({ ...prev, surface: e.target.value }))} required />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-semibold">Prix (XOF) <span className="text-red-500">*</span></Label>
                    <Input type="number" min="1" value={formData.prix}
                      onChange={e => setFormData(prev => ({ ...prev, prix: e.target.value }))} required />
                  </div>
                </div>

                {/* Stock + Statut */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="font-semibold">Stock disponible</Label>
                    <Input type="number" min="0" placeholder="Ex : 30" value={formData.stock_disponible}
                      onChange={e => setFormData(prev => ({ ...prev, stock_disponible: e.target.value }))} />
                    <p className="text-xs text-muted-foreground">Alerte rouge si ≤ 5</p>
                  </div>
                  <div className="space-y-2">
                    <Label className="font-semibold">Statut <span className="text-red-500">*</span></Label>
                    <Select value={formData.statut} onValueChange={v => setFormData(prev => ({ ...prev, statut: v }))} required>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="disponible">✅ Disponible</SelectItem>
                        <SelectItem value="reserve">🟡 Réservé</SelectItem>
                        <SelectItem value="vendu">⚫ Vendu</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Photo principale du lot */}
                <div className="space-y-2">
                  <Label className="font-semibold flex items-center gap-1.5">
                    <ImageIcon size={14} /> Photo principale (affichée sur le site)
                  </Label>
                  <Input
                    placeholder="https://... (URL directe de l'image)"
                    value={formData.image_url || ''}
                    onChange={e => setFormData(prev => ({ ...prev, image_url: e.target.value }))}
                  />
                  {formData.image_url && (
                    <img src={formData.image_url} alt="aperçu"
                      className="w-full h-32 object-cover rounded-lg border mt-1"
                      onError={ev => ev.target.style.display='none'} />
                  )}
                  <p className="text-xs text-muted-foreground">
                    URL HTTPS directe (Cloudinary, Unsplash, votre hébergeur…). Cette photo apparaît sur la fiche de ce lot.
                  </p>
                </div>

                {/* Champs spécifiques parcelles */}
                {IS_PARCELLE(formData.typologie) && (
                  <div className="space-y-4 p-4 bg-emerald-50 border border-emerald-100 rounded-xl">
                    <p className="text-xs font-bold text-emerald-700 uppercase tracking-wider">📐 Informations lot (parcelle)</p>

                    {/* Îlot + Orientation */}
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label className="font-semibold">Îlot</Label>
                        <Input
                          placeholder="Ex : A, B, C…"
                          value={formData.ilot || ''}
                          onChange={e => setFormData(prev => ({ ...prev, ilot: e.target.value }))}
                        />
                        <p className="text-xs text-muted-foreground">Groupe / îlot auquel appartient ce lot</p>
                      </div>
                      <div className="space-y-2">
                        <Label className="font-semibold">Orientation / Caractéristique</Label>
                        <Input
                          placeholder="Ex : Bord route 10m, Angle, Sud"
                          value={formData.orientation || ''}
                          onChange={e => setFormData(prev => ({ ...prev, orientation: e.target.value }))}
                        />
                        <p className="text-xs text-muted-foreground">Affiché comme pill sur la carte du lot</p>
                      </div>
                    </div>

                    {/* Texte du bouton */}
                    <div className="space-y-2">
                      <Label className="font-semibold">Texte du bouton d'action</Label>
                      <Input
                        placeholder="Ex : Réserver ce lot, Voir le plan, Contacter"
                        value={formData.bouton_texte || ''}
                        onChange={e => setFormData(prev => ({ ...prev, bouton_texte: e.target.value }))}
                      />
                      <p className="text-xs text-muted-foreground">Texte affiché sur le bouton principal de la carte. Par défaut : «&nbsp;Réserver ce lot&nbsp;»</p>
                    </div>

                    {/* Notes internes */}
                    <div className="space-y-2">
                      <Label className="font-semibold">Notes internes</Label>
                      <Input
                        placeholder="Ex : Proche de l'entrée, vue dégagée (non visible sur le site)"
                        value={formData.notes_internes || ''}
                        onChange={e => setFormData(prev => ({ ...prev, notes_internes: e.target.value }))}
                      />
                      <p className="text-xs text-muted-foreground">Usage interne uniquement — non affiché sur le site public</p>
                    </div>
                  </div>
                )}

                {/* Preview */}
                <BienPreview formData={formData} programs={programs} />
              </>)}

              {/* ─── TAB : CONTENU & TEXTES ─── */}
              {contentTab === 'contenu' && (<>
                <p className="text-xs text-muted-foreground bg-blue-50 border border-blue-100 rounded-lg px-3 py-2">
                  Ces textes s'affichent sur la page publique{' '}
                  <strong>
                    {IS_PARCELLE(formData.typologie)
                      ? '/parcelles'
                      : `/villas/${formData.typologie === 'F4_R1' ? 'f4-r1' : formData.typologie?.toLowerCase()}`}
                  </strong>
                </p>

                {/* Hero — titre et sous-titre */}
                <div className="space-y-3 p-4 bg-gray-50 rounded-xl border">
                  <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">Section Hero (en-tête de page)</p>
                  <div className="space-y-2">
                    <Label className="text-sm">Titre principal</Label>
                    <Input placeholder="Ex : Villa F3 — 85 m²"
                      value={contentForm['hero']?.title || ''}
                      onChange={e => updateContent('hero', 'title', e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm">Sous-titre / accroche</Label>
                    <Textarea rows={2} placeholder="Ex : Villa plain-pied idéale pour couple ou petite famille..."
                      value={contentForm['hero']?.description || ''}
                      onChange={e => updateContent('hero', 'description', e.target.value)} />
                  </div>
                </div>

                {/* Description principale */}
                <div className="space-y-3 p-4 bg-gray-50 rounded-xl border">
                  <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">Description détaillée</p>
                  <div className="space-y-2">
                    <Label className="text-sm">Titre de section</Label>
                    <Input placeholder="Ex : Une villa pensée pour vous"
                      value={contentForm['description']?.title || ''}
                      onChange={e => updateContent('description', 'title', e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm">Texte de description</Label>
                    <Textarea rows={4} placeholder="Description complète de la villa..."
                      value={contentForm['description']?.description || ''}
                      onChange={e => updateContent('description', 'description', e.target.value)} />
                  </div>
                </div>

                {/* Équipements */}
                <div className="space-y-3 p-4 bg-gray-50 rounded-xl border">
                  <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">Équipements & Prestations</p>
                  <div className="space-y-2">
                    <Label className="text-sm">Liste des équipements</Label>
                    <Textarea rows={3} placeholder="Carrelage grès cérame · Menuiseries aluminium · Plomberie complète · ..."
                      value={contentForm['features']?.description || ''}
                      onChange={e => updateContent('features', 'description', e.target.value)} />
                    <p className="text-xs text-muted-foreground">Séparez chaque équipement par <strong>·</strong> (point médian)</p>
                  </div>
                </div>

                {/* Caractéristiques techniques — specs dynamiques */}
                <div className="space-y-3 p-4 bg-gray-50 rounded-xl border">
                  <p className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center gap-2">
                    <MapPin size={12} /> Caractéristiques techniques (bandeaux icônes)
                  </p>
                  <p className="text-xs text-muted-foreground">Ces valeurs s'affichent dans la bande technique sous le hero de la page villa.</p>
                  <div className="space-y-2">
                    {dynSpecs.map((spec, i) => (
                      <div key={i} className="flex gap-2 items-center">
                        <Input placeholder="Label (ex: Surface bâtie)" value={spec.label}
                          onChange={e => { const s=[...dynSpecs]; s[i]={...s[i],label:e.target.value}; setDynSpecs(s); }}
                          className="flex-1 text-sm" />
                        <Input placeholder="Valeur (ex: 85 m²)" value={spec.value}
                          onChange={e => { const s=[...dynSpecs]; s[i]={...s[i],value:e.target.value}; setDynSpecs(s); }}
                          className="flex-1 text-sm" />
                        <Button type="button" variant="ghost" size="icon" className="shrink-0 text-gray-400 hover:text-red-500"
                          onClick={() => setDynSpecs(dynSpecs.filter((_,j)=>j!==i))}>
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    ))}
                    <Button type="button" variant="outline" size="sm" className="w-full text-xs"
                      onClick={() => setDynSpecs([...dynSpecs, { label: '', value: '' }])}>
                      <Plus size={13} className="mr-1" /> Ajouter une caractéristique
                    </Button>
                  </div>
                </div>

                {/* Avantages dynamiques */}
                <div className="space-y-3 p-4 bg-gray-50 rounded-xl border">
                  <p className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center gap-2">
                    <CheckCircle2 size={12} /> Avantages clés (section "Pourquoi choisir…")
                  </p>
                  <p className="text-xs text-muted-foreground">Chaque avantage s'affiche avec une icône sur fond clair dans la page villa.</p>
                  <div className="space-y-3">
                    {dynAdvantages.map((adv, i) => (
                      <div key={i} className="space-y-1.5 p-3 bg-white rounded-lg border">
                        <div className="flex gap-2 items-center">
                          <Input placeholder="Titre (ex: Idéale pour démarrer)" value={adv.title}
                            onChange={e => { const a=[...dynAdvantages]; a[i]={...a[i],title:e.target.value}; setDynAdvantages(a); }}
                            className="flex-1 text-sm font-medium" />
                          <Button type="button" variant="ghost" size="icon" className="shrink-0 text-gray-400 hover:text-red-500"
                            onClick={() => setDynAdvantages(dynAdvantages.filter((_,j)=>j!==i))}>
                            <Trash2 size={14} />
                          </Button>
                        </div>
                        <Textarea rows={2} placeholder="Description de l'avantage..."
                          value={adv.desc}
                          onChange={e => { const a=[...dynAdvantages]; a[i]={...a[i],desc:e.target.value}; setDynAdvantages(a); }}
                          className="text-sm" />
                      </div>
                    ))}
                    <Button type="button" variant="outline" size="sm" className="w-full text-xs"
                      onClick={() => setDynAdvantages([...dynAdvantages, { title: '', desc: '' }])}>
                      <Plus size={13} className="mr-1" /> Ajouter un avantage
                    </Button>
                  </div>
                </div>

                {/* FAQ dynamique */}
                <div className="space-y-3 p-4 bg-gray-50 rounded-xl border">
                  <p className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center gap-2">
                    <FileText size={12} /> Questions fréquentes (FAQ accordion)
                  </p>
                  <p className="text-xs text-muted-foreground">Ces questions / réponses s'affichent dans l'accordéon FAQ en bas de la page villa.</p>
                  <div className="space-y-3">
                    {dynFaqs.map((faq, i) => (
                      <div key={i} className="space-y-1.5 p-3 bg-white rounded-lg border">
                        <div className="flex gap-2 items-center">
                          <Input placeholder="Question (ex: Le parking est-il inclus ?)" value={faq.q}
                            onChange={e => { const f=[...dynFaqs]; f[i]={...f[i],q:e.target.value}; setDynFaqs(f); }}
                            className="flex-1 text-sm font-medium" />
                          <Button type="button" variant="ghost" size="icon" className="shrink-0 text-gray-400 hover:text-red-500"
                            onClick={() => setDynFaqs(dynFaqs.filter((_,j)=>j!==i))}>
                            <Trash2 size={14} />
                          </Button>
                        </div>
                        <Textarea rows={2} placeholder="Réponse complète..."
                          value={faq.a}
                          onChange={e => { const f=[...dynFaqs]; f[i]={...f[i],a:e.target.value}; setDynFaqs(f); }}
                          className="text-sm" />
                      </div>
                    ))}
                    <Button type="button" variant="outline" size="sm" className="w-full text-xs"
                      onClick={() => setDynFaqs([...dynFaqs, { q: '', a: '' }])}>
                      <Plus size={13} className="mr-1" /> Ajouter une question FAQ
                    </Button>
                  </div>
                </div>

                {/* CTA */}
                <div className="space-y-3 p-4 bg-gray-50 rounded-xl border">
                  <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">Bouton d'appel à l'action</p>
                  <div className="space-y-2">
                    <Label className="text-sm">Titre du CTA</Label>
                    <Input placeholder="Ex : Réservez votre Villa F3"
                      value={contentForm['cta']?.title || ''}
                      onChange={e => updateContent('cta', 'title', e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm">Texte d'accompagnement</Label>
                    <Input placeholder="Ex : Places limitées. Constituez votre dossier aujourd'hui."
                      value={contentForm['cta']?.description || ''}
                      onChange={e => updateContent('cta', 'description', e.target.value)} />
                  </div>
                </div>
              </>)}

              {/* ─── TAB : PHOTOS & VIDÉO ─── */}
              {contentTab === 'medias' && (<>
                <p className="text-xs text-muted-foreground bg-blue-50 border border-blue-100 rounded-lg px-3 py-2">
                  Utilisez des URLs d'images directes (HTTPS). Exemple : Unsplash, Cloudinary, ou votre hébergeur.
                </p>

                {/* Photo hero */}
                <div className="space-y-3 p-4 bg-gray-50 rounded-xl border">
                  <p className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center gap-2">
                    <Star size={12} /> Photo principale (Hero)
                  </p>
                  <div className="space-y-2">
                    <Label className="text-sm">URL de la photo principale</Label>
                    <Input placeholder="https://..." value={contentForm['hero']?.image_url || ''}
                      onChange={e => updateContent('hero', 'image_url', e.target.value)} />
                    {contentForm['hero']?.image_url && (
                      <img src={contentForm['hero'].image_url} alt="preview hero"
                        className="mt-2 w-full h-32 object-cover rounded-lg border" onError={ev => ev.target.style.display='none'} />
                    )}
                  </div>
                </div>

                {/* Galerie 6 photos */}
                <div className="space-y-3 p-4 bg-gray-50 rounded-xl border">
                  <p className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center gap-2">
                    <ImageIcon size={12} /> Galerie (6 photos max)
                  </p>
                  <div className="grid grid-cols-1 gap-4">
                    {[1,2,3,4,5,6].map(n => {
                      const key = `gallery_${n}`;
                      return (
                        <div key={key} className="space-y-1.5">
                          <div className="flex items-center gap-2">
                            <Label className="text-sm w-16 shrink-0">Photo {n}</Label>
                            <Input placeholder="https://... (URL image)" value={contentForm[key]?.image_url || ''}
                              onChange={e => updateContent(key, 'image_url', e.target.value)} />
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="w-16 shrink-0"></span>
                            <Input placeholder="Légende (ex: Séjour)" value={contentForm[key]?.title || ''}
                              onChange={e => updateContent(key, 'title', e.target.value)} />
                          </div>
                          {contentForm[key]?.image_url && (
                            <div className="flex items-center gap-2">
                              <span className="w-16 shrink-0"></span>
                              <img src={contentForm[key].image_url} alt={`gallery ${n}`}
                                className="w-24 h-16 object-cover rounded border" onError={ev => ev.target.style.display='none'} />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Vidéo */}
                <div className="space-y-3 p-4 bg-gray-50 rounded-xl border">
                  <p className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center gap-2">
                    <Video size={12} /> Vidéo (YouTube ou Vimeo)
                  </p>
                  <div className="space-y-2">
                    <Label className="text-sm">URL de la vidéo</Label>
                    <Input placeholder="https://www.youtube.com/watch?v=..."
                      value={contentForm['video']?.image_url || ''}
                      onChange={e => updateContent('video', 'image_url', e.target.value)} />
                    <p className="text-xs text-muted-foreground">YouTube, Vimeo ou MP4 direct — la vidéo s'affiche dans la section dédiée</p>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm">Titre de la vidéo</Label>
                    <Input placeholder="Ex : Visite virtuelle Villa F3"
                      value={contentForm['video']?.title || ''}
                      onChange={e => updateContent('video', 'title', e.target.value)} />
                  </div>
                </div>
              </>)}

              <DialogFooter className="pt-2 border-t">
                <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
                  Annuler
                </Button>
                <Button type="submit" disabled={isSubmitting} className="bg-[#8B1A1A] hover:bg-[#7A1515]">
                  {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {currentBien ? 'Enregistrer tout' : 'Publier sur le site'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};

export default AdminBiensPage;
