
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Helmet } from 'react-helmet';
import { useAuth } from '@/contexts/AuthContext.jsx';
import pb from '@/lib/pocketbaseClient.js';
import {
  Loader2, ArrowLeft, Plus, Image as ImageIcon, Send, Construction,
  RefreshCw, HardHat, CheckCircle2, Clock, AlertCircle, Trash2, Search
} from 'lucide-react';
import { toast } from 'sonner';
import compressImage from '@/lib/compressImage.js';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';

// chantier_updates phase values (from PocketBase migration)
const PHASES = [
  { value: 'Fondations',  label: 'Fondations',     color: 'bg-blue-100 text-blue-800' },
  { value: 'Élévation',   label: 'Élévation',       color: 'bg-orange-100 text-orange-800' },
  { value: 'Toiture',     label: 'Toiture',         color: 'bg-purple-100 text-purple-800' },
  { value: 'Finitions',   label: 'Finitions',       color: 'bg-green-100 text-green-800' },
  { value: 'Livraison',   label: 'Livraison',       color: 'bg-emerald-100 text-emerald-800' },
];

const phaseColor = (phase) =>
  PHASES.find(p => p.value === phase)?.color || 'bg-slate-100 text-slate-800';

const EMPTY_FORM = {
  phase: 'Fondations',
  titre: '',
  description: '',
  pourcentage_avancement: 0,
  message_cpi: '',
  photos: [],
};

