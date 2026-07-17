
import React, { useState, useEffect, useMemo } from 'react';
import { Helmet } from 'react-helmet';
import {
  FileEdit, Plus, Pencil, Trash2, Save, Loader2, LayoutTemplate, Image as ImageIcon, Sparkles,
  RefreshCw, Search, X, CheckCircle2, AlertTriangle, Globe, Copy, Upload
} from 'lucide-react';
import { toast } from 'sonner';
import pb from '@/lib/pocketbaseClient.js';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const PAGES = [
  { id: 'accueil', label: 'Accueil' },
  { id: 'apropos', label: 'À propos' },
  { id: 'contact', label: 'Contact' },
  { id: 'faq', label: 'FAQ' },
  { id: 'financement', label: 'Financement' },
  { id: 'comment-ca-marche', label: 'Comment ça marche' },
  { id: 'programmes', label: 'Programmes' },
  { id: 'villas', label: 'Villas (catalogue)' },
  { id: 'villa_F3', label: 'Villa F3 — 85 m²' },
  { id: 'villa_F4', label: 'Villa F4 RDC — 110 m²' },
  { id: 'villa_F4_R1', label: 'Villa F4 R+1 — 130 m²' },
  { id: 'parcelles', label: 'Parcelles' },
  { id: 'financement_cbao',   label: 'Financement CBAO — Décaissements villas' },
  { id: 'acquisition_cbao',  label: 'Financement CBAO — Processus acquisition parcelles' },
  { id: 'programme_f0gkswy8jll1ptn', label: 'Programme — Noolfagnick & Sipani' },
  { id: 'header',              label: 'Header — Navigation' },
  { id: 'footer',              label: 'Footer — Liens & Légal' },
  { id: 'inscription',         label: 'Page Inscription' },
  { id: 'connexion',           label: 'Page Connexion' },
  { id: 'programmes_catalog',  label: 'Catalogue Programmes' },
  { id: 'parcelles_construction', label: 'Parcelles + Construction' },
  { id: 'simulateur',          label: 'Simulateur de financement' },
  { id: 'actualites',          label: 'Actualités — Blog' },
];

/**
 * Returns a short contextual hint for the edit form based on the section_name.
 * Helps editors understand the purpose of each field.
 */
const getFieldHint = (sectionName) => {
  if (!sectionName) return null;
  const name = sectionName.toLowerCase();

  if (name === 'hero_sous_titre') {
    return 'Sous-titre hero : le champ Titre contient le texte affiché sous le titre principal (sous-titre visible sur le site). Le champ Description peut rester vide.';
  }
  if (name === 'hero_titre') {
    return 'Titre principal : entrez les mots du titre séparés par des espaces. Les mots terminant par "." s\'affichent en doré automatiquement.';
  }
  if (name === 'hero' || name.startsWith('hero_')) {
    return 'Section hero : le titre est le grand texte affiché en haut de page. La description sert de sous-titre ou accroche.';
  }
  if (name.startsWith('prog_vedette_')) {
    const sub = name.replace('prog_vedette_', '');
    if (sub === 'badge') return 'Bloc Résidence vedette (Accueil) — Libellé du badge (ex: "Résidence vedette" ou "Programme phare").';
    if (sub === 'cta')   return 'Bloc Résidence vedette — Texte du bouton principal (ex: "Découvrir ce programme").';
    return 'Bloc Résidence vedette — contrôle l\'affichage du programme mis en avant sous les cartes.';
  }
  if (name === 'bien_f3' || name === 'bien_f4' || name === 'bien_f4_r1' || name === 'bien_parcelle') {
    const labels = { bien_f3: 'Villa F3', bien_f4: 'Villa F4 RDC', bien_f4_r1: 'Villa F4 R+1', bien_parcelle: 'Parcelles' };
    return `Photo de la carte "${labels[name]}" sur la page d'accueil — collez l'URL de l'image dans le champ "Image URL" (Cloudinary, HTTPS…). Le champ Titre et Description ne sont pas utilisés ici.`;
  }
  if (name === 'section_programmes_titre') {
    return 'Section Programmes (Accueil) — Titre = titre affiché en grand. Description = sous-titre de la section.';
  }
  if (name.startsWith('engagement_')) {
    const sub = name.replace('engagement_', '');
    if (sub === 'titre') return 'Section Engagement (Accueil) — Titre principal : ex "Bâtir pour ceux qui bâtissent la nation".';
    if (sub === 'texte') return 'Section Engagement — Corps du texte : paragraphe affiché à côté de l\'image.';
    if (sub === 'citation') return 'Section Engagement — Citation mise en avant (bloc avec ligne colorée à gauche).';
    if (sub === 'image') return '📸 Image de la section Engagement — Utilisez le bouton "Uploader une image" pour charger une photo (JPEG/WebP, format paysage, min 900×600). Sinon, collez une URL dans le champ Image URL. Format 4:3 à 16:9 recommandé.';
    if (sub === 'badge') return 'Section Engagement — Petite pastille dorée au-dessus du titre (ex: "Notre engagement").';
    if (sub === 'badge_titre') return 'Section Engagement — Ligne 1 du badge affiché sur la photo en bas (ex: "22 ans d\'expérience").';
    if (sub === 'badge_sous_titre') return 'Section Engagement — Ligne 2 du badge sur la photo (ex: "Promoteur de confiance depuis 2003").';
    if (sub === 'stat_valeur') return 'Section Engagement — Valeur dans la pastille flottante bordeaux (ex: "+10k", "22+"). Texte court, max 6 caractères.';
    if (sub === 'stat_label') return 'Section Engagement — Légende sous la valeur dans la pastille flottante (ex: "clients accompagnés"). Max 2 mots.';
    if (sub === 'pilier_1') return 'Section Engagement — Libellé du 1er pilier (icône bouclier bordeaux). Ex: "Transparence totale".';
    if (sub === 'pilier_2') return 'Section Engagement — Libellé du 2e pilier (icône équipe teal). Ex: "+10 000 familles".';
    if (sub === 'pilier_3') return 'Section Engagement — Libellé du 3e pilier (icône trophée doré). Ex: "Qualité certifiée".';
    if (sub === 'cta') return 'Section Engagement — Texte du bouton CTA (Titre). Description = URL de destination (ex: /apropos).';
    return 'Section Engagement (page Accueil) — contenu de la section storytelling.';
  }
  if (name === 'hero') {
    return '📸 Section Hero — Titre = grand texte affiché. Description = sous-titre. Image URL = photo de fond (uploadez via le bouton ou collez une URL, format 16:9, min 1200px de large).';
  }
  if (name === 'histoire') {
    return '📸 Section Histoire (page À propos) — Description = texte du paragraphe (double saut de ligne pour les paragraphes). Image URL = photo illustrant l\'histoire (uploadez via le bouton ou collez une URL, format portrait/carré recommandé).';
  }
  if (name === 'histoire_caption') {
    return 'Section Histoire — légende de la photo : Titre = texte principal affiché sur l\'image. Description = sous-texte (ex: "Des fondations solides pour l\'avenir").';
  }
  if (name === 'equipe_banner') {
    return '📸 Bannière équipe (page À propos) — Image URL = photo de fond de la bannière (uploadez via le bouton). Titre = chiffre clé animé (ex: "10000+"). Description = légende sous le chiffre.';
  }
  if (name.startsWith('gallery_')) {
    return 'Galerie : le titre est le légende de la photo. Collez l\'URL de l\'image dans le champ Image URL.';
  }
  if (name.startsWith('temoignage_') || name.startsWith('testimonial_')) {
    return 'Témoignage : titre = "Nom — Rôle, Ville". Description = texte du témoignage, suivi de lignes "Note: 5", "Type: Villa F4", "Date: ...", "Ville: ...". Image URL = photo de la personne.';
  }
  if (name.startsWith('stat_')) {
    return 'Statistique : titre = la valeur chiffrée (ex: "1 500+"). Description = libellé sous le chiffre (ex: "Unités planifiées").';
  }
  if (name === 'cta' || name.startsWith('cta_')) {
    return 'Call-to-Action : titre = texte du bouton ou accroche. Description = URL de destination ou texte secondaire.';
  }
  if (name.startsWith('nav_')) {
    return 'Lien de navigation : titre = libellé affiché dans le menu. Description = chemin URL (ex: /villas).';
  }
  if (name.startsWith('lien_')) {
    return 'Lien footer : titre = texte du lien. Description = chemin URL (ex: /cgu).';
  }
  if (name.startsWith('partner_')) {
    return "Partenaire : titre = nom du partenaire. Description = présentation courte. Image URL = URL du logo (ex: /logos/cbao.png). Le logo est affiché sur la page d'accueil — assurez-vous qu'une image est renseignée.";
  }
  if (name === 'logo_image') {
    return "Logo principal du site (header) : renseignez l'URL de l'image du logo dans le champ Image URL (ex: /logos/cpi.png). Cette image remplace le texte 'CPI' dans le header et le menu mobile.";
  }
  if (name.startsWith('faq_')) {
    return 'FAQ : titre = la question. Description = la réponse complète.';
  }
  if (name.startsWith('etape_') && name.endsWith('_titre')) {
    return 'Étape — titre : le nom de l\'étape. Description = durée ou timing (ex: "2 à 4 semaines").';
  }
  if (name.startsWith('etape_') && name.endsWith('_details')) {
    return 'Étape — détails : liste des actions. Séparez chaque élément par un saut de ligne.';
  }
  if (name.startsWith('video_')) {
    return 'Vidéo : collez l\'URL YouTube (ex: https://www.youtube.com/watch?v=ABC123) dans le champ Image URL. Le titre sert de légende. Laissez Image URL vide pour masquer la section vidéo.';
  }
  if (name.startsWith('document_')) {
    return 'Document : titre = nom affiché. Description = présentation courte. Image URL = lien de téléchargement (PDF ou fichier).';
  }
  if (name === 'localisation') {
    return 'Localisation : titre = nom du lieu. Description = texte introductif puis distances (format "Label | Valeur" par ligne). Image URL = photo ou carte.';
  }
  if (name === 'chantier' || name === 'avancement') {
    return 'Avancement chantier : titre = "XX% — Étape en cours". Description = texte + "Livraison : date". Image URL = photo du chantier.';
  }
  if (name === 'fiche_technique') {
    return 'Fiche technique : description = une ligne par caractéristique au format "Label | Valeur".';
  }
  if (name === 'inclus_prix') {
    return 'Inclus dans le prix : description = liste des prestations incluses, une par ligne.';
  }
  if (name === 'non_inclus') {
    return 'Non inclus / options : description = liste des éléments en option, une par ligne.';
  }
  if (name === 'features' || name === 'equipements') {
    return 'Équipements / avantages : description = liste séparée par "·" ou sauts de ligne.';
  }
  if (name.startsWith('badge_')) {
    return 'Badge de réassurance : titre = texte court affiché sur le badge. Description = texte secondaire ou sous-titre.';
  }
  if (name.startsWith('newsletter_')) {
    return 'Newsletter : titre = texte affiché (titre ou bouton). Description = sous-titre ou accroche.';
  }
  if (name.startsWith('trust_')) {
    return 'Badge de confiance : titre = texte court affiché. Description = précision optionnelle.';
  }
  if (name.startsWith('financement_')) {
    return 'Financement : titre = libellé principal (ex: "Taux préférentiel", "25 ans"). Description = précision ou légende.';
  }
  if (name === 'hero_image') {
    return '📸 Image hero de la page — Utilisez le bouton "Uploader une image" ci-dessous pour remplacer l\'image à droite du hero. L\'image sera stockée sur le serveur et accessible immédiatement. Format recommandé : JPEG ou WebP, ratio 4:3, max 5 Mo. Après upload, le champ Image URL sera rempli automatiquement.';
  }
  if (name === 'hero_background') {
    return '📸 Image de fond du hero (desktop) — Uploadez une photo ou collez une URL dans Image URL. Format recommandé : 16:9, min 1600px de large, JPEG/WebP. Laissez Image URL vide pour garder le fond bordeaux uni sans photo.';
  }
  if (name === 'hero_background_mobile') {
    return '📱 Image de fond du hero sur MOBILE — Optionnel. Si renseigné, cette image est utilisée uniquement sur les petits écrans (< 640px). Si laissé vide, l\'image desktop est utilisée avec un cadrage optimisé (38% center). Format recommandé : portrait ou 9:16, min 800px de large, JPEG/WebP.';
  }
  if (name === 'hero_video') {
    return '🎬 Vidéo de fond du hero (desktop) — Collez l\'URL directe d\'un fichier MP4 dans le champ "Titre". Ex : https://monsite.com/videos/hero.mp4. La vidéo est lue en boucle, muette et automatiquement. Si renseignée, elle remplace la photo desktop. Format recommandé : MP4 H.264, 16:9, max 10 Mo pour un chargement rapide.';
  }
  if (name === 'hero_video_mobile') {
    return '📱🎬 Vidéo de fond du hero sur MOBILE — Optionnel. URL MP4 dans le champ "Titre". Si vide, la vidéo desktop est utilisée sur mobile également. Pour une meilleure expérience, préférez une version portrait (9:16) ou recadrée sur le sujet principal. Max 5 Mo recommandé sur mobile.';
  }
  if (name === 'tagline' || name === 'supervision' || name === 'copyright') {
    return 'Texte footer : titre = contenu principal à afficher. Description = complément ou vide.';
  }
  if (name === 'logo_texte' || name === 'logo_sous_texte') {
    return 'Logo : titre = texte principal du logo. Description = sous-titre ou slogan. Image URL = URL du fichier logo.';
  }
  if (name === 'annonce_bandeau') {
    return 'Bandeau d\'annonce en haut du header : titre = texte affiché. Désactivez si aucune annonce en cours.';
  }
  if (name === 'plan_masse' || name === 'plan_rdc' || name === 'plan_etage') {
    return 'Plan : titre = libellé du plan. Image URL = URL de l\'image ou du PDF. Description = URL de téléchargement (optionnel).';
  }
  if (name === 'visite_virtuelle') {
    return 'Visite virtuelle : description = URL d\'intégration (YouTube ou lien 360°). Image URL = miniature de prévisualisation.';
  }
  if (name === 'pourquoi_villa') {
    return 'Pourquoi choisir : description = liste d\'arguments au format "Titre|Texte" (un par ligne).';
  }
  if (name.startsWith('ilot_')) {
    return 'Îlot : titre = nom et type de parcelles. Description = nombre disponible et prix (une info par ligne).';
  }
  return null;
};

