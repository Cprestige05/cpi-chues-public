
import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { 
  Check, ChevronDown, ChevronUp, Phone, Mail, MessageCircle, 
  ShieldCheck, MapPin, Clock, CreditCard, Building, ArrowRight, Loader2, Timer
} from 'lucide-react';
import pb from '@/lib/pocketbaseClient.js';
import { useAuth } from '@/contexts/AuthContext.jsx';
import { useCountdown } from '@/hooks/useCountdown.js';
import Header from '@/components/Header.jsx';
import Footer from '@/components/Footer.jsx';
import WhatsAppButton from '@/components/WhatsAppButton.jsx';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";

const ReserveParcellePage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const bienId = searchParams.get('bienId');
  const { currentUser } = useAuth();
  
  const [bien, setBien] = useState(null);
  const [loadingBien, setLoadingBien] = useState(!!bienId);
  const [activeReservation, setActiveReservation] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [openFaq, setOpenFaq] = useState(null);
  // Gâche : le client ne peut réserver qu'après validation des documents ET accord de financement
  const [reserveGate, setReserveGate] = useState({ checked: false, canReserve: false, reason: '', dossier: null });

  const { timeLeft, isExpired } = useCountdown(activeReservation?.date_expiration);

  // Form State
  const [formData, setFormData] = useState({
    civilite: 'M.',
    nom: currentUser?.name?.split(' ').slice(1).join(' ') || '',
    prenom: currentUser?.name?.split(' ')[0] || '',
    telephone: '',
    email: currentUser?.email || '',
    profession: '',
    matricule: '',
    modeFinancement: 'Credit bancaire CBAO',
    message: ''
  });

  const [wantsVilla, setWantsVilla] = useState(false);
  const [showVillaModal, setShowVillaModal] = useState(false);
  const [villaData, setVillaData] = useState({ program: '', typologie: '' });

  // Fetch Bien Data & Active Reservation
  useEffect(() => {
    const fetchBienAndReservation = async () => {
      if (!bienId) return;
      try {
        setLoadingBien(true);
        const bienRecord = await pb.collection('biens').getOne(bienId, { expand: 'programId', $autoCancel: false });
        setBien(bienRecord);

        if (currentUser) {
          // Check for active temporary reservation
          const reservations = await pb.collection('reservations_temporaires').getFullList({
            filter: `user_id = "${currentUser.id}" && bien_id = "${bienId}" && status = 'en_attente'`,
            $autoCancel: false
          });

          if (reservations.length > 0) {
            const activeRes = reservations[0];
            if (new Date(activeRes.date_expiration) > new Date()) {
              setActiveReservation(activeRes);
            } else {
              // Mark as expired if hook missed it
              await pb.collection('reservations_temporaires').update(activeRes.id, { status: 'expiree' }, { $autoCancel: false });
            }
          }

          // ── Gâche : documents validés + financement accordé ──────────────
          try {
            const regs = await pb.collection('registrations').getFullList({
              filter: `userId = "${currentUser.id}"`,
              sort: '-created',
              $autoCancel: false,
            });
            const reg = regs[0] || null;
            const financingOk = reg?.eligibilite_cbao === 'eligible';
            const missing = String(reg?.documents_manquants || '').trim().toLowerCase();
            const docsOk = !!reg && (missing === '' || missing === '[]' || missing === '0' || missing === 'aucun');
            let reason = '';
            if (!reg)            reason = "Vous n'avez pas encore de dossier. Déposez d'abord votre demande d'inscription.";
            else if (!docsOk)    reason = "Vos documents doivent d'abord être validés (pièces manquantes ou en cours de vérification).";
            else if (!financingOk) reason = "Votre financement doit d'abord être accordé par la banque partenaire.";
            setReserveGate({ checked: true, canReserve: financingOk && docsOk, reason, dossier: reg });
          } catch (_) {
            setReserveGate({ checked: true, canReserve: false, reason: 'Impossible de vérifier votre dossier pour le moment.', dossier: null });
          }
        }
      } catch (err) {
        console.error("Erreur chargement bien:", err);
        toast.error("Le bien demandé est introuvable.");
        navigate('/programmes');
      } finally {
        setLoadingBien(false);
      }
    };

    fetchBienAndReservation();
  }, [bienId, currentUser, navigate]);

  // Handle Expiration Trigger
  useEffect(() => {
    if (isExpired && activeReservation && activeReservation.status === 'en_attente') {
      toast.error("Votre réservation temporaire a expiré.");
      pb.collection('reservations_temporaires').update(activeReservation.id, { status: 'expiree' }, { $autoCancel: false })
        .then(() => setActiveReservation(null))
        .catch(console.error);
    }
  }, [isExpired, activeReservation]);

  const handleTempReserve = async () => {
    if (!currentUser) {
      toast.info("Veuillez vous connecter pour réserver.");
      navigate('/connexion', { state: { from: `/reserve-parcelle?bienId=${bienId}` } });
      return;
    }

    if (!reserveGate.canReserve) {
      toast.error(reserveGate.reason || "Réservation en ligne indisponible : documents et financement requis.");
      return;
    }

    try {
      setIsSubmitting(true);
      const expiration = new Date();
      expiration.setMinutes(expiration.getMinutes() + 15);

      const payload = {
        user_id: currentUser.id,
        bien_id: bien.id,
        status: 'en_attente',
        date_reservation: new Date().toISOString(),
        date_expiration: expiration.toISOString(),
        // Extra fields requested by prompt (might be ignored if not in schema)
        quantite: 1,
        prix_unitaire: bien.prix || 6500000,
        prix_total: bien.prix || 6500000
      };

      const record = await pb.collection('reservations_temporaires').create(payload, { $autoCancel: false });
      setActiveReservation(record);
      toast.success("Lot verrouillé pour 15 minutes. Veuillez finaliser le formulaire.");
      
      // Scroll to form
      document.getElementById('formulaire').scrollIntoView({ behavior: 'smooth' });
    } catch (err) {
      console.error("Erreur temp reserve:", err);
      toast.error("Impossible de verrouiller ce lot. Il est peut-être déjà réservé.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFinalConfirm = async (e) => {
    e.preventDefault();
    if (!activeReservation) {
      toast.error("Vous devez d'abord verrouiller le lot (Réservation temporaire).");
      return;
    }

    if (!reserveGate.canReserve) {
      toast.error(reserveGate.reason || "Réservation en ligne indisponible : documents et financement requis.");
      return;
    }

    setIsSubmitting(true);
    try {
      // 1. Use the client's existing validated dossier (else create one from the form)
      let registration = reserveGate.dossier;
      if (!registration) {
        registration = await pb.collection('registrations').create({
          firstName: formData.prenom,
          lastName: formData.nom,
          phone: formData.telephone,
          email: formData.email,
          program: bien.expand?.programId?.titre || bien.expand?.programId?.title || 'Programme CPI',
          propertyType: `Parcelle ${bien.typologie || bien.surface + 'm2'}`,
          financingMode: formData.modeFinancement,
          status: 'Nouveau',
          userId: currentUser?.id || '',
          acceptTerms: true,
          birthDate: new Date().toISOString(), // Dummy for schema
          ipn: formData.matricule || 'N/A',
          academy: 'Dakar',
          teachingLevel: 'Élémentaire',
          seniority: 'Moins de 2 ans',
          contractType: 'Titulaire fonctionnaire',
          country: 'Sénégal',
          monthlyBudget: 0
        }, { $autoCancel: false });
      }

      const orderGroupId = crypto.randomUUID();

      // 2. Confirmer la réservation temporaire → un hook serveur passe le lot en "reserve"
      //    (l'update direct de `biens` est réservé admin ; le hook le fait avec les
      //    privilèges système). Synchro immédiate sur /parcelles via l'abonnement realtime.
      await pb.collection('reservations_temporaires').update(activeReservation.id, {
        status: 'confirmee',
      }, { $autoCancel: false });

      // 4. Bookkeeping (commande) — best-effort : NE DOIT PAS bloquer la réservation.
      //    Un hook post-création (sync CRM) peut renvoyer une erreur alors même que la
      //    commande est bien enregistrée → on n'échoue donc pas la réservation pour autant.
      try {
        const parcelleOrder = await pb.collection('orders').create({
          registrationId: registration.id,
          clientName: `${formData.prenom} ${formData.nom}`,
          programName: bien.expand?.programId?.titre || bien.expand?.programId?.title || 'Programme CPI',
          lotReference: bien.numero_lot || 'TBD',
          surface: bien.surface || 200,
          totalPrice: bien.prix || 6500000,
          status: 'EnCours',
          client_id: currentUser.id,
          type_bien: 'parcelle',
          order_group_id: orderGroupId,
          construction_mode: 'undecided',
          crm_segment: wantsVilla ? 'hybrid' : 'parcelle_seule',
          crm_priority: 3
        }, { $autoCancel: false });
        if (parcelleOrder?.id) {
          await pb.collection('reservations_temporaires').update(activeReservation.id, { order_id: parcelleOrder.id }, { $autoCancel: false }).catch(() => {});
        }
      } catch (orderErr) {
        console.warn('Commande (bookkeeping) non-bloquante:', orderErr?.message || orderErr);
      }

      // 4. Notify admins
      pb.collection('notifications').create({
        userId: 'broadcast',
        title: `🏠 Nouvelle réservation parcelle — ${formData.prenom} ${formData.nom}`,
        message: `Lot ${bien.numero_lot || 'TBD'} · ${bien.surface || 200} m² · ${formData.email} · ${formData.telephone}`,
        type: 'success',
        isRead: false,
        link: '/admin/inscriptions',
      }, { $autoCancel: false }).catch(() => {});

      toast.success("Réservation confirmée avec succès !");
      navigate('/inscription/confirmation', { state: { reservation: { firstName: formData.prenom, email: formData.email, type: 'parcelle' } } });

    } catch (error) {
      console.error('Confirmation error:', error);
      toast.error("Une erreur est survenue lors de la confirmation.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const getStockStatus = () => {
    if (!bien) return null;
    const stock = bien.stock_disponible ?? (bien.statut === 'disponible' ? 10 : 0);
    if (stock <= 0) return <Badge variant="destructive" className="text-sm py-1 px-3">Rupture de stock</Badge>;
    if (stock < 5) return <Badge variant="outline" className="border-orange-500 text-orange-600 bg-orange-50 text-sm py-1 px-3">Seulement {stock} lot(s) restant(s)</Badge>;
    return <Badge variant="outline" className="border-emerald-500 text-emerald-600 bg-emerald-50 text-sm py-1 px-3">{stock} lots disponibles</Badge>;
  };

  const isOutOfStock = bien && (bien.stock_disponible ?? 10) <= 0;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Helmet>
        <title>Réserver une Parcelle | CPI Immobilier</title>
      </Helmet>

      <Header />

      <main id="main-content" tabIndex={-1} className="flex-grow" style={{ paddingTop: '68px' }}>
        
        {/* Dynamic Selection if no bienId */}
        {!bienId && !loadingBien && (
          <section className="py-20 text-center container-custom max-w-2xl">
            <h1 className="text-3xl font-bold mb-6 font-display text-foreground">Sélectionnez une parcelle</h1>
            <p className="text-muted-foreground mb-8">Veuillez d'abord choisir un lot depuis la page du programme.</p>
            <Button asChild size="lg"><Link to="/programmes">Voir les programmes</Link></Button>
          </section>
        )}

        {/* Loading */}
        {loadingBien && (
          <div className="py-32 flex justify-center items-center">
            <Loader2 className="animate-spin text-primary" size={48} />
          </div>
        )}

        {bien && (
          <>
            <section className="bg-[#1A0808] text-white py-16">
              <div className="container-custom max-w-4xl">
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                  <div>
                    <Badge className="bg-primary hover:bg-primary/90 text-primary-foreground mb-4">Lot {bien.numero_lot}</Badge>
                    <h1 className="text-3xl md:text-5xl font-bold mb-2 font-display">
                      Parcelle de {bien.surface} m²
                    </h1>
                    <p className="text-white/70 flex items-center gap-2">
                      <MapPin size={18} /> {bien.expand?.programId?.titre || bien.expand?.programId?.title || 'Programme CPI'}
                    </p>
                  </div>
                  <div className="text-left md:text-right">
                    <div className="text-3xl font-bold text-primary mb-2">
                      {(bien.prix || 6500000).toLocaleString('fr-SN')} XOF
                    </div>
                    {getStockStatus()}
                  </div>
                </div>
              </div>
            </section>

            <section id="formulaire" className="py-16 bg-muted/30">
              <div className="container-custom max-w-4xl">
                
                {/* Temporary Reservation Banner */}
                <div className="bg-card rounded-2xl shadow-sm border border-border p-6 md:p-8 mb-10 text-center">
                  {!activeReservation ? (
                    <div className="space-y-4">
                      <h2 className="text-2xl font-bold text-foreground">Étape 1 : Verrouiller le lot</h2>

                      {/* Gâche : documents validés + financement accordé */}
                      {currentUser && reserveGate.checked && !reserveGate.canReserve && (
                        <div className="text-left flex items-start gap-3 p-4 rounded-xl bg-amber-50 border border-amber-200 max-w-xl mx-auto">
                          <ShieldCheck className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                          <div>
                            <p className="font-bold text-amber-800 text-sm">Réservation en ligne pas encore disponible</p>
                            <p className="text-amber-700/90 text-sm mt-0.5">{reserveGate.reason}</p>
                            <p className="text-amber-700/70 text-xs mt-1.5">
                              La réservation s'ouvre automatiquement une fois vos <strong>documents validés</strong> et votre <strong>financement accordé</strong> par la banque partenaire.
                            </p>
                          </div>
                        </div>
                      )}
                      {currentUser && reserveGate.checked && reserveGate.canReserve && (
                        <div className="text-left flex items-start gap-3 p-4 rounded-xl bg-emerald-50 border border-emerald-200 max-w-xl mx-auto">
                          <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                          <p className="text-emerald-800 text-sm font-semibold mt-0.5">Dossier validé et financement accordé — vous pouvez réserver ce lot.</p>
                        </div>
                      )}

                      <p className="text-muted-foreground max-w-xl mx-auto">
                        Afin de garantir la disponibilité de ce lot pendant que vous remplissez le formulaire, veuillez d'abord le réserver temporairement.
                      </p>
                      <Button
                        size="lg"
                        className="bg-primary text-primary-foreground font-bold px-8 py-6 text-lg w-full md:w-auto"
                        onClick={handleTempReserve}
                        disabled={isSubmitting || isOutOfStock || (!!currentUser && reserveGate.checked && !reserveGate.canReserve)}
                      >
                        {isSubmitting ? <Loader2 className="animate-spin mr-2" /> : <ShieldCheck className="mr-2" />}
                        Réserver temporairement (15 min)
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-4 bg-emerald-50 border border-emerald-200 p-6 rounded-xl">
                      <div className="flex items-center justify-center gap-3 text-emerald-700 mb-2">
                        <Check className="w-8 h-8 bg-emerald-100 rounded-full p-1" />
                        <h2 className="text-2xl font-bold">Lot verrouillé</h2>
                      </div>
                      <p className="text-emerald-800/80">
                        Ce lot vous est réservé. Veuillez finaliser le formulaire ci-dessous avant la fin du temps imparti.
                      </p>
                      <div className="inline-flex items-center gap-2 bg-white px-6 py-3 rounded-full shadow-sm text-xl font-bold text-emerald-600 border border-emerald-200">
                        <Timer size={24} className={timeLeft?.minutes < 3 ? 'animate-pulse text-red-500' : ''} />
                        <span className={timeLeft?.minutes < 3 ? 'text-red-500' : ''}>
                          {String(timeLeft?.minutes || 0).padStart(2, '0')}:{String(timeLeft?.seconds || 0).padStart(2, '0')}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Final Form */}
                <div className={`bg-card rounded-3xl shadow-xl border border-border overflow-hidden transition-opacity duration-300 ${!activeReservation ? 'opacity-50 pointer-events-none grayscale-[0.2]' : ''}`}>
                  <div className="bg-[#1A0808] p-8 text-center text-white">
                    <h2 className="text-2xl font-display font-bold text-white">Étape 2 : Confirmer la réservation</h2>
                  </div>
                  
                  <form onSubmit={handleFinalConfirm} className="p-8 md:p-12 space-y-10">
                    <fieldset className="space-y-6">
                      <legend className="text-lg font-bold text-foreground border-b border-border pb-2 w-full mb-6">Vos Informations</legend>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="md:col-span-1">
                          <label className="block text-sm font-medium mb-2">Civilité *</label>
                          <Select value={formData.civilite} onValueChange={(v) => setFormData(p => ({...p, civilite: v}))} required>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="M.">Monsieur</SelectItem>
                              <SelectItem value="Mme">Madame</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="md:col-span-1">
                          <label className="block text-sm font-medium mb-2">Prénom *</label>
                          <input type="text" name="prenom" value={formData.prenom} onChange={handleChange} className="w-full p-3 rounded-lg border border-input bg-background focus:ring-2 focus:ring-primary outline-none" required />
                        </div>
                        <div className="md:col-span-1">
                          <label className="block text-sm font-medium mb-2">Nom *</label>
                          <input type="text" name="nom" value={formData.nom} onChange={handleChange} className="w-full p-3 rounded-lg border border-input bg-background focus:ring-2 focus:ring-primary outline-none" required />
                        </div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <label className="block text-sm font-medium mb-2">Téléphone *</label>
                          <input type="tel" name="telephone" value={formData.telephone} onChange={handleChange} className="w-full p-3 rounded-lg border border-input bg-background focus:ring-2 focus:ring-primary outline-none" required />
                        </div>
                        <div>
                          <label className="block text-sm font-medium mb-2">Email *</label>
                          <input type="email" name="email" value={formData.email} onChange={handleChange} className="w-full p-3 rounded-lg border border-input bg-background focus:ring-2 focus:ring-primary outline-none" required />
                        </div>
                      </div>
                    </fieldset>

                    <fieldset className="space-y-6">
                      <legend className="text-lg font-bold text-foreground border-b border-border pb-2 w-full mb-6">Projet & Financement</legend>
                      <div className="grid grid-cols-1 gap-6">
                        <div>
                          <label className="block text-sm font-medium mb-2">Mode de financement envisagé *</label>
                          <Select value={formData.modeFinancement} onValueChange={(v) => setFormData(p => ({...p, modeFinancement: v}))} required>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Credit bancaire CBAO">Crédit bancaire partenaire</SelectItem>
                              <SelectItem value="Epargne personnelle">Paiement comptant / épargne</SelectItem>
                              <SelectItem value="Je ne sais pas encore">À définir avec un conseiller</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      
                      <div className="p-4 rounded-xl border border-primary/20 bg-primary/5">
                        <div className="flex items-start space-x-3">
                          <Checkbox id="wantsVilla" checked={wantsVilla} onCheckedChange={(c) => { setWantsVilla(c); if(c) setShowVillaModal(true); }} className="mt-1" />
                          <div className="grid gap-1.5 leading-none">
                            <label htmlFor="wantsVilla" className="text-sm font-bold leading-none">Je suis aussi intéressé par la construction d'une villa sur ce lot</label>
                            <p className="text-sm text-muted-foreground">L'équipe CPI vous accompagnera dans ce projet hybride.</p>
                          </div>
                        </div>
                      </div>
                    </fieldset>

                    <Button type="submit" disabled={isSubmitting || !activeReservation} className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold py-6 text-lg">
                      {isSubmitting ? <Loader2 className="animate-spin mr-2" size={24} /> : 'Confirmer la réservation définitive'}
                    </Button>
                  </form>
                </div>

              </div>
            </section>
          </>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default ReserveParcellePage;
