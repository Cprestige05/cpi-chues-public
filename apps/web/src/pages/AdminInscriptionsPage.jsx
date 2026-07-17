
import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { toast } from 'sonner';
import { 
  Search, UserPlus, Eye, Loader2, AlertTriangle, Pencil
} from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import pb from '@/lib/pocketbaseClient.js';
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const BIENS_OFFICIELS = {
  'PARCELLE': { label: 'Parcelle viabilisée', surface: 225 },
  'F3': { label: 'Villa F3', surface: 84 },
  'F4': { label: 'Villa F4', surface: 99 },
  'F4_R1': { label: 'Villa F4 R+1', surface: 135 }
};

/**
 * PIPELINE_STEPS — Statuts officiels du Programme Enseignants (project_rules.md)
 * Comprend les nouveaux statuts officiels + les anciens pour rétrocompatibilité.
 */
const PIPELINE_STEPS = [
  // ─── Nouveaux statuts officiels ───────────────────────────────────────────
  { value: 'Prospect', label: 'Prospect', color: 'bg-gray-100 text-gray-700' },
  { value: 'Réservation initiée', label: 'Réservation initiée', color: 'bg-slate-100 text-slate-800' },
  { value: 'Documents manquants', label: 'Documents manquants', color: 'bg-orange-100 text-orange-800' },
  { value: 'Dossier complet', label: 'Dossier complet', color: 'bg-blue-100 text-blue-800' },
  { value: 'Dossier vérifié par CPI', label: 'Dossier vérifié par CPI', color: 'bg-indigo-100 text-indigo-800' },
  { value: 'Dossier déposé à la CBAO', label: 'Dossier déposé à la CBAO', color: 'bg-cyan-100 text-cyan-800' },
  { value: 'En analyse bancaire', label: 'En analyse bancaire', color: 'bg-teal-100 text-teal-800' },
  { value: 'Financement validé', label: 'Financement validé', color: 'bg-emerald-100 text-emerald-800' },
  { value: 'Premier décaissement reçu', label: 'Premier décaissement reçu', color: 'bg-lime-100 text-lime-800' },
  { value: 'Deuxième décaissement reçu', label: 'Deuxième décaissement reçu', color: 'bg-green-100 text-green-800' },
  { value: 'Troisième décaissement reçu', label: 'Troisième décaissement reçu', color: 'bg-green-200 text-green-900' },
  { value: 'Paiement complet reçu', label: 'Paiement complet reçu', color: 'bg-green-300 text-green-900' },
  { value: 'Terrain attribué', label: 'Terrain attribué', color: 'bg-yellow-100 text-yellow-800' },
  { value: 'Chantier démarré', label: 'Chantier démarré', color: 'bg-amber-100 text-amber-800' },
  { value: 'Gros œuvre terminé', label: 'Gros œuvre terminé', color: 'bg-orange-100 text-orange-800' },
  { value: 'Second œuvre terminé', label: 'Second œuvre terminé', color: 'bg-fuchsia-100 text-fuchsia-800' },
  { value: 'Livraison programmée', label: 'Livraison programmée', color: 'bg-purple-100 text-purple-800' },
  { value: 'Livré', label: 'Livré', color: 'bg-violet-100 text-violet-800' },
  // ─── Statuts héritage (rétrocompatibilité) ────────────────────────────────
  { value: 'Nouveau', label: 'Nouveau (ancien)', color: 'bg-slate-100 text-slate-600' },
  { value: 'En traitement', label: 'En traitement (ancien)', color: 'bg-blue-100 text-blue-600' },
  { value: 'Pré-approuvé', label: 'Pré-approuvé (ancien)', color: 'bg-indigo-100 text-indigo-600' },
  { value: 'Accord CBAO', label: 'Accord CBAO (ancien)', color: 'bg-teal-100 text-teal-600' },
  { value: 'Virement reçu — en vérification', label: 'Virement reçu — en vérification', color: 'bg-lime-100 text-lime-700' },
  { value: 'Contrat signé — documents déposés', label: 'Contrat signé — documents déposés', color: 'bg-emerald-100 text-emerald-700' },
  { value: 'Signé', label: 'Signé (ancien)', color: 'bg-green-100 text-green-700' },
  { value: 'Commande créée', label: 'Commande créée (ancien)', color: 'bg-fuchsia-100 text-fuchsia-700' },
  { value: 'Construction en cours', label: 'Construction en cours (ancien)', color: 'bg-purple-100 text-purple-700' },
  { value: 'Rejeté', label: 'Rejeté', color: 'bg-red-100 text-red-800' },
];