const SuperAdminContentEditorPage = () => {
  const [selectedPage, setSelectedPage] = useState('accueil');
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isInitializing, setIsInitializing] = useState(false);

  // Modal states
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [editingSection, setEditingSection] = useState(null);
  const [sectionToDelete, setSectionToDelete] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSyncingAll, setIsSyncingAll] = useState(false);
  const [syncProgress, setSyncProgress] = useState({ done: 0, total: 0, current: '' });
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [quickUploadId,    setQuickUploadId]    = useState(null); // which card is uploading

  // Form state
  const [formData, setFormData] = useState({
    section_name: '',
    title: '',
    description: '',
    image_url: '',
    order: 0,
    is_active: true
  });

  const fetchSections = async (pageName, autoInit = true) => {
    setLoading(true);
    setSearchQuery('');
    try {
      const records = await pb.collection('pages_content').getFullList({
        filter: `page_name = "${pageName}"`,
        sort: 'order',
        $autoCancel: false,
      });

      if (records.length === 0 && autoInit) {
        // ── Auto-initialize: create default sections immediately ──────────────
        const defaults = getDefaultSectionsForPage(pageName);
        if (defaults.length > 0) {
          const created = [];
          for (const section of defaults) {
            try {
              const rec = await pb.collection('pages_content').create(
                { ...section, page_name: pageName },
                { $autoCancel: false }
              );
              created.push(rec);
            } catch (e) { /* skip duplicate */ }
          }
          setSections(created);
          toast.success(`${created.length} sections chargées automatiquement pour cette page.`);
          return;
        }
      }
      setSections(records);
    } catch (error) {
      console.error("Erreur lors du chargement du contenu:", error);
      toast.error("Impossible de charger le contenu de la page.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSections(selectedPage);
  }, [selectedPage]);

  // ── Synchroniser toutes les pages du site ─────────────────────────────────
  const handleSyncAllPages = async () => {
    setIsSyncingAll(true);
    let totalCreated = 0;
    const allPageIds = PAGES.map(p => p.id);
    setSyncProgress({ done: 0, total: allPageIds.length, current: '' });
    try {
      for (let i = 0; i < allPageIds.length; i++) {
        const pageId = allPageIds[i];
        const pageLabel = PAGES.find(p => p.id === pageId)?.label || pageId;
        setSyncProgress({ done: i, total: allPageIds.length, current: pageLabel });

        const defaults = getDefaultSectionsForPage(pageId);
        if (defaults.length === 0) continue;

        // Check how many already exist
        const existing = await pb.collection('pages_content').getFullList({
          filter: `page_name = "${pageId}"`,
          $autoCancel: false
        }).catch(() => []);

        const existingNames = new Set(existing.map(r => r.section_name));
        const missing = defaults.filter(d => !existingNames.has(d.section_name));

        for (const section of missing) {
          try {
            await pb.collection('pages_content').create(
              { ...section, page_name: pageId },
              { $autoCancel: false }
            );
            totalCreated++;
          } catch (e) { /* skip */ }
        }
      }
      setSyncProgress({ done: allPageIds.length, total: allPageIds.length, current: 'Terminé' });
      toast.success(`Synchronisation terminée — ${totalCreated} nouvelle(s) section(s) créée(s).`);
      await fetchSections(selectedPage, false);
    } catch (err) {
      toast.error('Erreur lors de la synchronisation : ' + err.message);
    } finally {
      setIsSyncingAll(false);
      setSyncProgress({ done: 0, total: 0, current: '' });
    }
  };

  const getDefaultSectionsForPage = (pageId) => {
    const defaults = {
      'accueil': [
        { section_name: 'hero',     title: 'Devenez propriétaire dès aujourd\'hui',  description: 'Programme dédié aux enseignants et professionnels du Sénégal. Villas et parcelles viabilisées à Thiès, financement CBAO jusqu\'à 25 ans.', order: 10, is_active: true },
        { section_name: 'features', title: 'Nos Avantages',                           description: 'Titre foncier garanti · Financement CBAO jusqu\'à 25 ans · Accompagnement CHUES · Livraison clés en main', order: 20, is_active: true },
        /* ── Partenaires (format : title = nom, description = rôle/présentation, image_url = URL du logo) */
        { section_name: 'partner_1', title: 'CHUES', description: "Coopérative d'Habitat de l'Union des Enseignants du Sénégal — organe de tutelle du programme. Accompagne les adhérents tout au long du processus d'acquisition.", image_url: '/logos/chues.png', order: 50, is_active: true },
        { section_name: 'partner_2', title: 'CPI Immobilier', description: 'Compagnie Prestige Immobilier — promoteur immobilier en charge de la construction, de la commercialisation et du suivi des programmes villas et parcelles.', image_url: '/logos/cpi.png', order: 51, is_active: true },
        { section_name: 'partner_3', title: 'UES', description: 'Union des Enseignants du Sénégal — partenaire syndical qui facilite l\'accès au programme et défend les droits des enseignants acquéreurs.', image_url: '/logos/ues.png', order: 52, is_active: true },
        { section_name: 'partner_4', title: 'CBAO', description: 'Groupe Attijariwafa Bank — partenaire bancaire exclusif. Offre des crédits immobiliers jusqu\'à 25 ans avec des conditions préférentielles pour les enseignants inscrits au programme.', image_url: '/logos/cbao.png', order: 53, is_active: true },
        /* ── Témoignages accueil (format : title = "Nom — Rôle", description = "texte\nNote: 5\nType: Villa F4\nDate: ...\nVille: ...", image_url = photo) */
        { section_name: 'testimonial_1', title: 'Moussa Diallo — Enseignant, Lycée de Thiès', description: "Grâce au programme CPI et à la CBAO, j'ai pu devenir propriétaire d'une Villa F4 sans apport énorme. Le processus est clair et bien encadré.\nNote: 5\nType: Villa F4\nDate: Janvier 2025\nVille: Thiès", image_url: '', order: 60, is_active: true },
        { section_name: 'testimonial_2', title: 'Aminata Sow — Professeure, École primaire de Thiès', description: "La CBAO a traité mon dossier en moins de 72 heures. Le CHUES m'a accompagnée à chaque étape. Ma villa correspond exactement à ce qui était présenté.\nNote: 5\nType: Villa F3\nDate: Mars 2025\nVille: Thiès", image_url: '', order: 61, is_active: true },
        { section_name: 'testimonial_3', title: 'Ibrahima Ndiaye — Instituteur, Dakar', description: "J'avais des doutes au départ, mais l'équipe CPI a été très professionnelle. J'ai opté pour une parcelle 225 m² et les démarches ont été rapides.\nNote: 4\nType: Parcelle 225 m²\nDate: Novembre 2024\nVille: Dakar", image_url: '', order: 62, is_active: true },
        { section_name: 'testimonial_4', title: 'Fatou Mbaye — Enseignante, Collège de Mbour', description: "Le programme CPI m'a permis de réaliser un rêve que je pensais inaccessible. Villa F4 R+1 livrée en 2026 — je suis déjà impatiente.\nNote: 5\nType: Villa F4 R+1\nDate: Février 2025\nVille: Mbour", image_url: '', order: 63, is_active: true },
        /* ── CTA final */
        { section_name: 'cta', title: 'Rejoignez le programme CPI', description: 'Des milliers d\'enseignants nous font déjà confiance. Déposez votre dossier aujourd\'hui et sécurisez votre bien.', order: 90, is_active: true },
        // Hero section
        { section_name: 'hero_titre',      title: 'Enseignants du Sénégal. Votre maison. Votre avenir.', description: '',                                                              order: 1,  is_active: true },
        { section_name: 'hero_sous_titre', title: 'Accédez facilement à des villas et parcelles sécurisées, financées avec la CBAO et accompagnées par CPI Immobilier, la CHUES et leurs partenaires.', description: '', order: 2, is_active: true },
        { section_name: 'hero_badge',      title: 'CHUES × CPI × CBAO — Partenariat officiel', description: 'Badge bannière en haut du hero',                                       order: 3,  is_active: true },
        { section_name: 'hero_cta_1',      title: 'Déposer ma candidature',      description: '/inscription',                                                                        order: 4,  is_active: true },
        { section_name: 'hero_cta_2',      title: 'Voir les biens',              description: '/villas',                                                                             order: 5,  is_active: true },
        // Trust badges (line under hero)
        { section_name: 'trust_1',         title: 'Titre foncier garanti',       description: '',                                                                                    order: 6,  is_active: true },
        { section_name: 'trust_2',         title: 'Financement CBAO officiel',   description: '',                                                                                    order: 7,  is_active: true },
        { section_name: 'trust_3',         title: 'Supervision CRSE',            description: '',                                                                                    order: 8,  is_active: true },
        { section_name: 'trust_4',         title: 'Sans apport possible',        description: '',                                                                                    order: 9,  is_active: true },
        // Stats
        { section_name: 'stat_1',          title: "10+",                         description: "Années d'expérience",                                                                 order: 11, is_active: true },
        { section_name: 'stat_2',          title: "1 500+",                      description: "Unités planifiées",                                                                   order: 12, is_active: true },
        { section_name: 'stat_3',          title: "60+",                         description: "Hectares aménagés",                                                                   order: 13, is_active: true },
        { section_name: 'stat_4',          title: "50 000+",                     description: "Enseignants ciblés",                                                                  order: 14, is_active: true },
        // Financement strip
        { section_name: 'financement_taux',    title: 'Taux préférentiel', description: 'Financement négocié CPI × CBAO',                                                           order: 15, is_active: true },
        { section_name: 'financement_duree',   title: '25 ans',            description: 'Villas et parcelles',                                                                      order: 16, is_active: true },
        { section_name: 'financement_montant', title: "Jusqu'à 100%",      description: 'Sans apport obligatoire',                                                                  order: 17, is_active: true },
        // Intermediate CTAs
        { section_name: 'cta_intermediaire_titre', title: 'Combien puis-je emprunter ?', description: 'Renseignez-vous sur les conditions CBAO en quelques secondes.',              order: 18, is_active: true },
        { section_name: 'cta_intermediaire_btn1',  title: 'Simuler mon financement',     description: '/financement',                                                               order: 19, is_active: true },
        { section_name: 'cta_intermediaire_btn2',  title: 'Parler à un conseiller',      description: '/contact',                                                                   order: 19, is_active: true },
        // Section titles
        // ── Photos des cartes biens (section accueil) ──────────────────────
        // Pour changer la photo d'une carte bien sur la page d'accueil :
        // mettez l'URL de l'image dans le champ "Image URL" de la section correspondante.
        { section_name: 'bien_f3',       title: 'Photo carte — Villa F3',       description: "Photo affichée sur la carte Villa F3 de la page d'accueil. Format paysage recommandé (ex: 800×500 px).", image_url: '', order: 22, is_active: true },
        { section_name: 'bien_f4',       title: 'Photo carte — Villa F4 RDC',   description: "Photo affichée sur la carte Villa F4 RDC de la page d'accueil.", image_url: '', order: 23, is_active: true },
        { section_name: 'bien_f4_r1',    title: 'Photo carte — Villa F4 R+1',   description: "Photo affichée sur la carte Villa F4 R+1 de la page d'accueil.", image_url: '', order: 24, is_active: true },
        { section_name: 'bien_parcelle', title: 'Photo carte — Parcelles',       description: "Photo affichée sur la carte Parcelles de la page d'accueil.", image_url: '', order: 25, is_active: true },
        { section_name: 'section_offres_titre',  title: 'Choisissez votre bien idéal',   description: 'Villas clés en main ou parcelles à bâtir — un financement adapté à chaque profil.',      order: 26, is_active: true },
        { section_name: 'section_process_titre', title: "De l'inscription à la remise des clés", description: 'Un processus transparent en 7 étapes.',                             order: 25, is_active: true },
        { section_name: 'section_programmes_titre', title: 'Programmes en cours',        description: 'Découvrez nos projets immobiliers actifs dans tout le Sénégal.',            order: 30, is_active: true },
        // ── Résidence vedette (bloc complémentaire sous les cartes programmes) ──
        { section_name: 'prog_vedette_badge', title: 'Résidence vedette',          description: 'Libellé du badge sur le bloc résidence en vedette (ex: Résidence vedette)',  order: 31, is_active: true },
        { section_name: 'prog_vedette_cta',   title: 'Découvrir ce programme',     description: 'Texte du bouton CTA sur le bloc résidence vedette',                           order: 32, is_active: true },
        // ── Section Engagement ──────────────────────────────────────────────────
        { section_name: 'engagement_badge',           title: 'Notre engagement',                       description: 'Libellé du badge (petite pastille au-dessus du titre)',                            order: 70, is_active: true },
        { section_name: 'engagement_titre',           title: "Bâtir pour ceux qui bâtissent la nation", description: '',                                                                               order: 71, is_active: true },
        { section_name: 'engagement_texte',           title: "Depuis 2003, CPI Immobilier s'est donné pour mission d'accompagner les enseignants du Sénégal vers la propriété immobilière. Parce qu'ils méritent stabilité, confort et reconnaissance, chaque programme que nous concevons est pensé pour eux — des prix accessibles, des démarches simplifiées et un accompagnement humain de A à Z.", description: '', order: 72, is_active: true },
        { section_name: 'engagement_citation',        title: "« Chaque enseignant mérite un toit digne de sa mission. Depuis 22 ans, c'est notre promesse. »", description: 'Citation mise en avant (bloc avec ligne colorée à gauche)', order: 73, is_active: true },
        { section_name: 'engagement_image',           title: '',                                       description: 'Image illustrant la section — uploadez une photo via le bouton "Uploader une image" ou collez une URL dans Image URL. Format paysage recommandé, min 900×600 px.', image_url: '', order: 74, is_active: true },
        // Badge overlay sur l'image
        { section_name: 'engagement_badge_titre',     title: "22 ans d'expérience",                   description: 'Ligne 1 du badge affiché sur la photo (ex: "22 ans d\'expérience")',               order: 75, is_active: true },
        { section_name: 'engagement_badge_sous_titre',title: 'Promoteur de confiance depuis 2003',     description: 'Ligne 2 du badge affiché sur la photo (ex: "Promoteur de confiance depuis 2003")', order: 76, is_active: true },
        // Stat flottante (carré bordeaux en bas à droite de la photo)
        { section_name: 'engagement_stat_valeur',     title: '+10k',                                  description: 'Grande valeur affichée dans la pastille flottante (ex: "+10k", "22+")',              order: 77, is_active: true },
        { section_name: 'engagement_stat_label',      title: 'clients accompagnés',                   description: 'Légende sous la valeur dans la pastille flottante',                                order: 78, is_active: true },
        // Trois pilliers sous le texte
        { section_name: 'engagement_pilier_1',        title: 'Transparence totale',                   description: 'Libellé du 1er pilier (icône ShieldCheck bordeaux)',                               order: 79, is_active: true },
        { section_name: 'engagement_pilier_2',        title: '+10 000 familles',                      description: 'Libellé du 2e pilier (icône Users teal)',                                          order: 80, is_active: true },
        { section_name: 'engagement_pilier_3',        title: 'Qualité certifiée',                     description: 'Libellé du 3e pilier (icône Award doré)',                                         order: 81, is_active: true },
        // CTA bouton
        { section_name: 'engagement_cta',             title: 'Découvrir notre histoire',              description: 'Texte du bouton CTA (Description = URL de destination, ex: /apropos)',              order: 82, is_active: true },
        // ── Fond du hero : photo ou vidéo (vidéo prioritaire si les deux sont renseignés) ──
        { section_name: 'hero_background',        title: '', description: 'URL photo de fond du hero (desktop). Laissez vide pour garder le fond bordeaux uni.', image_url: '', order: 0, is_active: true },
        { section_name: 'hero_background_mobile', title: '', description: 'URL photo de fond du hero sur MOBILE. Si vide, utilise la même image que desktop avec cadrage 38% center.', image_url: '', order: 0, is_active: true },
        { section_name: 'hero_video',             title: '', description: 'URL vidéo MP4 du hero (desktop). Si renseignée, remplace la photo sur desktop. Ex: https://monsite.com/hero.mp4', image_url: '', order: 0, is_active: true },
        { section_name: 'hero_video_mobile',      title: '', description: 'URL vidéo MP4 du hero sur MOBILE. Si vide, utilise la même vidéo que desktop. Idéalement une version portrait ou recadrée.', image_url: '', order: 0, is_active: true },
        // ── Bannière CBAO — Ouvrir un compte ─────────────────────────────────
        { section_name: 'cbao_banner_badge', title: 'Partenaire bancaire exclusif', description: 'Petit badge au-dessus du titre de la bannière CBAO (texte court)',                                                                                                              image_url: '', order: 83, is_active: true },
        { section_name: 'cbao_banner_titre', title: 'Ouvrez votre compte CBAO — Offre AM SA KER', description: "Pour bénéficier du financement CPI, vous devez être titulaire d'un compte CBAO. Ouvrez le vôtre dès aujourd'hui et accédez à l'offre préférentielle réservée aux enseignants.", image_url: '', order: 84, is_active: true },
        { section_name: 'cbao_banner_cta',   title: 'Ouvrir un compte CBAO',        description: 'https://cbaobank.com/fr/espace-media/actualites/credit-am-sa-ker',                                                                                                             image_url: '/logos/cbao.png', order: 85, is_active: true },
      ],
      'apropos': [
        { section_name: 'hero',    title: "Bâtir l'avenir avec confiance", description: "Depuis plus de 10 ans, CPI Immobilier s'engage à offrir des solutions immobilières sécurisées, accessibles et de haute qualité au Sénégal.", image_url: '', order: 10, is_active: true },
        { section_name: 'histoire', title: 'Notre Histoire', description: "Fondée avec la vision de démocratiser l'accès à la propriété foncière et immobilière au Sénégal, la Compagnie de Promotion Immobilière (CPI) s'est imposée comme un acteur majeur du secteur.\n\nNotre expertise couvre l'ensemble de la chaîne de valeur immobilière : de l'acquisition et l'aménagement de terrains à la construction de villas clés en main, en passant par la commercialisation et le financement.\n\nAujourd'hui, à travers notre programme dédié aux enseignants et professionnels, nous renforçons notre engagement social en facilitant l'accès au logement grâce à des partenariats stratégiques solides, notamment avec la CBAO.", image_url: '', order: 20, is_active: true },
        { section_name: 'histoire_caption', title: "L'excellence au service de l'habitat", description: 'Des fondations solides pour l\'avenir', image_url: '', order: 21, is_active: true },
        { section_name: 'equipe_banner',    title: '10000+',                                description: 'Dossiers traités et familles accompagnées', image_url: '', order: 55, is_active: true },
        { section_name: 'stat_annees', title: '10+', description: "Années d'expérience", order: 30, is_active: true },
        { section_name: 'stat_unites', title: '1 500+', description: 'Unités planifiées', order: 31, is_active: true },
        { section_name: 'stat_hectares', title: '60+', description: 'Hectares', order: 32, is_active: true },
        { section_name: 'stat_enseignants', title: '50 000+', description: 'Enseignants ciblés', order: 33, is_active: true },
        { section_name: 'stat_clients', title: '10 000+', description: 'Enseignants et clients accompagnés vers la propriété', order: 34, is_active: true },
        // ── Timeline (format : titre = "ANNÉE — Événement", description = texte) ──
        { section_name: 'timeline_2014', title: "2014 — Fondation de CPI",       description: "Création de la Compagnie de Promotion Immobilière avec la vision de démocratiser l'accès à la propriété.", order: 35, is_active: true },
        { section_name: 'timeline_2018', title: "2018 — Partenariat CHUES",       description: "Signature de la convention avec la Coopérative CHUES pour les enseignants du Sénégal.",                     order: 36, is_active: true },
        { section_name: 'timeline_2022', title: "2022 — Accord CBAO",             description: "Partenariat bancaire avec CBAO Attijariwafa Bank pour des crédits immobiliers préférentiels.",              order: 37, is_active: true },
        { section_name: 'timeline_2026', title: "2026 — Convention tripartite",   description: "Signature officielle le 07/01/2026 de la convention CPI–CHUES–CBAO pour le programme actuel.",               order: 38, is_active: true },
        // ── Nos valeurs (6) — titre = nom, description = explication ──
        { section_name: 'valeur_1', title: 'Intégrité',    description: "Transparence et honnêteté dans chaque transaction et engagement pris.",          order: 40, is_active: true },
        { section_name: 'valeur_2', title: 'Excellence',   description: "Normes de qualité strictes dans la construction et l'aménagement.",              order: 41, is_active: true },
        { section_name: 'valeur_3', title: 'Accessibilité',description: "Rendre la propriété immobilière possible pour le plus grand nombre.",            order: 42, is_active: true },
        { section_name: 'valeur_4', title: 'Partenariat',  description: "Relations durables avec clients, banques et autorités publiques.",               order: 43, is_active: true },
        { section_name: 'valeur_5', title: 'Vision',       description: "Anticiper les besoins en logement des familles sénégalaises.",                   order: 44, is_active: true },
        { section_name: 'valeur_6', title: 'Croissance',   description: "Développement continu pour couvrir toutes les régions du Sénégal.",              order: 45, is_active: true },
        // ── Gages de qualité (4) — titre = label, description = explication ──
        { section_name: 'gage_1', title: 'Convention CBAO',      description: "Partenariat officiel garantissant des taux préférentiels et une étude accélérée.",             order: 50, is_active: true },
        { section_name: 'gage_2', title: 'Supervision étatique', description: "Projets validés et suivis par les autorités en matière d'urbanisme.",                          order: 51, is_active: true },
        { section_name: 'gage_3', title: 'Titres fonciers',      description: "Garantie absolue de la propriété avec délivrance de TF individuels.",                         order: 52, is_active: true },
        { section_name: 'gage_4', title: 'Normes de construction',description: "Respect strict des normes parasismiques et qualité des matériaux.",                          order: 53, is_active: true },
        { section_name: 'cta', title: 'Rejoignez la famille CPI', description: "Faites le choix de la sécurité et de l'expertise pour votre investissement immobilier.", order: 60, is_active: true },
        // ── Image de fond du hero ──
        { section_name: 'hero_background', title: '', description: 'Image URL = photo de fond du hero À propos. Laissez vide = fond bordeaux uni.', image_url: '', order: 0, is_active: true },
      ],
      'contact': [
        { section_name: 'hero', title: 'Contactez-nous', description: 'Notre équipe est à votre écoute pour vous accompagner dans votre projet immobilier.', order: 10, is_active: true },
        { section_name: 'contact_adresse', title: 'Adresse', description: 'Ngor, Lot N°8 à côté de la station Shell\nDakar, Sénégal', order: 20, is_active: true },
        { section_name: 'contact_phones', title: 'Téléphone & WhatsApp', description: '+221 33 820 25 07\n+221 33 809 76 00\n+221 77 664 94 00', order: 30, is_active: true },
        { section_name: 'contact_email', title: 'cpi@cpi-immobilier.com', description: 'Email', order: 40, is_active: true },
        { section_name: 'social_facebook', title: 'Facebook', description: 'https://facebook.com/cpiimmobilier', order: 50, is_active: true },
        { section_name: 'social_instagram', title: 'Instagram', description: 'https://instagram.com/cpiimmobilier', order: 51, is_active: true },
        { section_name: 'social_youtube', title: 'YouTube', description: 'https://youtube.com/@cpiimmobilier', order: 52, is_active: true },
        { section_name: 'social_linkedin', title: 'LinkedIn', description: 'https://linkedin.com/company/cpiimmobilier', order: 53, is_active: true },
        // ── Image de fond du hero ──
        { section_name: 'hero_background', title: '', description: 'Image URL = photo de fond du hero Contact. Laissez vide = fond bordeaux uni.', image_url: '', order: 0, is_active: true },
      ],
      'faq': [
        { section_name: 'hero',   title: 'Questions Fréquentes',               description: 'Trouvez ici les réponses aux questions les plus posées sur le programme CPI Immobilier.', order: 1,  is_active: true },
        { section_name: 'faq_1',  title: 'Qui peut bénéficier du programme ?', description: "Le programme est ouvert à tous les enseignants membres de la CHUES en règle avec leurs cotisations, ainsi qu'aux personnels de l'éducation nationale.", order: 10, is_active: true },
        { section_name: 'faq_2',  title: 'Faut-il un apport personnel ?',      description: "Non, un financement à 100% est possible via la CBAO pour les dossiers éligibles. Un apport peut cependant accélérer l'accord bancaire.", order: 11, is_active: true },
        { section_name: 'faq_3',  title: 'Quelle est la durée du crédit ?',    description: "Jusqu'à 25 ans pour une villa ou une parcelle. La durée est fixée par la CBAO selon votre capacité de remboursement.", order: 12, is_active: true },
        { section_name: 'faq_4',  title: 'Comment déposer mon dossier ?',      description: "Créez votre compte sur la plateforme CPI, renseignez vos informations personnelles et déposez vos documents requis directement en ligne.", order: 13, is_active: true },
        { section_name: 'faq_5',  title: 'Quel est le délai de traitement ?',  description: "La CBAO s'engage à traiter les dossiers complets en 72h. Le processus complet (inscription → remise des clés) dure 18 à 36 mois.", order: 14, is_active: true },
        { section_name: 'faq_6',  title: 'Le titre foncier est-il garanti ?',  description: "Oui. Chaque acquéreur reçoit un titre foncier individuel établi au nom de l'enseignant, sécurisant définitivement son droit de propriété.", order: 15, is_active: true },
        { section_name: 'cta',    title: 'Vous avez une autre question ?',      description: 'Contactez notre équipe — nous répondons dans les 24h.', order: 90, is_active: true },
      ],
      'financement': [
        // ── Hero ──
        { section_name: 'hero_titre',           title: 'Un crédit immobilier taillé pour vous',                                                                   description: '', order: 1, is_active: true },
        { section_name: 'hero_sous_titre',       title: "Programme exclusif réservé aux membres CHUES. Taux préférentiel, démarches simplifiées, accompagnement de A à Z.", description: '', order: 2, is_active: true },
        { section_name: 'hero_stat_taux',        title: 'Taux préférentiel', description: 'Financement', order: 3, is_active: true },
        { section_name: 'hero_stat_villas',      title: "Jusqu'à 25 ans",   description: 'Villas',     order: 4, is_active: true },
        { section_name: 'hero_stat_parcelles',   title: "Jusqu'à 25 ans",   description: 'Parcelles',  order: 5, is_active: true },
        { section_name: 'hero_stat_partenaire',  title: 'CBAO Group',        description: 'Partenaire', order: 6, is_active: true },
        { section_name: 'contact_badge',          title: 'Prenez contact',    description: 'Badge au-dessus du titre de la section contact financement',     order: 7, is_active: true },
        // ── Processus crédit (6 étapes) ──
        { section_name: 'processus_1', title: 'Inscription',             description: 'Créez votre dossier en ligne via la plateforme CPI et rejoignez le programme.',                                   order: 10, is_active: true },
        { section_name: 'processus_2', title: 'Constitution du dossier', description: 'Rassemblez les pièces requises (identité, bulletins de salaire, accréditif CHUES).',                            order: 11, is_active: true },
        { section_name: 'processus_3', title: 'Dépôt CBAO',              description: 'Le dossier est transmis à la CBAO Attijariwafa Bank pour étude et validation.',                                 order: 12, is_active: true },
        { section_name: 'processus_4', title: 'Accord de principe',      description: 'La CBAO émet un accord et fixe les conditions définitives (taux, durée, mensualité).',                         order: 13, is_active: true },
        { section_name: 'processus_5', title: 'Signature du contrat',    description: 'Signature tripartite CPI–CHUES–CBAO et démarrage officiel du financement.',                                    order: 14, is_active: true },
        { section_name: 'processus_6', title: 'Déblocage des fonds',     description: 'La CBAO vire les fonds directement à CPI Immobilier selon le calendrier de décaissements convenu.',            order: 15, is_active: true },
        // ── Pièces à fournir (7 documents) ──
        { section_name: 'doc_1', title: "Pièce d'identité nationale ou passeport (copie certifiée)", description: '', order: 20, is_active: true },
        { section_name: 'doc_2', title: '3 derniers bulletins de salaire',                            description: '', order: 21, is_active: true },
        { section_name: 'doc_3', title: 'Attestation de travail ou contrat',                          description: '', order: 22, is_active: true },
        { section_name: 'doc_4', title: 'Relevés bancaires des 3 derniers mois',                      description: '', order: 23, is_active: true },
        { section_name: 'doc_5', title: "Accréditif CHUES",                                             description: '', order: 24, is_active: true },
        { section_name: 'doc_6', title: 'Formulaire de demande de crédit CBAO',                       description: '', order: 25, is_active: true },
        { section_name: 'doc_7', title: "Photos d'identité récentes (x2)",                            description: '', order: 26, is_active: true },
        { section_name: 'cta',   title: 'Prêt à démarrer votre financement ?', description: "Notre équipe vous accompagne de l'inscription à la remise des clés.", order: 90, is_active: true },
        // ── Image de fond du hero ──
        { section_name: 'hero_background', title: '', description: 'Image URL = photo de fond du hero Financement. Laissez vide = fond bordeaux uni.', image_url: '', order: 0, is_active: true },
      ],
      'comment-ca-marche': [
        { section_name: 'hero', title: 'Comment ça marche', description: 'Un processus simple en 6 étapes.', order: 10, is_active: true },
        { section_name: 'cta', title: 'Prêt à franchir le pas ?', description: 'Commencez votre projet.', order: 20, is_active: true },
        { section_name: 'etape_1_titre',   title: 'Inscription en ligne',       description: 'Immédiat',                                                                             order: 11, is_active: true },
        { section_name: 'etape_1_details', title: 'Détails étape 1',            description: "Vérification de l'adhésion CHUES\nCréation de votre compte personnel\nChoix du type de bien (Parcelle ou Villa)\nSoumission de la demande initiale", order: 12, is_active: true },
        { section_name: 'etape_2_titre',   title: 'Constitution du dossier',    description: '1 à 2 semaines',                                                                       order: 13, is_active: true },
        { section_name: 'etape_2_details', title: 'Détails étape 2',            description: "Copie de la CNI ou du Passeport\nCertificat de résidence\n3 derniers bulletins de salaire\nAccréditif CHUES", order: 14, is_active: true },
        { section_name: 'etape_3_titre',   title: 'Validation et transmission CBAO', description: '2 à 4 semaines',                                                                 order: 15, is_active: true },
        { section_name: 'etape_3_details', title: 'Détails étape 3',            description: "Validation des pièces par l'équipe CPI\nTransmission sécurisée à la CBAO\nÉtude de capacité de financement (Offre AM SA KER)\nDécision exclusive de la CBAO", order: 16, is_active: true },
        { section_name: 'etape_4_titre',   title: 'Signature du contrat',       description: '1 à 2 semaines',                                                                       order: 17, is_active: true },
        { section_name: 'etape_4_details', title: 'Détails étape 4',            description: "Virement de la CBAO directement à CPI Immobilier\nSignature du contrat de crédit avec la CBAO\nDépôt du contrat de réservation\nRemise du reçu de paiement", order: 18, is_active: true },
        { section_name: 'etape_5_titre',   title: 'Suivi de chantier',          description: 'Selon le projet',                                                                      order: 19, is_active: true },
        { section_name: 'etape_5_details', title: 'Détails étape 5',            description: "Démarrage officiel des travaux\nSuivi en temps réel depuis le tableau de bord\nPhotos aux étapes clés\nNotifications automatiques à chaque avancée", order: 20, is_active: true },
        { section_name: 'etape_6_titre',   title: 'Livraison et remise des clés', description: "À l'achèvement",                                                                    order: 21, is_active: true },
        { section_name: 'etape_6_details', title: 'Détails étape 6',            description: "Visite officielle de réception\nVérification de la conformité du bien\nRemise officielle des clés\nAccompagnement et support post-livraison", order: 22, is_active: true },
        // FAQ Comment ça marche
        { section_name: 'faq_1_q',        title: 'Dois-je payer des frais pour déposer mon dossier ?', description: "Non, le dépôt de dossier sur la plateforme CPI est totalement gratuit. Cependant, si votre financement est approuvé, la CBAO prélève directement 1% de frais de dossier.", order: 31, is_active: true },
        { section_name: 'faq_2_q',        title: 'Combien de temps prend le processus complet ?', description: "Le processus complet prend généralement entre 18 et 36 mois. La phase administrative dure environ 4 à 8 semaines, suivie de la phase de construction.", order: 32, is_active: true },
        { section_name: 'faq_3_q',        title: "Comment suivre l'avancement de mon chantier ?", description: "Vous disposez d'un tableau de bord personnel avec une timeline en temps réel. Vous y recevrez des notifications automatiques et des photos à chaque étape clé.", order: 33, is_active: true },
        { section_name: 'faq_4_q',        title: 'Que se passe-t-il si la CBAO refuse mon financement ?', description: "Votre dossier reste actif chez CPI. Nous vous accompagnons pour explorer d'autres options, comme un financement sur fonds propres ou une nouvelle soumission ultérieure.", order: 34, is_active: true },
        { section_name: 'faq_5_q',        title: "Puis-je m'inscrire si je suis enseignant en diaspora ?", description: "Absolument. Le passeport est accepté à la place de la CNI. Notre équipe est disponible via WhatsApp pour vous assister à distance.", order: 35, is_active: true },
        { section_name: 'faq_6_q',        title: 'Que se passe-t-il en cas de retard de livraison ?', description: "Nos contrats incluent des clauses de livraison strictes. En cas de retard non justifié, des pénalités s'appliquent conformément à la législation sénégalaise en vigueur.", order: 36, is_active: true },
        // ── Rôles CPI / CHUES / CBAO (titre = label, description = items séparés par \n) ──
        { section_name: 'roles_title', title: 'Rôles clairs entre CPI Immobilier, CHUES et la CBAO', description: '', order: 37, is_active: true },
        { section_name: 'roles_cpi',   title: 'Le rôle de CPI Immobilier', description: "Inscription et vérification des dossiers\nTransmission sécurisée à la CBAO\nDépôt des documents officiels après signature\nSuivi de la construction et livraison du bien\nPlateforme de communication et tableau de bord", order: 38, is_active: true },
        { section_name: 'roles_chues', title: 'Le rôle de la CHUES',       description: "Adhésion des enseignants au programme CHUES\nAccompagnement des membres tout au long du processus\nValidation de l'adhésion CHUES pour l'accès au financement\nLiaison entre les enseignants, CPI et la CBAO\nSuivi et support post-acquisition pour les membres", order: 39, is_active: true },
        { section_name: 'roles_cbao',  title: 'Le rôle de la CBAO',        description: "Étude et approbation du financement\nTransfert des fonds sur le compte du demandeur\nGestion des remboursements et des mensualités\nFacturation des frais de dossier (1%)\nRelation bancaire exclusive post-approbation", order: 40, is_active: true },
        // ── Image de fond du hero ──
        { section_name: 'hero_background', title: '', description: 'Image URL = photo de fond du hero Comment ça marche. Laissez vide = fond bordeaux uni.', image_url: '', order: 0, is_active: true },
      ],
      'programmes': [
        { section_name: 'hero', title: 'Nos Programmes', description: 'Découvrez nos offres immobilières.', order: 10, is_active: true }
      ],
      'villas': [
        { section_name: 'hero', title: 'Villas F3, F4 et F4 R+1', description: "Découvrez notre catalogue de villas clés en main dans le Programme Enseignants CPI. Financement CBAO jusqu'à 25 ans.", order: 10, is_active: true },
        { section_name: 'card_f3', title: 'Entrée de gamme', description: "Compacte et fonctionnelle, la Villa F3 offre tout le confort essentiel pour un premier accès à la propriété. Idéale pour les jeunes couples ou enseignants en début de carrière.", image_url: '', order: 21, is_active: true },
        { section_name: 'card_f3_highlights', title: 'Points forts F3', description: "Séjour lumineux\n2 chambres\nTerrasse couverte\nClôture + portail", order: 22, is_active: true },
        { section_name: 'card_f4', title: 'La plus demandée', description: "Notre bestseller. Espace de vie généreux avec suite parentale et deux chambres enfants — parfaite pour une famille de 4 à 5 personnes vivant sur un seul niveau.", image_url: '', order: 23, is_active: true },
        { section_name: 'card_f4_highlights', title: 'Points forts F4', description: "Suite parentale\n3 chambres\nDouble salon\nJardin privatif", order: 24, is_active: true },
        { section_name: 'card_f4_r1', title: 'Premium', description: "Le summum du confort. Avec son étage, sa terrasse privative et son dressing, la F4 R+1 offre des espaces généreux et une vue dégagée pour les familles ambitieuses.", image_url: '', order: 25, is_active: true },
        { section_name: 'card_f4_r1_highlights', title: 'Points forts F4 R+1', description: "Terrasse à l'étage\nDressing suite\n2 salles de bain\nFinitions premium", order: 26, is_active: true },
        { section_name: 'cta', title: 'Réservez votre villa dès aujourd\'hui', description: 'Les villas partent vite. Inscrivez-vous pour constituer votre dossier et sécuriser votre bien.', order: 30, is_active: true },
        { section_name: 'hero_badge',      title: '3 modèles disponibles',      description: 'F3 · F4 RDC · F4 R+1 — Livraison 2026',                                             order: 11, is_active: true },
        { section_name: 'garanties_titre', title: 'Garanties incluses dans chaque villa', description: "Titre foncier individuel\nGros œuvre complet\nPeinture intérieure et extérieure\nMenuiserie aluminium\nBranchements eau & électricité", order: 27, is_active: true },
        // ── Inclus dans chaque villa (6 badges) — titre = label, description = sous-texte ──
        { section_name: 'inclus_1', title: 'Titre foncier',  description: 'Propriété garantie par acte notarié',    order: 30, is_active: true },
        { section_name: 'inclus_2', title: 'Clé en main',    description: 'Livraison complète prête à habiter',      order: 31, is_active: true },
        { section_name: 'inclus_3', title: 'Financement CBAO', description: 'Accompagnement bancaire personnalisé',      order: 32, is_active: true },
        { section_name: 'inclus_4', title: 'Sites balisés',  description: 'Zones urbanisées avec voirie',             order: 33, is_active: true },
        { section_name: 'inclus_5', title: 'Viabilisé',      description: 'Eau, électricité, assainissement',         order: 34, is_active: true },
        { section_name: 'inclus_6', title: 'Garantie',       description: 'Suivi construction par CPI',               order: 35, is_active: true },
        { section_name: 'comparatif_titre',title: 'Comparez les modèles',        description: 'F3 vs F4 vs F4 R+1 — surface, prix, financement',                                   order: 28, is_active: true },
        { section_name: 'temoignage_1',    title: 'Ibrahima Diallo — Enseignant, Dakar', description: "Grâce à CPI et la CBAO, j'ai pu acquérir ma villa F4 en quelques mois. L'équipe est réactive, le processus transparent.\nNote: 5\nType: Villa F4 RDC\nDate: Novembre 2024\nVille: Dakar", image_url: '', order: 32, is_active: true },
        { section_name: 'temoignage_2',    title: "Aïssatou Mbaye — Professeure d'anglais, Ziguinchor", description: "Ma villa F3 est en cours de construction et je reçois des photos chaque semaine. Très satisfaite !\nNote: 5\nType: Villa F3\nDate: Février 2025\nVille: Ziguinchor", image_url: '', order: 33, is_active: true },
        // ── Image de fond du hero ──
        { section_name: 'hero_background', title: '', description: 'Image URL = photo de fond du hero Villas. Laissez vide = Unsplash par défaut.', image_url: '', order: 0, is_active: true },
      ],
      'parcelles': [
        { section_name: 'hero', title: 'Parcelles viabilisées — 200 m² et 225 m²', description: "Devenez propriétaire d'un terrain sécurisé avec titre foncier. Construisez quand vous voulez, financez via la CBAO sur 25 ans.", order: 10, is_active: true },
        { section_name: 'plan_masse', title: 'Plan de lot — Programme CPI Enseignants', description: "Plan de masse officiel du lotissement. Retrouvez la localisation de chaque îlot, les dimensions et l'organisation générale du site.", image_url: 'https://cpi-chues.com/assets/plan-masse-cpi.pdf', order: 5, is_active: true },
        { section_name: 'card_PARCELLE_200', title: 'Parcelle 200 m²', description: "Surface : 200 m² (20 × 10 m) · Titre foncier inclus · Viabilisée (eau, électricité) · Plan de masse fourni · Possibilité de construire ultérieurement · Localisation : programme CPI Enseignants", image_url: '', order: 15, is_active: true },
        { section_name: 'card_PARCELLE_225', title: 'Parcelle 225 m²', description: "Surface : 225 m² (15 × 15 m) · Titre foncier inclus · Viabilisée (eau, électricité) · Plan de masse fourni · Possibilité de construire ultérieurement · Localisation : programme CPI Enseignants", image_url: '', order: 16, is_active: true },
        { section_name: 'cta', title: "Réservez votre terrain dès aujourd'hui", description: 'Les parcelles sont disponibles en nombre limité. Inscrivez-vous pour constituer votre dossier et sécuriser votre terrain.', order: 20, is_active: true },
        { section_name: 'hero_badge',      title: '2 100+ lots disponibles',    description: 'Programme CPI Enseignants — Thiès, Sénégal',                                         order: 6,  is_active: true },
        { section_name: 'avancement',      title: '35% — Viabilisation en cours', description: "Les travaux de viabilisation sont en cours : terrassement, voiries, réseaux eau et électricité.\nLivraison : Décembre 2026", order: 12, is_active: true },
        { section_name: 'equipements',     title: 'Équipements & Infrastructures', description: "Eau courante (SDE)\nÉlectricité SENELEC\nVoiries bitumées\nEspaces verts aménagés\nSécurité 24h/24\nÉcoles et mosquées prévues\nMarché de quartier", order: 13, is_active: true },
        { section_name: 'localisation',    title: 'Notto Diobass & Tassette — Région de Thiès', description: "Route Nationale RN2 | 0 km\nThiès | 25 km · 30 min\nAéroport AIBD | 45 km · 45 min\nDakar | 75 km · 1h30\nMbour | 60 km · 1h", image_url: '', order: 14, is_active: true },
        { section_name: 'ilot_A',          title: 'Îlot A — Parcelles 200 m²',  description: "24 parcelles disponibles\nPrix : 3 500 000 XOF",                                     order: 15, is_active: true },
        { section_name: 'ilot_B',          title: 'Îlot B — Parcelles 225 m²',  description: "18 parcelles disponibles\nPrix : 4 200 000 XOF",                                     order: 16, is_active: true },
        { section_name: 'ilot_C',          title: 'Îlot C — Mixte 200/225 m²',  description: "30 parcelles disponibles\nPrix à partir de 3 500 000 XOF",                          order: 17, is_active: true },
        { section_name: 'garanties_titre', title: 'Garanties incluses',          description: "Titre foncier individuel garanti\nViabilisation complète incluse\nPlan de masse officiel fourni\nAccompagnement notarial complet", order: 18, is_active: true },
        { section_name: 'temoignage_1',    title: 'Fatou Ndiaye — Institutrice, Thiès', description: "J'avais peur des démarches mais tout a été géré par l'équipe CPI. Mon titre foncier est entre mes mains, je suis propriétaire à 35 ans !\nNote: 5\nType: Parcelle 200 m²\nDate: Septembre 2024\nVille: Thiès", image_url: '', order: 22, is_active: true },
        { section_name: 'temoignage_2',    title: 'Moussa Sarr — Professeur de lycée, Saint-Louis', description: "Le titre foncier a été livré dans les délais annoncés. L'équipe est sérieuse et professionnelle. Je recommande sans hésiter.\nNote: 4\nType: Parcelle 225 m²\nDate: Juin 2024\nVille: Saint-Louis", image_url: '', order: 23, is_active: true },
        { section_name: 'document_1',      title: 'Brochure parcelles (PDF)',    description: 'Présentation complète des parcelles viabilisées',  image_url: '', order: 25, is_active: false },
        { section_name: 'document_2',      title: 'Plan de masse officiel',      description: 'Plan du lotissement avec tous les îlots',           image_url: '', order: 26, is_active: false },
        { section_name: 'faq_1_q',         title: 'Peut-on construire tout de suite ?', description: "Oui, dès la remise du titre foncier, vous pouvez déposer un permis de construire et démarrer les travaux à votre rythme.", order: 27, is_active: true },
        { section_name: 'faq_2_q',         title: 'Les parcelles sont-elles bornées ?',              description: "Absolument. Chaque parcelle est bornée par un géomètre agréé. Les bornes sont posées et les limites clairement définies dans le plan de masse.", order: 28, is_active: true },
        { section_name: 'faq_3_q',         title: "Puis-je acheter une parcelle sans être enseignant ?", description: "Non, le programme est réservé aux membres de la CHUES en règle avec leurs cotisations.", order: 29, is_active: true },
        { section_name: 'faq_4_q',         title: "Comment est versé le financement CBAO ?",          description: "La CBAO effectue un versement unique à CPI Immobilier. Vous remboursez votre crédit sur 25 ans maximum.", order: 30, is_active: true },
        { section_name: 'faq_5_q',         title: "Qu'est-ce qu'un lot en angle ou double façade ?",  description: "Un lot 'Angle' est en coin d'îlot (2 façades exposées sur la rue). 'Double Facade' signifie que le lot bénéficie d'une exposition sur deux voies publiques.", order: 31, is_active: true },
        { section_name: 'faq_6_q',         title: "Comment est fixé le remboursement mensuel ?",       description: "La CBAO fixe les conditions de remboursement après analyse de votre dossier. Contactez notre équipe pour une étude personnalisée.", order: 32, is_active: true },
        // ── Avantages (6) — titre = libellé, description = sous-texte ──
        { section_name: 'avantage_1', title: 'Sécurité juridique',         description: 'Titre foncier individuel remis à chaque propriétaire.',                               order: 33, is_active: true },
        { section_name: 'avantage_2', title: 'Viabilisation totale',       description: 'Eau, électricité et voirie accessibles.',                                             order: 34, is_active: true },
        { section_name: 'avantage_3', title: 'Financement CBAO',           description: 'Crédit immobilier sur 25 ans, taux préférentiel CHUES.',                             order: 35, is_active: true },
        { section_name: 'avantage_4', title: 'Cadre légal CHUES',          description: 'Convention tripartite signée le 07/01/2026.',                                       order: 36, is_active: true },
        { section_name: 'avantage_5', title: 'Construire à votre rythme',  description: 'La construction peut venir quand vous voulez.',                                      order: 37, is_active: true },
        { section_name: 'avantage_6', title: 'Option villa',               description: "Combinez parcelle + construction d'une villa CPI.",                                  order: 38, is_active: true },
        // ── Image de fond du hero ──
        { section_name: 'hero_background', title: '', description: 'Image URL = photo de fond du hero Parcelles. Laissez vide = Unsplash par défaut.', image_url: '', order: 0, is_active: true },
        { section_name: 'duree_cbao',      title: '25 ans', description: 'Durée CBAO affichée dans la pastille hero (ex: "25 ans"). Modifiez le titre pour changer la valeur affichée.', order: 7, is_active: true },
        // ── Bloc CBAO Financement ─────────────────────────────────────────────
        { section_name: 'cbao_section', title: 'Financement exclusif CBAO Attijariwafa Bank', description: "Pour les parcelles, la CBAO verse la totalité du financement en une seule fois à CPI Immobilier après validation de votre dossier. Vous remboursez ensuite mensuellement pendant 25 ans maximum.", image_url: '/logos/cbao.png', order: 40, is_active: true },
        { section_name: 'cbao_cta',     title: 'Ouvrir un compte CBAO — Offre AM SA KER',    description: 'https://cbaobank.com/fr/espace-media/actualites/credit-am-sa-ker',                                                                                                                                                            image_url: '', order: 41, is_active: true },
        { section_name: 'cbao_lien',    title: 'Voir les conditions complètes',                description: '/financement',                                                                                                                                                                                                                   image_url: '', order: 42, is_active: true },
      ],
      'villa_F3': [
        { section_name: 'hero',        title: 'Villa F3 — 85 m²',         description: "Villa plain-pied idéale pour couple ou petite famille. 2 chambres, séjour lumineux, cuisine équipée. Financement CBAO jusqu'à 25 ans.", image_url: '', order: 10, is_active: true },
        { section_name: 'description', title: 'Une villa pensée pour vous',  description: "La Villa F3 est la solution idéale pour un premier accès à la propriété. Conçue pour les jeunes familles et les enseignants en début de carrière, elle offre une distribution fonctionnelle sur un seul niveau avec toutes les commodités modernes.", order: 20, is_active: true },
        { section_name: 'features',    title: 'Équipements inclus',          description: "Séjour / salle à manger lumineux (20 m²) · 2 chambres confortables (12 et 14 m²) · 1 salle de bain complète avec baignoire · WC séparé du séjour · Cuisine intégrée semi-équipée (10 m²) · Terrasse couverte 12 m² · Clôture + portail sécurisé · Branchements eau & électricité · Titre foncier individuel garanti · Peinture intérieure et extérieure", order: 30, is_active: true },
        /* ── Fiche technique (format : Label | Valeur, une ligne par ligne) */
        { section_name: 'fiche_technique', title: 'Fiche technique Villa F3', description: "Surface bâtie | 85 m²\nSurface terrain | ~150 m²\nChambres | 2\nSalles de bain | 1\nNiveaux | 1 (Rez-de-chaussée)\nTerrasse | 12 m²\nJardin | Non\nParking | 1 place (sur terrain)\nClôture | Oui, parpaing enduit\nPortail | Métallique sécurisé\nType de toiture | Terrasse accessible\nMatériaux | Béton armé, parpaing\nFinitions | Standard", order: 35, is_active: true },
        /* ── Inclus / Non inclus */
        { section_name: 'inclus_prix',  title: 'Inclus dans le prix',   description: "Gros œuvre complet (fondations, murs porteurs, dalle, poteaux)\nSecond œuvre (cloisons intérieures, enduits)\nPeinture intérieure et extérieure\nMenuiserie aluminium (portes et fenêtres)\nSanitaires complets (lavabo, WC, douche ou baignoire)\nClôture en parpaing enduit\nPortail métallique sécurisé\nTerrasse couverte\nBranchements eau, électricité et assainissement\nTitre foncier individuel par acte notarié", order: 36, is_active: true },
        { section_name: 'non_inclus',   title: 'Options / non inclus',  description: "Climatisation — option disponible sur demande\nCuisine équipée (électroménager)\nAménagement paysager du jardin\nMobilier et décoration intérieure", order: 37, is_active: true },
        /* ── Pourquoi choisir (format : Titre|Description, une ligne par item) */
        { section_name: 'pourquoi_villa', title: 'Pourquoi choisir la Villa F3 ?', description: "Profil idéal|Enseignant en début de carrière ou jeune couple souhaitant accéder à la propriété.\nConfort quotidien|Distribution optimisée pour une famille de 2 à 4 personnes, tout sur un seul niveau.\nValeur patrimoniale|Bien avec titre foncier : transmissible, revendable et valorisable avec le temps.\nÉvolutivité|Structure en béton armé prévue pour recevoir un étage selon vos besoins futurs.", order: 38, is_active: true },
        /* ── Galerie */
        { section_name: 'gallery_1', title: 'Façade principale',   description: '', image_url: '', order: 40, is_active: true },
        { section_name: 'gallery_2', title: 'Séjour',              description: '', image_url: '', order: 50, is_active: true },
        { section_name: 'gallery_3', title: 'Cuisine',             description: '', image_url: '', order: 60, is_active: true },
        { section_name: 'gallery_4', title: 'Chambre principale',  description: '', image_url: '', order: 70, is_active: true },
        { section_name: 'gallery_5', title: 'Salle de bain',       description: '', image_url: '', order: 80, is_active: true },
        { section_name: 'gallery_6', title: 'Extérieur / Jardin',  description: '', image_url: '', order: 90, is_active: true },
        /* ── Plan architectural — image_url = URL image/PDF du plan, description = URL de téléchargement (optionnel) */
        { section_name: 'plan_rdc',   title: 'Plan Rez-de-chaussée — Villa F3',  description: '', image_url: '', order: 95, is_active: false },
        /* ── Visite virtuelle — description = URL embed (YouTube / visite 360), image_url = miniature */
        { section_name: 'visite_virtuelle', title: 'Visite virtuelle Villa F3', description: '', image_url: '', order: 97, is_active: false },
        /* ── Localisation — title = zone, description = texte général\nLabel | Valeur\n..., image_url = photo/carte */
        { section_name: 'localisation', title: 'Ngolfagnick, Thiès — Sénégal', description: "Situé dans la commune de Ngolfagnick, à environ 5 km du centre-ville de Thiès, le programme CPI bénéficie d'un environnement calme, résidentiel et en plein développement.\nRoute nationale N2 | 5 min\nCentre-ville Thiès | 10 min\nÉcoles et lycées | 10 min\nMarché et commerces | 5 min\nCentre de santé | 15 min\nGare ferroviaire | 20 min", image_url: '', order: 98, is_active: true },
        /* ── Avancement chantier — title = "XX% — Étape", description = texte\nLivraison : date, image_url = photo chantier */
        { section_name: 'chantier', title: '5% — Travaux de fondation', description: "Le programme est en cours de démarrage. Les travaux de fondation sont lancés sur les premières parcelles. Chaque acquéreur reçoit des mises à jour régulières.\nLivraison : Estimée fin 2026", image_url: '', order: 99, is_active: true },
        /* ── Témoignages — title = "Nom — Fonction", description = texte, image_url = photo */
        { section_name: 'temoignage_1', title: 'Moussa Diallo — Enseignant, Lycée de Thiès', description: "J'ai signé mon contrat en 2024. Le processus a été clair, l'équipe m'a accompagné à chaque étape. Je recommande sans hésiter.", image_url: '', order: 105, is_active: true },
        { section_name: 'temoignage_2', title: 'Aminata Sow — Professeure, École primaire de Thiès', description: "La CBAO a traité mon dossier rapidement. La villa correspond exactement à la maquette présentée. Très satisfaite du programme CPI.", image_url: '', order: 106, is_active: true },
        /* ── Documents — title = nom du doc, image_url = URL de téléchargement */
        { section_name: 'document_1', title: 'Brochure Villa F3 (PDF)', description: 'Présentation complète de la Villa F3', image_url: '', order: 108, is_active: false },
        { section_name: 'document_2', title: 'Plan architectural (PDF)', description: 'Plan RDC avec dimensions', image_url: '', order: 109, is_active: false },
        { section_name: 'document_3', title: 'Conditions de financement CBAO', description: 'Modalités du crédit immobilier', image_url: '', order: 110, is_active: false },
        /* ── CTA */
        { section_name: 'cta', title: 'Intéressé par la Villa F3 ?', description: "Réservez dès aujourd'hui avec seulement 500 000 FCFA de dépôt. Notre équipe vous accompagne jusqu'à la remise des clés.", order: 120, is_active: true }
      ],
      'villa_F4': [
        { section_name: 'hero',        title: 'Villa F4 RDC — 110 m²',      description: "Villa familiale plain-pied avec 3 chambres spacieuses. Idéale pour une famille. Financement CBAO jusqu'à 25 ans.", image_url: '', order: 10, is_active: true },
        { section_name: 'description', title: 'Espace et confort au rez-de-chaussée', description: "La Villa F4 RDC est le modèle phare du catalogue CPI. Avec ses 110 m² sur un seul niveau, elle offre une vie de famille idéale : une suite parentale indépendante, deux chambres pour les enfants, un double salon lumineux et une cuisine généreuse.", order: 20, is_active: true },
        { section_name: 'features',    title: 'Équipements inclus',           description: "Double séjour / salle à manger (28 m²) · 1 suite parentale avec salle de bain privative (16 m²) · 2 chambres enfants (12 m² chacune) · 2 salles de bain complètes · WC séparé invités · Cuisine semi-équipée ouverte (14 m²) · Terrasse couverte + jardin privatif · Clôture + portail automatique · Branchements eau & électricité · Titre foncier individuel garanti · Peinture intérieure et extérieure · Menuiserie aluminium toutes fenêtres", order: 30, is_active: true },
        { section_name: 'fiche_technique', title: 'Fiche technique Villa F4 RDC', description: "Surface bâtie | 110 m²\nSurface terrain | ~180 m²\nChambres | 3\nSalles de bain | 2\nNiveaux | 1 (Plain-pied)\nTerrasse | 15 m²\nJardin | Privatif\nParking | 1 place (sur terrain)\nClôture | Oui, parpaing enduit\nPortail | Automatique coulissant\nType de toiture | Terrasse accessible\nMatériaux | Béton armé, parpaing\nFinitions | Standard++", order: 35, is_active: true },
        { section_name: 'inclus_prix',  title: 'Inclus dans le prix',   description: "Gros œuvre complet (fondations, murs porteurs, dalle, poteaux)\nSecond œuvre (cloisons intérieures, enduits)\nPeinture intérieure et extérieure\nMenuiserie aluminium (portes et fenêtres)\nSanitaires complets (lavabo, WC, douche ou baignoire)\nClôture en parpaing enduit\nPortail automatique coulissant\nTerrasse couverte\nBranchements eau, électricité et assainissement\nTitre foncier individuel par acte notarié\nSuite parentale avec salle de bain privative\nJardin privatif délimité", order: 36, is_active: true },
        { section_name: 'non_inclus',   title: 'Options / non inclus',  description: "Climatisation — option disponible sur demande\nCuisine équipée (électroménager)\nAménagement paysager du jardin\nMobilier et décoration intérieure", order: 37, is_active: true },
        { section_name: 'pourquoi_villa', title: 'Pourquoi choisir la Villa F4 RDC ?', description: "Pour toute la famille|Le modèle parfait pour une famille de 4 à 6 personnes cherchant confort et espace.\nVie de plain-pied|Aucun escalier — accessibilité totale pour tous les membres de la famille, y compris les seniors.\nLe plus populaire|+60% des inscrits choisissent la F4 RDC pour son rapport équilibre espace/prix.\nSuite parentale privée|Zone parentale indépendante pour plus d'intimité, loin des chambres des enfants.", order: 38, is_active: true },
        { section_name: 'gallery_1', title: 'Façade F4 RDC',          description: '', image_url: '', order: 40, is_active: true },
        { section_name: 'gallery_2', title: 'Grand séjour',           description: '', image_url: '', order: 50, is_active: true },
        { section_name: 'gallery_3', title: 'Cuisine ouverte',        description: '', image_url: '', order: 60, is_active: true },
        { section_name: 'gallery_4', title: 'Suite parentale',        description: '', image_url: '', order: 70, is_active: true },
        { section_name: 'gallery_5', title: 'Salle de bain principale', description: '', image_url: '', order: 80, is_active: true },
        { section_name: 'gallery_6', title: 'Jardin et terrasse',     description: '', image_url: '', order: 90, is_active: true },
        { section_name: 'plan_rdc',   title: 'Plan Rez-de-chaussée — Villa F4 RDC', description: '', image_url: '', order: 95, is_active: false },
        { section_name: 'visite_virtuelle', title: 'Visite virtuelle Villa F4 RDC', description: '', image_url: '', order: 97, is_active: false },
        { section_name: 'localisation', title: 'Ngolfagnick, Thiès — Sénégal', description: "Situé dans la commune de Ngolfagnick, à environ 5 km du centre-ville de Thiès, le programme CPI bénéficie d'un environnement calme, résidentiel et en plein développement.\nRoute nationale N2 | 5 min\nCentre-ville Thiès | 10 min\nÉcoles et lycées | 10 min\nMarché et commerces | 5 min\nCentre de santé | 15 min\nGare ferroviaire | 20 min", image_url: '', order: 98, is_active: true },
        { section_name: 'chantier', title: '5% — Travaux de fondation', description: "Le programme est en cours de démarrage. Les travaux de fondation sont lancés sur les premières parcelles. Chaque acquéreur reçoit des mises à jour régulières.\nLivraison : Estimée fin 2026", image_url: '', order: 99, is_active: true },
        { section_name: 'temoignage_1', title: 'Moussa Diallo — Enseignant, Lycée de Thiès', description: "J'ai signé mon contrat en 2024. Le processus a été clair, l'équipe m'a accompagné à chaque étape. Je recommande sans hésiter.", image_url: '', order: 105, is_active: true },
        { section_name: 'temoignage_2', title: 'Aminata Sow — Professeure, École primaire de Thiès', description: "La CBAO a traité mon dossier rapidement. La villa correspond exactement à la maquette présentée. Très satisfaite du programme CPI.", image_url: '', order: 106, is_active: true },
        { section_name: 'document_1', title: 'Brochure Villa F4 RDC (PDF)', description: 'Présentation complète de la Villa F4 RDC', image_url: '', order: 108, is_active: false },
        { section_name: 'document_2', title: 'Plan architectural (PDF)', description: 'Plan RDC avec dimensions détaillées', image_url: '', order: 109, is_active: false },
        { section_name: 'document_3', title: 'Conditions de financement CBAO', description: 'Modalités du crédit immobilier', image_url: '', order: 110, is_active: false },
        { section_name: 'cta', title: 'Intéressé par la Villa F4 RDC ?', description: "Réservez dès aujourd'hui avec seulement 500 000 FCFA de dépôt. Notre équipe vous accompagne jusqu'à la remise des clés.", order: 120, is_active: true }
      ],
      'financement_cbao': [
        { section_name: 'decaissement_1', title: "35% — Avance de démarrage", description: "À la signature du contrat et au démarrage du chantier — versement initial pour mobiliser les équipes.", order: 1, is_active: true },
        { section_name: 'decaissement_2', title: "30% — Élévation des murs, poteaux, dalle et toiture", description: "Libéré après certification de la mise hors d'eau : murs, poteaux, dalle intermédiaire et toiture réalisés.", order: 2, is_active: true },
        { section_name: 'decaissement_3', title: "30% — Seconde œuvre", description: "Libéré après réalisation des menuiseries, plomberie, électricité et carrelage — logement en cours de finition.", order: 3, is_active: true },
        { section_name: 'decaissement_4', title: "5% — Remise des clés", description: "Dernier versement à la réception définitive du logement et remise officielle des clés à l'acquéreur.", order: 4, is_active: true },
      ],
      'acquisition_cbao': [
        {
          section_name: 'etape_1',
          title: "01 — Inscription sur la plateforme",
          description: "Le client crée son compte, complète ses informations personnelles et soumet les documents requis.",
          image_url: '',
          order: 1, is_active: true
        },
        {
          section_name: 'etape_2',
          title: "02 — Crédit conso CBAO",
          description: "Le dossier est étudié et validé par la banque CBAO.\nDélai : 48h max",
          image_url: '',
          order: 2, is_active: true
        },
        {
          section_name: 'etape_3',
          title: "03 — Signature du contrat de réservation",
          description: "Une fois le financement accepté, le client signe son contrat de réservation pour sécuriser sa parcelle.",
          image_url: '',
          order: 3, is_active: true
        },
        {
          section_name: 'etape_4',
          title: "04 — Régularisation foncière par CPI",
          description: "CPI Immobilier prend en charge l'ensemble des démarches administratives et foncières nécessaires.",
          image_url: '',
          order: 4, is_active: true
        },
        {
          section_name: 'etape_5',
          title: "05 — Remise du titre foncier",
          description: "À la fin des formalités foncières, le titre foncier est remis personnellement au nom de l'enseignant.",
          image_url: '',
          order: 5, is_active: true
        },
      ],
      'villa_F4_R1': [
        { section_name: 'hero',        title: 'Villa F4 R+1 — 130 m²',        description: "Villa prestige sur deux niveaux. 3 chambres, terrasse en toiture, dressing, finitions premium. Le summum du programme enseignants CPI.", image_url: '', order: 10, is_active: true },
        { section_name: 'description', title: 'Le prestige sur deux niveaux',  description: "La Villa F4 R+1 est notre modèle premium, conçu pour les familles qui ne veulent faire aucun compromis. Sur deux niveaux, elle sépare harmonieusement la zone de vie (RDC) de l'espace nuit (étage). Dressing, terrasse privée, deux salles de bain complètes, finitions haut de gamme.", order: 20, is_active: true },
        { section_name: 'features',    title: 'Équipements premium',           description: "RDC : séjour double (30 m²), cuisine ouverte (15 m²) · RDC : chambre invité / bureau avec WC privatif · Étage : suite parentale avec dressing (20 m²) + SDB · 2 chambres supplémentaires à l'étage (12 m² chacune) · 2 salles de bain complètes + WC invités · Balcon à l'étage avec vue dégagée (10 m²) · Grande terrasse couverte RDC (15 m²) + jardin · Clôture + portail automatique sécurisé · Escalier en béton avec rampe en acier inoxydable · Menuiserie aluminium double vitrage · Carrelage grès cérame toutes pièces · Titre foncier individuel garanti", order: 30, is_active: true },
        { section_name: 'fiche_technique', title: 'Fiche technique Villa F4 R+1', description: "Surface bâtie | 130 m²\nSurface terrain | ~200 m²\nChambres | 3 + bureau/chambre\nSalles de bain | 2 complètes\nNiveaux | RDC + Étage (R+1)\nTerrasse RDC | 15 m²\nBalcon étage | 10 m² (privatif)\nJardin | Privatif\nParking | 1–2 places\nClôture | Oui, parpaing enduit\nPortail | Automatique sécurisé\nType de toiture | Toit terrasse étage\nMatériaux | Béton armé, double vitrage\nFinitions | Premium — grès cérame", order: 35, is_active: true },
        { section_name: 'inclus_prix',  title: 'Inclus dans le prix',   description: "Gros œuvre complet (fondations, murs porteurs, dalle, poteaux)\nSecond œuvre (cloisons intérieures, enduits)\nPeinture intérieure et extérieure\nMenuiserie aluminium double vitrage (portes et fenêtres)\nSanitaires complets (lavabo, WC, douche ou baignoire)\nClôture en parpaing enduit\nPortail automatique coulissant sécurisé\nTerrasse couverte RDC\nBalcon privatif à l'étage\nBranchements eau, électricité et assainissement\nTitre foncier individuel par acte notarié\nSuite parentale avec dressing aménagé\nCarrelage grès cérame toutes pièces\nEscalier béton avec rampe inox", order: 36, is_active: true },
        { section_name: 'non_inclus',   title: 'Options / non inclus',  description: "Climatisation — option disponible sur demande\nCuisine équipée (électroménager)\nAménagement paysager du jardin\nMobilier et décoration intérieure", order: 37, is_active: true },
        { section_name: 'pourquoi_villa', title: 'Pourquoi choisir la Villa F4 R+1 ?', description: "Standing premium|Finitions haut de gamme, double vitrage, grès cérame — un confort qui se voit et se ressent.\nSéparation jour / nuit|Le RDC accueille la vie sociale, l'étage est entièrement dédié au repos et à l'intimité.\nValeur patrimoniale|Le bien le plus valorisant du catalogue. Idéal pour la revente ou la location future.\nFamille nombreuse|Conçue pour 5 à 7 personnes avec des espaces nettement délimités pour parents et enfants.", order: 38, is_active: true },
        { section_name: 'gallery_1', title: 'Façade R+1',                   description: '', image_url: '', order: 40, is_active: true },
        { section_name: 'gallery_2', title: 'Salon RDC',                    description: '', image_url: '', order: 50, is_active: true },
        { section_name: 'gallery_3', title: 'Cuisine premium',              description: '', image_url: '', order: 60, is_active: true },
        { section_name: 'gallery_4', title: 'Suite parentale avec dressing', description: '', image_url: '', order: 70, is_active: true },
        { section_name: 'gallery_5', title: 'Terrasse / balcon étage',      description: '', image_url: '', order: 80, is_active: true },
        { section_name: 'gallery_6', title: 'Vue extérieure',               description: '', image_url: '', order: 90, is_active: true },
        /* ── Plans — image_url = URL de l'image du plan, description = URL de téléchargement (optionnel) */
        { section_name: 'plan_rdc',   title: 'Plan Rez-de-chaussée — Villa F4 R+1', description: '', image_url: '', order: 94, is_active: false },
        { section_name: 'plan_etage', title: 'Plan Étage (R+1) — Villa F4 R+1',     description: '', image_url: '', order: 95, is_active: false },
        { section_name: 'visite_virtuelle', title: 'Visite virtuelle Villa F4 R+1', description: '', image_url: '', order: 97, is_active: false },
        { section_name: 'localisation', title: 'Ngolfagnick, Thiès — Sénégal', description: "Situé dans la commune de Ngolfagnick, à environ 5 km du centre-ville de Thiès, le programme CPI bénéficie d'un environnement calme, résidentiel et en plein développement.\nRoute nationale N2 | 5 min\nCentre-ville Thiès | 10 min\nÉcoles et lycées | 10 min\nMarché et commerces | 5 min\nCentre de santé | 15 min\nGare ferroviaire | 20 min", image_url: '', order: 98, is_active: true },
        { section_name: 'chantier', title: '5% — Travaux de fondation', description: "Le programme est en cours de démarrage. Les travaux de fondation sont lancés sur les premières parcelles. Chaque acquéreur reçoit des mises à jour régulières.\nLivraison : Estimée fin 2026", image_url: '', order: 99, is_active: true },
        { section_name: 'temoignage_1', title: 'Moussa Diallo — Enseignant, Lycée de Thiès', description: "J'ai signé mon contrat en 2024. Le processus a été clair, l'équipe m'a accompagné à chaque étape. Je recommande sans hésiter.", image_url: '', order: 105, is_active: true },
        { section_name: 'temoignage_2', title: 'Aminata Sow — Professeure, École primaire de Thiès', description: "La CBAO a traité mon dossier rapidement. La villa correspond exactement à la maquette présentée. Très satisfaite du programme CPI.", image_url: '', order: 106, is_active: true },
        { section_name: 'document_1', title: 'Brochure Villa F4 R+1 (PDF)', description: 'Présentation complète de la Villa F4 R+1', image_url: '', order: 108, is_active: false },
        { section_name: 'document_2', title: 'Plan architectural RDC (PDF)', description: 'Plan RDC avec dimensions détaillées', image_url: '', order: 109, is_active: false },
        { section_name: 'document_3', title: 'Plan architectural Étage (PDF)', description: 'Plan étage avec dimensions', image_url: '', order: 110, is_active: false },
        { section_name: 'document_4', title: 'Conditions de financement CBAO', description: 'Modalités du crédit immobilier', image_url: '', order: 111, is_active: false },
        { section_name: 'cta', title: 'Intéressé par la Villa F4 R+1 ?', description: "Réservez dès aujourd'hui avec seulement 500 000 FCFA de dépôt. Notre équipe vous accompagne jusqu'à la remise des clés.", order: 120, is_active: true }
      ],
      'programme_f0gkswy8jll1ptn': [
        { section_name: 'video_1', title: 'Vidéo de présentation du programme', description: '', image_url: '', order: 5, is_active: false },
        { section_name: 'description', title: 'Présentation du programme', description: "Le Lotissement Noolfagnick et Sipani est un vaste projet immobilier porté par CPI Immobilier en partenariat avec la CHUES, couvrant deux communes : Notto Diobass et Tassette, dans la région de Thiès. Un cadre de vie exceptionnel avec toutes les commodités modernes.", order: 10, is_active: true },
        { section_name: 'localisation', title: 'Situé sur la Route Nationale RN2, accessible depuis les grandes villes :', description: "Thiès | 25 km · 30 min\nAéroport AIBD | 45 km · 45 min\nDakar | 75 km · 1h30\nAutoroute A1 | 15 km · 20 min\nMbour | 60 km · 1h\nNavette CPI | Chaque samedi depuis Thiès", order: 20, is_active: true },
        { section_name: 'equipements', title: 'Équipements & Services', description: "Sécurité 24h/24\nEau courante (SDE)\nÉlectricité SENELEC\nEspaces verts aménagés\nVoiries bitumées\nGardiennage résidentiel\nTitre foncier individuel\nPartenariat CBAO\nÉcoles & mosquées prévues\nMarché de quartier\nAires de jeux\nEspacements paysagers", order: 30, is_active: true },
        { section_name: 'avancement', title: '35% — Viabilisation en cours', description: "Les travaux de viabilisation sont en cours : terrassement, voiries, réseaux d'eau et d'électricité.\nLivraison : Décembre 2026", order: 40, is_active: true },
        { section_name: 'plan_masse', title: 'Plan de masse officiel', description: '', image_url: '', order: 50, is_active: false },
        { section_name: 'financement_parcelles', title: 'Financement Parcelles', description: "Réservez votre parcelle avec un apport minimum de 500 000 XOF. Bénéficiez d'un financement CBAO pouvant aller jusqu'à 20 ans, avec des mensualités adaptées à votre situation. Un conseiller CPI vous accompagne dans toutes vos démarches.", order: 60, is_active: true },
        { section_name: 'financement_villas', title: 'Financement Villas', description: "Financez votre villa avec un apport de 10% du prix total. Crédit immobilier CBAO jusqu'à 25 ans, taux préférentiel négocié. Décaissements progressifs suivant l'avancement du chantier.", order: 61, is_active: true },
        { section_name: 'temoignage_1', title: 'Aminata Diallo — Professeure, Dakar', description: "J'ai réservé ma parcelle en 2024 et le suivi est exemplaire. Le processus a été fluide du début à la fin.\nNote: 5\nType: Parcelle 225 m²\nDate: Mars 2025\nVille: Dakar", image_url: '', order: 70, is_active: true },
        { section_name: 'temoignage_2', title: 'Ibrahima Seck — Fonctionnaire, Thiès', description: "Grâce à la coopérative CHUES, j'ai pu acquérir un terrain à des conditions très avantageuses. Merci CPI !\nNote: 5\nType: Villa F4\nDate: Janvier 2025\nVille: Thiès", image_url: '', order: 71, is_active: true },
        { section_name: 'document_1', title: 'Brochure du programme (PDF)', description: 'Présentation complète du lotissement Noolfagnick & Sipani', image_url: '', order: 80, is_active: false },
        { section_name: 'document_2', title: 'Conditions de réservation', description: 'Modalités et conditions pour réserver votre lot', image_url: '', order: 81, is_active: false },
        { section_name: 'gallery_vue_generale_1', title: 'Vue générale 1', description: '', image_url: '', order: 90, is_active: false },
        { section_name: 'gallery_villas_1', title: 'Villa type F3', description: '', image_url: '', order: 91, is_active: false },
        { section_name: 'gallery_parcelles_1', title: 'Parcelle bornée', description: '', image_url: '', order: 92, is_active: false },
        { section_name: 'gallery_chantier_1', title: 'Chantier avancement', description: '', image_url: '', order: 93, is_active: false },
        { section_name: 'gallery_environnement_1', title: 'Environnement', description: '', image_url: '', order: 94, is_active: false },
        { section_name: 'cta', title: 'Réservez votre lot dès aujourd\'hui', description: "Plus de 2 100 lots disponibles à partir de 3 500 000 XOF. Titre foncier garanti, financement CBAO facilité. Ne manquez pas cette opportunité exceptionnelle.", order: 100, is_active: true },
      ],
      'header': [
        { section_name: 'logo_image',       title: 'Logo CPI (image)',          description: "URL de l'image du logo principal du header. Remplace l'affichage texte par un vrai logo.", image_url: '/logos/cpi.png', order: 0,  is_active: true },
        { section_name: 'logo_texte',       title: 'CPI Immobilier',           description: 'Texte du logo principal (fallback si pas d\'image)',  order: 1,  is_active: true },
        { section_name: 'logo_sous_texte',  title: 'Pour les enseignants',      description: 'Sous-titre sous le logo',                            order: 2,  is_active: true },
        { section_name: 'annonce_bandeau',  title: '',                           description: '',                                                   order: 3,  is_active: false, image_url: '' },
        { section_name: 'nav_accueil',      title: 'Accueil',                   description: '/',                                                  order: 10, is_active: true },
        { section_name: 'nav_villas',       title: 'Les Villas',                description: '/villas',                                            order: 11, is_active: true },
        { section_name: 'nav_parcelles',    title: 'Les Parcelles',             description: '/parcelles',                                         order: 12, is_active: true },
        { section_name: 'nav_programmes',   title: 'Programmes',                description: '/programmes',                                        order: 13, is_active: true },
        { section_name: 'nav_financement',  title: 'Financement CBAO',          description: '/financement',                                       order: 14, is_active: true },
        { section_name: 'nav_comment',      title: 'Comment ça marche',         description: '/comment-ca-marche',                                 order: 15, is_active: true },
        { section_name: 'nav_apropos',      title: 'À propos',                  description: '/apropos',                                           order: 16, is_active: true },
        { section_name: 'nav_contact',      title: 'Contact',                   description: '/contact',                                           order: 17, is_active: true },
        { section_name: 'cta_bouton',       title: "S'inscrire",                description: '/inscription',                                       order: 20, is_active: true },
      ],
      'footer': [
        { section_name: 'logo_texte',       title: 'CPI Immobilier',           description: 'Texte du logo dans le footer',                        order: 1,  is_active: true },
        { section_name: 'tagline',          title: 'Pour les enseignants',      description: "La Coopérative CHUES en partenariat avec CPI pour faciliter l'accès à la propriété aux enseignants du Sénégal.", order: 2, is_active: true },
        { section_name: 'supervision',      title: 'Supervisé par la CRSE — État du Sénégal', description: '',                                     order: 3,  is_active: true },
        { section_name: 'copyright',        title: '© 2026 CPI Immobilier SARL · Tous droits réservés · Supervision : Mme Aminata Sall SY, Commissaire Principale', description: '', order: 99, is_active: true },
        { section_name: 'lien_cgu',         title: 'Conditions générales',     description: '/cgu',                                               order: 50, is_active: true },
        { section_name: 'lien_confidentialite', title: 'Politique de confidentialité', description: '/confidentialite',                            order: 51, is_active: true },
        { section_name: 'lien_mentions',    title: 'Mentions légales',         description: '/mentions-legales',                                   order: 52, is_active: true },
        { section_name: 'newsletter_titre', title: 'Restez informé',           description: 'Nos dernières offres et actualités immobilières',     order: 60, is_active: true },
        { section_name: 'newsletter_bouton',title: "S'abonner",                description: '',                                                   order: 61, is_active: true },
      ],
      'inscription': [
        { section_name: 'hero',            title: "Rejoignez le programme CPI",  description: "Créez votre compte et déposez votre dossier en quelques minutes. Réservé aux enseignants et membres CHUES.", order: 10, is_active: true },
        { section_name: 'badge_securite',  title: 'Données sécurisées',          description: 'Vos informations sont protégées et jamais revendues.',                                               order: 20, is_active: true },
        { section_name: 'badge_gratuit',   title: 'Inscription gratuite',        description: "Aucun frais pour créer votre compte et déposer votre dossier.",                                      order: 21, is_active: true },
        { section_name: 'badge_cbao',      title: 'Partenaire CBAO officiel',    description: 'Financement validé par la CBAO — taux préférentiel enseignants.',                                    order: 22, is_active: true },
        { section_name: 'cta',            title: 'Déjà inscrit ? Connectez-vous', description: '/connexion',                                                                                        order: 90, is_active: true },
      ],
      'connexion': [
        { section_name: 'hero',            title: 'Bienvenue sur CPI Immobilier', description: "Connectez-vous à votre espace personnel.",                                                         order: 10, is_active: true },
        { section_name: 'badge_securite',  title: 'Connexion sécurisée',         description: 'Vos données sont protégées par chiffrement SSL.',                                                   order: 20, is_active: true },
        { section_name: 'mot_de_passe_oublie', title: 'Mot de passe oublié ?',   description: 'Recevez un lien de réinitialisation par email.',                                                    order: 30, is_active: true },
        { section_name: 'cta',            title: 'Pas encore inscrit ?',         description: '/inscription',                                                                                       order: 90, is_active: true },
      ],
      'programmes_catalog': [
        { section_name: 'hero',            title: 'Nos Programmes Immobiliers',  description: "Découvrez notre sélection de biens adaptés aux enseignants, répartis sur l'ensemble du territoire national.", order: 10, is_active: true },
        { section_name: 'filtre_titre',    title: 'Filtrer les programmes',      description: 'Tous · Villas · Parcelles · En cours · Disponible',                                                 order: 20, is_active: true },
        { section_name: 'badge_garantie',  title: 'Titre foncier garanti',       description: 'Tous nos programmes sont sécurisés par titre foncier individuel.',                                  order: 30, is_active: true },
        { section_name: 'cta',            title: 'Voir tous les programmes',     description: "Consultez l'ensemble de notre catalogue immobilier.",                                                order: 90, is_active: true },
      ],
      'parcelles_construction': [],
      'simulateur': [
        { section_name: 'hero',            title: 'Votre financement CBAO',      description: "Obtenez votre étude de financement CBAO. Contactez notre équipe pour les meilleures conditions.", order: 10, is_active: true },
        { section_name: 'taux_villa',      title: 'Taux préférentiel',           description: 'Financement CBAO négocié pour les villas (jusqu\'à 25 ans)',                                       order: 20, is_active: true },
        { section_name: 'taux_parcelle',   title: 'Taux préférentiel',           description: 'Financement CBAO négocié pour les parcelles (jusqu\'à 25 ans)',                                    order: 21, is_active: true },
        { section_name: 'disclaimer',      title: 'Simulation non contractuelle', description: "Ce simulateur est fourni à titre indicatif. Les conditions définitives sont fixées par la CBAO.", order: 90, is_active: true },
      ],
      'actualites': [
        { section_name: 'hero_titre',      title: 'Nos Actualités',              description: '',                                                                                                          order: 1,  is_active: true },
        { section_name: 'hero_sous_titre', title: 'Restez informé des dernières nouvelles, annonces et offres de CPI Immobilier et du programme CHUES.',  description: '', order: 2,  is_active: true },
        { section_name: 'hero_badge',      title: 'Actualités & Publications',   description: 'Libellé du badge dans la section hero',                                                                    order: 3,  is_active: true },
        { section_name: 'filtre_categories', title: 'Catégories',                description: "Toutes · Annonce · Actualité · Promotion · Événement · Mise à jour · Communiqué",                        order: 10, is_active: true },
        { section_name: 'empty_state',     title: 'Aucune actualité publiée',   description: 'Message affiché quand aucun article n\'est encore publié dans le back-office.',                             order: 20, is_active: true },
        { section_name: 'cta',            title: 'Inscrivez-vous dès maintenant', description: 'Déposez votre candidature pour accéder à nos programmes immobiliers réservés aux enseignants.',          order: 90, is_active: true },
      ],
    };
    return defaults[pageId] || [];
  };

  const handleInitializeDefaultContent = async () => {
    setIsInitializing(true);
    try {
      const defaultSections = getDefaultSectionsForPage(selectedPage);
      const existing = await pb.collection('pages_content').getFullList({
        filter: `page_name = "${selectedPage}"`, $autoCancel: false
      }).catch(() => []);
      const existingNames = new Set(existing.map(r => r.section_name));
      const missing = defaultSections.filter(d => !existingNames.has(d.section_name));

      for (const section of missing) {
        await pb.collection('pages_content').create({
          ...section, page_name: selectedPage
        }, { $autoCancel: false });
      }
      if (missing.length > 0) {
        toast.success(`${missing.length} section(s) ajoutée(s) pour cette page.`);
      } else {
        toast.info('Cette page est déjà complète — aucune section manquante.');
      }
      await fetchSections(selectedPage, false);
    } catch (error) {
      console.error("Erreur lors de l'initialisation:", error);
      toast.error("Erreur lors de l'initialisation du contenu par défaut.");
    } finally {
      setIsInitializing(false);
    }
  };

  // ── Dupliquer une section ─────────────────────────────────────────────────
  const handleDuplicate = async (section) => {
    try {
      const newSection = {
        page_name: selectedPage,
        section_name: section.section_name + '_copie',
        title: section.title + ' (copie)',
        description: section.description || '',
        image_url: section.image_url || '',
        order: section.order + 1,
        is_active: false,
      };
      await pb.collection('pages_content').create(newSection, { $autoCancel: false });
      toast.success('Section dupliquée (désactivée par défaut).');
      fetchSections(selectedPage, false);
    } catch (err) {
      toast.error('Erreur lors de la duplication.');
    }
  };

  // ── Filtered sections ─────────────────────────────────────────────────────
  const filteredSections = useMemo(() => {
    if (!searchQuery.trim()) return sections;
    const q = searchQuery.toLowerCase();
    return sections.filter(s =>
      s.section_name.toLowerCase().includes(q) ||
      (s.title || '').toLowerCase().includes(q) ||
      (s.description || '').toLowerCase().includes(q)
    );
  }, [sections, searchQuery]);

  const handleOpenForm = (section = null) => {
    if (section) {
      setEditingSection(section);
      setFormData({
        section_name: section.section_name,
        title: section.title,
        description: section.description || '',
        image_url: section.image_url || '',
        order: section.order || 0,
        is_active: section.is_active
      });
    } else {
      setEditingSection(null);
      setFormData({
        section_name: '',
        title: '',
        description: '',
        image_url: '',
        order: sections.length * 10,
        is_active: true
      });
    }
    setIsFormOpen(true);
  };

  const handleCloseForm = () => {
    setIsFormOpen(false);
    setEditingSection(null);
  };

  /* ── Upload image vers /hcgi/api/media/upload ───────────────────────── */
  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const MAX_MB = 10;
    if (file.size > MAX_MB * 1024 * 1024) {
      toast.error(`Image trop lourde (max ${MAX_MB} Mo)`);
      return;
    }

    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowed.includes(file.type)) {
      toast.error('Format non supporté. Utilisez JPEG, PNG ou WebP.');
      return;
    }

    setIsUploadingImage(true);
    try {
      const reader = new FileReader();
      const base64 = await new Promise((resolve, reject) => {
        reader.onload = e => resolve(e.target.result.split(',')[1]);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const res = await fetch('/hcgi/api/media/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${pb.authStore.token}` },
        body: JSON.stringify({ fileBase64: base64, mimeType: file.type, fileName: file.name }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Échec upload');

      setFormData(prev => ({ ...prev, image_url: data.url }));
      toast.success(`Image uploadée : ${data.url}`);
    } catch (err) {
      console.error('[upload]', err);
      toast.error(`Erreur upload : ${err.message}`);
    } finally {
      setIsUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleFormChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : (type === 'number' ? Number(value) : value)
    }));
  };

  const handleSwitchChange = (checked) => {
    setFormData(prev => ({ ...prev, is_active: checked }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.section_name.trim()) {
      toast.error("L'identifiant de section est obligatoire.");
      return;
    }
    // Title optional for image-only sections — fall back to section_name label
    const finalTitle = formData.title.trim() || formData.section_name;

    // Vérifier la session avant d'envoyer
    if (!pb.authStore.isValid) {
      toast.error("Session expirée — veuillez vous reconnecter.", { duration: 5000 });
      setTimeout(() => { window.location.href = '/connexion'; }, 2000);
      return;
    }

    setIsSubmitting(true);
    try {
      const dataToSave = {
        page_name:    selectedPage,
        section_name: formData.section_name.trim(),
        title:        finalTitle,
        description:  formData.description || '',
        image_url:    formData.image_url   || '',
        order:        Number(formData.order) || 0,
        is_active:    Boolean(formData.is_active),
      };

      if (editingSection) {
        await pb.collection('pages_content').update(editingSection.id, dataToSave, { $autoCancel: false });
        toast.success("Section mise à jour avec succès.");
      } else {
        await pb.collection('pages_content').create(dataToSave, { $autoCancel: false });
        toast.success("Nouvelle section ajoutée.");
      }

      handleCloseForm();
      fetchSections(selectedPage, false);
    } catch (error) {
      console.error("Erreur lors de la sauvegarde:", error);

      // Afficher le détail de l'erreur PocketBase
      const pbMsg = error?.response?.message || error?.data?.message || error?.message || '';
      const pbData = error?.response?.data || error?.data?.data || {};
      const fieldErrors = Object.entries(pbData)
        .map(([k, v]) => `${k}: ${v?.message || v}`)
        .join(' · ');

      if (error?.status === 401 || error?.status === 403) {
        toast.error("Non autorisé — vérifiez que vous êtes bien connecté en tant que SuperAdmin.", { duration: 6000 });
      } else if (error?.status === 400 && fieldErrors) {
        toast.error(`Validation échouée — ${fieldErrors}`, { duration: 8000 });
      } else if (pbMsg) {
        toast.error(`Erreur : ${pbMsg}`, { duration: 6000 });
      } else {
        toast.error("Erreur de sauvegarde — vérifiez votre connexion et réessayez.", { duration: 5000 });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmDelete = (section) => {
    setSectionToDelete(section);
    setIsDeleteDialogOpen(true);
  };

  const handleDelete = async () => {
    if (!sectionToDelete) return;

    try {
      await pb.collection('pages_content').delete(sectionToDelete.id, { $autoCancel: false });
      toast.success("Section supprimée avec succès.");
      fetchSections(selectedPage);
    } catch (error) {
      console.error("Erreur lors de la suppression:", error);
      toast.error("Impossible de supprimer cette section.");
    } finally {
      setIsDeleteDialogOpen(false);
      setSectionToDelete(null);
    }
  };

  const toggleSectionStatus = async (section) => {
    // Guard: session must be valid
    if (!pb.authStore.isValid) {
      toast.error("Session expirée — veuillez vous reconnecter.");
      setTimeout(() => { window.location.href = '/connexion'; }, 1500);
      return;
    }
    try {
      // Optimistic update
      setSections(prev => prev.map(s => s.id === section.id ? { ...s, is_active: !s.is_active } : s));
      await pb.collection('pages_content').update(
        section.id,
        {
          is_active: !section.is_active,
          /* include required fields so PocketBase never fails re-validation */
          page_name:    section.page_name,
          section_name: section.section_name,
          title:        section.title || '',
        },
        { $autoCancel: false }
      );
      toast.success(`Section ${!section.is_active ? 'activée' : 'désactivée'}.`);
    } catch (error) {
      // Revert on error
      setSections(prev => prev.map(s => s.id === section.id ? { ...s, is_active: section.is_active } : s));
      const msg = error?.response?.message || error?.message || 'Erreur inconnue';
      console.error('toggleSectionStatus error:', error);
      if (error?.status === 401 || error?.status === 403 || error?.status === 404) {
        toast.error("Non autorisé — vérifiez que vous êtes connecté en tant que superadmin.");
      } else {
        toast.error(`Erreur lors de la modification du statut : ${msg}`);
      }
    }
  };

  // ── Is this section primarily an image? ──────────────────────────────────
  const isImageSection = (s) => {
    const n = (s.section_name || '').toLowerCase();
    const h = getFieldHint(n) || '';
    return n.includes('image') || n.includes('banner') || n.includes('photo') ||
           n.includes('hero') || n.includes('gallery') || n === 'histoire' ||
           h.startsWith('📸');
  };

  // ── Quick-upload directly from card (saves image_url without opening modal) ─
  const handleQuickUpload = async (e, section) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) { toast.error('Image trop lourde (max 10 Mo)'); return; }
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowed.includes(file.type)) { toast.error('Format non supporté (JPEG · PNG · WebP)'); return; }

    setQuickUploadId(section.id);
    try {
      const reader = new FileReader();
      const base64 = await new Promise((resolve, reject) => {
        reader.onload = ev => resolve(ev.target.result.split(',')[1]);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const res  = await fetch('/hcgi/api/media/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${pb.authStore.token}` },
        body: JSON.stringify({ fileBase64: base64, mimeType: file.type, fileName: file.name }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Échec upload');

      // Patch the record directly
      await pb.collection('pages_content').update(section.id, {
        image_url:    data.url,
        page_name:    section.page_name,
        section_name: section.section_name,
        title:        section.title || section.section_name,
      }, { $autoCancel: false });

      toast.success(`Image mise à jour : ${data.url}`);
      setSections(prev => prev.map(s => s.id === section.id ? { ...s, image_url: data.url } : s));
    } catch (err) {
      toast.error(`Erreur upload : ${err.message}`);
    } finally {
      setQuickUploadId(null);
      e.target.value = '';
    }
  };

  const fieldHint = getFieldHint(formData.section_name);

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8">
      <Helmet>
        <title>Éditeur de contenu | SuperAdmin CPI</title>
      </Helmet>

      <div className="flex flex-col gap-4">
        {/* Top bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-[#280500] flex items-center gap-3">
              <FileEdit className="text-[#C8A96E]" />
              Éditeur de contenu
            </h1>
            <p className="text-muted-foreground mt-1">
              Toutes les sections visibles sur le site sont modifiables ici — les données sont chargées automatiquement.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              onClick={handleInitializeDefaultContent}
              disabled={isInitializing}
              variant="outline"
              className="border-blue-300 text-blue-700 hover:bg-blue-50"
              title="Créer les sections manquantes pour cette page"
            >
              {isInitializing
                ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Initialisation…</>
                : <><Sparkles className="mr-2 h-4 w-4" />Initialiser cette page</>
              }
            </Button>
            <Button
              onClick={handleSyncAllPages}
              disabled={isSyncingAll}
              variant="outline"
              className="border-[#C8A96E] text-[#C8A96E] hover:bg-[#C8A96E]/10"
              title="Synchronise toutes les pages du site en une seule fois"
            >
              {isSyncingAll
                ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Synchro… {syncProgress.done}/{syncProgress.total}</>
                : <><Globe className="mr-2 h-4 w-4" />Sync tout le site</>
              }
            </Button>
            <Button onClick={() => handleOpenForm()} className="bg-[#8B1A1A] hover:bg-[#6A1212] text-white">
              <Plus size={16} className="mr-2" />
              Ajouter une section
            </Button>
          </div>
        </div>

        {/* Page selector + search */}
        <div className="flex flex-col sm:flex-row gap-3">
          <Select value={selectedPage} onValueChange={setSelectedPage}>
            <SelectTrigger className="w-full sm:w-[280px] bg-white">
              <LayoutTemplate className="w-4 h-4 mr-2 text-muted-foreground" />
              <SelectValue placeholder="Sélectionner une page" />
            </SelectTrigger>
            <SelectContent>
              {/* ── Pages publiques principales ── */}
              <SelectGroup>
                <SelectLabel className="text-xs font-semibold text-muted-foreground uppercase tracking-wide px-2 py-1">🏠 Pages principales</SelectLabel>
                <SelectItem value="accueil">Accueil</SelectItem>
                <SelectItem value="apropos">À propos</SelectItem>
                <SelectItem value="contact">Contact</SelectItem>
                <SelectItem value="faq">FAQ</SelectItem>
                <SelectItem value="comment-ca-marche">Comment ça marche</SelectItem>
                <SelectItem value="actualites">Actualités — Blog</SelectItem>
              </SelectGroup>
              {/* ── Villas ── */}
              <SelectGroup>
                <SelectLabel className="text-xs font-semibold text-muted-foreground uppercase tracking-wide px-2 py-1">🏘 Villas</SelectLabel>
                <SelectItem value="villas">Villas — Catalogue</SelectItem>
                <SelectItem value="villa_F3">Villa F3 — 85 m²</SelectItem>
                <SelectItem value="villa_F4">Villa F4 RDC — 110 m²</SelectItem>
                <SelectItem value="villa_F4_R1">Villa F4 R+1 — 130 m²</SelectItem>
              </SelectGroup>
              {/* ── Parcelles ── */}
              <SelectGroup>
                <SelectLabel className="text-xs font-semibold text-muted-foreground uppercase tracking-wide px-2 py-1">📐 Parcelles</SelectLabel>
                <SelectItem value="parcelles">Parcelles — Catalogue</SelectItem>
                <SelectItem value="parcelles_construction">Parcelles + Construction</SelectItem>
              </SelectGroup>
              {/* ── Programmes ── */}
              <SelectGroup>
                <SelectLabel className="text-xs font-semibold text-muted-foreground uppercase tracking-wide px-2 py-1">📋 Programmes</SelectLabel>
                <SelectItem value="programmes">Programmes — Liste</SelectItem>
                <SelectItem value="programmes_catalog">Catalogue Programmes</SelectItem>
                <SelectItem value="programme_f0gkswy8jll1ptn">Programme Noolfagnick & Sipani</SelectItem>
              </SelectGroup>
              {/* ── Financement ── */}
              <SelectGroup>
                <SelectLabel className="text-xs font-semibold text-muted-foreground uppercase tracking-wide px-2 py-1">💳 Financement</SelectLabel>
                <SelectItem value="financement">Financement CBAO — Page principale</SelectItem>
                <SelectItem value="financement_cbao">CBAO — Décaissements villas</SelectItem>
                <SelectItem value="acquisition_cbao">CBAO — Acquisition parcelles</SelectItem>
                <SelectItem value="simulateur">Simulateur de financement</SelectItem>
              </SelectGroup>
              {/* ── Navigation globale ── */}
              <SelectGroup>
                <SelectLabel className="text-xs font-semibold text-muted-foreground uppercase tracking-wide px-2 py-1">🧭 Navigation globale</SelectLabel>
                <SelectItem value="header">Header — Navigation</SelectItem>
                <SelectItem value="footer">Footer — Liens & Légal</SelectItem>
              </SelectGroup>
              {/* ── Compte utilisateur ── */}
              <SelectGroup>
                <SelectLabel className="text-xs font-semibold text-muted-foreground uppercase tracking-wide px-2 py-1">👤 Compte utilisateur</SelectLabel>
                <SelectItem value="inscription">Page Inscription</SelectItem>
                <SelectItem value="connexion">Page Connexion</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>

          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Rechercher une section…"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-8 py-2 text-sm border border-input rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#C8A96E]/50"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {sections.length > 0 && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground shrink-0 self-center">
              <CheckCircle2 className="w-4 h-4 text-green-500" />
              {filteredSections.length !== sections.length
                ? `${filteredSections.length} / ${sections.length} sections`
                : `${sections.length} section${sections.length > 1 ? 's' : ''}`
              }
            </div>
          )}
        </div>

        {/* Sync progress bar */}
        {isSyncingAll && syncProgress.total > 0 && (
          <div className="rounded-lg border border-[#C8A96E]/30 bg-[#C8A96E]/5 p-3">
            <div className="flex items-center justify-between text-sm mb-2">
              <span className="font-medium text-[#8B1A1A]">Synchronisation en cours…</span>
              <span className="text-muted-foreground">{syncProgress.current}</span>
            </div>
            <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#C8A96E] rounded-full transition-all duration-300"
                style={{ width: `${(syncProgress.done / syncProgress.total) * 100}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-4">
          <Loader2 className="animate-spin text-[#C8A96E]" size={48} />
          <p className="text-muted-foreground text-sm">Chargement et synchronisation automatique des sections…</p>
        </div>
      ) : sections.length === 0 ? (
        <Card className="border-dashed border-2 bg-muted/30">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <AlertTriangle size={48} className="text-amber-400 mb-4" />
            <h3 className="text-xl font-bold text-foreground mb-2">Aucune section trouvée</h3>
            <p className="text-muted-foreground max-w-md mb-6">
              Cette page ne possède pas encore de contenu par défaut défini.<br />
              Utilisez <strong>"Sync tout le site"</strong> pour synchroniser toutes les pages, ou créez manuellement des sections.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Button onClick={() => handleOpenForm()} variant="outline" className="border-[#C8A96E] text-[#C8A96E] hover:bg-[#C8A96E]/10">
                <Plus size={16} className="mr-2" />
                Créer une section manuellement
              </Button>
              <Button
                onClick={handleSyncAllPages}
                disabled={isSyncingAll}
                className="bg-[#C8A96E] hover:bg-[#b3955d] text-white"
              >
                {isSyncingAll ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Globe className="mr-2 h-4 w-4" />}
                Sync tout le site
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : filteredSections.length === 0 ? (
        <Card className="border-dashed border-2 bg-muted/30">
          <CardContent className="flex flex-col items-center justify-center py-10 text-center">
            <Search size={32} className="text-muted-foreground/40 mb-3" />
            <p className="text-muted-foreground">Aucune section ne correspond à "<strong>{searchQuery}</strong>"</p>
            <Button variant="ghost" className="mt-3" onClick={() => setSearchQuery('')}>Effacer la recherche</Button>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* ── Image sections summary ── */}
          {(() => {
            const imgSections = filteredSections.filter(isImageSection);
            const withImg  = imgSections.filter(s => s.image_url).length;
            const noImg    = imgSections.filter(s => !s.image_url).length;
            if (imgSections.length === 0) return null;
            return (
              <div className="flex flex-wrap items-center gap-3 px-4 py-3 rounded-xl bg-blue-50 border border-blue-200 text-sm">
                <ImageIcon size={16} className="text-blue-600 shrink-0" />
                <span className="font-semibold text-blue-800">
                  {imgSections.length} section{imgSections.length > 1 ? 's' : ''} image sur cette page
                </span>
                {withImg > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-green-100 text-green-700 text-xs font-medium">
                    ✓ {withImg} avec image
                  </span>
                )}
                {noImg > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-orange-100 text-orange-700 text-xs font-medium">
                    ⚠ {noImg} sans image
                  </span>
                )}
                <span className="text-blue-600 text-xs">— Repérez les cartes bleues · Cliquez "Upload image" pour changer une photo</span>
              </div>
            );
          })()}

          <div className="grid gap-4">
          {filteredSections.map((section) => {
            const imgSection = isImageSection(section);
            const hasImage   = !!section.image_url;
            const isUploading = quickUploadId === section.id;
            const hint = getFieldHint(section.section_name);

            return (
              <Card key={section.id} className={`border-l-4 transition-all hover:shadow-md ${
                imgSection
                  ? (section.is_active ? 'border-l-blue-500' : 'border-l-blue-200 bg-muted/20')
                  : (section.is_active ? 'border-l-green-500' : 'border-l-gray-300 bg-muted/20')
              }`}>
                <CardContent className="p-5 flex flex-col md:flex-row gap-5 items-start md:items-center">

                  {/* ── Image thumbnail (left column for image sections) ── */}
                  {imgSection && (
                    <div className="shrink-0 w-28 h-20 rounded-xl overflow-hidden border-2 border-dashed border-border bg-muted/40 flex items-center justify-center relative group">
                      {hasImage ? (
                        <>
                          <img
                            src={section.image_url}
                            alt={section.title || section.section_name}
                            className="w-full h-full object-cover"
                            onError={e => { e.currentTarget.style.display = 'none'; }}
                          />
                          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <span className="text-white text-[10px] font-bold">Changer</span>
                          </div>
                        </>
                      ) : (
                        <div className="flex flex-col items-center gap-1 text-muted-foreground">
                          <ImageIcon size={20} className="opacity-40" />
                          <span className="text-[10px] font-medium">Pas d'image</span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* ── Text content ── */}
                  <div className="flex-1 space-y-2 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline" className="bg-[#F7F3EC] text-[#8B1A1A] border-[#8B1A1A]/20 font-mono text-xs">
                        {section.section_name}
                      </Badge>
                      {imgSection && (
                        <Badge className="bg-blue-100 text-blue-700 border-0 text-[10px]">
                          📸 Image
                        </Badge>
                      )}
                      <Badge className={section.is_active ? "bg-green-100 text-green-800 hover:bg-green-100 border-0" : "bg-gray-100 text-gray-500 border-0"}>
                        {section.is_active ? '● Visible' : '○ Masqué'}
                      </Badge>
                      <span className="text-xs text-muted-foreground font-mono bg-muted px-2 py-0.5 rounded">
                        #{section.order}
                      </span>
                    </div>

                    {section.title
                      ? <h3 className="text-base font-bold text-foreground leading-tight">{section.title}</h3>
                      : <h3 className="text-base font-medium text-muted-foreground italic leading-tight">— sans titre —</h3>
                    }

                    {section.description && (
                      <p className="text-muted-foreground text-sm line-clamp-2 leading-relaxed">{section.description}</p>
                    )}

                    {hasImage && (
                      <div className="flex items-center gap-2 text-xs text-blue-600 bg-blue-50 w-fit px-2 py-1 rounded">
                        <ImageIcon size={11} />
                        <span className="truncate max-w-[240px]">{section.image_url}</span>
                      </div>
                    )}

                    {imgSection && !hasImage && (
                      <div className="flex items-center gap-2 text-xs text-orange-600 bg-orange-50 border border-orange-200 w-fit px-2 py-1 rounded">
                        <AlertTriangle size={11} />
                        <span>Aucune image définie — utilisez "Upload" ou collez une URL via "Modifier"</span>
                      </div>
                    )}

                    {hint && (
                      <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded px-2 py-1 w-fit max-w-lg">
                        💡 {hint}
                      </p>
                    )}
                  </div>

                  {/* ── Actions ── */}
                  <div className="flex flex-col gap-2 shrink-0 w-full md:w-auto border-t md:border-t-0 pt-3 md:pt-0">
                    {/* Quick Upload for image sections */}
                    {imgSection && (
                      <label className="cursor-pointer w-full md:w-auto">
                        <input
                          type="file"
                          accept="image/jpeg,image/jpg,image/png,image/webp"
                          onChange={e => handleQuickUpload(e, section)}
                          className="sr-only"
                          disabled={isUploading}
                        />
                        <span className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border text-sm font-semibold transition-all w-full ${
                          isUploading
                            ? 'bg-blue-50 border-blue-200 text-blue-400 cursor-wait'
                            : 'bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100 cursor-pointer'
                        }`}>
                          {isUploading
                            ? <Loader2 size={14} className="animate-spin" />
                            : <Upload size={14} />}
                          {isUploading ? 'Upload...' : hasImage ? 'Remplacer l\'image' : 'Upload image'}
                        </span>
                      </label>
                    )}

                    <div className="flex items-center gap-2 justify-end">
                      <Switch
                        checked={section.is_active}
                        onCheckedChange={() => toggleSectionStatus(section)}
                        aria-label="Toggle status"
                      />
                      <Button variant="ghost" size="sm" onClick={() => handleDuplicate(section)} className="h-8 text-gray-500 hover:text-gray-700" title="Dupliquer">
                        <Copy size={14} />
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => handleOpenForm(section)} className="h-8 border-[#8B1A1A]/30 text-[#8B1A1A] hover:bg-[#8B1A1A]/5">
                        <Pencil size={14} className="mr-1.5" /> Modifier
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => confirmDelete(section)} className="h-8 text-destructive hover:text-destructive hover:bg-destructive/10">
                        <Trash2 size={14} />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
          </div>
        </>
      )}

      {/* Form Modal */}
      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingSection ? 'Modifier la section' : 'Ajouter une section'}</DialogTitle>
            <DialogDescription>
              Configurez le contenu pour la page {PAGES.find(p => p.id === selectedPage)?.label}.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-6 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Identifiant de section *</label>
                <Input
                  name="section_name"
                  value={formData.section_name}
                  onChange={editingSection ? undefined : handleFormChange}
                  readOnly={!!editingSection}
                  placeholder="ex: hero, about, cta..."
                  required
                  className={`font-mono text-sm ${editingSection ? 'bg-muted text-muted-foreground cursor-not-allowed' : ''}`}
                />
                <p className="text-xs text-muted-foreground">
                  {editingSection
                    ? '⚠ L\'identifiant ne peut pas être modifié après création.'
                    : 'Utilisé par le code pour identifier où placer ce contenu.'}
                </p>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Ordre d'affichage</label>
                <Input
                  name="order"
                  type="number"
                  value={formData.order}
                  onChange={handleFormChange}
                />
              </div>
            </div>

            {fieldHint && (
              <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                {fieldHint}
              </div>
            )}

            <div className="space-y-2">
              <label className="text-sm font-medium">Titre principal</label>
              <Input
                name="title"
                value={formData.title}
                onChange={handleFormChange}
                placeholder="Titre de la section (optionnel pour les sections image)"
              />
              <p className="text-xs text-muted-foreground">
                Pour les sections texte : champ obligatoire. Pour les sections image : peut rester vide.
              </p>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Description / Contenu</label>
              <Textarea
                name="description"
                value={formData.description}
                onChange={handleFormChange}
                placeholder="Texte détaillé de la section..."
                rows={5}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">URL de l'image (optionnel)</label>
              <div className="flex gap-2">
                <Input
                  name="image_url"
                  value={formData.image_url}
                  onChange={handleFormChange}
                  placeholder="https://... ou /images/mon-image.jpg"
                  className="flex-1"
                />
                <label className="cursor-pointer">
                  <input
                    type="file"
                    accept="image/jpeg,image/jpg,image/png,image/webp,image/gif"
                    onChange={handleImageUpload}
                    className="sr-only"
                  />
                  <span
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-border bg-muted text-sm font-medium hover:bg-accent transition-colors whitespace-nowrap"
                    title="Uploader une image sur le serveur"
                  >
                    {isUploadingImage
                      ? <Loader2 size={14} className="animate-spin" />
                      : <Upload size={14} />}
                    {isUploadingImage ? 'Upload...' : 'Uploader'}
                  </span>
                </label>
              </div>
              <p className="text-xs text-muted-foreground">
                Collez une URL existante <strong>ou</strong> cliquez sur "Uploader" pour envoyer un fichier directement depuis votre ordinateur (JPEG · PNG · WebP · max 10 Mo).
              </p>
              {formData.image_url && (
                <div className="mt-2 rounded-lg overflow-hidden border border-border bg-muted/30 max-h-36">
                  <img
                    src={formData.image_url}
                    alt="Aperçu"
                    className="w-full max-h-36 object-cover"
                    onError={e => { e.currentTarget.style.display = 'none'; }}
                  />
                </div>
              )}
            </div>

            <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg border border-border">
              <div className="space-y-0.5">
                <label className="text-sm font-medium">Statut d'activation</label>
                <p className="text-xs text-muted-foreground">Rendre cette section visible sur le site public.</p>
              </div>
              <Switch
                checked={formData.is_active}
                onCheckedChange={handleSwitchChange}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={handleCloseForm}>Annuler</Button>
              <Button type="submit" disabled={isSubmitting} className="bg-[#8B1A1A] hover:bg-[#6A1212] text-white">
                {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                Sauvegarder
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Êtes-vous absolument sûr ?</AlertDialogTitle>
            <AlertDialogDescription>
              Cette action est irréversible. Cela supprimera définitivement la section "{sectionToDelete?.title}" de la base de données.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default SuperAdminContentEditorPage;
