
import React, { useState, useEffect, useRef } from 'react';
import { Helmet } from 'react-helmet';
import { useNavigate } from 'react-router-dom';
import { 
  FileCheck, Upload, ExternalLink, CheckCircle2, 
  Clock, AlertCircle, Loader2, FileText, ShieldCheck
} from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

import pb from '@/lib/pocketbaseClient.js';
import apiServerClient from '@/lib/apiServerClient.js';
import { useAuth } from '@/contexts/AuthContext.jsx';

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";

const BIENS_OFFICIELS = {
  'PARCELLE': { label: 'Parcelle viabilisée', surface: 225 },
  'F3': { label: 'Villa F3', surface: 84 },
  'F4': { label: 'Villa F4', surface: 99 },
  'F4_R1': { label: 'Villa F4 R+1', surface: 135 }
};

const DOCUMENTS_OFFICIELS = [
  { id: 'contrat_reservation', label: 'Contrat de réservation', description: 'Contrat signé par les deux parties', type: 'contract' },
  { id: 'recu_paiement', label: 'Reçu de paiement', description: 'Reçu officiel de l\'apport initial', type: 'receipt' },
  { id: 'attestation_vente', label: 'Attestation de vente', description: 'Attestation officielle de vente', type: 'other' }
];

const SuperAdminDocumentsOfficielPage = () => {
  const { currentUser, isSuperAdmin } = useAuth();
  const navigate = useNavigate();
  
  const [dossiers, setDossiers] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [selectedDossier, setSelectedDossier] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [justificatif, setJustificatif] = useState(null);
  const [loadingJustificatif, setLoadingJustificatif] = useState(false);
  
  const [uploadedDocs, setUploadedDocs] = useState({});
  const [uploadingDocId, setUploadingDocId] = useState(null);
  const [validating, setValidating] = useState(false);

  const fileInputRefs = useRef({});

  useEffect(() => {
    if (!isSuperAdmin) {
      navigate('/');
      return;
    }
    fetchDossiers();
  }, [isSuperAdmin, navigate]);

  const fetchDossiers = async () => {
    setLoading(true);
    try {
      const records = await pb.collection('registrations').getFullList({
        filter: `status = "Virement reçu — en vérification" || status = "Contrat signé — documents déposés"`,
        sort: '-updated',
        $autoCancel: false
      });
      setDossiers(records);
    } catch (error) {
      console.error("Erreur lors du chargement des dossiers:", error);
      toast.error("Impossible de charger les dossiers en attente.");
    } finally {
      setLoading(false);
    }
  };

  const openDossierModal = async (dossier) => {
    setSelectedDossier(dossier);
    setUploadedDocs({});
    setIsModalOpen(true);
    setLoadingJustificatif(true);
    setJustificatif(null);

    try {
      // Fetch justificatif virement from documents_client or documents
      // First check documents_client for receipt type
      let justif = null;
      try {
        const clientDocs = await pb.collection('documents_client').getFullList({
          filter: `client_id = "${dossier.userId}" && type = "receipt"`,
          sort: '-created',
          $autoCancel: false
        });
        if (clientDocs.length > 0) justif = clientDocs[0];
      } catch (e) {
        console.log("No receipt in documents_client");
      }

      // Fallback to standard documents if not found
      if (!justif) {
        const stdDocs = await pb.collection('documents').getFullList({
          filter: `userId = "${dossier.userId}"`,
          sort: '-created',
          $autoCancel: false
        });
        justif = stdDocs.find(d => d.fileName.toLowerCase().includes('virement') || d.fileName.toLowerCase().includes('justificatif'));
      }

      setJustificatif(justif);
    } catch (error) {
      console.error("Erreur lors du chargement du justificatif:", error);
    } finally {
      setLoadingJustificatif(false);
    }
  };

  const handleFileUpload = async (e, docDef) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
      toast.error("Seuls les fichiers PDF sont acceptés pour les documents officiels.");
      return;
    }

    setUploadingDocId(docDef.id);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('client_id', selectedDossier.userId);
      formData.append('type', docDef.type);
      formData.append('title', docDef.label);
      formData.append('filename', file.name);
      formData.append('description', `Document officiel uploadé par SuperAdmin (${currentUser.id})`);

      const record = await pb.collection('documents_client').create(formData, { $autoCancel: false });
      
      setUploadedDocs(prev => ({
        ...prev,
        [docDef.id]: record
      }));
      
      toast.success(`${docDef.label} uploadé avec succès.`);
    } catch (error) {
      console.error(`Erreur lors de l'upload de ${docDef.label}:`, error);
      toast.error(`Échec de l'upload pour ${docDef.label}.`);
    } finally {
      setUploadingDocId(null);
      if (fileInputRefs.current[docDef.id]) {
        fileInputRefs.current[docDef.id].value = '';
      }
    }
  };

  const handleValidation = async () => {
    if (Object.keys(uploadedDocs).length < 3) {
      toast.error("Veuillez uploader les 3 documents officiels avant de valider.");
      return;
    }

    setValidating(true);
    try {
      // 1. Update registration status via API or direct PB update
      try {
        await apiServerClient.fetch(`/registrations/${selectedDossier.id}/transition`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ newStatus: 'Contrat signé — documents déposés' })
        });
      } catch (apiError) {
        console.warn("API transition failed, falling back to direct PocketBase update", apiError);
        await pb.collection('registrations').update(selectedDossier.id, {
          status: 'Contrat signé — documents déposés'
        }, { $autoCancel: false });
      }

      // 2. Create notification for the client
      await pb.collection('notifications').create({
        userId: selectedDossier.userId,
        title: 'Documents officiels disponibles',
        message: 'Vos documents officiels (contrat, reçu, attestation) ont été déposés dans votre espace.',
        type: 'success',
        isRead: false
      }, { $autoCancel: false });

      toast.success("Dossier validé avec succès ! Le client a été notifié.");
      setIsModalOpen(false);
      fetchDossiers();
    } catch (error) {
      console.error("Erreur lors de la validation:", error);
      toast.error("Une erreur est survenue lors de la validation du dossier.");
    } finally {
      setValidating(false);
    }
  };

  const allDocsUploaded = DOCUMENTS_OFFICIELS.every(doc => uploadedDocs[doc.id]);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <Helmet>
        <title>Documents Officiels | SuperAdmin CPI</title>
      </Helmet>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-3">
            <FileCheck className="text-[#C8A96E]" size={32} />
            Validation des Documents Officiels
          </h1>
          <p className="text-slate-500 mt-1">
            Gérez les dossiers en attente de validation suite à la réception du virement.
          </p>
        </div>
        <Badge className="bg-amber-100 text-amber-800 border-amber-200 text-sm px-4 py-1.5">
          {dossiers.length} dossier(s) en attente
        </Badge>
      </div>

      <Card className="border-slate-200 shadow-sm">
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 space-y-4">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : dossiers.length === 0 ? (
            <div className="p-12 text-center flex flex-col items-center">
              <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                <CheckCircle2 className="text-slate-400" size={32} />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-1">Aucun dossier en attente</h3>
              <p className="text-slate-500">Tous les dossiers ont été traités.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-600 font-medium border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-4">Client</th>
                    <th className="px-6 py-4">Bien choisi</th>
                    <th className="px-6 py-4">Date de changement</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {dossiers.map((dossier) => {
                    const bienInfo = dossier.typologie_choisie ? BIENS_OFFICIELS[dossier.typologie_choisie] : null;
                    return (
                      <tr key={dossier.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-4">
                          <div className="font-bold text-slate-900">{dossier.firstName} {dossier.lastName}</div>
                          <div className="text-slate-500 text-xs">{dossier.email}</div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="font-medium text-slate-700">
                            {bienInfo ? bienInfo.label : dossier.typologie_choisie || 'Non spécifié'}
                          </div>
                          {bienInfo && <div className="text-slate-500 text-xs">{bienInfo.surface} m²</div>}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2 text-slate-600">
                            <Clock size={14} />
                            {format(new Date(dossier.updated), 'dd MMM yyyy à HH:mm', { locale: fr })}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <Button 
                            onClick={() => openDossierModal(dossier)}
                            className="bg-[#3A0E14] hover:bg-[#3A0E14]/90 text-white"
                          >
                            Traiter ce dossier
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* DETAIL MODAL */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="text-[#C8A96E]" />
              Traitement du dossier
            </DialogTitle>
          </DialogHeader>

          {selectedDossier && (
            <div className="space-y-8 py-4">
              
              {/* Client Info Summary */}
              <div className="bg-slate-50 p-4 rounded-lg border border-slate-100 flex flex-wrap gap-6">
                <div>
                  <p className="text-xs text-slate-500 uppercase font-bold tracking-wider mb-1">Client</p>
                  <p className="font-medium text-slate-900">{selectedDossier.firstName} {selectedDossier.lastName}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 uppercase font-bold tracking-wider mb-1">Email</p>
                  <p className="font-medium text-slate-900">{selectedDossier.email}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 uppercase font-bold tracking-wider mb-1">Téléphone</p>
                  <p className="font-medium text-slate-900">{selectedDossier.phone}</p>
                </div>
              </div>

              {/* Section A: Justificatif Virement */}
              <div className="space-y-3">
                <h3 className="text-lg font-bold text-slate-900 border-b pb-2">1. Vérification du virement</h3>
                {loadingJustificatif ? (
                  <div className="flex items-center gap-3 text-slate-500 p-4 bg-slate-50 rounded-lg">
                    <Loader2 className="animate-spin" size={20} /> Recherche du justificatif...
                  </div>
                ) : justificatif ? (
                  <div className="flex items-center justify-between p-4 bg-green-50 border border-green-200 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-green-100 text-green-600 rounded-full flex items-center justify-center">
                        <FileText size={20} />
                      </div>
                      <div>
                        <p className="font-bold text-green-900">Justificatif de virement reçu</p>
                        <p className="text-xs text-green-700">
                          Uploadé le {format(new Date(justificatif.created), 'dd/MM/yyyy HH:mm')}
                        </p>
                      </div>
                    </div>
                    <Button asChild variant="outline" className="border-green-300 text-green-800 hover:bg-green-100">
                      <a href={pb.files.getUrl(justificatif, justificatif.file || justificatif.pdf_url)} target="_blank" rel="noopener noreferrer">
                        Voir le justificatif <ExternalLink size={14} className="ml-2" />
                      </a>
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-center gap-3 p-4 bg-amber-50 border border-amber-200 rounded-lg text-amber-800">
                    <AlertCircle size={20} className="text-amber-600 shrink-0" />
                    <p className="text-sm">Aucun justificatif de virement trouvé pour ce client. Assurez-vous que le virement a bien été reçu avant de continuer.</p>
                  </div>
                )}
              </div>

              {/* Section B: Upload Documents Officiels */}
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-slate-900 border-b pb-2">2. Dépôt des documents officiels</h3>
                <p className="text-sm text-slate-500 mb-4">Veuillez uploader les 3 documents requis au format PDF pour finaliser le dossier.</p>
                
                <div className="grid gap-4">
                  {DOCUMENTS_OFFICIELS.map((docDef) => {
                    const isUploaded = !!uploadedDocs[docDef.id];
                    const isUploading = uploadingDocId === docDef.id;

                    return (
                      <div key={docDef.id} className={`flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-lg border transition-colors ${isUploaded ? 'bg-blue-50 border-blue-200' : 'bg-white border-slate-200'}`}>
                        <div className="mb-3 sm:mb-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className={`font-bold ${isUploaded ? 'text-blue-900' : 'text-slate-900'}`}>{docDef.label}</h4>
                            {isUploaded && <Badge className="bg-blue-100 text-blue-800 border-none hover:bg-blue-100">Uploadé</Badge>}
                          </div>
                          <p className={`text-xs ${isUploaded ? 'text-blue-700' : 'text-slate-500'}`}>{docDef.description}</p>
                        </div>

                        <div className="shrink-0">
                          <input 
                            type="file" 
                            ref={el => fileInputRefs.current[docDef.id] = el} 
                            onChange={(e) => handleFileUpload(e, docDef)} 
                            className="hidden" 
                            accept=".pdf"
                          />
                          {isUploaded ? (
                            <Button asChild variant="ghost" className="text-blue-700 hover:bg-blue-100 hover:text-blue-800">
                              <a href={pb.files.getUrl(uploadedDocs[docDef.id], uploadedDocs[docDef.id].file)} target="_blank" rel="noopener noreferrer">
                                Voir le fichier <ExternalLink size={14} className="ml-2" />
                              </a>
                            </Button>
                          ) : (
                            <Button 
                              onClick={() => fileInputRefs.current[docDef.id]?.click()}
                              disabled={isUploading}
                              variant="outline"
                              className="w-full sm:w-auto"
                            >
                              {isUploading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Upload className="w-4 h-4 mr-2" />}
                              Uploader (PDF)
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Section C: Validation */}
              <div className="pt-6 border-t border-slate-200 flex justify-end gap-3">
                <Button variant="outline" onClick={() => setIsModalOpen(false)} disabled={validating}>
                  Annuler
                </Button>
                <Button 
                  onClick={handleValidation} 
                  disabled={!allDocsUploaded || validating}
                  className="bg-green-600 hover:bg-green-700 text-white"
                >
                  {validating ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
                  Valider le dossier
                </Button>
              </div>

            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SuperAdminDocumentsOfficielPage;