const STATUS_TRANSITIONS = {
  // Nouveaux statuts officiels
  'Prospect': ['Réservation initiée', 'Rejeté'],
  'Réservation initiée': ['Documents manquants', 'Dossier complet', 'Rejeté'],
  'Documents manquants': ['Dossier complet', 'Rejeté'],
  'Dossier complet': ['Dossier vérifié par CPI', 'Documents manquants', 'Rejeté'],
  'Dossier vérifié par CPI': ['Dossier déposé à la CBAO', 'Documents manquants'],
  'Dossier déposé à la CBAO': ['En analyse bancaire'],
  'En analyse bancaire': ['Financement validé', 'Rejeté'],
  'Financement validé': ['Premier décaissement reçu'],
  'Premier décaissement reçu': ['Deuxième décaissement reçu', 'Terrain attribué'],
  'Deuxième décaissement reçu': ['Troisième décaissement reçu'],
  'Troisième décaissement reçu': ['Paiement complet reçu'],
  'Paiement complet reçu': ['Terrain attribué', 'Chantier démarré'],
  'Terrain attribué': ['Chantier démarré'],
  'Chantier démarré': ['Gros œuvre terminé'],
  'Gros œuvre terminé': ['Second œuvre terminé'],
  'Second œuvre terminé': ['Livraison programmée'],
  'Livraison programmée': ['Livré'],
  'Livré': [],
  // Anciens statuts (rétrocompatibilité)
  'Nouveau': ['Réservation initiée', 'En traitement', 'Rejeté'],
  'En traitement': ['Dossier complet', 'Pré-approuvé', 'Rejeté'],
  'Pré-approuvé': ['Dossier déposé à la CBAO', 'Accord CBAO', 'Rejeté'],
  'Accord CBAO': ['Financement validé', 'Virement reçu — en vérification'],
  'Virement reçu — en vérification': ['Contrat signé — documents déposés', 'Financement validé'],
  'Contrat signé — documents déposés': ['Signé', 'Premier décaissement reçu'],
  'Signé': ['Commande créée', 'Terrain attribué'],
  'Commande créée': ['Chantier démarré', 'Construction en cours'],
  'Construction en cours': ['Gros œuvre terminé'],
  'Rejeté': ['Prospect', 'Nouveau'],
};

