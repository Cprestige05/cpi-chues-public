
import React, { useState, useEffect, useCallback } from 'react';
import { Helmet } from 'react-helmet';
import {
  Plus, Search, Edit, Trash2, Eye, Image as ImageIcon,
  Loader2, AlertTriangle, CheckCircle2, AlertCircle, X, UploadCloud,
  ListPlus, Building2, Circle, GripVertical, ChevronUp, ChevronDown
} from 'lucide-react';
import { toast } from 'sonner';
import pb from '@/lib/pocketbaseClient.js';
import { isValidVideoUrl } from '@/lib/videoUtils.js';
import compressImage from '@/lib/compressImage.js';

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription
} from "@/components/ui/dialog";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

const REGIONS = [
  'Dakar', 'Thiès', 'Diourbel', 'Fatick', 'Kaolack', 'Kaffrine',
  'Tambacounda', 'Kédougou', 'Ziguinchor', 'Sédhiou', 'Kolda',
  'Saint-Louis', 'Louga', 'Matam'
];

const PROGRAM_TYPES = ['Parcelles', 'Villas', 'Parcelles et Villas', 'Programmes'];

const TYPOLOGIES = [
  { value: 'PARCELLE_225', label: 'Parcelle 225 m²', surface: 225 },
  { value: 'PARCELLE_200', label: 'Parcelle 200 m²', surface: 200 },
  { value: 'F3',    label: 'Villa F3 (85 m²)',    surface: 85  },
  { value: 'F4',    label: 'Villa F4 RDC (110 m²)', surface: 110 },
  { value: 'F4_R1', label: 'Villa F4 R+1 (130 m²)', surface: 130 },
];

const BIEN_STATUTS = [
  { value: 'disponible', label: 'Disponible' },
  { value: 'reserve', label: 'Réservé' },
  { value: 'vendu', label: 'Vendu' },
];

const formatCurrency = (amount) =>
  new Intl.NumberFormat('fr-SN', { style: 'currency', currency: 'XOF', maximumFractionDigits: 0 }).format(amount || 0);

