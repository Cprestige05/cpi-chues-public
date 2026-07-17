
import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import {
  ArrowLeft, User, MapPin, Briefcase, Home,
  Loader2, Save, ShoppingCart, Copy, Check
} from 'lucide-react';
import { toast } from 'sonner';
import pb from '@/lib/pocketbaseClient.js';
import ClientAvatar from '@/components/ClientAvatar.jsx';
import StatusBadge from '@/components/StatusBadge.jsx';
import DocumentPreview from '@/components/DocumentPreview.jsx';
import SendMessageModal from '@/components/SendMessageModal.jsx';

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { 
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue 
} from "@/components/ui/select";

const ClientDetailPage = () => {
  const { id } = useParams();
  const [client, setClient] = useState(null);
  const [actions, setActions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  // Editable fields
  const [status, setStatus] = useState('');
  const [internalNotes, setInternalNotes] = useState('');
  const [commercialId, setCommercialId] = useState('');
  const [copiedPhone, setCopiedPhone] = useState(false);

  const handleCopyPhone = (phone) => {
    navigator.clipboard.writeText(phone).then(() => {
      setCopiedPhone(true);
      toast.success("Numéro copié !");
      setTimeout(() => setCopiedPhone(false), 2000);
    }).catch(() => toast.error("Impossible de copier"));
  };

  useEffect(() => {
    const fetchClientData = async () => {
      try {
        const record = await pb.collection('registrations').getOne(id, { $autoCancel: false });
        setClient(record);
        setStatus(record.status || 'En attente');
        setInternalNotes(record.internalNotes || '');
        setCommercialId(record.commercialId || 'none');

        const actionsRecord = await pb.collection('registration_actions').getFullList({
          filter: `registrationId = "${id}"`,
          sort: '-created',
          $autoCancel: false
        });
        setActions(actionsRecord);
      } catch (error) {
        console.error("Error fetching client:", error);
        toast.error("Client introuvable");
      } finally {
        setLoading(false);
      }
    };

    fetchClientData();
  }, [id]);

  const handleSaveNotes = async () => {
    setSaving(true);
    try {
      await pb.collection('registrations').update(id, { internalNotes }, { $autoCancel: false });
      toast.success("Notes enregistrées");
    } catch (error) {
      toast.error("Erreur lors de l'enregistrement");
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (newStatus) => {
    setStatus(newStatus);
    try {
      await pb.collection('registrations').update(id, { status: newStatus }, { $autoCancel: false });
      await pb.collection('registration_actions').create({
        registrationId: id,
        actionType: 'status_changed',
        actionDescription: `Statut modifié vers: ${newStatus}`,
        performedBy: pb.authStore.model?.id
      }, { $autoCancel: false });
      
      toast.success("Statut mis à jour");
      
      // Refresh actions
      const actionsRecord = await pb.collection('registration_actions').getFullList({
        filter: `registrationId = "${id}"`,
        sort: '-created',
        $autoCancel: false
      });
      setActions(actionsRecord);
    } catch (error) {
      toast.error("Erreur lors de la mise à jour du statut");
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-[60vh]">
        <Loader2 className="animate-spin text-primary" size={48} />
      </div>
    );
  }

  if (!client) return null;

  return (
    <>
      <Helmet>
        <title>Détail Client | Admin CPI</title>
      </Helmet>

      <div className="p-6 max-w-7xl mx-auto space-y-8">
        {/* Page Title & Back Button */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Button variant="outline" size="icon" asChild className="shrink-0">
              <Link to="/admin/clients"><ArrowLeft size={18} /></Link>
            </Button>
            <div className="flex items-center gap-3">
              <ClientAvatar name={`${client.firstName} ${client.lastName}`} />
              <div>
                <h1 className="text-2xl font-bold text-foreground leading-none">
                  {client.firstName} {client.lastName}
                </h1>
                <p className="text-sm text-muted-foreground mt-1">IPN: {client.ipn}</p>
              </div>
            </div>
          </div>
          <StatusBadge status={status} className="text-sm px-3 py-1" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* LEFT COLUMN (60%) */}
          <div className="lg:col-span-7 space-y-6">
            
            {/* Identité */}
            <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
              <div className="bg-muted/50 px-6 py-4 border-b border-border flex items-center gap-2">
                <User size={18} className="text-primary" />
                <h2 className="font-bold text-card-foreground">Identité & Profession</h2>
              </div>
              <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Nom complet</p>
                  <p className="font-medium text-card-foreground">{client.firstName} {client.lastName}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Date de naissance</p>
                  <p className="font-medium text-card-foreground">{new Date(client.birthDate).toLocaleDateString('fr-FR')}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Niveau d'enseignement</p>
                  <p className="font-medium text-card-foreground">{client.teachingLevel}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Ancienneté</p>
                  <p className="font-medium text-card-foreground">{client.seniority}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Type de contrat</p>
                  <p className="font-medium text-card-foreground">{client.contractType}</p>
                </div>
              </div>
            </div>

            {/* Contact */}
            <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
              <div className="bg-muted/50 px-6 py-4 border-b border-border flex items-center gap-2">
                <MapPin size={18} className="text-primary" />
                <h2 className="font-bold text-card-foreground">Coordonnées</h2>
              </div>
              <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Email</p>
                  <p className="font-medium text-card-foreground break-all">{client.email}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Téléphone</p>
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-medium text-card-foreground">{client.phone}</p>
                    {client.phone && (
                      <button
                        type="button"
                        onClick={() => handleCopyPhone(client.phone)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-muted hover:bg-muted/80 text-xs text-muted-foreground transition-colors"
                        title="Copier le numéro"
                      >
                        {copiedPhone ? <Check size={12} className="text-green-600" /> : <Copy size={12} />}
                        {copiedPhone ? 'Copié' : 'Copier'}
                      </button>
                    )}
                  </div>
                  {client.phone && (
                    <a
                      href={`https://wa.me/${client.phone.replace(/\D/g, '')}?text=${encodeURIComponent(`Bonjour ${client.firstName}, je vous contacte de la part de l'équipe CPI Immobilier concernant votre dossier.`)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 mt-2 px-3 py-1.5 rounded-lg bg-green-500 hover:bg-green-600 text-white text-sm font-medium transition-colors"
                    >
                      <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                      WhatsApp
                    </a>
                  )}
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">WhatsApp</p>
                  <p className="font-medium text-card-foreground">{client.whatsapp || 'Non renseigné'}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Localisation</p>
                  <p className="font-medium text-card-foreground">{client.city}, {client.region} ({client.country})</p>
                </div>
              </div>
            </div>

            {/* Projet */}
            <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
              <div className="bg-muted/50 px-6 py-4 border-b border-border flex items-center gap-2">
                <Home size={18} className="text-primary" />
                <h2 className="font-bold text-card-foreground">Projet Immobilier</h2>
              </div>
              <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Programme choisi</p>
                  <p className="font-bold text-primary">{client.program}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Type de bien</p>
                  <p className="font-medium text-card-foreground">{client.propertyType}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Budget mensuel estimé</p>
                  <p className="font-medium text-card-foreground">{client.monthlyBudget?.toLocaleString('fr-FR')} XOF</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Mode de financement</p>
                  <p className="font-medium text-card-foreground">{client.financingMode}</p>
                </div>
              </div>
            </div>

            {/* Documents */}
            <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
              <div className="bg-muted/50 px-6 py-4 border-b border-border flex items-center gap-2">
                <Briefcase size={18} className="text-primary" />
                <h2 className="font-bold text-card-foreground">Documents uploadés</h2>
              </div>
              <div className="p-6 space-y-4">
                <DocumentPreview record={client} filename={client.idDocument} label="Pièce d'identité (CNI)" />
                <DocumentPreview record={client} filename={client.salarySlip} label="Bulletin de salaire" />
              </div>
            </div>

          </div>

          {/* RIGHT COLUMN (40%) */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* Actions Rapides */}
            <div className="bg-card rounded-xl border border-border shadow-sm p-6 space-y-4">
              <Button className="w-full gap-2">
                <ShoppingCart size={18} /> Créer une commande pour ce client
              </Button>
              <SendMessageModal client={client} />
            </div>

            {/* Statut & Assignation */}
            <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
              <div className="bg-muted/50 px-6 py-4 border-b border-border">
                <h2 className="font-bold text-card-foreground">Gestion du dossier</h2>
              </div>
              <div className="p-6 space-y-6">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-card-foreground">Statut du dossier</label>
                  <Select value={status} onValueChange={handleStatusChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Sélectionner un statut" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="En attente">En attente</SelectItem>
                      <SelectItem value="Approuvee">Approuvée</SelectItem>
                      <SelectItem value="Rejetee">Rejetée</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-bold text-card-foreground">Commercial assigné</label>
                  <Select value={commercialId} onValueChange={setCommercialId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Assigner un commercial" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Non assigné</SelectItem>
                      <SelectItem value="comm1">Amadou Diallo</SelectItem>
                      <SelectItem value="comm2">Fatou Sow</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* Notes Internes */}
            <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
              <div className="bg-muted/50 px-6 py-4 border-b border-border">
                <h2 className="font-bold text-card-foreground">Notes internes (Admin)</h2>
              </div>
              <div className="p-6 space-y-4">
                <Textarea 
                  rows={4} 
                  placeholder="Ajouter des notes sur ce client..." 
                  value={internalNotes}
                  onChange={(e) => setInternalNotes(e.target.value)}
                  className="resize-none"
                />
                <Button 
                  onClick={handleSaveNotes} 
                  disabled={saving}
                  variant="outline" 
                  className="w-full gap-2"
                >
                  {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                  Enregistrer les notes
                </Button>
              </div>
            </div>

            {/* Historique */}
            <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
              <div className="bg-muted/50 px-6 py-4 border-b border-border">
                <h2 className="font-bold text-card-foreground">Historique des actions</h2>
              </div>
              <div className="p-6">
                {actions.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">Aucun historique disponible.</p>
                ) : (
                  <div className="space-y-4 relative before:absolute before:inset-0 before:ml-2 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-border before:to-transparent">
                    {actions.map((action) => (
                      <div key={action.id} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                        <div className="flex items-center justify-center w-5 h-5 rounded-full border border-primary bg-background text-primary shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 shadow-sm z-10">
                          <div className="w-2 h-2 bg-primary rounded-full"></div>
                        </div>
                        <div className="w-[calc(100%-2rem)] md:w-[calc(50%-1.5rem)] p-4 rounded-xl border border-border bg-card shadow-sm">
                          <p className="text-sm font-medium text-card-foreground">{action.actionDescription}</p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {new Date(action.created).toLocaleString('fr-FR', {
                              day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
                            })}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

          </div>
        </div>
      </div>
    </>
  );
};

export default ClientDetailPage;