const AdminInscriptionsPage = () => {
  const location = useLocation();
  const basePath = location.pathname.startsWith('/superadmin') ? '/superadmin' : '/admin';
  const [registrations, setRegistrations] = useState([]);
  const [viewMode, setViewMode] = useState('table'); // 'table' | 'cards'
  const [commercials, setCommercials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Filters
  const [filters, setFilters] = useState({
    search: '', status: 'Tous', typologie: 'Tous'
  });

  // Modals state
  const [selectedReg, setSelectedReg] = useState(null);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [selectedCommercial, setSelectedCommercial] = useState('');
  
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState('');

  useEffect(() => {
    fetchData();
    fetchCommercials();

    try {
      pb.collection('registrations').subscribe('*', (e) => {
        if (e.action === 'create') {
          setRegistrations(prev => [e.record, ...prev]);
        } else if (e.action === 'update') {
          setRegistrations(prev => prev.map(r => r.id === e.record.id ? e.record : r));
        } else if (e.action === 'delete') {
          setRegistrations(prev => prev.filter(r => r.id !== e.record.id));
        }
      });
    } catch (err) {
      console.error("Subscription error:", err);
    }

    return () => {
      try {
        pb.collection('registrations').unsubscribe('*');
      } catch (err) {
        console.error("Unsubscribe error:", err);
      }
    };
  }, []);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const records = await pb.collection('registrations').getFullList({
        sort: '-created',
        expand: 'commercialId',
        $autoCancel: false
      });
      setRegistrations(records || []);
    } catch (err) {
      console.error("Error fetching registrations:", err);
      setError("Impossible de charger les inscriptions. Veuillez vérifier votre connexion.");
      toast.error("Erreur lors du chargement des inscriptions");
      setRegistrations([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchCommercials = async () => {
    try {
      const records = await pb.collection('users').getFullList({
        filter: 'role = "agent_commercial"',
        $autoCancel: false
      });
      setCommercials(records || []);
    } catch (err) {
      console.error("Error fetching commercials:", err);
      setCommercials([]);
    }
  };

  const handleAssign = async () => {
    if (!selectedCommercial) {
      toast.error("Veuillez sélectionner un agent");
      return;
    }
    try {
      // Try with commercialId first (standard field name used in expand)
      await pb.collection('registrations').update(selectedReg.id, {
        commercialId: selectedCommercial
      }, { $autoCancel: false });
      toast.success("Agent assigné avec succès");
      setIsAssignModalOpen(false);
      setSelectedCommercial('');
      fetchData();
    } catch (err) {
      console.error("Error assigning commercial:", err);
      const detail = err?.data?.message || err?.data?.commercialId?.message || err?.message || '';
      toast.error(`Erreur lors de l'assignation${detail ? ` : ${detail}` : ''}`);
    }
  };

  const handleStatusChange = async () => {
    if (!selectedStatus || selectedStatus === '__no_transition__') {
      toast.error("Veuillez sélectionner un statut");
      return;
    }
    try {
      await pb.collection('registrations').update(selectedReg.id, {
        status: selectedStatus
      }, { $autoCancel: false });

      if (selectedStatus === 'Commande créée') {
        try {
          await pb.collection('orders').create({
            registrationId: selectedReg.id,
            client_id: selectedReg.userId || '',
            status: 'EnCours',
            type_bien: selectedReg.typologie_choisie || '',
            programName: selectedReg.program || '',
            clientName: `${selectedReg.firstName || ''} ${selectedReg.lastName || ''}`.trim(),
            lotReference: 'TBD',
            surface: BIENS_OFFICIELS[selectedReg.typologie_choisie]?.surface || 0,
            totalPrice: 0,
            order_group_id: crypto.randomUUID(),
          }, { $autoCancel: false });
        } catch (orderErr) {
          console.warn("Commande déjà existante ou erreur création:", orderErr);
        }
      }

      toast.success("Statut mis à jour avec succès");
      setIsStatusModalOpen(false);
      fetchData();
    } catch (err) {
      console.error("Error updating status:", err);
      toast.error("Erreur lors de la mise à jour du statut");
    }
  };

  const getStatusBadgeColor = (status) => {
    const step = PIPELINE_STEPS.find(s => s.value === status);
    return step ? step.color : 'bg-gray-100 text-gray-800';
  };

  const getStatusBadge = (status) => {
    const colorClass = getStatusBadgeColor(status);
    return <Badge className={`${colorClass} border-none hover:${colorClass}`}>{status || 'Nouveau'}</Badge>;
  };

  const filteredRegistrations = registrations.filter(reg => {
    const matchSearch = (reg.firstName + ' ' + reg.lastName).toLowerCase().includes(filters.search.toLowerCase()) || 
                        reg.email?.toLowerCase().includes(filters.search.toLowerCase()) ||
                        reg.id.toLowerCase().includes(filters.search.toLowerCase());
    const matchStatus = filters.status === 'Tous' || reg.status === filters.status;
    const matchTypologie = filters.typologie === 'Tous' || reg.typologie_choisie === filters.typologie;
    
    return matchSearch && matchStatus && matchTypologie;
  });

  const getAvailableTransitions = (currentStatus) => {
    const transitions = STATUS_TRANSITIONS[currentStatus] || [];
    return PIPELINE_STEPS.filter(step => transitions.includes(step.value) || step.value === currentStatus);
  };

  return (
    <>
      <Helmet>
        <title>Inscriptions | Admin CPI</title>
      </Helmet>

      <div className="p-8 flex flex-col h-full">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Inscriptions</h1>
            <p className="text-muted-foreground mt-1">Gérez les demandes d'inscription au programme</p>
          </div>
        </div>

        {error && (
          <div className="mb-6 bg-destructive/10 border border-destructive/20 text-destructive p-4 rounded-xl flex items-center gap-3">
            <AlertTriangle size={20} />
            <p>{error}</p>
          </div>
        )}

        {/* Filters */}
        <div className="bg-card p-4 rounded-xl shadow-sm border border-border mb-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input 
              placeholder="Rechercher (Nom, Email, ID)..." 
              className="pl-9"
              value={filters.search}
              onChange={e => setFilters({...filters, search: e.target.value})}
            />
          </div>
          <Select value={filters.status} onValueChange={v => setFilters({...filters, status: v})}>
            <SelectTrigger><SelectValue placeholder="Statut" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="Tous">Tous les statuts</SelectItem>
              {PIPELINE_STEPS.map(step => (
                <SelectItem key={step.value} value={step.value}>{step.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={filters.typologie} onValueChange={v => setFilters({...filters, typologie: v})}>
            <SelectTrigger><SelectValue placeholder="Typologie" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="Tous">Toutes les typologies</SelectItem>
              {Object.entries(BIENS_OFFICIELS).map(([key, data]) => (
                <SelectItem key={key} value={key}>{data.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Mobile view toggle */}
        <div className="flex md:hidden gap-2 mb-4">
          <button onClick={() => setViewMode('table')} className={`px-3 py-1.5 rounded text-sm ${viewMode==='table' ? 'bg-primary text-white' : 'bg-muted text-foreground'}`}>Tableau</button>
          <button onClick={() => setViewMode('cards')} className={`px-3 py-1.5 rounded text-sm ${viewMode==='cards' ? 'bg-primary text-white' : 'bg-muted text-foreground'}`}>Cartes</button>
        </div>

        {/* Card view (mobile only) */}
        {viewMode === 'cards' && (
          <div className="grid gap-3 md:hidden">
            {(filteredRegistrations || []).slice(0, 50).map(reg => (
              <div key={reg.id} className="bg-card border border-border rounded-xl p-4">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <p className="font-semibold text-foreground">{reg.lastName} {reg.firstName}</p>
                    <p className="text-xs text-muted-foreground">{reg.email}</p>
                  </div>
                  {getStatusBadge(reg.status || 'Nouveau')}
                </div>
                <div className="flex items-center gap-2 flex-wrap mt-2">
                  <span className="text-xs bg-muted px-2 py-0.5 rounded">{BIENS_OFFICIELS[reg.typologie_choisie]?.label || '—'}</span>
                  <span className="text-xs bg-muted px-2 py-0.5 rounded">{new Date(reg.created).toLocaleDateString('fr-FR')}</span>
                </div>
                <div className="mt-3 flex gap-2">
                  <a href={`${basePath}/inscriptions/${reg.id}`} className="flex-1 text-center text-xs bg-primary text-white py-1.5 rounded-lg">Voir le dossier</a>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Table */}
        <div className={`bg-card rounded-xl shadow-sm border border-border flex-1 overflow-hidden flex flex-col ${viewMode === 'cards' ? 'hidden md:flex' : ''}`}>
          <div className="overflow-x-auto -mx-4 md:mx-0">
            <div className="min-w-[700px] px-4 md:px-0">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/50 text-muted-foreground font-medium border-b border-border">
                <tr>
                  <th className="p-4">Nom / Prénom</th>
                  <th className="p-4">Email</th>
                  <th className="p-4">Téléphone</th>
                  <th className="p-4">N° Accréditif CHUES</th>
                  <th className="p-4">Bien choisi</th>
                  <th className="p-4">Statut</th>
                  <th className="p-4">Date d'inscription</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {loading ? (
                  <tr><td colSpan={8} className="p-8 text-center"><Loader2 className="animate-spin mx-auto text-primary" /></td></tr>
                ) : filteredRegistrations.length === 0 ? (
                  <tr><td colSpan={8} className="p-8 text-center text-muted-foreground">Aucune inscription trouvée</td></tr>
                ) : (
                  filteredRegistrations.map(reg => {
                    const bienInfo = BIENS_OFFICIELS[reg.typologie_choisie];
                    const bienDisplay = bienInfo ? `${bienInfo.label} (${bienInfo.surface} m²)` : 'Non sélectionné';
                    const currentStatus = reg.status || 'Nouveau';

                    return (
                      <tr key={reg.id} className="hover:bg-muted/30 transition-colors">
                        <td className="p-4 font-medium">{reg.firstName} {reg.lastName}</td>
                        <td className="p-4">{reg.email || '-'}</td>
                        <td className="p-4">{reg.phone || '-'}</td>
                        <td className="p-4 font-mono text-xs">{reg.matricule_chues || '-'}</td>
                        <td className="p-4">{bienDisplay}</td>
                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            {getStatusBadge(currentStatus)}
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-7 w-7 text-muted-foreground hover:text-foreground"
                              title="Modifier le statut"
                              onClick={() => {
                                setSelectedReg(reg);
                                setSelectedStatus('');
                                setIsStatusModalOpen(true);
                              }}
                            >
                              <Pencil size={14} />
                            </Button>
                          </div>
                        </td>
                        <td className="p-4">{new Date(reg.created).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                        <td className="p-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button variant="ghost" size="icon" title="Assigner agent" onClick={() => { setSelectedReg(reg); setSelectedCommercial(reg.commercialId || ''); setIsAssignModalOpen(true); }}>
                              <UserPlus size={16} className="text-blue-600" />
                            </Button>
                            <Button variant="ghost" size="icon" title="Voir les détails" asChild>
                              <Link to={`${basePath}/inscriptions/${reg.id}`}>
                                <Eye size={16} className="text-primary" />
                              </Link>
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
            </div>
          </div>
        </div>
      </div>

      {/* Assign Agent Modal */}
      <Dialog open={isAssignModalOpen} onOpenChange={setIsAssignModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assigner un agent commercial</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <label className="text-sm font-medium mb-2 block">Sélectionner un agent</label>
            <Select value={selectedCommercial} onValueChange={setSelectedCommercial}>
              <SelectTrigger>
                <SelectValue placeholder="Choisir un agent..." />
              </SelectTrigger>
              <SelectContent>
                {commercials.map(c => (
                  <SelectItem key={c.id} value={c.id}>{c.name} ({c.email})</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAssignModalOpen(false)}>Annuler</Button>
            <Button onClick={handleAssign}>Assigner</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Update Status Modal */}
      <Dialog open={isStatusModalOpen} onOpenChange={setIsStatusModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Mettre à jour le statut</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p className="text-sm text-muted-foreground mb-4">
              Dossier : <strong className="text-foreground">{selectedReg?.firstName} {selectedReg?.lastName}</strong>
            </p>
            <label className="text-sm font-medium mb-2 block">Nouveau statut</label>
            <Select value={selectedStatus} onValueChange={setSelectedStatus}>
              <SelectTrigger>
                <SelectValue placeholder="Choisir un statut..." />
              </SelectTrigger>
              <SelectContent>
                {selectedReg && getAvailableTransitions(selectedReg.status || 'Nouveau').map(step => (
                  <SelectItem key={step.value} value={step.value}>{step.label}</SelectItem>
                ))}
                {selectedReg && getAvailableTransitions(selectedReg.status || 'Nouveau').length === 0 && (
                  <SelectItem value="__no_transition__" disabled>Aucune transition disponible</SelectItem>
                )}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground mt-3 leading-relaxed">
              Les statuts disponibles dépendent du cycle de vie officiel (ex: de "En traitement" vers "Pré-approuvé").
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsStatusModalOpen(false)}>Annuler</Button>
            <Button onClick={handleStatusChange}>Enregistrer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </>
  );
};

export default AdminInscriptionsPage;