const AdminProgrammesPage = ({ readOnly = false }) => {
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalItems, setTotalItems] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');

  // Modal States
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isArchiveOpen, setIsArchiveOpen] = useState(false);
  const [currentProgram, setCurrentProgram] = useState(null);
  const [savedProgram, setSavedProgram] = useState(null); // set after creation
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    titre: '',
    description_courte: '',
    description_complete: '',
    region: '',
    localisation: '',
    status: 'Bientôt disponible',
    type: 'Parcelles',
    surface_minimum: '',
    nombre_lots: '',
    superficie_totale: '',
    prix_minimum: '',
    date_debut: '',
    date_fin_prevue: '',
    amenities_text: '',
    features_text: '',
    video_1: '',
    video_2: '',
    mis_en_avant: false,
    image_couverture: null,
    galerie_photos: []
  });

  const [existingGallery, setExistingGallery] = useState([]);
  const [deletedPhotos, setDeletedPhotos] = useState([]);

  // Avantages — liste dynamique [{id, titre, desc, actif}]
  const [avantages, setAvantages] = useState([]);

  const parseFeaturesToAvantages = (raw) => {
    try {
      const arr = typeof raw === 'string' ? JSON.parse(raw) : raw;
      if (!Array.isArray(arr)) return [];
      return arr.map((f, i) =>
        typeof f === 'string'
          ? { id: Date.now() + i, titre: f, desc: '', actif: true }
          : { id: Date.now() + i, titre: f.titre || f.label || f.name || '', desc: f.desc || f.description || '', actif: f.actif !== false }
      );
    } catch { return []; }
  };

  const addAvantage = () => setAvantages(prev => [...prev, { id: Date.now(), titre: '', desc: '', actif: true }]);
  const removeAvantage = (id) => setAvantages(prev => prev.filter(a => a.id !== id));
  const updateAvantage = (id, field, val) => setAvantages(prev => prev.map(a => a.id === id ? { ...a, [field]: val } : a));
  const toggleAvantageActif = (id) => setAvantages(prev => prev.map(a => a.id === id ? { ...a, actif: !a.actif } : a));
  const moveAvantage = (id, dir) => setAvantages(prev => {
    const idx = prev.findIndex(a => a.id === id);
    if (idx < 0) return prev;
    const next = [...prev];
    const swap = dir === 'up' ? idx - 1 : idx + 1;
    if (swap < 0 || swap >= next.length) return prev;
    [next[idx], next[swap]] = [next[swap], next[idx]];
    return next;
  });

  // Biens (lots) State
  const [biens, setBiens] = useState([]);
  const [loadingBiens, setLoadingBiens] = useState(false);
  const [bienForm, setBienForm] = useState({
    numero_lot: '', typologie: 'PARCELLE_225', surface: '225', prix: '7300000', stock_disponible: '1', statut: 'disponible'
  });
  const [isAddingBien, setIsAddingBien] = useState(false);
  const [editingBienId, setEditingBienId] = useState(null);
  const [savingBien, setSavingBien] = useState(false);

  // The active programme id for lots management (currentProgram or freshly saved)
  const activeProgramId = currentProgram?.id || savedProgram?.id || null;
  const activeProgramRecord = currentProgram || savedProgram || null;

  const fetchPrograms = useCallback(async () => {
    setLoading(true);
    try {
      const filter = search ? `titre ~ "${search}" || localisation ~ "${search}"` : '';
      const result = await pb.collection('programs').getList(page, 10, {
        sort: '-created',
        filter,
        $autoCancel: false
      });
      setPrograms(result.items);
      setTotalItems(result.totalItems);
    } catch (error) {
      console.error("Error fetching programs:", error);
      toast.error("Erreur lors du chargement des programmes");
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    fetchPrograms();

    pb.collection('programs').subscribe('*', (e) => {
      if (e.action === 'create') {
        setPrograms(prev => [e.record, ...prev].slice(0, 10));
        setTotalItems(prev => prev + 1);
      } else if (e.action === 'update') {
        setPrograms(prev => prev.map(p => p.id === e.record.id ? e.record : p));
      } else if (e.action === 'delete') {
        setPrograms(prev => prev.filter(p => p.id !== e.record.id));
        setTotalItems(prev => Math.max(0, prev - 1));
      }
    });

    return () => {
      pb.collection('programs').unsubscribe('*');
    };
  }, [fetchPrograms]);

  const fetchBiens = useCallback(async (programId) => {
    if (!programId) return;
    setLoadingBiens(true);
    try {
      const res = await pb.collection('biens').getFullList({
        filter: `programId = "${programId}"`,
        sort: 'created',
        $autoCancel: false
      });
      setBiens(res);
    } catch (err) {
      console.error("Error fetching biens:", err);
    } finally {
      setLoadingBiens(false);
    }
  }, []);

  const handleOpenForm = (program = null) => {
    if (readOnly) return;
    setSavedProgram(null);
    setBiens([]);
    setIsAddingBien(false);
    setEditingBienId(null);
    setBienForm({ numero_lot: '', typologie: 'PARCELLE_225', surface: '225', prix: '7300000', stock_disponible: '1', statut: 'disponible' });

    if (program) {
      setFormData({
        titre: program.titre || '',
        description_courte: program.description_courte || '',
        description_complete: program.description_complete || '',
        region: program.region || '',
        localisation: program.localisation || '',
        status: program.status || 'Bientôt disponible',
        type: program.type || 'Parcelles',
        surface_minimum: program.surface_minimum || '',
        nombre_lots: program.nombre_lots || '',
        superficie_totale: program.superficie_totale || '',
        video_1: program.video_1 || '',
        video_2: program.video_2 || '',
        mis_en_avant: program.mis_en_avant || false,
        prix_minimum: program.prix_minimum || '',
        date_debut: program.date_debut ? program.date_debut.split(' ')[0] : '',
        date_fin_prevue: program.date_fin_prevue ? program.date_fin_prevue.split(' ')[0] : '',
        amenities_text: (() => { try { const a = typeof program.amenities === 'string' ? JSON.parse(program.amenities) : program.amenities; return Array.isArray(a) ? a.join('\n') : ''; } catch { return ''; } })(),
        features_text: '',
        image_couverture: null,
        galerie_photos: []
      });
      setAvantages(parseFeaturesToAvantages(program.features));
      setExistingGallery(program.galerie_photos || []);
      setDeletedPhotos([]);
      setCurrentProgram(program);
      fetchBiens(program.id);
    } else {
      setFormData({
        titre: '', description_courte: '', description_complete: '', region: '', localisation: '',
        status: 'Bientôt disponible', type: 'Parcelles', surface_minimum: '',
        nombre_lots: '', superficie_totale: '', video_1: '', video_2: '', mis_en_avant: false,
        prix_minimum: '', date_debut: '', date_fin_prevue: '', amenities_text: '', features_text: '',
        image_couverture: null, galerie_photos: []
      });
      setAvantages([]);
      setExistingGallery([]);
      setDeletedPhotos([]);
      setCurrentProgram(null);
    }
    setIsFormOpen(true);
  };

  const handleCloseForm = () => {
    setIsFormOpen(false);
    setCurrentProgram(null);
    setSavedProgram(null);
    setBiens([]);
    setIsAddingBien(false);
    setEditingBienId(null);
    setAvantages([]);
  };

  const handleGalleryChange = async (e) => {
    const files = Array.from(e.target.files);

    const totalPhotos = existingGallery.length - deletedPhotos.length + formData.galerie_photos.length + files.length;
    if (totalPhotos > 10) {
      toast.error("Vous ne pouvez pas avoir plus de 10 photos dans la galerie");
      return;
    }

    // Compress all images automatically
    const compressedFiles = await Promise.all(files.map(f => compressImage(f)));

    setFormData(prev => ({
      ...prev,
      galerie_photos: [...prev.galerie_photos, ...compressedFiles]
    }));
  };

  const removeNewPhoto = (index) => {
    setFormData(prev => ({
      ...prev,
      galerie_photos: prev.galerie_photos.filter((_, i) => i !== index)
    }));
  };

  const removeExistingPhoto = (filename) => {
    setDeletedPhotos(prev => [...prev, filename]);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (readOnly) return;

    // Validations
    if (!formData.titre || !formData.description_courte) {
      toast.error("Le titre et la description courte sont obligatoires");
      return;
    }
    if (!formData.region) {
      toast.error("La région est obligatoire");
      return;
    }
    if (!currentProgram && !formData.image_couverture) {
      toast.error("L'image de couverture est obligatoire pour un nouveau programme");
      return;
    }
    if ((formData.video_1 && !isValidVideoUrl(formData.video_1)) || (formData.video_2 && !isValidVideoUrl(formData.video_2))) {
      toast.error("Les URLs vidéo doivent être des liens YouTube ou Vimeo valides");
      return;
    }

    setIsSubmitting(true);

    try {
      const data = new FormData();
      data.append('titre', formData.titre);
      data.append('title', formData.titre); // legacy required field — keep in sync
      data.append('description_courte', formData.description_courte);
      data.append('description_complete', formData.description_complete);
      data.append('region', formData.region);
      data.append('localisation', formData.localisation);
      data.append('status', formData.status);
      // Only send type if it matches a known valid value (avoids PocketBase select validation error)
      if (PROGRAM_TYPES.includes(formData.type)) data.append('type', formData.type);
      data.append('mis_en_avant', formData.mis_en_avant);

      // Only append number fields when they have a value (empty string → PocketBase 400 error)
      if (formData.surface_minimum !== '') data.append('surface_minimum', formData.surface_minimum);
      if (formData.nombre_lots !== '') data.append('nombre_lots', formData.nombre_lots);
      if (formData.superficie_totale !== '') data.append('superficie_totale', formData.superficie_totale);

      if (formData.prix_minimum !== '') data.append('prix_minimum', formData.prix_minimum);
      if (formData.date_debut) data.append('date_debut', formData.date_debut);
      if (formData.date_fin_prevue) data.append('date_fin_prevue', formData.date_fin_prevue);
      if (formData.amenities_text.trim()) {
        const amenitiesArr = formData.amenities_text.split('\n').map(s => s.trim()).filter(Boolean);
        data.append('amenities', JSON.stringify(amenitiesArr));
      }
      // Avantages (features) — save as JSON array of objects
      const avantagesValides = avantages.filter(a => a.titre.trim());
      data.append('features', JSON.stringify(avantagesValides.map(a => ({ titre: a.titre.trim(), desc: a.desc.trim(), actif: a.actif }))));

      if (formData.video_1) data.append('video_1', formData.video_1);
      if (formData.video_2) data.append('video_2', formData.video_2);

      if (formData.image_couverture) {
        data.append('image_couverture', formData.image_couverture);
      }

      formData.galerie_photos.forEach(file => {
        data.append('galerie_photos', file);
      });

      deletedPhotos.forEach(filename => {
        data.append('galerie_photos-', filename);
      });

      if (currentProgram) {
        const updated = await pb.collection('programs').update(currentProgram.id, data, { $autoCancel: false });
        toast.success("Programme modifié avec succès");
        setCurrentProgram(updated);
        fetchBiens(updated.id);
      } else {
        const created = await pb.collection('programs').create(data, { $autoCancel: false });
        toast.success("Programme créé ! Vous pouvez maintenant ajouter les lots ci-dessous.");
        setSavedProgram(created);
        setCurrentProgram(null);
        fetchBiens(created.id);
        fetchPrograms();
      }
    } catch (error) {
      console.error("Error saving program:", error);
      console.error("Error status:", error?.status);
      console.error("Error data:", JSON.stringify(error?.data));

      // 413 = fichier(s) trop volumineux
      if (error?.status === 413) {
        toast.error("Les images sont trop lourdes. Réduisez la taille des photos (max ~40 Mo au total) et réessayez.");
      } else {
        // Extract as much detail as possible from PocketBase error response
        let detail = '';
        if (error?.data?.data && Object.keys(error.data.data).length > 0) {
          const fieldErrors = Object.entries(error.data.data)
            .map(([field, err]) => `${field}: ${err?.message || JSON.stringify(err)}`)
            .join(', ');
          if (fieldErrors) detail = fieldErrors;
        }
        if (!detail) {
          detail = error?.response?.message || error?.data?.message || error?.message || '';
        }
        const status = error?.status ? ` [${error.status}]` : '';
        toast.error(`Erreur lors de l'enregistrement${status}${detail ? ` : ${detail}` : ''}`);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Biens handlers ──────────────────────────────────────────────────────────

  const handleStartAddBien = () => {
    setBienForm({ numero_lot: '', typologie: 'PARCELLE_225', surface: '225', prix: '7300000', stock_disponible: '1', statut: 'disponible' });
    setEditingBienId(null);
    setIsAddingBien(true);
  };

  const handleStartEditBien = (bien) => {
    setBienForm({
      numero_lot: bien.numero_lot || '',
      typologie: bien.typologie || 'PARCELLE',
      surface: bien.surface !== undefined ? String(bien.surface) : '',
      prix: bien.prix !== undefined ? String(bien.prix) : '',
      stock_disponible: bien.stock_disponible !== undefined ? String(bien.stock_disponible) : '1',
      statut: bien.statut || 'disponible',
    });
    setEditingBienId(bien.id);
    setIsAddingBien(false);
  };

  const handleSaveBien = async () => {
    if (!activeProgramId) return;
    if (!bienForm.numero_lot) { toast.error("Le numéro de lot est obligatoire"); return; }
    if (!bienForm.prix) { toast.error("Le prix est obligatoire"); return; }

    setSavingBien(true);
    try {
      const payload = {
        programId: activeProgramId,
        numero_lot: bienForm.numero_lot,
        typologie: bienForm.typologie,
        surface: bienForm.surface ? Number(bienForm.surface) : 0,
        prix: Number(bienForm.prix),
        stock_disponible: bienForm.stock_disponible ? Number(bienForm.stock_disponible) : 1,
        statut: bienForm.statut,
      };

      if (editingBienId) {
        await pb.collection('biens').update(editingBienId, payload, { $autoCancel: false });
        toast.success("Lot mis à jour");
      } else {
        await pb.collection('biens').create(payload, { $autoCancel: false });
        toast.success("Lot ajouté");
      }
      setIsAddingBien(false);
      setEditingBienId(null);
      fetchBiens(activeProgramId);
    } catch (err) {
      console.error(err);
      let detail = '';
      if (err?.data?.data) {
        detail = Object.entries(err.data.data)
          .map(([f, e]) => `${f}: ${e?.message || JSON.stringify(e)}`)
          .join(', ');
      }
      if (!detail) detail = err?.response?.message || err?.data?.message || err?.message || '';
      toast.error(`Erreur lors de l'enregistrement du lot${detail ? ` : ${detail}` : ''}`);
    } finally {
      setSavingBien(false);
    }
  };

  const handleDeleteBien = async (id) => {
    if (!window.confirm("Supprimer ce lot ?")) return;
    try {
      await pb.collection('biens').delete(id, { $autoCancel: false });
      toast.success("Lot supprimé");
      fetchBiens(activeProgramId);
    } catch (err) {
      console.error(err);
      toast.error("Erreur lors de la suppression");
    }
  };

  const handleCancelBienForm = () => {
    setIsAddingBien(false);
    setEditingBienId(null);
    setBienForm({ numero_lot: '', typologie: 'PARCELLE_225', surface: '225', prix: '7300000', stock_disponible: '1', statut: 'disponible' });
  };

  // ── Archive handler ────────────────────────────────────────────────────────

  const handleArchive = async () => {
    if (!currentProgram || readOnly) return;
    setIsSubmitting(true);
    try {
      await pb.collection('programs').update(currentProgram.id, { status: 'Complet' }, { $autoCancel: false });
      toast.success("Programme archivé avec succès");
      setIsArchiveOpen(false);
    } catch (error) {
      console.error("Error archiving program:", error);
      toast.error("Erreur lors de l'archivage");
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'En commercialisation':
        return <Badge className="bg-emerald-500 hover:bg-emerald-600 text-white">En commercialisation</Badge>;
      case 'Bientôt disponible':
        return <Badge className="bg-amber-500 hover:bg-amber-600 text-white">Bientôt disponible</Badge>;
      case 'Complet':
        return <Badge variant="secondary" className="bg-slate-200 text-slate-700">Archivé</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getBienStatusBadge = (status) => {
    switch (status) {
      case 'disponible': return <Badge className="bg-emerald-500 text-white text-xs">Disponible</Badge>;
      case 'reserve': return <Badge className="bg-amber-500 text-white text-xs">Réservé</Badge>;
      case 'vendu': return <Badge className="bg-blue-500 text-white text-xs">Vendu</Badge>;
      default: return <Badge variant="outline" className="text-xs">{status}</Badge>;
    }
  };

  return (
    <div className="flex flex-col h-full">
      <Helmet>
        <title>Programmes Immobiliers | Admin CPI</title>
      </Helmet>

      {readOnly && (
        <div className="bg-amber-50 border-b border-amber-200 px-6 py-3 flex items-center gap-3 text-amber-800">
          <AlertCircle size={20} className="text-amber-600" />
          <p className="text-sm font-medium">Mode lecture seule — Contactez un Super Administrateur pour modifier les programmes.</p>
        </div>
      )}

      <div className="bg-white border-b border-border px-6 py-6 sticky top-0 z-20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Programmes Immobiliers</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Gérez votre catalogue de parcelles et villas ({totalItems} programmes)
          </p>
        </div>
        {!readOnly && (
          <Button onClick={() => handleOpenForm()} className="bg-primary hover:bg-primary/90 text-primary-foreground gap-2">
            <Plus size={18} /> Ajouter un programme
          </Button>
        )}
      </div>

      <div className="p-6 flex-1 flex flex-col">
        <div className="flex items-center justify-between mb-6 bg-white p-4 rounded-xl border border-border shadow-sm">
          <div className="relative w-full max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
            <Input
              placeholder="Rechercher un programme..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 bg-muted/50 border-transparent focus-visible:ring-primary"
            />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-border shadow-sm overflow-hidden flex-1 relative">
          {loading && (
            <div className="absolute inset-0 bg-white/60 backdrop-blur-sm z-10 flex items-center justify-center">
              <Loader2 className="animate-spin text-primary" size={32} />
            </div>
          )}

          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead className="w-[80px]">Image</TableHead>
                  <TableHead>Titre</TableHead>
                  <TableHead>Localisation</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead className="text-center">Mis en avant</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {programs.length === 0 && !loading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-12 text-muted-foreground">
                      Aucun programme trouvé.
                    </TableCell>
                  </TableRow>
                ) : (
                  programs.map((program) => (
                    <TableRow key={program.id} className="hover:bg-muted/30">
                      <TableCell>
                        {program.image_couverture ? (
                          <img
                            src={pb.files.getUrl(program, program.image_couverture, { thumb: '100x100' })}
                            alt={program.titre}
                            className="w-12 h-12 rounded-lg object-cover border border-border"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-lg bg-muted flex items-center justify-center text-muted-foreground border border-border">
                            <ImageIcon size={20} />
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="font-bold text-foreground">{program.titre}</TableCell>
                      <TableCell>
                        <div className="text-sm font-medium">{program.region}</div>
                        <div className="text-xs text-muted-foreground">{program.localisation}</div>
                      </TableCell>
                      <TableCell>{program.type}</TableCell>
                      <TableCell>{getStatusBadge(program.status)}</TableCell>
                      <TableCell className="text-center">
                        {program.mis_en_avant ? (
                          <CheckCircle2 className="inline-block text-emerald-500" size={20} />
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-primary" onClick={() => window.open(`/programmes/${program.id}`, '_blank')}>
                            <Eye size={18} />
                          </Button>
                          {!readOnly && (
                            <>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleOpenForm(program)}
                                className="text-muted-foreground hover:text-primary"
                              >
                                <Edit size={18} />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => { setCurrentProgram(program); setIsArchiveOpen(true); }}
                                className="text-muted-foreground hover:text-destructive"
                                disabled={program.status === 'Complet'}
                              >
                                <Trash2 size={18} />
                              </Button>
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          <div className="p-4 border-t border-border flex items-center justify-between bg-muted/10">
            <span className="text-sm text-muted-foreground">
              Affichage de {programs.length} sur {totalItems} programmes
            </span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>
                Précédent
              </Button>
              <Button variant="outline" size="sm" onClick={() => setPage(p => p + 1)} disabled={programs.length < 10}>
                Suivant
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* ── Programme Form Dialog ─────────────────────────────────────────── */}
      {!readOnly && (
        <Dialog open={isFormOpen} onOpenChange={(open) => { if (!open) handleCloseForm(); }}>
          <DialogContent className="max-w-5xl max-h-[92vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-2xl font-bold text-foreground">
                {currentProgram ? 'Modifier le programme' : savedProgram ? 'Programme créé — Gérez les lots' : 'Ajouter un programme'}
              </DialogTitle>
              <DialogDescription>
                {savedProgram && !currentProgram
                  ? 'Le programme a été créé. Ajoutez maintenant les parcelles et villas qui le composent.'
                  : 'Remplissez les informations ci-dessous pour configurer le programme immobilier.'
                }
              </DialogDescription>
            </DialogHeader>

            {/* Programme info form — hidden after creation if user just created it */}
            {!savedProgram && (
              <form onSubmit={handleFormSubmit} className="space-y-8 mt-4">
                <div className="space-y-4">
                  <h3 className="text-lg font-bold border-b border-border pb-2">1. Informations Générales</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="titre">Titre du programme *</Label>
                      <Input id="titre" required value={formData.titre} onChange={e => setFormData({...formData, titre: e.target.value})} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="status">Statut *</Label>
                      <Select value={formData.status} onValueChange={v => setFormData({...formData, status: v})}>
                        <SelectTrigger><SelectValue placeholder="Sélectionner un statut" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="En commercialisation">En commercialisation</SelectItem>
                          <SelectItem value="Bientôt disponible">Bientôt disponible</SelectItem>
                          <SelectItem value="Complet">Archivé / Complet</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2 md:col-span-2">
                      <Label htmlFor="description_courte">Description courte (max 500 caractères) *</Label>
                      <Input id="description_courte" required maxLength={500} value={formData.description_courte} onChange={e => setFormData({...formData, description_courte: e.target.value})} />
                    </div>
                    <div className="space-y-2 md:col-span-2">
                      <Label htmlFor="description_complete">Description complète</Label>
                      <Textarea id="description_complete" rows={4} value={formData.description_complete} onChange={e => setFormData({...formData, description_complete: e.target.value})} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="region">Région *</Label>
                      <Select value={formData.region} onValueChange={v => setFormData({...formData, region: v})}>
                        <SelectTrigger><SelectValue placeholder="Sélectionner une région" /></SelectTrigger>
                        <SelectContent>
                          {REGIONS.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="localisation">Ville / Localisation exacte *</Label>
                      <Input id="localisation" required value={formData.localisation} onChange={e => setFormData({...formData, localisation: e.target.value})} />
                    </div>
                    <div className="flex items-center space-x-2 md:col-span-2 bg-muted/30 p-4 rounded-lg border border-border">
                      <Switch id="mis_en_avant" checked={formData.mis_en_avant} onCheckedChange={c => setFormData({...formData, mis_en_avant: c})} />
                      <Label htmlFor="mis_en_avant" className="font-bold cursor-pointer">Mettre en avant sur la page d'accueil</Label>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-lg font-bold border-b border-border pb-2">2. Caractéristiques</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="type">Type de bien *</Label>
                      <Select value={formData.type} onValueChange={v => setFormData({...formData, type: v})}>
                        <SelectTrigger><SelectValue placeholder="Sélectionner le type" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Parcelles">Parcelles viabilisées</SelectItem>
                          <SelectItem value="Villas">Villas</SelectItem>
                          <SelectItem value="Parcelles et Villas">Parcelles et Villas</SelectItem>
                          <SelectItem value="Programmes">Programmes</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="surface_minimum">Surface minimum (m²)</Label>
                      <Input id="surface_minimum" type="number" min="0" value={formData.surface_minimum} onChange={e => setFormData({...formData, surface_minimum: e.target.value})} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="nombre_lots">Nombre total de lots</Label>
                      <Input id="nombre_lots" type="number" min="0" value={formData.nombre_lots} onChange={e => setFormData({...formData, nombre_lots: e.target.value})} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="superficie_totale">Superficie totale (Hectares)</Label>
                      <Input id="superficie_totale" type="number" min="0" step="0.1" value={formData.superficie_totale} onChange={e => setFormData({...formData, superficie_totale: e.target.value})} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="prix_minimum">Prix minimum (XOF)</Label>
                      <Input id="prix_minimum" type="number" min="0" step="50000" placeholder="ex: 3500000" value={formData.prix_minimum} onChange={e => setFormData({...formData, prix_minimum: e.target.value})} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="date_debut">Date de début du projet</Label>
                      <Input id="date_debut" type="date" value={formData.date_debut} onChange={e => setFormData({...formData, date_debut: e.target.value})} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="date_fin_prevue">Date de livraison prévue</Label>
                      <Input id="date_fin_prevue" type="date" value={formData.date_fin_prevue} onChange={e => setFormData({...formData, date_fin_prevue: e.target.value})} />
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-lg font-bold border-b border-border pb-2">2b. Infrastructures & Conditions d'accès</h3>
                  <p className="text-xs text-muted-foreground">Ces informations s'affichent sur la page publique du programme. Entrez <strong>une ligne par élément</strong>.</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="amenities_text">Équipements / Infrastructures</Label>
                      <p className="text-[11px] text-muted-foreground">Ex: Clinique, Lycée, Complexe sportif…</p>
                      <Textarea
                        id="amenities_text"
                        rows={8}
                        placeholder={"Clinique\nLycée\nCollège\nComplexe sportif\nCentre de Formation Professionnelle\nMarchés\nEspaces verts\nParkings publics"}
                        value={formData.amenities_text}
                        onChange={e => setFormData({...formData, amenities_text: e.target.value})}
                        className="font-mono text-xs"
                      />
                      <p className="text-[11px] text-muted-foreground">{formData.amenities_text.split('\n').filter(s => s.trim()).length} équipement(s)</p>
                    </div>
                    {/* ── Avantages du programme (dynamique) ── */}
                    <div className="space-y-3">
                      <div>
                        <Label>Avantages du programme</Label>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          Chaque avantage s'affiche sur la page publique dans la section "Nos avantages". Titre requis, description optionnelle.
                        </p>
                      </div>

                      {avantages.length === 0 && (
                        <p className="text-xs text-muted-foreground italic border border-dashed border-border rounded-lg px-4 py-3 text-center">
                          Aucun avantage pour l'instant — cliquez sur "Ajouter" pour commencer.
                        </p>
                      )}

                      <div className="space-y-2">
                        {avantages.map((av, idx) => (
                          <div key={av.id}
                            className={`flex gap-2 items-start rounded-xl border p-3 transition-colors ${av.actif ? 'border-border bg-background' : 'border-border/50 bg-muted/30 opacity-60'}`}>
                            {/* Ordre */}
                            <div className="flex flex-col gap-0.5 pt-1 shrink-0">
                              <button type="button" onClick={() => moveAvantage(av.id, 'up')} disabled={idx === 0}
                                className="p-0.5 rounded hover:bg-muted disabled:opacity-30" title="Monter">
                                <ChevronUp size={13}/>
                              </button>
                              <GripVertical size={13} className="text-muted-foreground mx-auto"/>
                              <button type="button" onClick={() => moveAvantage(av.id, 'down')} disabled={idx === avantages.length - 1}
                                className="p-0.5 rounded hover:bg-muted disabled:opacity-30" title="Descendre">
                                <ChevronDown size={13}/>
                              </button>
                            </div>
                            {/* Champs */}
                            <div className="flex-1 space-y-1.5 min-w-0">
                              <Input
                                placeholder="Titre de l'avantage *"
                                value={av.titre}
                                onChange={e => updateAvantage(av.id, 'titre', e.target.value)}
                                className="h-8 text-sm"
                              />
                              <Input
                                placeholder="Description courte (optionnelle)"
                                value={av.desc}
                                onChange={e => updateAvantage(av.id, 'desc', e.target.value)}
                                className="h-8 text-sm text-muted-foreground"
                              />
                            </div>
                            {/* Actions */}
                            <div className="flex flex-col gap-1 shrink-0 pt-0.5">
                              <button type="button" onClick={() => toggleAvantageActif(av.id)}
                                title={av.actif ? 'Désactiver' : 'Activer'}
                                className={`p-1 rounded-full transition-colors ${av.actif ? 'text-emerald-600 hover:bg-emerald-50' : 'text-muted-foreground hover:bg-muted'}`}>
                                {av.actif ? <CheckCircle2 size={16}/> : <Circle size={16}/>}
                              </button>
                              <button type="button" onClick={() => removeAvantage(av.id)}
                                className="p-1 rounded-full text-destructive hover:bg-destructive/10 transition-colors" title="Supprimer">
                                <Trash2 size={14}/>
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>

                      <Button type="button" variant="outline" size="sm" onClick={addAvantage}
                        className="w-full border-dashed">
                        <Plus size={14} className="mr-2"/> Ajouter un avantage
                      </Button>
                      <p className="text-[11px] text-muted-foreground">
                        {avantages.filter(a => a.actif && a.titre.trim()).length} avantage(s) actif(s) · {avantages.filter(a => !a.actif).length} désactivé(s)
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-lg font-bold border-b border-border pb-2">3. Médias</h3>
                  <div className="grid grid-cols-1 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="image_couverture">Image de couverture (JPG/PNG/WebP) {currentProgram ? '' : '*'}</Label>
                      <Input
                        id="image_couverture"
                        type="file"
                        accept="image/jpeg, image/png, image/webp"
                        onChange={async (e) => {
                          const file = e.target.files[0];
                          if (!file) return;
                          const compressed = await compressImage(file);
                          setFormData(prev => ({ ...prev, image_couverture: compressed }));
                        }}
                        className="cursor-pointer"
                      />
                      {currentProgram?.image_couverture && !formData.image_couverture && (
                        <div className="mt-2">
                          <img src={pb.files.getUrl(currentProgram, currentProgram.image_couverture, { thumb: '100x100' })} alt="Couverture" className="w-20 h-20 object-cover rounded-lg border border-border" />
                        </div>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label>Galerie Photos (Max 10 photos)</Label>
                      <div className="border-2 border-dashed border-border rounded-xl p-6 text-center bg-muted/10 hover:bg-muted/30 transition-colors relative">
                        <input
                          type="file"
                          multiple
                          accept="image/jpeg, image/png, image/webp"
                          onChange={handleGalleryChange}
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        />
                        <UploadCloud className="mx-auto h-8 w-8 text-muted-foreground mb-2" />
                        <p className="text-sm text-muted-foreground">Cliquez ou glissez des images ici pour les ajouter à la galerie</p>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-4 mt-4">
                        {existingGallery.filter(f => !deletedPhotos.includes(f)).map((filename, idx) => (
                          <div key={`ext-${idx}`} className="relative group aspect-square rounded-lg overflow-hidden border border-border">
                            <img src={pb.files.getUrl(currentProgram, filename, { thumb: '100x100' })} alt="Galerie" className="w-full h-full object-cover" />
                            <button type="button" onClick={() => removeExistingPhoto(filename)} className="absolute top-1 right-1 bg-black/50 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-destructive">
                              <X size={14} />
                            </button>
                          </div>
                        ))}
                        {formData.galerie_photos.map((file, idx) => (
                          <div key={`new-${idx}`} className="relative group aspect-square rounded-lg overflow-hidden border border-border">
                            <img src={URL.createObjectURL(file)} alt="Nouvelle" className="w-full h-full object-cover" />
                            <button type="button" onClick={() => removeNewPhoto(idx)} className="absolute top-1 right-1 bg-black/50 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-destructive">
                              <X size={14} />
                            </button>
                          </div>
                        ))}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        Total: {existingGallery.length - deletedPhotos.length + formData.galerie_photos.length} photo(s)
                      </p>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <Label>Vidéos du programme</Label>
                        <p className="text-[11px] text-muted-foreground mt-0.5">Liens YouTube ou Vimeo. Les vidéos s'affichent en grille sur la page publique.</p>
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-muted-foreground w-5 text-right shrink-0">1</span>
                          <Input id="video_1" type="url" placeholder="https://youtube.com/watch?v=... ou https://vimeo.com/..." value={formData.video_1} onChange={e => setFormData({...formData, video_1: e.target.value})} className="text-sm h-8" />
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-muted-foreground w-5 text-right shrink-0">2</span>
                          <Input id="video_2" type="url" placeholder="https://youtube.com/watch?v=... ou https://vimeo.com/..." value={formData.video_2} onChange={e => setFormData({...formData, video_2: e.target.value})} className="text-sm h-8" />
                        </div>
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        {[formData.video_1, formData.video_2].filter(Boolean).length} vidéo(s) renseignée(s)
                      </p>
                    </div>
                  </div>
                </div>

                <DialogFooter className="pt-6 border-t border-border">
                  <Button type="button" variant="outline" onClick={handleCloseForm}>
                    Annuler
                  </Button>
                  <Button type="submit" disabled={isSubmitting} className="bg-primary hover:bg-primary/90 text-primary-foreground">
                    {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {currentProgram ? 'Enregistrer les modifications' : 'Créer le programme'}
                  </Button>
                </DialogFooter>
              </form>
            )}

            {/* ── Lots (Biens) Section ───────────────────────────────────────── */}
            {activeProgramId && (
              <div className="mt-6 space-y-4">
                <div className="flex items-center justify-between border-b border-border pb-2">
                  <h3 className="text-lg font-bold flex items-center gap-2">
                    <Building2 size={20} className="text-primary" />
                    Gestion des lots — {activeProgramRecord?.titre}
                  </h3>
                  {!isAddingBien && !editingBienId && (
                    <Button size="sm" className="gap-2" onClick={handleStartAddBien}>
                      <ListPlus size={16} /> Ajouter un lot
                    </Button>
                  )}
                </div>

                {/* Add / Edit Bien Form */}
                {(isAddingBien || editingBienId) && (
                  <div className="bg-muted/30 border border-border rounded-xl p-4 space-y-3">
                    <p className="text-sm font-semibold text-foreground">
                      {editingBienId ? 'Modifier le lot' : 'Nouveau lot'}
                    </p>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                      <div className="space-y-1">
                        <Label className="text-xs">Numéro de lot *</Label>
                        <Input placeholder="ex: A-01" value={bienForm.numero_lot} onChange={e => setBienForm(p => ({...p, numero_lot: e.target.value}))} />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Typologie *</Label>
                        <Select value={bienForm.typologie} onValueChange={v => {
                          const t = TYPOLOGIES.find(x => x.value === v);
                          setBienForm(p => ({...p, typologie: v, surface: String(t?.surface || p.surface)}));
                        }}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {TYPOLOGIES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Surface (m²)</Label>
                        <Input type="number" min="0" placeholder="ex: 225" value={bienForm.surface} onChange={e => setBienForm(p => ({...p, surface: e.target.value}))} />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Prix (FCFA) *</Label>
                        <Input type="number" min="0" placeholder="ex: 5000000" value={bienForm.prix} onChange={e => setBienForm(p => ({...p, prix: e.target.value}))} />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Stock disponible</Label>
                        <Input type="number" min="0" value={bienForm.stock_disponible} onChange={e => setBienForm(p => ({...p, stock_disponible: e.target.value}))} />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Statut</Label>
                        <Select value={bienForm.statut} onValueChange={v => setBienForm(p => ({...p, statut: v}))}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {BIEN_STATUTS.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="flex gap-2 pt-1">
                      <Button size="sm" onClick={handleSaveBien} disabled={savingBien} className="bg-primary hover:bg-primary/90 text-primary-foreground">
                        {savingBien && <Loader2 className="mr-2 h-3 w-3 animate-spin" />}
                        {editingBienId ? 'Mettre à jour' : 'Ajouter le lot'}
                      </Button>
                      <Button size="sm" variant="outline" onClick={handleCancelBienForm}>Annuler</Button>
                    </div>
                  </div>
                )}

                {/* Biens Table */}
                {loadingBiens ? (
                  <div className="flex items-center justify-center py-8 text-muted-foreground">
                    <Loader2 className="animate-spin mr-2" size={20} /> Chargement des lots...
                  </div>
                ) : biens.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground text-sm border border-dashed border-border rounded-xl">
                    Aucun lot ajouté pour ce programme. Cliquez sur "Ajouter un lot" pour commencer.
                  </div>
                ) : (
                  <div className="border border-border rounded-xl overflow-hidden">
                    <Table>
                      <TableHeader className="bg-muted/30">
                        <TableRow>
                          <TableHead>Lot</TableHead>
                          <TableHead>Typologie</TableHead>
                          <TableHead>Surface</TableHead>
                          <TableHead>Prix</TableHead>
                          <TableHead>Stock</TableHead>
                          <TableHead>Statut</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {biens.map(bien => (
                          <TableRow key={bien.id} className={editingBienId === bien.id ? 'bg-primary/5' : ''}>
                            <TableCell className="font-bold">{bien.numero_lot}</TableCell>
                            <TableCell>{TYPOLOGIES.find(t => t.value === bien.typologie)?.label || bien.typologie}</TableCell>
                            <TableCell>{bien.surface ? `${bien.surface} m²` : '—'}</TableCell>
                            <TableCell className="font-medium">{formatCurrency(bien.prix)}</TableCell>
                            <TableCell>{bien.stock_disponible ?? '—'}</TableCell>
                            <TableCell>{getBienStatusBadge(bien.statut)}</TableCell>
                            <TableCell className="text-right">
                              <div className="flex items-center justify-end gap-1">
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary" onClick={() => handleStartEditBien(bien)}>
                                  <Edit size={15} />
                                </Button>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => handleDeleteBien(bien.id)}>
                                  <Trash2 size={15} />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                    <div className="p-3 bg-muted/10 border-t border-border text-xs text-muted-foreground">
                      {biens.length} lot(s) — {biens.filter(b => b.statut === 'disponible').length} disponible(s)
                    </div>
                  </div>
                )}

                {/* Edit programme again after creation */}
                {savedProgram && !currentProgram && (
                  <div className="pt-4 border-t border-border flex justify-between items-center">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setCurrentProgram(savedProgram);
                        setSavedProgram(null);
                        setFormData({
                          titre: savedProgram.titre || '',
                          description_courte: savedProgram.description_courte || '',
                          description_complete: savedProgram.description_complete || '',
                          region: savedProgram.region || '',
                          localisation: savedProgram.localisation || '',
                          status: savedProgram.status || 'Bientôt disponible',
                          type: savedProgram.type || 'Parcelles',
                          surface_minimum: savedProgram.surface_minimum || '',
                          nombre_lots: savedProgram.nombre_lots || '',
                          superficie_totale: savedProgram.superficie_totale || '',
                          video_1: savedProgram.video_1 || '',
                          video_2: savedProgram.video_2 || '',
                          mis_en_avant: savedProgram.mis_en_avant || false,
                          image_couverture: null,
                          galerie_photos: []
                        });
                        setAvantages(parseFeaturesToAvantages(savedProgram.features));
                        setExistingGallery(savedProgram.galerie_photos || []);
                        setDeletedPhotos([]);
                      }}
                    >
                      <Edit size={14} className="mr-2" /> Modifier les infos du programme
                    </Button>
                    <Button onClick={handleCloseForm}>
                      Terminer
                    </Button>
                  </div>
                )}
              </div>
            )}

            {/* Edit mode footer */}
            {currentProgram && activeProgramId && (
              <div className="pt-4 border-t border-border mt-4 flex justify-end">
                <Button variant="outline" onClick={handleCloseForm}>Fermer</Button>
              </div>
            )}
          </DialogContent>
        </Dialog>
      )}

      {/* ── Archive Dialog ─────────────────────────────────────────────────── */}
      {!readOnly && (
        <Dialog open={isArchiveOpen} onOpenChange={setIsArchiveOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-destructive">
                <AlertTriangle size={20} /> Archiver le programme
              </DialogTitle>
              <DialogDescription className="pt-4 text-base">
                Êtes-vous sûr de vouloir archiver le programme <strong>{currentProgram?.titre}</strong> ?
                Il n'apparaîtra plus sur le site public, mais ses données seront conservées dans l'historique.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="mt-6">
              <Button variant="outline" onClick={() => setIsArchiveOpen(false)}>Annuler</Button>
              <Button variant="destructive" onClick={handleArchive} disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Confirmer l'archivage
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};

export default AdminProgrammesPage;
