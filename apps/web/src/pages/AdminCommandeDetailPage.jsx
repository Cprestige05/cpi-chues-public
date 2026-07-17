
import React, { useState, useEffect, useCallback } from 'react';
import { Helmet } from 'react-helmet';
import { useParams, Link } from 'react-router-dom';
import { 
  ArrowLeft, 
  Loader2, 
  Landmark, 
  FileText, 
  AlertCircle, 
  Building2, 
  User, 
  MapPin, 
  HardHat, 
  MessageSquare,
  Download,
  Calendar
} from 'lucide-react';
import { toast } from 'sonner';
import pb from '@/lib/pocketbaseClient.js';

import { Button } from "@/components/ui/button.jsx";
import { Badge } from "@/components/ui/badge.jsx";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs.jsx";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table.jsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select.jsx";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card.jsx";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog.jsx";
import { Label } from "@/components/ui/label.jsx";

const AdminCommandeDetailPage = () => {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [updates, setUpdates] = useState([]);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [affecterLotOpen, setAffecterLotOpen] = useState(false);
  const [lotsDisponibles, setLotsDisponibles] = useState([]);
  const [selectedLotId, setSelectedLotId] = useState('');
  const [affectingLot, setAffectingLot] = useState(false);

  const fetchOrderDetails = useCallback(async () => {
    setLoading(true);
    try {
      const orderRecord = await pb.collection('orders').getOne(id, {
        expand: 'registrationId,client_id',
        $autoCancel: false
      });
      setOrder(orderRecord);

      // Fetch related data
      try {
        const [docsRes, updatesRes, messagesRes] = await Promise.all([
          pb.collection('documents_client').getFullList({ 
            filter: `order_id = "${id}"`, 
            sort: '-created', 
            $autoCancel: false 
          }).catch(() => []),
          pb.collection('construction_updates').getFullList({ 
            filter: `order_id = "${id}"`, 
            sort: '-created', 
            $autoCancel: false 
          }).catch(() => []),
          pb.collection('messages').getFullList({ 
            filter: `order_id = "${id}"`, 
            sort: '-created', 
            expand: 'sender',
            $autoCancel: false 
          }).catch(() => [])
        ]);
        
        setDocuments(docsRes);
        setUpdates(updatesRes);
        setMessages(messagesRes);
      } catch (err) {
        console.error("Erreur lors du chargement des données rattachées:", err);
      }

    } catch (error) {
      console.error("Error fetching order details:", error);
      toast.error("Erreur lors du chargement de la commande");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchOrderDetails();
  }, [fetchOrderDetails]);

  const handleStatusChange = async (newStatus) => {
    setUpdatingStatus(true);
    try {
      await pb.collection('orders').update(id, { status: newStatus }, { $autoCancel: false });
      setOrder({ ...order, status: newStatus });
      toast.success("Statut mis à jour avec succès");
    } catch (error) {
      console.error("Error updating status:", error);
      toast.error("Erreur lors de la mise à jour du statut");
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleOpenAffecterLot = async () => {
    setAffecterLotOpen(true);
    setSelectedLotId('');
    try {
      const lots = await pb.collection('biens').getFullList({
        filter: 'statut = "disponible"',
        $autoCancel: false
      });
      setLotsDisponibles(lots);
    } catch (err) {
      toast.error('Impossible de charger les lots disponibles');
    }
  };

  const handleConfirmAffecterLot = async () => {
    if (!selectedLotId) return;
    const lot = lotsDisponibles.find(l => l.id === selectedLotId);
    if (!lot) return;
    setAffectingLot(true);
    try {
      await pb.collection('orders').update(id, {
        lotReference: lot.numero_lot,
        surface: lot.surface,
        type_bien: lot.typologie,
        bien_id: lot.id
      }, { $autoCancel: false });
      await pb.collection('biens').update(lot.id, { statut: 'reserve' }, { $autoCancel: false });
      setOrder(prev => ({ ...prev, lotReference: lot.numero_lot, surface: lot.surface, type_bien: lot.typologie, bien_id: lot.id }));
      toast.success(`Lot ${lot.numero_lot} affecté avec succès`);
      setAffecterLotOpen(false);
    } catch (err) {
      toast.error("Erreur lors de l'affectation du lot");
    } finally {
      setAffectingLot(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'XOF', maximumFractionDigits: 0 }).format(amount || 0);
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="p-8 text-center max-w-md mx-auto mt-20">
        <AlertCircle className="w-12 h-12 text-destructive mx-auto mb-4 opacity-80" />
        <h2 className="text-2xl font-bold mb-2">Commande introuvable</h2>
        <p className="text-muted-foreground mb-6">La commande que vous recherchez n'existe pas ou a été supprimée.</p>
        <Button asChild><Link to="/admin/commandes">Retour aux commandes</Link></Button>
      </div>
    );
  }

  return (
    <div className="bg-slate-50 min-h-screen pb-20">
      <Helmet>
        <title>Détail Commande {order.id.substring(0, 8)} | Admin CPI</title>
      </Helmet>

      {/* Header */}
      <div className="bg-white border-b border-slate-200 px-6 py-4 sticky top-0 z-20 flex items-center gap-4 shadow-sm">
        <Button variant="ghost" size="icon" asChild className="shrink-0 hover:bg-slate-100">
          <Link to="/admin/commandes"><ArrowLeft size={20} /></Link>
        </Button>
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            Commande <span className="font-mono text-slate-500 text-lg">#{order.id.substring(0, 8).toUpperCase()}</span>
          </h1>
        </div>
      </div>

      <div className="p-6 max-w-6xl mx-auto space-y-6">
        
        {/* Summary Block */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 lg:p-8">
          <div className="flex flex-col md:flex-row justify-between gap-6">
            <div>
              <h2 className="text-2xl md:text-3xl font-bold text-slate-900 mb-2">{order.clientName}</h2>
              <div className="flex flex-wrap items-center gap-4 text-slate-600">
                <span className="flex items-center gap-1.5"><Building2 size={16} /> {order.programName}</span>
                <span className="text-slate-300">•</span>
                <span className="flex items-center gap-1.5"><MapPin size={16} /> Lot {order.lotReference}</span>
                <span className="text-slate-300">•</span>
                <span className="font-medium text-slate-900">{order.surface} m²</span>
              </div>
            </div>
            <div className="flex flex-col items-start md:items-end gap-2">
              <span className="text-sm font-medium text-slate-500 uppercase tracking-wider">Statut du dossier</span>
              <Select value={order.status} onValueChange={handleStatusChange} disabled={updatingStatus}>
                <SelectTrigger className="w-[180px] bg-slate-50 font-medium">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Commande créée">Commande créée</SelectItem>
                  <SelectItem value="Construction en cours">Construction en cours</SelectItem>
                  <SelectItem value="EnCours">En cours</SelectItem>
                  <SelectItem value="Suspendue">Suspendue</SelectItem>
                  <SelectItem value="Soldee">Soldée / Livrée</SelectItem>
                  <SelectItem value="Annulee">Annulée</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <Tabs defaultValue="details" className="w-full">
          <TabsList className="grid w-full grid-cols-2 md:grid-cols-4 max-w-3xl mb-8 bg-slate-200/50 p-1">
            <TabsTrigger value="details" className="rounded-md">Détails</TabsTrigger>
            <TabsTrigger value="documents" className="rounded-md">Documents</TabsTrigger>
            <TabsTrigger value="suivi" className="rounded-md">Suivi chantier</TabsTrigger>
            <TabsTrigger value="messages" className="rounded-md">Notifications</TabsTrigger>
          </TabsList>

          {/* TAB: DÉTAILS */}
          <TabsContent value="details" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              <Card className="border-slate-200 shadow-sm">
                <CardHeader className="bg-slate-50/50 border-b border-slate-100 pb-4">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Building2 className="w-5 h-5 text-slate-500" />
                    Informations du bien
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-6 space-y-4">
                  <div className="grid grid-cols-2 gap-y-4">
                    <div>
                      <p className="text-sm text-slate-500 mb-1">Programme</p>
                      <p className="font-medium text-slate-900">{order.programName}</p>
                    </div>
                    <div>
                      <p className="text-sm text-slate-500 mb-1">Référence du Lot</p>
                      {order.lotReference ? (
                        <Badge variant="outline" className="font-mono text-sm">{order.lotReference}</Badge>
                      ) : (
                        <Button size="sm" variant="outline" className="border-violet-400 text-violet-700 hover:bg-violet-50" onClick={handleOpenAffecterLot}>
                          <MapPin size={14} className="mr-1.5" /> Affecter un lot
                        </Button>
                      )}
                    </div>
                    <div>
                      <p className="text-sm text-slate-500 mb-1">Surface</p>
                      <p className="font-medium text-slate-900">{order.surface ? `${order.surface} m²` : '—'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-slate-500 mb-1">Prix de vente</p>
                      <p className="font-bold text-slate-900">{formatCurrency(order.totalPrice)}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-slate-200 shadow-sm">
                <CardHeader className="bg-slate-50/50 border-b border-slate-100 pb-4">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <User className="w-5 h-5 text-slate-500" />
                    Informations Client
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-6 space-y-4">
                  <div className="grid grid-cols-1 gap-y-4">
                    <div>
                      <p className="text-sm text-slate-500 mb-1">Nom complet</p>
                      <p className="font-medium text-slate-900">{order.clientName}</p>
                    </div>
                    <div>
                      <p className="text-sm text-slate-500 mb-1">Email</p>
                      <p className="text-slate-900">{order.expand?.client_id?.email || order.expand?.registrationId?.email || 'Non renseigné'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-slate-500 mb-1">Téléphone</p>
                      <p className="text-slate-900">{order.expand?.registrationId?.phone || 'Non renseigné'}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

            </div>

            <div className="bg-blue-50/80 rounded-xl p-6 border border-blue-100">
              <h3 className="font-bold text-blue-900 mb-2 flex items-center gap-2">
                <Landmark size={18} className="text-blue-600" /> Gestion du financement
              </h3>
              <p className="text-sm text-blue-800 leading-relaxed max-w-4xl">
                Le financement de cette commande est géré directement entre le client et l'institution financière partenaire. CPI se concentre exclusivement sur le suivi de la réalisation et la livraison finale du bien immobilier.
              </p>
            </div>
          </TabsContent>

          {/* TAB: DOCUMENTS */}
          <TabsContent value="documents">
            <Card className="border-slate-200 shadow-sm">
              <CardHeader className="border-b border-slate-100">
                <CardTitle>Documents du dossier</CardTitle>
                <CardDescription>Justificatifs (ex: virement), contrats et documents officiels liés à cette commande.</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader className="bg-slate-50/50">
                    <TableRow>
                      <TableHead className="w-[300px]">Titre du document</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Date d'ajout</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {documents.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={4} className="h-32 text-center text-slate-500">
                          <FileText className="w-8 h-8 mx-auto mb-3 text-slate-300" />
                          Aucun document n'a été rattaché à ce dossier.
                        </TableCell>
                      </TableRow>
                    ) : (
                      documents.map((doc) => (
                        <TableRow key={doc.id}>
                          <TableCell className="font-medium text-slate-900">{doc.title}</TableCell>
                          <TableCell>
                            <Badge variant="secondary" className="font-normal">{doc.type || 'Document'}</Badge>
                          </TableCell>
                          <TableCell className="text-slate-500">{formatDate(doc.created)}</TableCell>
                          <TableCell className="text-right">
                            {doc.file ? (
                              <Button size="sm" variant="outline" asChild className="gap-2">
                                <a href={pb.files.getUrl(doc, doc.file)} target="_blank" rel="noopener noreferrer">
                                  <Download className="w-4 h-4" />
                                  <span className="hidden sm:inline">Télécharger</span>
                                </a>
                              </Button>
                            ) : (
                              <span className="text-sm text-slate-400 italic">Fichier manquant</span>
                            )}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB: SUIVI CHANTIER */}
          <TabsContent value="suivi">
            <Card className="border-slate-200 shadow-sm">
              <CardHeader className="border-b border-slate-100">
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle>Journal de construction</CardTitle>
                    <CardDescription>Historique des mises à jour de l'avancement du chantier.</CardDescription>
                  </div>
                  <Button variant="outline" asChild>
                    <Link to="/admin/suivi">Gérer le suivi</Link>
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-6">
                {updates.length === 0 ? (
                  <div className="text-center py-12 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                    <HardHat className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                    <h3 className="text-lg font-medium text-slate-900 mb-1">Aucune mise à jour</h3>
                    <p className="text-sm text-slate-500">Le chantier n'a pas encore de journal d'avancement.</p>
                  </div>
                ) : (
                  <div className="relative border-l-2 border-slate-200 ml-4 space-y-8 pb-4">
                    {updates.map((update) => (
                      <div key={update.id} className="relative pl-8">
                        <div className="absolute -left-[9px] top-1 w-4 h-4 rounded-full border-2 border-white shadow-sm bg-blue-600" />
                        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
                          <div className="flex justify-between items-start mb-2">
                            <h4 className="font-bold text-slate-900">{update.titre || update.title}</h4>
                            <span className="text-xs text-slate-500 flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {formatDate(update.date_publication || update.created)}
                            </span>
                          </div>
                          <p className="text-sm text-slate-600 mb-4 whitespace-pre-wrap">{update.description}</p>
                          
                          {(update.pourcentage > 0 || update.progressPercent > 0) && (
                            <div className="space-y-1 mb-4">
                              <div className="flex justify-between text-xs font-medium text-slate-500">
                                <span>Avancement</span>
                                <span>{update.pourcentage || update.progressPercent}%</span>
                              </div>
                              <div className="w-full bg-slate-100 rounded-full h-1.5">
                                <div 
                                  className="bg-blue-600 h-1.5 rounded-full" 
                                  style={{ width: `${update.pourcentage || update.progressPercent}%` }}
                                />
                              </div>
                            </div>
                          )}

                          {update.photos && update.photos.length > 0 && (
                            <div className="flex gap-2 mt-3 overflow-x-auto pb-2">
                              {update.photos.map((photo, i) => (
                                <a 
                                  key={i} 
                                  href={pb.files.getUrl(update, photo)} 
                                  target="_blank" 
                                  rel="noopener noreferrer"
                                  className="shrink-0 w-24 h-24 rounded-lg overflow-hidden border border-slate-200"
                                >
                                  <img 
                                    src={pb.files.getUrl(update, photo)} 
                                    alt="Chantier" 
                                    className="w-full h-full object-cover hover:opacity-80 transition-opacity"
                                  />
                                </a>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB: MESSAGES */}
          <TabsContent value="messages">
            <Card className="border-slate-200 shadow-sm">
              <CardHeader className="border-b border-slate-100">
                <CardTitle>Notifications & Messages</CardTitle>
                <CardDescription>Communications envoyées au client concernant ce dossier.</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-slate-100">
                  {messages.length === 0 ? (
                    <div className="text-center py-16">
                      <MessageSquare className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                      <p className="text-slate-500">Aucun message n'a été échangé pour cette commande.</p>
                    </div>
                  ) : (
                    messages.map((msg) => {
                      const isAdmin = msg.sender === 'admin' || !msg.sender;
                      return (
                        <div key={msg.id} className="p-6 flex gap-4 hover:bg-slate-50/50 transition-colors">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${isAdmin ? 'bg-slate-900 text-white' : 'bg-blue-100 text-blue-700'}`}>
                            {isAdmin ? <Building2 className="w-5 h-5" /> : <User className="w-5 h-5" />}
                          </div>
                          <div className="flex-1">
                            <div className="flex justify-between items-baseline mb-1">
                              <span className="font-semibold text-slate-900">
                                {isAdmin ? 'CPI Immobilier' : order.clientName}
                              </span>
                              <span className="text-xs text-slate-500">{formatDate(msg.created)}</span>
                            </div>
                            <p className="text-slate-700 whitespace-pre-wrap text-sm">{msg.content || msg.message}</p>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

        </Tabs>
      </div>

      {/* Affecter un lot Dialog */}
      <Dialog open={affecterLotOpen} onOpenChange={setAffecterLotOpen}>
        <DialogContent className="sm:max-w-[460px]">
          <DialogHeader>
            <DialogTitle>Affecter un lot</DialogTitle>
            <DialogDescription>Sélectionnez un lot disponible à lier à cette commande.</DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-3">
            {lotsDisponibles.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-4">Aucun lot disponible pour le moment.</p>
            ) : (
              <div className="space-y-2">
                <Label>Lot disponible</Label>
                <Select value={selectedLotId} onValueChange={setSelectedLotId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionner un lot..." />
                  </SelectTrigger>
                  <SelectContent>
                    {lotsDisponibles.map(l => (
                      <SelectItem key={l.id} value={l.id}>
                        Lot {l.numero_lot} — {l.typologie} — {l.surface} m²
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAffecterLotOpen(false)}>Annuler</Button>
            <Button onClick={handleConfirmAffecterLot} disabled={affectingLot || !selectedLotId}>
              {affectingLot && <Loader2 className="animate-spin mr-2" size={16} />}
              Confirmer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminCommandeDetailPage;
