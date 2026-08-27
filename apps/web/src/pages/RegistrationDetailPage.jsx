
import React, { useState, useEffect } from 'react';
import { formatXOF } from '@/lib/utils';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { useAuth } from '@/contexts/AuthContext.jsx';
import {
  ArrowLeft, User, MapPin, FileText, Download, Eye,
  CheckCircle, Loader2, Save, FileSignature, Ban, ThumbsUp, AlertTriangle, RefreshCw, XCircle,
  ShoppingBag, Clock, ShieldCheck, ShieldX, UserCog, HardHat, Info,
  Phone, Mail, Building2, Briefcase, GraduationCap, Calendar, Hash,
  Wallet, TrendingUp, Globe, Home, Star, Gift, ChevronRight, Upload, Lock, Landmark
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import pb from '@/lib/pocketbaseClient.js';
import { logDebug, logError, logDataFetch, logPermissionError } from '@/lib/debugUtils.js';
import { toast } from 'sonner';

import ValidationTimeline from '@/components/ValidationTimeline.jsx';
import ValidationAlerts from '@/components/ValidationAlerts.jsx';
import { Skeleton } from '@/components/ui/skeleton';

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PARTNER_BANKS } from '@/lib/partnerBanks.js';

const RegistrationDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  
  const isAdmin = currentUser?.role === 'admin';
  const canEditNotes = isAdmin;
  
  const [reg, setReg] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [processing, setProcessing] = useState(false);

  // Forms state
  const [notesAdmin, setNotesAdmin] = useState('');
  const [docsManquants, setDocsManquants] = useState('');
  const [matriculeChues, setMatriculeChues] = useState('');
  const [savingMatricule, setSavingMatricule] = useState(false);
  const [banqueCbao, setBanqueCbao] = useState('');
  const [savingBanque, setSavingBanque] = useState(false);

  // Modals state
  const [signModalOpen, setSignModalOpen] = useState(false);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  
  const [signData, setSignData] = useState({
    accord_cbao_numero: '',
    date_signature: new Date().toISOString().split('T')[0],
    convention_url: ''
  });

  // Sync convention_url from existing registration data when it loads
  useEffect(() => {
    if (reg?.convention_signee_url) {
      setSignData(prev => ({ ...prev, convention_url: reg.convention_signee_url }));
    }
  }, [reg?.convention_signee_url]);
  const [uploading, setUploading] = useState(false);
  const [cbaoDocs, setCbaoDocs] = useState([]);
  const [loadingCbaoDocs, setLoadingCbaoDocs] = useState(false);
  const [rejectDocModal, setRejectDocModal] = useState({ open: false, doc: null, motif: '' });
  const [rejectingDoc, setRejectingDoc] = useState(false);

  // Agent assignment
  const [agents, setAgents] = useState([]);
  const [assigningAgent, setAssigningAgent] = useState(false);

  // Dossier history
  const [history, setHistory] = useState([]);

  // Affecter un bien
  const [affecterBienOpen, setAffecterBienOpen] = useState(false);
  const [biensDisponibles, setBiensDisponibles] = useState([]);
  const [selectedBienId, setSelectedBienId] = useState('');
  const [affectingBien, setAffectingBien] = useState(false);

  // Créer une commande
  const [createOrderOpen, setCreateOrderOpen] = useState(false);
  const [orderProgrammes, setOrderProgrammes] = useState([]);
  const [orderLots, setOrderLots] = useState([]);
  const [loadingOrderProgrammes, setLoadingOrderProgrammes] = useState(false);
  const [loadingOrderLots, setLoadingOrderLots] = useState(false);
  const [orderForm, setOrderForm] = useState({ programId: '', lotId: '', totalPrice: '', duration_mois: '120' });
  const [creatingOrder, setCreatingOrder] = useState(false);

  const fetchDetails = async () => {
    logDebug('RegistrationDetail', `Fetching details for ID: ${id}`);
    setLoading(true);
    setError(null);
    try {
      logDataFetch('RegistrationDetail', 'registrations', { id });
      const data = await pb.collection('registrations').getOne(id, { $autoCancel: false });
      logDebug('RegistrationDetail', 'Fetch successful', data);
      setReg(data);
      setNotesAdmin(data.notes_admin || '');
      setDocsManquants(data.documents_manquants || '');
      setMatriculeChues(data.matricule_chues || '');
      setBanqueCbao(data.banque_cbao || '');
    } catch (err) {
      logPermissionError('RegistrationDetail', err);
      if (err.status === 404) {
        setError("Dossier introuvable ou vous n'avez pas les permissions requises.");
        toast.error("Dossier introuvable");
      } else {
        setError("Erreur de connexion avec le serveur.");
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchCbaoDocs = async () => {
    if (!id) return;
    setLoadingCbaoDocs(true);
    try {
      const records = await pb.collection('documents_client').getFullList({
        filter: `registration_id = "${id}"`,
        sort: '-created',
        $autoCancel: false,
      });
      setCbaoDocs(records);
    } catch (err) {
      logError('RegistrationDetail', 'Failed to fetch CBAO docs', err);
    } finally {
      setLoadingCbaoDocs(false);
    }
  };

  useEffect(() => {
    fetchDetails();
    fetchCbaoDocs();

    // Fetch agents list for assignment — try multiple role variants used in PocketBase
    pb.collection('users').getFullList({
      sort: 'name',
      $autoCancel: false,
    }).then(list => {
      // Filter client-side since PocketBase role field values may vary
      const filtered = list.filter(u =>
        u.role === 'admin' ||
        u.role === 'agent_commercial' ||
        u.role === 'commercial'
      );
      // If no agents found with role filter, fall back to all non-client users
      setAgents(filtered.length > 0 ? filtered : list.filter(u => u.role !== 'user'));
    }).catch(err => {
      console.warn('[RegistrationDetail] Could not load agents:', err);
      setAgents([]);
    });

    // Fetch dossier history
    pb.collection('dossier_history').getFullList({
      filter: `registration_id = "${id}"`,
      sort: '-created',
      $autoCancel: false,
    }).then(h => setHistory(h)).catch(() => setHistory([]));
  }, [id]);

  // Real-time subscription for documents of this registration
  useEffect(() => {
    if (!id) return;
    let unsub;
    pb.collection('documents_client').subscribe('*', (e) => {
      if (e.record.registration_id !== id) return;
      if (e.action === 'create') {
        setCbaoDocs(prev => [e.record, ...prev.filter(d => d.type !== e.record.type)]);
      } else if (e.action === 'update') {
        setCbaoDocs(prev => prev.map(d => d.id === e.record.id ? e.record : d));
      } else if (e.action === 'delete') {
        setCbaoDocs(prev => prev.filter(d => d.id !== e.record.id));
      }
    }).then(u => { unsub = u; }).catch(() => {});
    return () => { if (unsub) unsub(); else pb.collection('documents_client').unsubscribe('*').catch(() => {}); };
  }, [id]);

  const refreshHistory = () => {
    pb.collection('dossier_history').getFullList({
      filter: `registration_id = "${id}"`,
      sort: '-created',
      $autoCancel: false,
    }).then(h => setHistory(h)).catch(() => {});
  };

  const handleValidateDoc = async (doc) => {
    try {
      await pb.collection('documents_client').update(doc.id, { statut: 'valide', motif_rejet: '' }, { $autoCancel: false });

      // Log to history
      pb.collection('dossier_history').create({
        registration_id: reg.id,
        action: 'document_valide',
        from_status: reg.status,
        to_status: reg.status,
        author: currentUser?.name || currentUser?.email || 'Admin',
        author_id: currentUser?.id,
        note: `Document validé : ${doc.nom || doc.type}`,
      }, { $autoCancel: false }).then(refreshHistory).catch(() => {});

      // Notify client
      if (reg?.userId) {
        await pb.collection('notifications').create({
          userId: reg.userId,
          title: '✅ Document validé',
          message: `Votre document "${doc.nom || doc.type}" a été validé par l'équipe CPI.`,
          type: 'success',
          isRead: false,
        }, { $autoCancel: false }).catch(() => {});
      }
      toast.success(`"${doc.nom || doc.type}" validé — client notifié`);
    } catch (err) {
      logError('RegistrationDetail', 'Failed to validate doc', err);
      toast.error('Erreur lors de la validation');
    }
  };

  const openRejectModal = (doc) => {
    setRejectDocModal({ open: true, doc, motif: '' });
  };

  const handleConfirmReject = async () => {
    const { doc, motif } = rejectDocModal;
    if (!doc) return;
    setRejectingDoc(true);
    try {
      await pb.collection('documents_client').update(doc.id, {
        statut: 'rejete',
        motif_rejet: motif.trim(),
      }, { $autoCancel: false });

      // Log to history
      pb.collection('dossier_history').create({
        registration_id: reg.id,
        action: 'document_rejete',
        from_status: reg.status,
        to_status: reg.status,
        author: currentUser?.name || currentUser?.email || 'Admin',
        author_id: currentUser?.id,
        note: `Document rejeté : ${doc.nom || doc.type}${motif.trim() ? ` — Motif : ${motif.trim()}` : ''}`,
      }, { $autoCancel: false }).then(refreshHistory).catch(() => {});

      // Notify client
      if (reg?.userId) {
        await pb.collection('notifications').create({
          userId: reg.userId,
          title: '❌ Document rejeté',
          message: `Votre document "${doc.nom || doc.type}" a été rejeté.${motif.trim() ? ` Motif : ${motif.trim()}` : ''} Veuillez le soumettre à nouveau.`,
          type: 'warning',
          isRead: false,
        }, { $autoCancel: false }).catch(() => {});
      }
      toast.success(`"${doc.nom || doc.type}" rejeté — client notifié`);
      setRejectDocModal({ open: false, doc: null, motif: '' });
    } catch (err) {
      logError('RegistrationDetail', 'Failed to reject doc', err);
      toast.error('Erreur lors du rejet');
    } finally {
      setRejectingDoc(false);
    }
  };

  const handleOpenAffecterBien = async () => {
    setAffecterBienOpen(true);
    setSelectedBienId('');
    try {
      const biens = await pb.collection('biens').getFullList({
        filter: 'statut = "disponible"',
        expand: 'programId',
        $autoCancel: false
      });
      setBiensDisponibles(biens);
    } catch (err) {
      toast.error('Impossible de charger les biens disponibles');
    }
  };

  const handleConfirmAffecterBien = async () => {
    if (!selectedBienId) return;
    const bien = biensDisponibles.find(b => b.id === selectedBienId);
    if (!bien) return;
    setAffectingBien(true);
    try {
      // 1. Mark bien as reserved ('reserve' is the only valid enum value)
      await pb.collection('biens').update(bien.id, {
        statut: 'reserve',
        registrationId: reg.id,
        client_id: reg.userId || '',
      }, { $autoCancel: false });

      // 2. Sync registration with programme & type de bien from the bien
      const progExpanded = bien.expand?.programId;
      const regUpdatePayload = {};
      if (bien.typologie || reg.typologie_choisie) regUpdatePayload.typologie_choisie = bien.typologie || reg.typologie_choisie;
      if (!reg.programId && bien.programId)        regUpdatePayload.programId = bien.programId;
      if (!reg.program  && progExpanded?.titre)    regUpdatePayload.program   = progExpanded.titre;
      if (bien.zone && !reg.zone_preference)       regUpdatePayload.zone_preference = bien.zone;

      if (Object.keys(regUpdatePayload).length > 0) {
        await pb.collection('registrations').update(reg.id, regUpdatePayload, { $autoCancel: false });
      }

      // 3. Update linked order if it exists
      try {
        const orders = await pb.collection('orders').getFullList({
          filter: `registrationId = "${reg.id}"`,
          $autoCancel: false
        });
        if (orders.length > 0) {
          await pb.collection('orders').update(orders[0].id, {
            lotReference: bien.numero_lot,
            surface: bien.surface,
            type_bien: bien.typologie,
            bien_id: bien.id
          }, { $autoCancel: false });
        }
      } catch (e) {
        console.warn('Order update skipped', e);
      }

      // 4. Notify client
      if (reg.userId) {
        await pb.collection('notifications').create({
          userId: reg.userId,
          title: '🏠 Bien attribué à votre dossier',
          message: `Le lot ${bien.numero_lot}${bien.zone ? ` (Zone ${bien.zone})` : ''} vous a été attribué${progExpanded?.titre ? ` dans le programme "${progExpanded.titre}"` : ''}.`,
          type: 'success', isRead: false,
        }, { $autoCancel: false }).catch(() => {});
      }

      toast.success(`Lot ${bien.numero_lot} affecté — dossier et client mis à jour`);
      setAffecterBienOpen(false);
      fetchDetails();
    } catch (err) {
      console.error('[RegistrationDetail] handleConfirmAffecterBien error:', err);
      const detail = err?.data?.message || err?.message || '';
      toast.error(detail ? `Erreur lors de l'affectation : ${detail}` : "Erreur lors de l'affectation du bien. Vérifiez les permissions.");
    } finally {
      setAffectingBien(false);
    }
  };

  const handleOpenCreateOrder = async () => {
    setOrderForm({ programId: '', lotId: '', totalPrice: '', duration_mois: '120' });
    setOrderLots([]);
    setCreateOrderOpen(true);
    setLoadingOrderProgrammes(true);
    try {
      const res = await pb.collection('programs').getFullList({
        sort: 'titre',
        $autoCancel: false,
      });
      setOrderProgrammes(res);
    } catch (e) {
      toast.error('Impossible de charger les programmes');
    } finally {
      setLoadingOrderProgrammes(false);
    }
  };

  const handleOrderProgrammeChange = async (programId) => {
    setOrderForm(prev => ({ ...prev, programId, lotId: '', totalPrice: '' }));
    setOrderLots([]);
    if (!programId) return;
    setLoadingOrderLots(true);
    try {
      const res = await pb.collection('biens').getFullList({
        filter: `programId = "${programId}" && statut = "disponible"`,
        sort: 'numero_lot',
        $autoCancel: false,
      });
      setOrderLots(res);
    } catch (e) {
      setOrderLots([]);
    } finally {
      setLoadingOrderLots(false);
    }
  };

  const handleOrderLotChange = (lotId) => {
    const lot = orderLots.find(l => l.id === lotId);
    setOrderForm(prev => ({
      ...prev,
      lotId,
      totalPrice: lot?.prix ? String(lot.prix) : prev.totalPrice,
    }));
  };

  const handleCreateOrder = async () => {
    if (!orderForm.programId) { toast.error('Veuillez sélectionner un programme'); return; }
    if (!orderForm.totalPrice || isNaN(Number(orderForm.totalPrice))) { toast.error('Veuillez saisir un prix total valide'); return; }

    const programme = orderProgrammes.find(p => p.id === orderForm.programId);
    const lot = orderLots.find(l => l.id === orderForm.lotId);
    const clientName = `${reg.lastName || ''} ${reg.firstName || ''}`.trim();

    setCreatingOrder(true);
    try {
      // 1. Update registration status
      await pb.collection('registrations').update(reg.id, { status: 'Commande créée' }, { $autoCancel: false });

      // 2. Create the order with complete data
      const createdOrder = await pb.collection('orders').create({
        registrationId: reg.id,
        client_id: reg.userId || '',
        clientName,
        programName: programme?.titre || reg.program || '',
        status: 'EnCours',
        type_bien: lot?.typologie || reg.typologie_choisie || '',
        totalPrice: Number(orderForm.totalPrice),
        surface: lot?.surface || 0,
        lotReference: lot?.numero_lot || '',
        bien_id: lot?.id || '',
        paidAmount: 0,
        order_group_id: crypto.randomUUID(),
      }, { $autoCancel: false });

      // 3. Mark bien as reserved
      if (lot) {
        await pb.collection('biens').update(lot.id, { statut: 'reserve' }, { $autoCancel: false }).catch(() => {});
      }

      // 4. Auto-generate echeancier
      const totalMontant = Number(orderForm.totalPrice);
      const duree = Math.max(1, parseInt(orderForm.duration_mois) || 120);
      const mensualite = Math.round(totalMontant / duree);
      const startDate = new Date();
      startDate.setDate(1); // First day of next month
      startDate.setMonth(startDate.getMonth() + 1);

      toast.info(`Génération de l'échéancier (${duree} échéances)…`);

      // Create echeancier in batches of 12 (1 year at a time)
      const echeancePromises = [];
      for (let i = 0; i < duree; i++) {
        const echDate = new Date(startDate);
        echDate.setMonth(echDate.getMonth() + i);
        echeancePromises.push(
          pb.collection('echeancier').create({
            order_id: createdOrder.id,
            date_echeance: echDate.toISOString().split('T')[0],
            mensualite_totale: i === duree - 1 ? totalMontant - mensualite * (duree - 1) : mensualite, // last one absorbs rounding
            statut: 'À payer',
            numero_echeance: i + 1,
          }, { $autoCancel: false })
        );
        // Flush every 20 to avoid overloading the API
        if (echeancePromises.length >= 20) {
          await Promise.all(echeancePromises.splice(0, 20));
        }
      }
      if (echeancePromises.length > 0) await Promise.all(echeancePromises);

      // 5. Notify client
      if (reg.userId) {
        await pb.collection('notifications').create({
          userId: reg.userId,
          title: '🎉 Votre commande est créée !',
          message: `Félicitations ! Votre dossier a été validé. Votre commande pour le programme "${programme?.titre || reg.program}" est active. Un échéancier de ${duree} mois (${new Intl.NumberFormat('fr-SN').format(mensualite)} XOF/mois) a été généré. Consultez votre espace client.`,
          type: 'success',
          isRead: false,
        }, { $autoCancel: false }).catch(() => {});
      }

      // Log to history
      pb.collection('dossier_history').create({
        registration_id: reg.id,
        action: 'commande_creee',
        from_status: reg.status,
        to_status: 'Commande créée',
        author: currentUser?.name || currentUser?.email || 'Admin',
        author_id: currentUser?.id,
        note: `Commande créée — ${programme?.titre || reg.program || ''} — Lot ${lot?.numero_lot || '—'} — ${new Intl.NumberFormat('fr-SN').format(Number(orderForm.totalPrice))} XOF / ${duree} mois`,
      }, { $autoCancel: false }).then(refreshHistory).catch(() => {});

      // Email au client — statut "Commande créée"
      fetch(`/hcgi/api/registrations/${reg.id}/send-status-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${pb.authStore.token}` },
        body: JSON.stringify({ newStatus: 'Commande créée' }),
      }).catch(() => {});

      toast.success(`Commande créée + ${duree} échéances générées automatiquement. Client notifié.`);
      setCreateOrderOpen(false);
      fetchDetails();
    } catch (err) {
      logError('RegistrationDetail', 'Failed to create order', err);
      const detail = err?.response?.message || err?.data?.message || err?.message || '';
      toast.error(`Erreur lors de la création de la commande${detail ? ` : ${detail}` : ''}`);
    } finally {
      setCreatingOrder(false);
    }
  };

  const handleChangeStatus = async (newStatus, extraFields = {}) => {
    setProcessing(true);
    try {
      const payload = { ...extraFields };

      // Map prompt logical statuses to DB statuses to maintain enum validity
      if (newStatus === 'En traitement') payload.status = 'En traitement';
      if (newStatus === 'Pré-approuvé') payload.status = 'Pré-approuvé';
      if (newStatus === 'Signé') payload.status = 'Signé';

      const previousStatus = reg.status;
      await pb.collection('registrations').update(reg.id, payload, { $autoCancel: false });

      // Log to dossier history
      const resolvedStatus = payload.status || newStatus;
      await pb.collection('dossier_history').create({
        registration_id: reg.id,
        action: 'status_change',
        from_status: previousStatus,
        to_status: resolvedStatus,
        author: currentUser?.name || currentUser?.email || 'Admin',
        author_id: currentUser?.id,
        note: '',
      }, { $autoCancel: false }).catch(() => {});

      // Notification email au client
      fetch(`/hcgi/api/registrations/${reg.id}/send-status-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${pb.authStore.token}` },
        body: JSON.stringify({ newStatus: resolvedStatus }),
      }).catch(() => {});

      // Refresh history
      pb.collection('dossier_history').getFullList({
        filter: `registration_id = "${id}"`,
        sort: '-created',
        $autoCancel: false,
      }).then(h => setHistory(h)).catch(() => {});

      toast.success("Dossier mis à jour avec succès.");
      setSignModalOpen(false);
      setRejectModalOpen(false);
      fetchDetails();
    } catch (error) {
      logError('RegistrationDetail', 'Status change failed', error);
      toast.error("Erreur lors de la mise à jour du statut.");
    } finally {
      setProcessing(false);
    }
  };

  const handleAddNotes = async () => {
    try {
      await pb.collection('registrations').update(reg.id, { notes_admin: notesAdmin }, { $autoCancel: false });
      toast.success("Notes internes enregistrées.");
      fetchDetails();
    } catch (error) {
      logError('RegistrationDetail', 'Failed to update notes', error);
      toast.error("Erreur lors de l'enregistrement des notes.");
    }
  };

  const handleSaveMatricule = async () => {
    setSavingMatricule(true);
    try {
      await pb.collection('registrations').update(reg.id, { matricule_chues: matriculeChues.trim() }, { $autoCancel: false });
      toast.success("N° Accréditif CHUES enregistré.");
      fetchDetails();
    } catch (error) {
      logError('RegistrationDetail', 'Failed to update matricule_chues', error);
      toast.error("Erreur lors de l'enregistrement du N° Accréditif CHUES.");
    } finally {
      setSavingMatricule(false);
    }
  };

  const handleSaveBanque = async () => {
    setSavingBanque(true);
    try {
      await pb.collection('registrations').update(reg.id, { banque_cbao: banqueCbao.trim() }, { $autoCancel: false });
      toast.success(banqueCbao.trim() ? `Banque partenaire enregistrée : ${banqueCbao.trim()}` : "Banque partenaire réinitialisée.");
      fetchDetails();
    } catch (error) {
      logError('RegistrationDetail', 'Failed to update banque_cbao', error);
      toast.error("Erreur lors de l'enregistrement de la banque partenaire.");
    } finally {
      setSavingBanque(false);
    }
  };

  const handleAddDocuments = async () => {
    try {
      await pb.collection('registrations').update(reg.id, { documents_manquants: docsManquants }, { $autoCancel: false });
      toast.success("Statut des documents mis à jour.");
      fetchDetails();
    } catch (error) {
      logError('RegistrationDetail', 'Failed to update missing docs', error);
      toast.error("Erreur lors de la mise à jour des documents.");
    }
  };

  const handleAssignAgent = async (agentId) => {
    setAssigningAgent(true);
    try {
      // Try commercialId first (matches AdminInscriptionsPage schema), fallback to agent_id
      let assigned = false;
      try {
        await pb.collection('registrations').update(reg.id, { commercialId: agentId }, { $autoCancel: false });
        assigned = true;
      } catch (e1) {
        try {
          await pb.collection('registrations').update(reg.id, { agent_id: agentId }, { $autoCancel: false });
          assigned = true;
        } catch (e2) {
          throw e2;
        }
      }
      if (assigned) {
        setReg(prev => ({ ...prev, commercialId: agentId, agent_id: agentId }));
        toast.success(agentId ? 'Agent assigné avec succès' : 'Agent retiré');
      }
    } catch (err) {
      console.error("[RegistrationDetail] Agent assignment error:", err);
      const detail = err?.data?.message || err?.message || '';
      toast.error(`Erreur lors de l'assignation${detail ? ` : ${detail}` : '. Vérifiez les permissions PocketBase.'}`);
    } finally {
      setAssigningAgent(false);
    }
  };

  const handleConventionUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const validTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
    if (!validTypes.includes(file.type)) {
      toast.error("Format de fichier non supporté. Veuillez utiliser PDF, JPG ou PNG.");
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('convention_signee_url', file);
      
      const updatedRecord = await pb.collection('registrations').update(id, formData, { $autoCancel: false });
      
      setSignData(prev => ({
        ...prev,
        convention_url: updatedRecord.convention_signee_url
      }));
      
      toast.success("Fichier uploadé avec succès");
    } catch (error) {
      logError("RegistrationDetail", "Upload error", error);
      toast.error("Erreur lors de l'upload du fichier");
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 max-w-6xl mx-auto space-y-8 animate-pulse">
        <div className="flex gap-4">
          <Skeleton className="h-10 w-10" />
          <div>
            <Skeleton className="h-8 w-64 mb-2" />
            <Skeleton className="h-4 w-40" />
          </div>
        </div>
        <Skeleton className="h-32 w-full rounded-xl" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="grid grid-cols-2 gap-6">
              <Skeleton className="h-64 w-full rounded-xl" />
              <Skeleton className="h-64 w-full rounded-xl" />
            </div>
            <Skeleton className="h-40 w-full rounded-xl" />
            <Skeleton className="h-64 w-full rounded-xl" />
          </div>
          <div className="space-y-6">
            <Skeleton className="h-96 w-full rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !reg) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center min-h-[50vh]">
        <AlertTriangle className="w-16 h-16 text-destructive mb-6" />
        <h2 className="text-2xl font-bold mb-4">Impossible d'afficher le dossier</h2>
        <p className="text-muted-foreground mb-8 max-w-md">{error}</p>
        <div className="flex gap-4">
          <Button variant="outline" asChild>
            <Link to="/admin/inscriptions">Retour à la liste</Link>
          </Button>
          <Button onClick={fetchDetails} className="gap-2">
            <RefreshCw size={16} /> Réessayer
          </Button>
        </div>
      </div>
    );
  }

  const isRejected = !!reg.raison_rejet;

  // ── Conditions documents pour "Marquer comme Étudié" ──────────────────────
  const REQUIRED_DOC_KEYS = ['cni', 'domicile', 'bulletin', 'attestation'];
  const allDocsSubmitted = REQUIRED_DOC_KEYS.every(key => cbaoDocs.some(d => d.type === key));
  const allDocsValidated = REQUIRED_DOC_KEYS.every(key => cbaoDocs.some(d => d.type === key && d.statut === 'valide'));
  const pendingOrRejectedDocs = cbaoDocs.filter(d =>
    REQUIRED_DOC_KEYS.includes(d.type) && d.statut !== 'valide'
  );
  const canMarkAsStudied = allDocsSubmitted && allDocsValidated && !reg.date_etudie && !isRejected;
  // Motif de blocage pour affichage
  const markStudiedBlockReason = !allDocsSubmitted
    ? `${REQUIRED_DOC_KEYS.length - REQUIRED_DOC_KEYS.filter(k => cbaoDocs.some(d => d.type === k)).length} document(s) manquant(s)`
    : pendingOrRejectedDocs.length > 0
      ? `${pendingOrRejectedDocs.length} document(s) non encore validé(s)`
      : null;

  return (
    <>
      <Helmet>
        <title>Validation Dossier | Admin CPI</title>
      </Helmet>

      <div className="p-6 max-w-6xl mx-auto space-y-6 animate-in fade-in duration-500">
        
        {/* ═══ HEADER HERO ═══════════════════════════════════════════════ */}
        <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
          <div className={`h-1.5 w-full ${
            isRejected ? 'bg-red-500' :
            reg.status === 'Commande créée' || reg.status === 'Construction en cours' ? 'bg-green-500' :
            reg.status === 'Signé' || reg.status === 'Accord CBAO' ? 'bg-indigo-500' :
            reg.status === 'Pré-approuvé' ? 'bg-emerald-500' :
            reg.status === 'En traitement' ? 'bg-blue-500' : 'bg-amber-400'
          }`} />
          <div className="p-5 flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="flex items-center gap-4 shrink-0">
              <Button variant="outline" size="icon" asChild className="shrink-0">
                <Link to="/admin/inscriptions"><ArrowLeft size={18} /></Link>
              </Button>
              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-white text-xl font-bold shadow-sm shrink-0 ${
                isRejected ? 'bg-red-500' : reg.status === 'Commande créée' ? 'bg-green-600' :
                reg.status === 'En traitement' ? 'bg-blue-600' : 'bg-[#1400FF]'
              }`}>
                {(reg.lastName?.[0]||'?').toUpperCase()}{(reg.firstName?.[0]||'').toUpperCase()}
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <h1 className="text-xl font-bold text-foreground">{reg.lastName} {reg.firstName}</h1>
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                  isRejected ? 'bg-red-100 text-red-700 border-red-200' :
                  reg.status === 'Commande créée' || reg.status === 'Construction en cours' ? 'bg-green-100 text-green-700 border-green-200' :
                  reg.status === 'Signé' || reg.status === 'Accord CBAO' ? 'bg-indigo-100 text-indigo-700 border-indigo-200' :
                  reg.status === 'Pré-approuvé' ? 'bg-emerald-100 text-emerald-700 border-emerald-200' :
                  reg.status === 'En traitement' ? 'bg-blue-100 text-blue-700 border-blue-200' :
                  'bg-amber-100 text-amber-700 border-amber-200'
                }`}>
                  <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${
                    isRejected ? 'bg-red-500' : reg.status === 'Commande créée' ? 'bg-green-500' :
                    reg.status === 'En traitement' ? 'bg-blue-500' : 'bg-amber-500'
                  }`}/>
                  {isRejected ? 'Rejeté' : (reg.status || 'Nouveau')}
                </span>
                {reg.profil && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-600 border border-slate-200">
                    {reg.profil === 'diaspora' ? <Globe size={10}/> : <Home size={10}/>}
                    {reg.profil === 'diaspora' ? 'Diaspora' : 'Sénégal'}
                  </span>
                )}
                {(reg.parrain_code || reg.referral_code) && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-violet-100 text-violet-700 border border-violet-200">
                    <Gift size={10}/> {reg.parrain_code || reg.referral_code}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <span className="font-mono bg-muted px-1.5 py-0.5 rounded text-[11px]">#{reg.id.substring(0,8).toUpperCase()}</span>
                {reg.created && <span className="flex items-center gap-1"><Calendar size={10}/> {new Date(reg.created).toLocaleDateString('fr-FR',{day:'2-digit',month:'short',year:'numeric'})}</span>}
                <span className="flex items-center gap-1"><Mail size={10}/> {reg.email}</span>
                {reg.phone && <span className="flex items-center gap-1"><Phone size={10}/> {reg.phone}</span>}
              </div>
            </div>
            {/* KPIs */}
            <div className="flex gap-2 shrink-0 flex-wrap">
              {reg.salaire_net ? (
                <div className="text-center bg-muted/60 rounded-xl px-3 py-2 min-w-[80px]">
                  <p className="text-[10px] text-muted-foreground">Salaire</p>
                  <p className="text-sm font-bold text-foreground leading-tight">{Number(reg.salaire_net).toLocaleString('fr-FR')}</p>
                  <p className="text-[10px] text-muted-foreground">XOF</p>
                </div>
              ) : null}
              {reg.taux_endettement != null ? (
                <div className={`text-center rounded-xl px-3 py-2 min-w-[80px] ${Number(reg.taux_endettement)>33?'bg-red-50 border border-red-200':Number(reg.taux_endettement)>25?'bg-orange-50 border border-orange-200':'bg-green-50 border border-green-200'}`}>
                  <p className="text-[10px] text-muted-foreground">Endett.</p>
                  <p className={`text-sm font-bold leading-tight ${Number(reg.taux_endettement)>33?'text-red-600':Number(reg.taux_endettement)>25?'text-orange-500':'text-green-600'}`}>{Number(reg.taux_endettement).toFixed(1)}%</p>
                  <p className="text-[10px] text-muted-foreground">{Number(reg.taux_endettement)>33?'Élevé':Number(reg.taux_endettement)>25?'Modéré':'OK'}</p>
                </div>
              ) : null}
              <div className="text-center bg-muted/60 rounded-xl px-3 py-2 min-w-[80px]">
                <p className="text-[10px] text-muted-foreground">Docs</p>
                <p className="text-sm font-bold text-foreground leading-tight">{cbaoDocs.filter(d=>d.statut==='valide').length}<span className="text-muted-foreground font-normal text-xs">/4</span></p>
                <p className="text-[10px] text-muted-foreground">Validés</p>
              </div>
            </div>
          </div>
        </div>

        {/* Timeline & Alerts */}
        <ValidationTimeline inscription={reg} />
        <ValidationAlerts inscription={reg} />

        {/* ── Account Validation Banner (visible only when status = 'Nouveau') ── */}
        {reg.status === 'Nouveau' && !isRejected && (
          <AccountValidationBanner
            reg={reg}
            processing={processing}
            onValidate={async () => {
              setProcessing(true);
              try {
                await pb.collection('registrations').update(reg.id, { status: 'En traitement' }, { $autoCancel: false });
                await pb.collection('dossier_history').create({
                  registration_id: reg.id,
                  action: 'status_change',
                  from_status: 'Nouveau',
                  to_status: 'En traitement',
                  author: currentUser?.name || currentUser?.email || 'Admin',
                  author_id: currentUser?.id,
                  note: 'Compte validé — accès tableau de bord activé',
                }, { $autoCancel: false }).catch(() => {});
                // In-app notification to client
                if (reg.userId) {
                  pb.collection('notifications').create({
                    userId: reg.userId,
                    title: '🎉 Votre compte a été validé !',
                    message: 'Vous pouvez maintenant accéder à votre tableau de bord et déposer vos documents.',
                    type: 'success',
                    isRead: false,
                    link: '/dashboard',
                  }, { $autoCancel: false }).catch(() => {});
                }
                // Activation du compte : reset mot de passe + envoi email avec identifiants
                try {
                  await fetch(`/hcgi/api/registrations/${reg.id}/activate-account`, {
                    method: 'POST',
                    headers: {
                      'Content-Type': 'application/json',
                      'Authorization': `Bearer ${pb.authStore.token}`,
                    },
                  });
                } catch (emailErr) {
                  console.warn('activate-account failed:', emailErr);
                }
                toast.success('Compte validé — identifiants envoyés par email au client.');
                fetchDetails();
              } catch (err) {
                toast.error('Erreur lors de la validation du compte.');
              } finally {
                setProcessing(false);
              }
            }}
            onRefuse={async (motif) => {
              setProcessing(true);
              try {
                await pb.collection('registrations').update(reg.id, {
                  status: 'Rejeté',
                  raison_rejet: motif,
                }, { $autoCancel: false });
                await pb.collection('dossier_history').create({
                  registration_id: reg.id,
                  action: 'status_change',
                  from_status: 'Nouveau',
                  to_status: 'Rejeté',
                  author: currentUser?.name || currentUser?.email || 'Admin',
                  author_id: currentUser?.id,
                  note: motif,
                }, { $autoCancel: false }).catch(() => {});
                // In-app notification
                if (reg.userId) {
                  pb.collection('notifications').create({
                    userId: reg.userId,
                    title: 'Votre dossier n\'a pas pu être validé',
                    message: motif || 'Votre dossier est incomplet ou ne remplit pas les conditions requises.',
                    type: 'error',
                    isRead: false,
                  }, { $autoCancel: false }).catch(() => {});
                }
                // Email to client
                fetch('/hcgi/api/send-email', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    to: reg.email,
                    subject: 'Information concernant votre dossier CPI Immobilier',
                    templateName: 'compte_refuse',
                    data: {
                      firstName: reg.firstName,
                      motif: motif || 'Votre dossier est incomplet ou ne remplit pas les conditions d\'éligibilité.',
                    },
                  }),
                }).catch(() => {});
                toast.success('Dossier refusé — client notifié.');
                fetchDetails();
              } catch (err) {
                toast.error('Erreur lors du refus du dossier.');
              } finally {
                setProcessing(false);
              }
            }}
          />
        )}

        {/* ═══ DOCUMENTS CBAO ════════════════════════════════════════════ */}
        {(() => {
          const CBAO_TYPES = [
            { key: 'cni',         label: 'CNI ou passeport',         icon: <User size={13}/> },
            { key: 'domicile',    label: 'Justificatif de domicile', icon: <Home size={13}/> },
            { key: 'bulletin',    label: 'Bulletin de salaire',       icon: <Wallet size={13}/> },
            { key: 'attestation', label: 'Accréditif CHUES',         icon: <GraduationCap size={13}/> },
          ];
          const getDoc = (key) => cbaoDocs.find(d => d.type === key);
          const validated = CBAO_TYPES.filter(t => getDoc(t.key)?.statut === 'valide').length;
          const submitted = CBAO_TYPES.filter(t => getDoc(t.key)).length;
          const total = CBAO_TYPES.length;
          const pct = Math.round((validated / total) * 100);

          return (
            <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
              {/* Header */}
              <div className="bg-gradient-to-r from-sky-50 to-sky-50/30 border-b border-sky-100 px-5 py-3 flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 bg-sky-100 rounded-lg flex items-center justify-center">
                    <FileText size={14} className="text-sky-600" />
                  </div>
                  <h2 className="text-sm font-bold text-sky-900">Documents du dossier CBAO</h2>
                </div>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-sky-100 text-sky-700 border border-sky-200">
                    <Upload size={9}/> {submitted}/{total} soumis
                  </span>
                  <span className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full border ${
                    validated === total ? 'bg-green-100 text-green-700 border-green-200' :
                    validated > 0 ? 'bg-amber-100 text-amber-700 border-amber-200' :
                    'bg-slate-100 text-slate-500 border-slate-200'
                  }`}>
                    <CheckCircle size={9}/> {validated}/{total} validés
                  </span>
                </div>
              </div>

              {/* Progress bar */}
              <div className="h-1 bg-muted">
                <div
                  className={`h-full transition-all duration-700 ${validated === total ? 'bg-green-500' : validated > 0 ? 'bg-amber-400' : 'bg-slate-300'}`}
                  style={{ width: `${pct}%` }}
                />
              </div>

              <div className="p-5">
                {loadingCbaoDocs ? (
                  <div className="space-y-2">
                    {[1,2,3,4].map(i => <div key={i} className="h-14 bg-muted/40 rounded-xl animate-pulse" />)}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {CBAO_TYPES.map(({ key, label, icon }) => {
                      const doc = getDoc(key);
                      const statut = doc?.statut;

                      if (!doc) {
                        return (
                          <div key={key} className="flex items-center justify-between p-3 rounded-xl bg-muted/20 border border-dashed border-border/60">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-8 h-8 bg-muted/50 rounded-lg flex items-center justify-center shrink-0 text-muted-foreground">
                                {icon}
                              </div>
                              <span className="text-sm text-muted-foreground">{label}</span>
                            </div>
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 bg-slate-50 border border-slate-200 px-2 py-0.5 rounded-full shrink-0">
                              En attente du client
                            </span>
                          </div>
                        );
                      }

                      const rowStyle =
                        statut === 'valide' ? 'bg-green-50 border-green-200' :
                        statut === 'rejete' ? 'bg-red-50 border-red-200' :
                                             'bg-amber-50 border-amber-200';
                      const iconStyle =
                        statut === 'valide' ? 'bg-green-100 text-green-600' :
                        statut === 'rejete' ? 'bg-red-100 text-red-600' :
                                             'bg-amber-100 text-amber-600';

                      return (
                        <div key={key} className={`flex items-center gap-3 p-3 rounded-xl border ${rowStyle} flex-wrap`}>
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${iconStyle}`}>
                            {icon}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-foreground">{label}</p>
                            <p className="text-[11px] text-muted-foreground">
                              Soumis le {new Date(doc.created).toLocaleDateString('fr-FR')}
                              {doc.motif_rejet && <span className="text-red-600"> · {doc.motif_rejet}</span>}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                            {statut === 'valide'  && <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-green-100 text-green-700 px-2 py-0.5 rounded-full"><CheckCircle size={9}/> Validé</span>}
                            {statut === 'rejete'  && <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-red-100 text-red-700 px-2 py-0.5 rounded-full"><XCircle size={9}/> Rejeté</span>}
                            {(!statut || statut === 'en_attente') && <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full"><Clock size={9}/> En attente</span>}

                            <Button size="sm" variant="outline" asChild className="h-7 px-2.5 text-xs gap-1 bg-white/80">
                              <a href={pb.files.getUrl(doc, doc.file)} target="_blank" rel="noreferrer">
                                <Eye size={11}/> Voir
                              </a>
                            </Button>
                            {isAdmin && statut !== 'valide' && (
                              <Button size="sm" className="h-7 px-2.5 text-xs bg-green-600 hover:bg-green-700 text-white gap-1" onClick={() => handleValidateDoc(doc)}>
                                <ShieldCheck size={11}/> Valider
                              </Button>
                            )}
                            {isAdmin && statut !== 'rejete' && (
                              <Button size="sm" variant="outline" className="h-7 px-2.5 text-xs border-red-200 text-red-600 hover:bg-red-50 gap-1" onClick={() => openRejectModal(doc)}>
                                <ShieldX size={11}/> Rejeter
                              </Button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Info note */}
                {submitted < total && (
                  <p className="mt-3 text-[11px] text-muted-foreground flex items-center gap-1.5 bg-sky-50 border border-sky-100 rounded-lg px-3 py-2">
                    <Info size={11} className="text-sky-500 shrink-0"/>
                    Le client déposera les documents manquants depuis son espace personnel après activation du compte.
                  </p>
                )}
              </div>
            </div>
          );
        })()}

        {/* Reject modal */}
        {rejectDocModal.open && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
               onMouseDown={e => { if (e.target === e.currentTarget) setRejectDocModal({ open: false, doc: null, motif: '' }); }}>
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-red-100 rounded-lg"><XCircle size={20} className="text-red-600" /></div>
                <div>
                  <h3 className="font-bold text-foreground">Rejeter le document</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">{rejectDocModal.doc?.nom || rejectDocModal.doc?.type}</p>
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Motif du rejet <span className="text-muted-foreground">(optionnel)</span></label>
                <textarea
                  className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-destructive/30 resize-none"
                  rows={3}
                  placeholder="Ex: Document illisible, mauvais format, informations manquantes..."
                  value={rejectDocModal.motif}
                  onChange={e => setRejectDocModal(p => ({ ...p, motif: e.target.value }))}
                  autoFocus
                />
              </div>
              <div className="flex gap-3 pt-1">
                <Button
                  className="flex-1 gap-2 bg-red-600 hover:bg-red-700"
                  onClick={handleConfirmReject}
                  disabled={rejectingDoc}
                >
                  {rejectingDoc ? <Loader2 size={14} className="animate-spin" /> : <ShieldX size={14} />}
                  Confirmer le rejet
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setRejectDocModal({ open: false, doc: null, motif: '' })}
                  disabled={rejectingDoc}
                >
                  Annuler
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Left Column: Data & Forms */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* ═══ CARTES IDENTITÉ + PROJET ══════════════════════════════ */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

              {/* Carte Identité */}
              <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
                <div className="bg-gradient-to-r from-blue-50 to-blue-50/30 border-b border-blue-100 px-5 py-3 flex items-center gap-2">
                  <div className="w-7 h-7 bg-blue-100 rounded-lg flex items-center justify-center">
                    <User size={14} className="text-blue-600" />
                  </div>
                  <h2 className="text-sm font-bold text-blue-900">Identité</h2>
                </div>
                <div className="p-5 space-y-2.5">
                  {/* Ligne helper */}
                  {[
                    { icon: <User size={13}/>, label: 'Nom complet', value: `${reg.lastName} ${reg.firstName}`, bold: true },
                    reg.birthDate && { icon: <Calendar size={13}/>, label: 'Naissance', value: new Date(reg.birthDate).toLocaleDateString('fr-FR') },
                    { icon: <Hash size={13}/>, label: 'IPN', value: reg.ipn || '—', mono: true },
                    { icon: <Phone size={13}/>, label: 'Téléphone', value: reg.phone || '—' },
                    reg.whatsapp && reg.whatsapp !== reg.phone && { icon: <Phone size={13}/>, label: 'WhatsApp', value: reg.whatsapp },
                    { icon: <Mail size={13}/>, label: 'Email', value: reg.email, truncate: true },
                    (reg.city || reg.region) && { icon: <MapPin size={13}/>, label: 'Localisation', value: [reg.city, reg.region].filter(Boolean).join(', ') },
                    reg.pays_residence && reg.pays_residence !== 'Sénégal' && { icon: <Globe size={13}/>, label: 'Pays', value: reg.pays_residence },
                  ].filter(Boolean).map((row, i) => (
                    <div key={i} className="flex items-center gap-2.5 group">
                      <span className="text-muted-foreground shrink-0 mt-px">{row.icon}</span>
                      <span className="text-xs text-muted-foreground w-28 shrink-0">{row.label}</span>
                      <span className={`text-xs flex-1 min-w-0 ${row.bold ? 'font-bold text-foreground' : 'font-medium text-foreground'} ${row.truncate ? 'truncate' : ''} ${row.mono ? 'font-mono bg-muted px-1.5 py-0.5 rounded text-[11px]' : ''}`}>
                        {row.value}
                      </span>
                    </div>
                  ))}

                  {/* N° Accréditif CHUES — éditable par l'Administrateur */}
                  <div className="flex items-center gap-2.5 pt-1">
                    <span className="text-muted-foreground shrink-0 mt-px"><Hash size={13}/></span>
                    <span className="text-xs text-muted-foreground w-28 shrink-0">N° Accréditif CHUES</span>
                    {canEditNotes ? (
                      <div className="flex-1 min-w-0 flex items-center gap-1.5">
                        <input
                          type="text"
                          value={matriculeChues}
                          onChange={(e) => setMatriculeChues(e.target.value)}
                          placeholder="Non renseigné"
                          className="flex-1 min-w-0 text-[11px] font-mono bg-muted border border-border rounded px-1.5 py-0.5 focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                        {matriculeChues.trim() !== (reg.matricule_chues || '') && (
                          <button
                            type="button"
                            onClick={handleSaveMatricule}
                            disabled={savingMatricule}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold bg-primary text-primary-foreground px-2 py-1 rounded hover:opacity-90 disabled:opacity-50 shrink-0"
                          >
                            {savingMatricule ? <Loader2 size={11} className="animate-spin"/> : <Save size={11}/>}
                            Enregistrer
                          </button>
                        )}
                      </div>
                    ) : (
                      <span className="text-xs flex-1 min-w-0 font-medium text-foreground font-mono bg-muted px-1.5 py-0.5 rounded text-[11px]">
                        {reg.matricule_chues || '—'}
                      </span>
                    )}
                  </div>

                  {/* Banque partenaire du dossier — pilote la fiche contact côté client */}
                  <div className="flex items-center gap-2.5 pt-1">
                    <span className="text-muted-foreground shrink-0 mt-px"><Landmark size={13}/></span>
                    <span className="text-xs text-muted-foreground w-28 shrink-0">Banque partenaire</span>
                    {canEditNotes ? (
                      <div className="flex-1 min-w-0 flex items-center gap-1.5">
                        <select
                          value={banqueCbao}
                          onChange={(e) => setBanqueCbao(e.target.value)}
                          className="flex-1 min-w-0 text-[11px] font-medium bg-muted border border-border rounded px-1.5 py-1 focus:outline-none focus:ring-1 focus:ring-primary"
                        >
                          <option value="">— Non renseignée —</option>
                          {Object.values(PARTNER_BANKS).map((b) => (
                            <option key={b.key} value={b.name}>{b.name}</option>
                          ))}
                          {banqueCbao && !Object.values(PARTNER_BANKS).some((b) => b.name === banqueCbao) && (
                            <option value={banqueCbao}>{banqueCbao} (hors répertoire)</option>
                          )}
                        </select>
                        {banqueCbao.trim() !== (reg.banque_cbao || '') && (
                          <button
                            type="button"
                            onClick={handleSaveBanque}
                            disabled={savingBanque}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold bg-primary text-primary-foreground px-2 py-1 rounded hover:opacity-90 disabled:opacity-50 shrink-0"
                          >
                            {savingBanque ? <Loader2 size={11} className="animate-spin"/> : <Save size={11}/>}
                            Enregistrer
                          </button>
                        )}
                      </div>
                    ) : (
                      <span className="text-xs flex-1 min-w-0 font-medium text-foreground">
                        {reg.banque_cbao || '—'}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Carte Projet */}
              <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
                <div className="bg-gradient-to-r from-primary/5 to-primary/0 border-b border-primary/10 px-5 py-3 flex items-center gap-2">
                  <div className="w-7 h-7 bg-primary/10 rounded-lg flex items-center justify-center">
                    <MapPin size={14} className="text-primary" />
                  </div>
                  <h2 className="text-sm font-bold text-foreground">Projet immobilier</h2>
                </div>
                <div className="p-5 space-y-2.5">
                  {/* Programme */}
                  <div className="flex items-center gap-2.5">
                    <Building2 size={13} className="text-muted-foreground shrink-0" />
                    <span className="text-xs text-muted-foreground w-28 shrink-0">Programme</span>
                    {reg.program
                      ? <span className="text-xs font-bold text-foreground">{reg.program}</span>
                      : <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200">
                          <Clock size={9}/> À définir
                        </span>
                    }
                  </div>
                  {/* Type de bien */}
                  <div className="flex items-center gap-2.5">
                    <Home size={13} className="text-muted-foreground shrink-0" />
                    <span className="text-xs text-muted-foreground w-28 shrink-0">Type de bien</span>
                    {reg.typologie_choisie
                      ? <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                          <Star size={9}/> {reg.propertyType || reg.typologie_choisie.replace(/_/g,' ')}
                        </span>
                      : <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200">
                          <Clock size={9}/> À définir
                        </span>
                    }
                  </div>
                  {reg.zone_preference && (
                    <div className="flex items-center gap-2.5">
                      <MapPin size={13} className="text-muted-foreground shrink-0" />
                      <span className="text-xs text-muted-foreground w-28 shrink-0">Zone préférée</span>
                      <span className="text-xs font-medium text-foreground">{reg.zone_preference}</span>
                    </div>
                  )}
                  <div className="border-t border-border/50 my-2" />
                  {/* Financier */}
                  <div className="flex items-center gap-2.5">
                    <Wallet size={13} className="text-muted-foreground shrink-0" />
                    <span className="text-xs text-muted-foreground w-28 shrink-0">Salaire net</span>
                    {reg.salaire_net
                      ? <span className="text-xs font-bold text-foreground">{Number(reg.salaire_net).toLocaleString('fr-FR')} <span className="font-normal text-muted-foreground">XOF</span></span>
                      : <span className="text-xs text-muted-foreground italic">Non renseigné</span>
                    }
                  </div>
                  {reg.taux_endettement != null && (
                    <div className="flex items-center gap-2.5">
                      <TrendingUp size={13} className="text-muted-foreground shrink-0" />
                      <span className="text-xs text-muted-foreground w-28 shrink-0">Taux endettement</span>
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                        Number(reg.taux_endettement) > 33 ? 'bg-red-100 text-red-700' :
                        Number(reg.taux_endettement) > 25 ? 'bg-orange-100 text-orange-700' :
                        'bg-green-100 text-green-700'
                      }`}>
                        {Number(reg.taux_endettement).toFixed(1)}% — {Number(reg.taux_endettement)>33?'Élevé':Number(reg.taux_endettement)>25?'Modéré':'Acceptable'}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* ═══ SITUATION PROFESSIONNELLE ═══════════════════════════════ */}
            {(reg.contractType || reg.seniority || reg.academy || reg.teachingLevel || reg.profil_enseignant) && (
              <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
                <div className="bg-gradient-to-r from-violet-50 to-violet-50/30 border-b border-violet-100 px-5 py-3 flex items-center gap-2">
                  <div className="w-7 h-7 bg-violet-100 rounded-lg flex items-center justify-center">
                    <Briefcase size={14} className="text-violet-600" />
                  </div>
                  <h2 className="text-sm font-bold text-violet-900">Situation professionnelle</h2>
                </div>
                <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2.5">
                  {[
                    reg.contractType      && { icon: <Briefcase size={13}/>, label: 'Contrat', value: reg.contractType },
                    reg.seniority         && { icon: <Clock size={13}/>, label: 'Ancienneté', value: reg.seniority },
                    reg.academy           && { icon: <GraduationCap size={13}/>, label: 'Académie', value: reg.academy },
                    reg.teachingLevel     && { icon: <GraduationCap size={13}/>, label: "Niveau d'enseignement", value: reg.teachingLevel },
                    reg.profil_enseignant && { icon: <Star size={13}/>, label: 'Profil', value: reg.profil_enseignant },
                  ].filter(Boolean).map((row, i) => (
                    <div key={i} className="flex items-center gap-2.5">
                      <span className="text-violet-400 shrink-0">{row.icon}</span>
                      <span className="text-xs text-muted-foreground w-32 shrink-0">{row.label}</span>
                      <span className="text-xs font-medium text-foreground">{row.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ═══ BANNIÈRE ATTRIBUTION ════════════════════════════════════ */}
            {isAdmin && (!reg.program || !reg.typologie_choisie) && !isRejected && (
              <div className="rounded-2xl border border-amber-200 bg-gradient-to-r from-amber-50 to-orange-50 p-4 shadow-sm">
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-amber-100 flex items-center justify-center shrink-0">
                      <ShoppingBag size={16} className="text-amber-600" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-amber-900">Attribution en attente</p>
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        {!reg.program && (
                          <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-amber-200 text-amber-800 font-medium">
                            <Building2 size={9}/> Programme non sélectionné
                          </span>
                        )}
                        {!reg.typologie_choisie && (
                          <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-amber-200 text-amber-800 font-medium">
                            <Home size={9}/> Type de bien non défini
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <Button onClick={handleOpenAffecterBien} size="sm" className="bg-amber-600 hover:bg-amber-700 text-white gap-2 shrink-0">
                    <ShoppingBag size={14}/> Attribuer un bien
                  </Button>
                </div>
              </div>
            )}

            {/* ═══ FORMULAIRES ADMIN ═══════════════════════════════════════ */}
            {canEditNotes ? (
              <div className="space-y-4">
                {/* Documents manquants */}
                <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
                  <div className="bg-gradient-to-r from-orange-50 to-orange-50/30 border-b border-orange-100 px-5 py-3 flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 bg-orange-100 rounded-lg flex items-center justify-center">
                        <AlertTriangle size={13} className="text-orange-600" />
                      </div>
                      <div>
                        <h2 className="text-sm font-bold text-orange-900">Documents manquants</h2>
                        <p className="text-[11px] text-orange-600">Réclamation envoyée au client</p>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-orange-700 bg-orange-100 border border-orange-200 px-2 py-1 rounded-full">
                      <Mail size={11}/> E-mail au client
                    </span>
                  </div>
                  <div className="p-5 space-y-3">
                    <Textarea
                      id="docsManquants"
                      value={docsManquants}
                      onChange={(e) => setDocsManquants(e.target.value)}
                      placeholder="Listez ici les documents manquants ou non conformes..."
                      className="bg-background border-orange-200 focus-visible:ring-orange-400 text-sm resize-none"
                      rows={3}
                    />
                    <Button onClick={handleAddDocuments} size="sm" className="bg-orange-600 hover:bg-orange-700 text-white gap-2">
                      <Save size={14}/> Enregistrer et notifier le client
                    </Button>
                  </div>
                </div>

                {/* Notes internes */}
                <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
                  <div className="bg-gradient-to-r from-slate-100 to-slate-50 border-b border-slate-200 px-5 py-3 flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 bg-slate-200 rounded-lg flex items-center justify-center">
                        <Lock size={13} className="text-slate-600" />
                      </div>
                      <div>
                        <h2 className="text-sm font-bold text-slate-800">Notes internes</h2>
                        <p className="text-[11px] text-slate-500">Jamais envoyées au client</p>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 bg-slate-200 border border-slate-300 px-2 py-1 rounded-full">
                      <Lock size={11}/> Privé — équipe admin
                    </span>
                  </div>
                  <div className="p-5 space-y-3">
                    {reg.notes_admin && (
                      <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-foreground whitespace-pre-wrap leading-relaxed">
                        {reg.notes_admin}
                      </div>
                    )}
                    <Textarea
                      id="notesAdmin"
                      value={notesAdmin}
                      onChange={(e) => setNotesAdmin(e.target.value)}
                      placeholder="Ajouter une observation, remarque ou note de suivi..."
                      className="bg-background text-sm resize-none"
                      rows={4}
                    />
                    <Button onClick={handleAddNotes} size="sm" variant="secondary" className="gap-2">
                      <Save size={14}/> Enregistrer les notes
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {docsManquants && (
                  <div className="bg-orange-50 border border-orange-200 rounded-2xl p-5">
                    <h3 className="text-orange-900 font-bold mb-2 flex items-center gap-2">
                      <AlertTriangle size={15}/> Documents manquants signalés
                    </h3>
                    <p className="text-sm text-orange-800 whitespace-pre-wrap leading-relaxed">{docsManquants}</p>
                  </div>
                )}
              </div>
            )}

            {/* ═══ HISTORIQUE DES ACTIONS ══════════════════════════════════ */}
            <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
              <div className="bg-gradient-to-r from-slate-50 to-slate-50/30 border-b border-slate-100 px-5 py-3 flex items-center gap-2">
                <div className="w-7 h-7 bg-slate-100 rounded-lg flex items-center justify-center">
                  <Clock size={13} className="text-slate-600" />
                </div>
                <h2 className="text-sm font-bold text-slate-800">Historique des actions</h2>
                {history.length > 0 && (
                  <span className="ml-auto text-[11px] font-medium bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full">{history.length}</span>
                )}
              </div>
              <div className="p-5">
                {history.length === 0 ? (
                  <p className="text-sm text-muted-foreground italic text-center py-4">Aucune action enregistrée.</p>
                ) : (
                  <div className="relative">
                    {/* Timeline line */}
                    <div className="absolute left-[7px] top-2 bottom-2 w-px bg-border" />
                    <div className="space-y-4">
                      {history.map(h => {
                        const dotBg =
                          h.action === 'document_valide' ? 'bg-green-500 ring-green-100' :
                          h.action === 'document_rejete' ? 'bg-red-500 ring-red-100' :
                          h.action === 'commande_creee'  ? 'bg-fuchsia-500 ring-fuchsia-100' :
                          h.action === 'status_change'   ? 'bg-blue-500 ring-blue-100' :
                          'bg-slate-400 ring-slate-100';
                        return (
                          <div key={h.id} className="flex items-start gap-4 pl-1">
                            <div className={`w-3.5 h-3.5 mt-0.5 rounded-full shrink-0 ring-4 ${dotBg} z-10`} />
                            <div className="flex-1 min-w-0 pb-1">
                              <p className="text-sm text-foreground leading-snug">
                                <span className="font-semibold">{h.author}</span>
                                {h.action === 'status_change' && (
                                  <> — statut : <span className="font-medium text-orange-600 bg-orange-50 px-1 rounded">{h.from_status || '—'}</span> → <span className="font-medium text-green-600 bg-green-50 px-1 rounded">{h.to_status}</span></>
                                )}
                                {h.action === 'document_valide' && <span className="text-green-700"> — {h.note}</span>}
                                {h.action === 'document_rejete' && <span className="text-red-700"> — {h.note}</span>}
                                {h.action === 'commande_creee'  && <span className="text-fuchsia-700"> — {h.note}</span>}
                                {!['status_change','document_valide','document_rejete','commande_creee'].includes(h.action) && h.note && (
                                  <span className="text-muted-foreground"> — {h.note}</span>
                                )}
                              </p>
                              {h.created && !isNaN(new Date(h.created)) && (
                                <p className="text-[11px] text-muted-foreground mt-0.5">
                                  {new Date(h.created).toLocaleString('fr-FR', {day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})}
                                </p>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

          </div>

          {/* ═══ COLONNE DROITE : SIDEBAR ═══════════════════════════════ */}
          <div className="space-y-5">

            {/* Agent Assignment */}
            {isAdmin && (
              <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
                <div className="bg-gradient-to-r from-slate-50 to-slate-50/30 border-b border-slate-100 px-5 py-3 flex items-center gap-2">
                  <div className="w-7 h-7 bg-slate-100 rounded-lg flex items-center justify-center">
                    <UserCog size={13} className="text-slate-600" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-800">Agent responsable</h3>
                </div>
                <div className="p-4 space-y-3">
                  {reg.agent_id ? (
                    <div className="flex items-center justify-between bg-primary/5 border border-primary/10 rounded-xl px-3 py-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-primary/15 flex items-center justify-center text-primary font-bold text-sm shrink-0">
                          {(agents.find(a => a.id === reg.agent_id)?.name || '?')[0].toUpperCase()}
                        </div>
                        <span className="text-sm font-semibold text-foreground">{agents.find(a => a.id === reg.agent_id)?.name || reg.agent_id}</span>
                      </div>
                      <Button size="sm" variant="ghost" className="h-7 text-xs text-muted-foreground hover:text-destructive" onClick={() => handleAssignAgent('')}>
                        Retirer
                      </Button>
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground italic text-center py-1">Aucun agent assigné</p>
                  )}
                  <select
                    className="w-full border border-input rounded-xl px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/30 text-foreground"
                    value={reg.agent_id || ''}
                    onChange={e => handleAssignAgent(e.target.value)}
                    disabled={assigningAgent}
                  >
                    <option value="">— Assigner un agent —</option>
                    {agents.map(a => <option key={a.id} value={a.id}>{a.name} ({a.role})</option>)}
                  </select>
                </div>
              </div>
            )}

            {/* Actions de Validation */}
            {isAdmin && (
              <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm sticky top-24">
                <div className="bg-gradient-to-r from-primary/5 to-primary/0 border-b border-primary/10 px-5 py-3 flex items-center gap-2">
                  <div className="w-7 h-7 bg-primary/10 rounded-lg flex items-center justify-center">
                    <ShieldCheck size={13} className="text-primary" />
                  </div>
                  <h2 className="text-sm font-bold text-foreground">Actions de Validation</h2>
                </div>

                <div className="p-4 space-y-2">
                  {/* Étape 1 */}
                  <div className="space-y-1.5">
                    <Button
                      className={`w-full justify-start h-11 text-sm gap-2.5 ${reg.date_etudie ? 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100' : ''}`}
                      variant={reg.date_etudie ? 'outline' : 'outline'}
                      disabled={processing || !canMarkAsStudied}
                      onClick={() => handleChangeStatus('En traitement', { date_etudie: new Date().toISOString() })}
                    >
                      <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${reg.date_etudie ? 'bg-blue-500 text-white' : 'bg-muted text-muted-foreground'}`}>1</span>
                      {reg.date_etudie ? '✓ Dossier étudié' : 'Marquer comme Étudié'}
                    </Button>
                    {markStudiedBlockReason && !reg.date_etudie && !isRejected && (
                      <div className="flex items-start gap-2 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-2.5">
                        <AlertTriangle size={12} className="shrink-0 mt-0.5" />
                        <span>{markStudiedBlockReason} — tous les documents doivent être validés.</span>
                      </div>
                    )}
                  </div>

                  {/* Étape 2 */}
                  <Button
                    className="w-full justify-start h-11 text-sm gap-2.5 bg-emerald-600 hover:bg-emerald-700 text-white"
                    disabled={processing || !!reg.date_accorde || !!reg.documents_manquants || !reg.date_etudie || isRejected || (cbaoDocs.length > 0 && cbaoDocs.some(d => d.statut !== 'valide'))}
                    onClick={() => handleChangeStatus('Pré-approuvé', { date_accorde: new Date().toISOString() })}
                  >
                    <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[10px] font-bold shrink-0">2</span>
                    <ThumbsUp size={14}/> Accorder le dossier
                  </Button>

                  {/* Étape 3 */}
                  <Button
                    className="w-full justify-start h-11 text-sm gap-2.5 bg-teal-600 hover:bg-teal-700 text-white"
                    disabled={processing || reg.status !== 'Pré-approuvé' || isRejected}
                    onClick={() => handleChangeStatus('Accord CBAO', { status: 'Accord CBAO' })}
                  >
                    <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[10px] font-bold shrink-0">3</span>
                    <CheckCircle size={14}/> Accord CBAO
                  </Button>

                  {/* Étape 4 */}
                  <Button
                    className="w-full justify-start h-11 text-sm gap-2.5 bg-lime-600 hover:bg-lime-700 text-white"
                    disabled={processing || reg.status !== 'Accord CBAO' || isRejected}
                    onClick={() => handleChangeStatus('Virement reçu — en vérification', { status: 'Virement reçu — en vérification' })}
                  >
                    <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[10px] font-bold shrink-0">4</span>
                    <CheckCircle size={14}/> Virement reçu
                  </Button>

                  {/* Étape 5 */}
                  <Button
                    className="w-full justify-start h-11 text-sm gap-2.5 bg-emerald-500 hover:bg-emerald-600 text-white"
                    disabled={processing || reg.status !== 'Virement reçu — en vérification' || isRejected}
                    onClick={() => handleChangeStatus('Contrat signé — documents déposés', { status: 'Contrat signé — documents déposés' })}
                  >
                    <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[10px] font-bold shrink-0">5</span>
                    <CheckCircle size={14}/> Contrat signé
                  </Button>

                  {/* Étape 6 */}
                  <Button
                    className="w-full justify-start h-11 text-sm gap-2.5 bg-indigo-600 hover:bg-indigo-700 text-white"
                    disabled={processing || reg.status !== 'Contrat signé — documents déposés' || isRejected}
                    onClick={() => setSignModalOpen(true)}
                  >
                    <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[10px] font-bold shrink-0">6</span>
                    <FileSignature size={14}/> {reg.date_signe ? '✓ Convention signée' : 'Signer la convention'}
                  </Button>

                  {/* Étape 7 */}
                  <Button
                    className="w-full justify-start h-11 text-sm gap-2.5 bg-fuchsia-600 hover:bg-fuchsia-700 text-white"
                    disabled={processing || reg.status !== 'Signé' || isRejected}
                    onClick={handleOpenCreateOrder}
                  >
                    <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[10px] font-bold shrink-0">7</span>
                    <ShoppingBag size={14}/> Créer la commande
                  </Button>

                  {/* Étape 8 */}
                  <Button
                    className="w-full justify-start h-11 text-sm gap-2.5 bg-violet-600 hover:bg-violet-700 text-white"
                    disabled={processing || reg.status !== 'Commande créée' || isRejected}
                    onClick={handleOpenAffecterBien}
                  >
                    <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[10px] font-bold shrink-0">8</span>
                    <MapPin size={14}/> Affecter un bien
                  </Button>

                  {/* Étape 9 */}
                  <Button
                    className="w-full justify-start h-11 text-sm gap-2.5 bg-emerald-700 hover:bg-emerald-800 text-white"
                    disabled={processing || reg.status !== 'Commande créée' || !reg.bien_id || isRejected}
                    onClick={() => handleChangeStatus('Construction en cours', { status: 'Construction en cours' })}
                  >
                    <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[10px] font-bold shrink-0">9</span>
                    <HardHat size={14}/> Démarrer la construction
                  </Button>

                  <div className="pt-2 border-t border-border">
                    <Button
                      className="w-full justify-start h-11 text-sm gap-2.5 border-red-200 text-red-600 hover:bg-red-50"
                      variant="outline"
                      disabled={processing || isRejected}
                      onClick={() => setRejectModalOpen(true)}
                    >
                      <Ban size={14} className="shrink-0"/>
                      Rejeter le dossier
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>

        </div>
      </div>

      {/* Signature Modal */}
      <Dialog open={signModalOpen} onOpenChange={setSignModalOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Validation de la signature</DialogTitle>
            <DialogDescription>Renseignez les informations de la convention signée.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Banque partenaire du financement</Label>
              <select
                value={banqueCbao}
                onChange={(e) => setBanqueCbao(e.target.value)}
                className="w-full text-sm bg-background border border-border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="">— Sélectionner la banque —</option>
                {Object.values(PARTNER_BANKS).map((b) => (
                  <option key={b.key} value={b.name}>{b.name}</option>
                ))}
                {banqueCbao && !Object.values(PARTNER_BANKS).some((b) => b.name === banqueCbao) && (
                  <option value={banqueCbao}>{banqueCbao} (hors répertoire)</option>
                )}
              </select>
            </div>
            <div className="space-y-2">
              <Label>Numéro d'accord / Référence</Label>
              <Input value={signData.accord_cbao_numero} onChange={e => setSignData({...signData, accord_cbao_numero: e.target.value})} placeholder="Ex: CONV-2026-001" />
            </div>
            <div className="space-y-2">
              <Label>Date de signature</Label>
              <Input type="date" value={signData.date_signature} onChange={e => setSignData({...signData, date_signature: e.target.value})} />
            </div>
            <div className="space-y-2">
              <Label>Document scanné (PDF, JPG, PNG)</Label>
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <Input 
                  type="file" 
                  accept=".pdf,.jpg,.jpeg,.png" 
                  onChange={handleConventionUpload} 
                  disabled={uploading}
                  className="cursor-pointer file:cursor-pointer"
                />
                {uploading && <Loader2 className="animate-spin text-primary shrink-0" size={20} />}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSignModalOpen(false)}>Annuler</Button>
            <Button 
              onClick={() => handleChangeStatus('Signé', {
                date_signe: new Date().toISOString(),
                accord_cbao_numero: signData.accord_cbao_numero,
                date_signature: signData.date_signature,
                banque_cbao: banqueCbao.trim(),
              })}
              disabled={processing || !signData.accord_cbao_numero || !signData.convention_url}
            >
              {processing ? <Loader2 className="animate-spin mr-2" size={16} /> : null}
              Valider la signature
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject Modal */}
      <Dialog open={rejectModalOpen} onOpenChange={setRejectModalOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="text-destructive">Rejeter le dossier</DialogTitle>
            <DialogDescription>Veuillez indiquer la raison du rejet. Cette action est définitive.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label className="text-foreground">Raison du rejet *</Label>
              <Textarea 
                value={rejectReason} 
                onChange={e => setRejectReason(e.target.value)} 
                placeholder="Ex: Taux d'endettement trop élevé, documents non conformes..."
                rows={4}
                className="resize-none"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectModalOpen(false)}>Annuler</Button>
            <Button 
              variant="destructive"
              onClick={() => handleChangeStatus(reg.status, { raison_rejet: rejectReason })} 
              disabled={processing || !rejectReason.trim()}
            >
              {processing ? <Loader2 className="animate-spin mr-2" size={16} /> : null}
              Confirmer le rejet
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Créer une commande Modal */}
      <Dialog open={createOrderOpen} onOpenChange={setCreateOrderOpen}>
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShoppingBag size={20} className="text-fuchsia-600" /> Créer la commande
            </DialogTitle>
            <DialogDescription>
              Sélectionnez le programme et le lot attribué à {reg?.lastName} {reg?.firstName}.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-4">
            {/* Programme */}
            <div className="space-y-2">
              <Label>Programme *</Label>
              {loadingOrderProgrammes ? (
                <div className="text-sm text-muted-foreground">Chargement...</div>
              ) : (
                <Select value={orderForm.programId} onValueChange={handleOrderProgrammeChange}>
                  <SelectTrigger><SelectValue placeholder="Sélectionner un programme..." /></SelectTrigger>
                  <SelectContent>
                    {orderProgrammes.map(p => (
                      <SelectItem key={p.id} value={p.id}>{p.titre} — {p.region}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>

            {/* Lot */}
            {orderForm.programId && (
              <div className="space-y-2">
                <Label>Lot disponible {loadingOrderLots && <span className="text-xs text-muted-foreground">(chargement...)</span>}</Label>
                {!loadingOrderLots && orderLots.length === 0 ? (
                  <p className="text-sm text-amber-600 bg-amber-50 border border-amber-200 p-3 rounded-lg">
                    Aucun lot disponible pour ce programme.
                  </p>
                ) : (
                  <Select value={orderForm.lotId} onValueChange={handleOrderLotChange} disabled={loadingOrderLots || orderLots.length === 0}>
                    <SelectTrigger><SelectValue placeholder="Sélectionner un lot (optionnel)..." /></SelectTrigger>
                    <SelectContent>
                      {orderLots.map(l => (
                        <SelectItem key={l.id} value={l.id}>
                          Lot {l.numero_lot} — {l.typologie} — {l.surface ? `${l.surface} m²` : ''} — {formatXOF(l.prix || 0)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
            )}

            {/* Prix total */}
            <div className="space-y-2">
              <Label htmlFor="order-price">Prix total (FCFA) *</Label>
              <Input
                id="order-price"
                type="number"
                min="0"
                placeholder="ex: 5000000"
                value={orderForm.totalPrice}
                onChange={e => setOrderForm(prev => ({ ...prev, totalPrice: e.target.value }))}
              />
              {orderForm.totalPrice && (
                <p className="text-xs text-muted-foreground">
                  = {formatXOF(Number(orderForm.totalPrice) || 0)}
                </p>
              )}
            </div>

            {/* Durée du crédit */}
            <div className="space-y-2">
              <Label htmlFor="order-duration">Durée du crédit (mois) *</Label>
              <div className="flex gap-2 flex-wrap">
                {[60, 84, 120, 180, 240].map(d => (
                  <button key={d} type="button"
                    onClick={() => setOrderForm(prev => ({ ...prev, duration_mois: String(d) }))}
                    className={`px-3 py-1.5 rounded-full border text-sm font-medium transition-all ${
                      orderForm.duration_mois === String(d)
                        ? 'bg-fuchsia-700 text-white border-fuchsia-700'
                        : 'border-gray-200 text-gray-600 hover:border-gray-400'
                    }`}
                  >{d} mois ({Math.round(d/12)} ans)</button>
                ))}
              </div>
              <Input id="order-duration" type="number" min="1" max="360"
                placeholder="ou saisir manuellement"
                value={orderForm.duration_mois}
                onChange={e => setOrderForm(prev => ({ ...prev, duration_mois: e.target.value }))}
              />
            </div>

            {/* Summary */}
            {orderForm.programId && orderForm.totalPrice && (
              <div className="bg-fuchsia-50 border border-fuchsia-200 rounded-xl p-4 text-sm space-y-1.5">
                <p className="font-semibold text-fuchsia-900">Récapitulatif commande</p>
                <p className="text-fuchsia-800">Client : <strong>{reg?.lastName} {reg?.firstName}</strong></p>
                <p className="text-fuchsia-800">Programme : <strong>{orderProgrammes.find(p => p.id === orderForm.programId)?.titre}</strong></p>
                {orderForm.lotId && <p className="text-fuchsia-800">Lot : <strong>{orderLots.find(l => l.id === orderForm.lotId)?.numero_lot}</strong></p>}
                <p className="text-fuchsia-800">Prix total : <strong>{formatXOF(Number(orderForm.totalPrice))}</strong></p>
                {orderForm.duration_mois && Number(orderForm.totalPrice) > 0 && (
                  <>
                    <p className="text-fuchsia-800">Durée : <strong>{orderForm.duration_mois} mois</strong></p>
                    <p className="text-fuchsia-800 font-semibold border-t border-fuchsia-200 pt-1 mt-1">
                      Mensualité estimée : <strong className="text-fuchsia-900">{formatXOF(Math.round(Number(orderForm.totalPrice) / (parseInt(orderForm.duration_mois) || 120)))}</strong>
                    </p>
                    <p className="text-xs text-fuchsia-600">✅ L'échéancier complet sera généré automatiquement.</p>
                  </>
                )}
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOrderOpen(false)}>Annuler</Button>
            <Button
              onClick={handleCreateOrder}
              disabled={creatingOrder || !orderForm.programId || !orderForm.totalPrice}
              className="bg-fuchsia-600 hover:bg-fuchsia-700 text-white"
            >
              {creatingOrder && <Loader2 className="animate-spin mr-2" size={16} />}
              Confirmer la commande
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Affecter un bien Modal — enhanced */}
      <Dialog open={affecterBienOpen} onOpenChange={setAffecterBienOpen}>
        <DialogContent className="sm:max-w-[560px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShoppingBag size={18} className="text-primary" />
              Affecter un bien à ce dossier
            </DialogTitle>
            <DialogDescription>
              Sélectionnez un lot disponible. Le dossier et le client seront mis à jour automatiquement.
            </DialogDescription>
          </DialogHeader>

          <div className="py-2 space-y-4">
            {/* Résumé dossier */}
            <div className="bg-muted/50 rounded-xl p-3 text-xs grid grid-cols-3 gap-2">
              <div><p className="text-muted-foreground">Client</p><p className="font-semibold">{reg.firstName} {reg.lastName}</p></div>
              <div><p className="text-muted-foreground">Programme actuel</p><p className="font-semibold">{reg.program || '—'}</p></div>
              <div><p className="text-muted-foreground">Type actuel</p><p className="font-semibold">{reg.typologie_choisie || '—'}</p></div>
            </div>

            {biensDisponibles.length === 0 ? (
              <div className="text-center py-6">
                <div className="w-12 h-12 rounded-full bg-muted mx-auto flex items-center justify-center mb-3">
                  <ShoppingBag size={20} className="text-muted-foreground" />
                </div>
                <p className="text-sm text-muted-foreground">Aucun bien disponible pour le moment.</p>
              </div>
            ) : (
              <div className="space-y-3">
                <Label>Choisir un lot disponible ({biensDisponibles.length} disponibles)</Label>
                <Select value={selectedBienId} onValueChange={setSelectedBienId}>
                  <SelectTrigger className="h-auto py-3">
                    <SelectValue placeholder="Sélectionner un lot..." />
                  </SelectTrigger>
                  <SelectContent className="max-h-60">
                    {biensDisponibles.map(b => (
                      <SelectItem key={b.id} value={b.id}>
                        <div className="flex flex-col py-0.5">
                          <span className="font-semibold">Lot {b.numero_lot} · Zone {b.zone || '?'} · {b.superficie || b.surface || '?'} m²</span>
                          <span className="text-xs text-muted-foreground">
                            {b.typologie?.replace(/_/g,' ')} — {b.expand?.programId?.titre || 'Programme inconnu'}
                            {b.prix ? ` — ${Number(b.prix).toLocaleString('fr-FR')} XOF` : ''}
                          </span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {/* Détail du lot sélectionné */}
                {selectedBienId && (() => {
                  const b = biensDisponibles.find(x => x.id === selectedBienId);
                  if (!b) return null;
                  return (
                    <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 text-sm grid grid-cols-2 gap-3">
                      <div><p className="text-xs text-muted-foreground">Numéro de lot</p><p className="font-bold">{b.numero_lot}</p></div>
                      <div><p className="text-xs text-muted-foreground">Zone</p><p className="font-bold">{b.zone || '—'}</p></div>
                      <div><p className="text-xs text-muted-foreground">Superficie</p><p className="font-bold">{b.superficie || b.surface || '—'} m²</p></div>
                      <div><p className="text-xs text-muted-foreground">Prix</p><p className="font-bold">{b.prix ? `${Number(b.prix).toLocaleString('fr-FR')} XOF` : '—'}</p></div>
                      <div className="col-span-2"><p className="text-xs text-muted-foreground">Programme</p><p className="font-bold">{b.expand?.programId?.titre || '—'}</p></div>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setAffecterBienOpen(false)}>Annuler</Button>
            <Button
              onClick={handleConfirmAffecterBien}
              disabled={affectingBien || !selectedBienId}
              className="gap-2"
            >
              {affectingBien ? <Loader2 className="animate-spin" size={16} /> : <CheckCircle size={16} />}
              Confirmer l'affectation
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </>
  );
};

/* ── AccountValidationBanner ─────────────────────────────────── */
const AccountValidationBanner = ({ reg, processing, onValidate, onRefuse }) => {
  const [refuseOpen, setRefuseOpen] = React.useState(false);
  const [motif, setMotif]           = React.useState('');

  return (
    <>
      <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-6 space-y-4">
        <div className="flex items-start gap-4">
          <div className="w-11 h-11 rounded-xl bg-amber-100 flex items-center justify-center shrink-0">
            <Clock size={22} className="text-amber-600" />
          </div>
          <div className="flex-1">
            <h2 className="font-bold text-amber-900 text-lg leading-tight">
              Compte en attente de validation
            </h2>
            <p className="text-amber-700 text-sm mt-1 leading-relaxed">
              Ce client vient de s'inscrire. Son accès au tableau de bord est <strong>bloqué</strong> jusqu'à votre validation.
              Vérifiez les informations ci-dessous, puis validez ou refusez le compte.
            </p>
            <div className="mt-3 flex flex-wrap gap-3 text-sm text-amber-800">
              <span><strong>Email :</strong> {reg.email}</span>
              <span><strong>Tél :</strong> {reg.phone || '—'}</span>
              <span><strong>Accréditif CHUES :</strong> {reg.matricule_chues || '—'}</span>
              <span><strong>Région :</strong> {reg.region || reg.pays_residence || '—'}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <Button
            onClick={onValidate}
            disabled={processing}
            className="flex-1 gap-2 bg-green-600 hover:bg-green-700 text-white">
            {processing ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle size={16} />}
            Valider le compte — Activer l'accès
          </Button>
          <Button
            variant="destructive"
            onClick={() => setRefuseOpen(true)}
            disabled={processing}
            className="flex-1 gap-2">
            <XCircle size={16} /> Refuser le dossier
          </Button>
        </div>
      </div>

      {/* Refuse dialog */}
      <Dialog open={refuseOpen} onOpenChange={setRefuseOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle className="text-destructive">Refuser l'inscription</DialogTitle>
            <DialogDescription>
              Un email sera envoyé automatiquement au client avec le motif du refus.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-3">
            <Label>Motif du refus *</Label>
            <Textarea
              value={motif}
              onChange={e => setMotif(e.target.value)}
              placeholder="Ex : Dossier incomplet, non membre actif de la CHUES, conditions d'éligibilité non remplies…"
              rows={4}
              className="resize-none"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRefuseOpen(false)}>Annuler</Button>
            <Button
              variant="destructive"
              disabled={!motif.trim() || processing}
              onClick={() => { onRefuse(motif.trim()); setRefuseOpen(false); }}>
              {processing ? <Loader2 size={15} className="animate-spin mr-1" /> : null}
              Confirmer le refus
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default RegistrationDetailPage;