const AdminSuiviPage = () => {
  const { currentUser } = useAuth();

  // Orders list
  const [orders, setOrders]             = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [searchTerm, setSearchTerm]     = useState('');

  // Selected order + its updates
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [updates, setUpdates]             = useState([]);
  const [loadingUpdates, setLoadingUpdates] = useState(false);

  // Form
  const [formData, setFormData]   = useState(EMPTY_FORM);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef(null);

  // ─── Orders fetch ─────────────────────────────────────────────────────────
  const fetchOrders = useCallback(async () => {
    setLoadingOrders(true);
    try {
      // Fetch all orders that have any status indicating active project
      const records = await pb.collection('orders').getFullList({
        sort: '-created',
        $autoCancel: false,
      });
      setOrders(records);
    } catch (error) {
      console.error('Error fetching orders:', error);
      toast.error('Impossible de charger les chantiers.');
    } finally {
      setLoadingOrders(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  // ─── Updates fetch (per registration_id) ──────────────────────────────────
  const fetchUpdates = useCallback(async (registrationId) => {
    if (!registrationId) return;
    setLoadingUpdates(true);
    try {
      const records = await pb.collection('chantier_updates').getFullList({
        filter: `registration_id = "${registrationId}"`,
        sort: '-created',
        $autoCancel: false,
      });
      setUpdates(records);
    } catch (error) {
      console.error('Error fetching chantier updates:', error);
      toast.error('Impossible de charger l\'historique du chantier.');
    } finally {
      setLoadingUpdates(false);
    }
  }, []);

  const handleSelectOrder = (order) => {
    setSelectedOrder(order);
    fetchUpdates(order.registrationId);
    setFormData(EMPTY_FORM);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // ─── Real-time subscription ────────────────────────────────────────────────
  useEffect(() => {
    if (!selectedOrder?.registrationId) return;

    let unsub;
    pb.collection('chantier_updates').subscribe('*', (e) => {
      if (e.record.registration_id !== selectedOrder.registrationId) return;
      if (e.action === 'create') {
        setUpdates(prev => [e.record, ...prev]);
      } else if (e.action === 'update') {
        setUpdates(prev => prev.map(u => u.id === e.record.id ? e.record : u));
      } else if (e.action === 'delete') {
        setUpdates(prev => prev.filter(u => u.id !== e.record.id));
      }
    }).then(u => { unsub = u; }).catch(console.error);

    return () => {
      if (unsub) unsub();
      else pb.collection('chantier_updates').unsubscribe('*');
    };
  }, [selectedOrder?.registrationId]);

  // ─── File handling ─────────────────────────────────────────────────────────
  const handleFileChange = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length > 10) {
      toast.error('Maximum 10 photos par mise à jour.');
      e.target.value = '';
      return;
    }
    // Compress all images automatically before storing
    const compressedFiles = await Promise.all(files.map(f => compressImage(f)));
    setFormData(prev => ({ ...prev, photos: compressedFiles }));
  };

  // ─── Delete update ─────────────────────────────────────────────────────────
  const handleDelete = async (updateId) => {
    if (!window.confirm('Supprimer cette mise à jour ?')) return;
    try {
      await pb.collection('chantier_updates').delete(updateId, { $autoCancel: false });
      toast.success('Mise à jour supprimée.');
    } catch (e) {
      toast.error('Erreur lors de la suppression.');
    }
  };

  // ─── Submit ────────────────────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.titre.trim() || !formData.description.trim()) {
      toast.error('Veuillez remplir le titre et la description.');
      return;
    }
    if (!selectedOrder?.registrationId) {
      toast.error('Impossible de trouver le dossier associé à cette commande.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = new FormData();
      payload.append('registration_id', selectedOrder.registrationId);
      payload.append('titre', formData.titre);
      payload.append('description', formData.description);
      payload.append('phase', formData.phase);
      payload.append('pourcentage_avancement', String(formData.pourcentage_avancement));
      if (formData.message_cpi.trim()) {
        payload.append('message_cpi', formData.message_cpi);
      }
      formData.photos.forEach(file => payload.append('photos', file));

      await pb.collection('chantier_updates').create(payload, { $autoCancel: false });

      // Notify the client
      try {
        // Find userId from registrations
        const reg = await pb.collection('registrations').getOne(
          selectedOrder.registrationId, { $autoCancel: false }
        );
        if (reg?.userId) {
          await pb.collection('notifications').create({
            userId: reg.userId,
            title: '📸 Mise à jour chantier',
            message: `Nouvelle mise à jour : "${formData.titre}" — Avancement : ${formData.pourcentage_avancement}%`,
            type: 'info',
            isRead: false,
          }, { $autoCancel: false });
        }
      } catch (notifErr) {
        console.warn('Notification failed (non-blocking):', notifErr);
      }

      toast.success('Mise à jour publiée avec succès !');
      setFormData(EMPTY_FORM);
      if (fileInputRef.current) fileInputRef.current.value = '';

      // Refresh the list (subscription will also update but refresh ensures consistency)
      fetchUpdates(selectedOrder.registrationId);
    } catch (error) {
      console.error('Error creating chantier update:', error);
      toast.error('Erreur lors de la publication.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // ─── Filtered orders ───────────────────────────────────────────────────────
  const filteredOrders = orders.filter(order => {
    if (!searchTerm) return true;
    const s = searchTerm.toLowerCase();
    return (
      (order.clientName || '').toLowerCase().includes(s) ||
      (order.programName || '').toLowerCase().includes(s) ||
      (order.lotReference || '').toLowerCase().includes(s)
    );
  });

  // ─── Loading ───────────────────────────────────────────────────────────────
  if (loadingOrders) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // LIST VIEW
  // ═══════════════════════════════════════════════════════════════════════════
  if (!selectedOrder) {
    return (
      <div className="p-6 max-w-7xl mx-auto space-y-6">
        <Helmet><title>Suivi des Chantiers | Admin</title></Helmet>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Suivi de Chantier</h1>
            <p className="text-muted-foreground mt-1">
              Publiez des mises à jour de chantier visibles par chaque client.
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" size="icon" onClick={fetchOrders} title="Rafraîchir">
              <RefreshCw size={16} />
            </Button>
          </div>
        </div>

        {/* Search */}
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
          <Input
            placeholder="Rechercher client, programme..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>

        {filteredOrders.length === 0 ? (
          <Card className="border-dashed bg-muted/20">
            <CardContent className="flex flex-col items-center justify-center py-16 text-center">
              <Construction className="w-16 h-16 text-muted-foreground/30 mb-4" />
              <h3 className="text-lg font-bold text-foreground">
                {orders.length === 0 ? 'Aucune commande' : 'Aucun résultat'}
              </h3>
              <p className="text-muted-foreground text-sm mt-1">
                {orders.length === 0
                  ? "Aucune commande n'est disponible pour le suivi."
                  : 'Essayez de modifier votre recherche.'}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredOrders.map(order => (
              <Card
                key={order.id}
                className="hover:shadow-lg transition-shadow border-border overflow-hidden flex flex-col"
              >
                <CardHeader className="bg-muted/30 border-b border-border pb-4">
                  <CardTitle className="text-base font-bold text-foreground line-clamp-1">
                    {order.clientName || 'Client inconnu'}
                  </CardTitle>
                  <p className="text-sm text-muted-foreground mt-0.5 line-clamp-1">
                    {order.programName || 'Programme non spécifié'}
                  </p>
                </CardHeader>
                <CardContent className="p-5 flex-1 flex flex-col">
                  <div className="space-y-2 mb-5 flex-1 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Type</span>
                      <span className="font-medium capitalize">{order.type_bien?.replace('_', ' ') || '—'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Lot</span>
                      <Badge variant="outline" className="font-mono text-xs">{order.lotReference || 'N/A'}</Badge>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Statut</span>
                      <span className="font-medium text-xs">{order.status || '—'}</span>
                    </div>
                    {!order.registrationId && (
                      <div className="text-xs text-amber-600 flex items-center gap-1 pt-1">
                        <AlertCircle size={12} /> Pas de dossier lié
                      </div>
                    )}
                  </div>
                  <Button
                    onClick={() => handleSelectOrder(order)}
                    disabled={!order.registrationId}
                    className="w-full"
                    size="sm"
                  >
                    <HardHat size={14} className="mr-2" />
                    Gérer le suivi
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // DETAIL VIEW
  // ═══════════════════════════════════════════════════════════════════════════
  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <Helmet>
        <title>Suivi — {selectedOrder.clientName} | Admin</title>
      </Helmet>

      {/* Header */}
      <div className="flex items-center gap-4 bg-card p-4 rounded-xl shadow-sm border border-border">
        <Button variant="ghost" size="icon" onClick={() => setSelectedOrder(null)} className="shrink-0">
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-foreground truncate">{selectedOrder.clientName}</h1>
          <p className="text-sm text-muted-foreground truncate">
            {selectedOrder.programName} · {selectedOrder.type_bien?.replace('_', ' ')} · Lot {selectedOrder.lotReference || 'N/A'}
          </p>
        </div>
        <Button variant="ghost" size="icon" className="ml-auto shrink-0" onClick={() => fetchUpdates(selectedOrder.registrationId)}>
          <RefreshCw size={16} />
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

        {/* LEFT: Timeline */}
        <div className="lg:col-span-7 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-foreground">
              Historique ({updates.length})
            </h2>
          </div>

          {loadingUpdates ? (
            <div className="flex justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
            </div>
          ) : updates.length === 0 ? (
            <div className="bg-muted/20 border border-dashed border-border rounded-xl p-10 text-center text-muted-foreground">
              <Construction size={36} className="mx-auto mb-3 opacity-30" />
              <p>Aucune mise à jour publiée pour ce chantier.</p>
              <p className="text-sm mt-1">Utilisez le formulaire ci-contre pour publier la première.</p>
            </div>
          ) : (
            <div className="relative border-l-2 border-border ml-4 space-y-8 pb-4">
              {updates.map(update => (
                <div key={update.id} className="relative pl-8">
                  {/* Timeline dot */}
                  <div className={`absolute -left-[11px] top-1 w-5 h-5 rounded-full border-4 border-background shadow-sm bg-primary`} />

                  <Card className="border-border shadow-sm hover:shadow-md transition-shadow">
                    <CardContent className="p-5">
                      <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <Badge className={`text-xs border-none ${phaseColor(update.phase)}`}>
                              {update.phase}
                            </Badge>
                            <span className="text-xs text-muted-foreground">
                              {new Date(update.created).toLocaleDateString('fr-FR', {
                                day: 'numeric', month: 'long', year: 'numeric'
                              })}
                            </span>
                          </div>
                          <h3 className="text-base font-bold text-foreground">{update.titre}</h3>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10 shrink-0"
                          onClick={() => handleDelete(update.id)}
                        >
                          <Trash2 size={13} />
                        </Button>
                      </div>

                      <p className="text-sm text-muted-foreground whitespace-pre-wrap mb-4">{update.description}</p>

                      {/* Progress bar */}
                      <div className="mb-4">
                        <div className="flex justify-between text-xs font-medium mb-1">
                          <span className="text-muted-foreground">Avancement</span>
                          <span className="text-primary font-bold">{update.pourcentage_avancement}%</span>
                        </div>
                        <div className="w-full bg-muted rounded-full h-2">
                          <div
                            className="bg-primary h-2 rounded-full transition-all"
                            style={{ width: `${update.pourcentage_avancement}%` }}
                          />
                        </div>
                      </div>

                      {/* Message CPI */}
                      {update.message_cpi && (
                        <div className="bg-primary/5 border border-primary/10 rounded-lg p-3 mb-4">
                          <p className="text-sm text-primary italic">💬 {update.message_cpi}</p>
                        </div>
                      )}

                      {/* Photos */}
                      {update.photos && update.photos.length > 0 && (
                        <div className="grid grid-cols-3 gap-2 mt-2">
                          {update.photos.map((photo, i) => (
                            <a
                              key={i}
                              href={pb.files.getUrl(update, photo)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="block aspect-video overflow-hidden rounded-md border border-border hover:opacity-90 transition-opacity"
                            >
                              <img
                                src={pb.files.getUrl(update, photo, { thumb: '300x200' })}
                                alt={`Photo ${i + 1}`}
                                className="w-full h-full object-cover"
                              />
                            </a>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* RIGHT: Publish form */}
        <div className="lg:col-span-5">
          <div className="sticky top-24">
            <Card className="border-primary/20 shadow-md overflow-hidden">
              <CardHeader className="bg-gradient-to-r from-primary to-primary/80 text-primary-foreground p-5">
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <Plus size={18} /> Publier une mise à jour
                </CardTitle>
                <p className="text-xs opacity-80 mt-0.5">
                  Visible immédiatement par le client
                </p>
              </CardHeader>
              <CardContent className="p-5">
                <form onSubmit={handleSubmit} className="space-y-4">

                  {/* Phase */}
                  <div className="space-y-1">
                    <label className="text-sm font-medium text-foreground">Phase du chantier</label>
                    <select
                      value={formData.phase}
                      onChange={e => setFormData(prev => ({ ...prev, phase: e.target.value }))}
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                      required
                    >
                      {PHASES.map(p => (
                        <option key={p.value} value={p.value}>{p.label}</option>
                      ))}
                    </select>
                  </div>

                  {/* Titre */}
                  <div className="space-y-1">
                    <label className="text-sm font-medium text-foreground">Titre <span className="text-destructive">*</span></label>
                    <input
                      type="text"
                      value={formData.titre}
                      onChange={e => setFormData(prev => ({ ...prev, titre: e.target.value }))}
                      placeholder="Ex: Coulage des fondations terminé"
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                      required
                    />
                  </div>

                  {/* Description */}
                  <div className="space-y-1">
                    <label className="text-sm font-medium text-foreground">Description <span className="text-destructive">*</span></label>
                    <textarea
                      value={formData.description}
                      onChange={e => setFormData(prev => ({ ...prev, description: e.target.value }))}
                      placeholder="Détails des travaux réalisés..."
                      rows={3}
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-none"
                      required
                    />
                  </div>

                  {/* Pourcentage */}
                  <div className="space-y-1">
                    <label className="text-sm font-medium text-foreground">
                      Avancement — <span className="text-primary font-bold">{formData.pourcentage_avancement}%</span>
                    </label>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      step="5"
                      value={formData.pourcentage_avancement}
                      onChange={e => setFormData(prev => ({ ...prev, pourcentage_avancement: parseInt(e.target.value) }))}
                      className="w-full accent-primary"
                    />
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>0%</span><span>50%</span><span>100%</span>
                    </div>
                  </div>

                  {/* Message CPI (optional) */}
                  <div className="space-y-1">
                    <label className="text-sm font-medium text-foreground">
                      Message CPI <span className="text-muted-foreground font-normal">(optionnel)</span>
                    </label>
                    <input
                      type="text"
                      value={formData.message_cpi}
                      onChange={e => setFormData(prev => ({ ...prev, message_cpi: e.target.value }))}
                      placeholder="Message personnalisé pour le client..."
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  {/* Photos */}
                  <div className="space-y-1">
                    <label className="text-sm font-medium text-foreground">Photos du chantier (Max 10)</label>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full border-dashed border-2 text-muted-foreground hover:bg-muted/30 gap-2"
                    >
                      <ImageIcon size={16} />
                      {formData.photos.length > 0
                        ? `${formData.photos.length} photo(s) sélectionnée(s)`
                        : 'Ajouter des photos'}
                    </Button>
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileChange}
                      accept="image/jpeg,image/png,image/gif,image/webp"
                      multiple
                      className="hidden"
                    />
                    {formData.photos.length > 0 && (
                      <div className="flex gap-1 flex-wrap mt-1">
                        {formData.photos.map((f, i) => (
                          <span key={i} className="text-xs bg-muted px-2 py-0.5 rounded-full truncate max-w-[120px]">
                            {f.name}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full gap-2 mt-2"
                  >
                    {isSubmitting
                      ? <><Loader2 size={14} className="animate-spin" /> Publication en cours...</>
                      : <><Send size={14} /> Publier la mise à jour</>
                    }
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </div>

      </div>
    </div>
  );
};

export default AdminSuiviPage;
