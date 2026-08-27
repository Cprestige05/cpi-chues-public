
import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { 
  Check, ShieldCheck, MapPin, Clock, Building, ArrowRight, Loader2, Timer
} from 'lucide-react';
import pb from '@/lib/pocketbaseClient.js';
import { useAuth } from '@/contexts/AuthContext.jsx';
import { useCountdown } from '@/hooks/useCountdown.js';
import Header from '@/components/Header.jsx';
import Footer from '@/components/Footer.jsx';
import WhatsAppButton from '@/components/WhatsAppButton.jsx';
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";

const ReserveVillaPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const bienId = searchParams.get('bienId');
  const { currentUser } = useAuth();
  
  const [bien, setBien] = useState(null);
  const [loadingBien, setLoadingBien] = useState(!!bienId);
  const [activeReservation, setActiveReservation] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { timeLeft, isExpired } = useCountdown(activeReservation?.date_expiration);

  const [formData, setFormData] = useState({
    civilite: 'M.',
    nom: currentUser?.name?.split(' ').slice(1).join(' ') || '',
    prenom: currentUser?.name?.split(' ')[0] || '',
    telephone: '',
    email: currentUser?.email || '',
    modeFinancement: 'Credit bancaire CBAO',
    delai: 'Immédiat'
  });

  useEffect(() => {
    const fetchBienAndReservation = async () => {
      if (!bienId) return;
      try {
        setLoadingBien(true);
        const bienRecord = await pb.collection('biens').getOne(bienId, { expand: 'programId', $autoCancel: false });
        setBien(bienRecord);

        if (currentUser) {
          const reservations = await pb.collection('reservations_temporaires').getFullList({
            filter: `user_id = "${currentUser.id}" && bien_id = "${bienId}" && status = 'en_attente'`,
            $autoCancel: false
          });

          if (reservations.length > 0) {
            const activeRes = reservations[0];
            if (new Date(activeRes.date_expiration) > new Date()) {
              setActiveReservation(activeRes);
            } else {
              await pb.collection('reservations_temporaires').update(activeRes.id, { status: 'expiree' }, { $autoCancel: false });
            }
          }
        }
      } catch (err) {
        console.error("Erreur chargement bien:", err);
        toast.error("La villa demandée est introuvable.");
        navigate('/programmes');
      } finally {
        setLoadingBien(false);
      }
    };

    fetchBienAndReservation();
  }, [bienId, currentUser, navigate]);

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
      navigate('/connexion', { state: { from: `/reserve-villa?bienId=${bienId}` } });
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
        quantite: 1,
        prix_unitaire: bien.prix || 35000000,
        prix_total: bien.prix || 35000000
      };

      const record = await pb.collection('reservations_temporaires').create(payload, { $autoCancel: false });
      setActiveReservation(record);
      toast.success("Villa verrouillée pour 15 minutes. Veuillez finaliser le formulaire.");
      document.getElementById('formulaire').scrollIntoView({ behavior: 'smooth' });
    } catch (err) {
      console.error("Erreur temp reserve:", err);
      toast.error("Impossible de verrouiller cette villa. Elle est peut-être déjà réservée.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFinalConfirm = async (e) => {
    e.preventDefault();
    if (!activeReservation) {
      toast.error("Vous devez d'abord verrouiller la villa (Réservation temporaire).");
      return;
    }

    setIsSubmitting(true);
    try {
      const registration = await pb.collection('registrations').create({
        firstName: formData.prenom,
        lastName: formData.nom,
        phone: formData.telephone,
        email: formData.email,
        program: bien.expand?.programId?.titre || bien.expand?.programId?.title || 'Programme CPI',
        propertyType: `Villa ${bien.typologie || 'F3'}`,
        financingMode: formData.modeFinancement,
        status: 'Nouveau',
        userId: currentUser?.id || '',
        acceptTerms: true,
        birthDate: new Date().toISOString(),
        ipn: 'N/A',
        academy: 'Dakar',
        teachingLevel: 'Élémentaire',
        seniority: 'Moins de 2 ans',
        contractType: 'Titulaire fonctionnaire',
        country: 'Sénégal',
        monthlyBudget: 0
      }, { $autoCancel: false });

      const villaOrder = await pb.collection('orders').create({
        registrationId: registration.id,
        clientName: `${formData.prenom} ${formData.nom}`,
        programName: bien.expand?.programId?.titre || bien.expand?.programId?.title || 'Programme CPI',
        lotReference: bien.numero_lot || 'TBD',
        surface: bien.surface || 150,
        totalPrice: bien.prix || 35000000,
        status: 'EnCours',
        client_id: currentUser.id,
        type_bien: 'villa',
        order_group_id: crypto.randomUUID(),
        construction_mode: 'cpi_build',
        crm_segment: 'villa_cpi_build',
        crm_priority: 5
      }, { $autoCancel: false });

      await pb.collection('reservations_temporaires').update(activeReservation.id, {
        status: 'confirmee',
        order_id: villaOrder.id
      }, { $autoCancel: false });

      // Notify admins
      pb.collection('notifications').create({
        userId: 'broadcast',
        title: `🏡 Nouvelle réservation villa — ${formData.prenom} ${formData.nom}`,
        message: `${bien.typologie || 'Villa'} · Lot ${bien.numero_lot || 'TBD'} · ${formData.email} · ${formData.telephone}`,
        type: 'success',
        isRead: false,
        link: '/admin/inscriptions',
      }, { $autoCancel: false }).catch(() => {});

      toast.success("Réservation confirmée avec succès !");
      navigate('/inscription/confirmation', { state: { reservation: { firstName: formData.prenom, email: formData.email, type: 'villa' } } });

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
    const stock = bien.stock_disponible ?? (bien.statut === 'disponible' ? 5 : 0);
    if (stock <= 0) return <Badge variant="destructive" className="text-sm py-1 px-3">Rupture de stock</Badge>;
    if (stock < 5) return <Badge variant="outline" className="border-orange-500 text-orange-600 bg-orange-50 text-sm py-1 px-3">Seulement {stock} lot(s) restant(s)</Badge>;
    return <Badge variant="outline" className="border-emerald-500 text-emerald-600 bg-emerald-50 text-sm py-1 px-3">{stock} lots disponibles</Badge>;
  };

  const isOutOfStock = bien && (bien.stock_disponible ?? 5) <= 0;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Helmet>
        <title>Réserver une Villa | CPI Immobilier</title>
      </Helmet>

      <Header />

      <main id="main-content" tabIndex={-1} className="flex-grow" style={{ paddingTop: '68px' }}>
        
        {!bienId && !loadingBien && (
          <section className="py-20 text-center container-custom max-w-2xl">
            <h1 className="text-3xl font-bold mb-6 font-display text-foreground">Sélectionnez une villa</h1>
            <p className="text-muted-foreground mb-8">Veuillez d'abord choisir un modèle depuis la page du programme.</p>
            <Button asChild size="lg"><Link to="/programmes">Voir les programmes</Link></Button>
          </section>
        )}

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
                    <Badge className="bg-primary hover:bg-primary/90 text-primary-foreground mb-4">Villa {bien.typologie || 'Standard'}</Badge>
                    <h1 className="text-3xl md:text-5xl font-bold mb-2 font-display">
                      Lot {bien.numero_lot}
                    </h1>
                    <p className="text-white/70 flex items-center gap-2">
                      <MapPin size={18} /> {bien.expand?.programId?.titre || bien.expand?.programId?.title || 'Programme CPI'}
                    </p>
                  </div>
                  <div className="text-left md:text-right">
                    <div className="text-3xl font-bold text-primary mb-2">
                      {(bien.prix || 35000000).toLocaleString('fr-SN')} XOF
                    </div>
                    {getStockStatus()}
                  </div>
                </div>
              </div>
            </section>

            <section id="formulaire" className="py-16 bg-muted/30">
              <div className="container-custom max-w-4xl">
                
                <div className="bg-card rounded-2xl shadow-sm border border-border p-6 md:p-8 mb-10 text-center">
                  {!activeReservation ? (
                    <div className="space-y-4">
                      <h2 className="text-2xl font-bold text-foreground">Étape 1 : Verrouiller la villa</h2>
                      <p className="text-muted-foreground max-w-xl mx-auto">
                        Pour garantir la disponibilité de cette villa pendant votre inscription, veuillez la réserver temporairement.
                      </p>
                      <Button 
                        size="lg" 
                        className="bg-primary text-primary-foreground font-bold px-8 py-6 text-lg w-full md:w-auto"
                        onClick={handleTempReserve}
                        disabled={isSubmitting || isOutOfStock}
                      >
                        {isSubmitting ? <Loader2 className="animate-spin mr-2" /> : <ShieldCheck className="mr-2" />}
                        Réserver temporairement (15 min)
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-4 bg-emerald-50 border border-emerald-200 p-6 rounded-xl">
                      <div className="flex items-center justify-center gap-3 text-emerald-700 mb-2">
                        <Check className="w-8 h-8 bg-emerald-100 rounded-full p-1" />
                        <h2 className="text-2xl font-bold">Villa verrouillée</h2>
                      </div>
                      <p className="text-emerald-800/80">
                        Cette villa vous est réservée. Veuillez finaliser le formulaire ci-dessous avant la fin du compteur.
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

                <div className={`bg-card rounded-3xl shadow-xl border border-border overflow-hidden transition-opacity duration-300 ${!activeReservation ? 'opacity-50 pointer-events-none grayscale-[0.2]' : ''}`}>
                  <div className="bg-[#1A0808] p-8 text-center text-white">
                    <h2 className="text-2xl font-display font-bold text-white">Étape 2 : Confirmer l'acquisition</h2>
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
                      <legend className="text-lg font-bold text-foreground border-b border-border pb-2 w-full mb-6">Financement</legend>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <label className="block text-sm font-medium mb-2">Mode de financement envisagé *</label>
                          <Select value={formData.modeFinancement} onValueChange={(v) => setFormData(p => ({...p, modeFinancement: v}))} required>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Credit bancaire CBAO">Crédit CBAO (financement bancaire)</SelectItem>
                              <SelectItem value="Epargne personnelle">Paiement comptant / épargne</SelectItem>
                              <SelectItem value="Je ne sais pas encore">À définir avec un conseiller</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium mb-2">Délai d'acquisition *</label>
                          <Select value={formData.delai} onValueChange={(v) => setFormData(p => ({...p, delai: v}))} required>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Immédiat">Immédiat</SelectItem>
                              <SelectItem value="Dans les 6 mois">Dans les 6 mois</SelectItem>
                              <SelectItem value="Dans 1 an">Dans 1 an</SelectItem>
                            </SelectContent>
                          </Select>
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

export default ReserveVillaPage;
