import React, { useState } from 'react';
import { Lock, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import pb from '@/lib/pocketbaseClient';

const REGIONS = ['Thiès'];

const RegistrationFormSection = ({ programId }) => {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    email: '',
    region: '',
    propertyType: '',
    consent: false
  });

  const isAuthenticated = pb.authStore.isValid;

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!isAuthenticated) {
      toast.error("Vous devez être connecté pour soumettre une demande.");
      return;
    }

    if (!formData.consent) {
      toast.error("Veuillez accepter d'être contacté.");
      return;
    }

    setLoading(true);
    try {
      // In a real scenario, we might store the extra form data in a JSON field or related table
      // Since the requests schema only has userId, programId, status, we'll just create the request
      await pb.collection('requests').create({
        userId: pb.authStore.model.id,
        programId: programId,
        status: 'En attente'
      }, { $autoCancel: false });

      // Entrée dans le CRM Leads (capture unifiée) — demande active de programme = intention forte
      pb.collection('leads').create({
        firstName: formData.firstName || '',
        lastName:  formData.lastName || '',
        email:     formData.email || '',
        phone:     formData.phone || '',
        source:    'Site web',
        status:    'Nouveau',
        priorite:  'Chaud',
        interest:  'Non défini',
        notes:     `Demande d'information programme.\nRégion : ${formData.region || '—'}\nType souhaité : ${formData.propertyType || '—'}`,
      }, { $autoCancel: false }).catch(() => {});

      toast.success("Demande envoyée avec succès ! Notre équipe vous contactera sous 48h.");
      setFormData({
        firstName: '', lastName: '', phone: '', email: '', region: '', propertyType: '', consent: false
      });
    } catch (error) {
      console.error("Error submitting request:", error);
      toast.error("Une erreur est survenue. Veuillez réessayer.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section id="registration" className="py-24 bg-primary text-primary-foreground scroll-mt-20 relative overflow-hidden">
      <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_bottom_left,_var(--tw-gradient-stops))] from-white to-transparent pointer-events-none"></div>
      
      <div className="container-custom relative z-10 max-w-4xl">
        <div className="text-center mb-12">
          <h2 className="text-white mb-4">Réservez votre bien dès maintenant</h2>
          <p className="text-white/80 text-lg">Moins de 3 minutes. Sans engagement.</p>
        </div>

        {!isAuthenticated ? (
          <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-3xl p-10 text-center">
            <Lock size={48} className="mx-auto text-white/50 mb-6" />
            <h3 className="text-2xl text-white mb-4">Connexion requise</h3>
            <p className="text-white/80 mb-8 max-w-md mx-auto">
              Vous devez posséder un compte enseignant vérifié pour pouvoir réserver un bien dans ce programme.
            </p>
            <a href="/connexion" className="btn-accent text-lg px-10">
              Se connecter ou s'inscrire
            </a>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="bg-white rounded-3xl p-8 md:p-10 shadow-2xl text-foreground">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div>
                <label className="block text-sm font-bold mb-2">Prénom *</label>
                <input 
                  type="text" 
                  name="firstName"
                  required
                  value={formData.firstName}
                  onChange={handleChange}
                  className="w-full bg-input border border-border rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary text-foreground"
                  placeholder="Votre prénom"
                />
              </div>
              <div>
                <label className="block text-sm font-bold mb-2">Nom *</label>
                <input 
                  type="text" 
                  name="lastName"
                  required
                  value={formData.lastName}
                  onChange={handleChange}
                  className="w-full bg-input border border-border rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary text-foreground"
                  placeholder="Votre nom"
                />
              </div>
              <div>
                <label className="block text-sm font-bold mb-2">Téléphone *</label>
                <input 
                  type="tel" 
                  name="phone"
                  required
                  value={formData.phone}
                  onChange={handleChange}
                  className="w-full bg-input border border-border rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary text-foreground"
                  placeholder="+221 XX XXX XX XX"
                />
              </div>
              <div>
                <label className="block text-sm font-bold mb-2">Email *</label>
                <input 
                  type="email" 
                  name="email"
                  required
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full bg-input border border-border rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary text-foreground"
                  placeholder="votre.email@exemple.com"
                />
              </div>
              <div>
                <label className="block text-sm font-bold mb-2">Académie d'affectation *</label>
                <select 
                  name="region"
                  required
                  value={formData.region}
                  onChange={handleChange}
                  className="w-full bg-input border border-border rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary text-foreground appearance-none"
                >
                  <option value="" disabled>Sélectionnez une région</option>
                  {REGIONS.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-bold mb-2">Type de bien souhaité *</label>
                <select 
                  name="propertyType"
                  required
                  value={formData.propertyType}
                  onChange={handleChange}
                  className="w-full bg-input border border-border rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary text-foreground appearance-none"
                >
                  <option value="" disabled>Sélectionnez un type</option>
                  <option value="Parcelle S">Parcelle S (200m²)</option>
                  <option value="Parcelle M">Parcelle M (225m²)</option>
                  <option value="Villa F3">Villa F3</option>
                  <option value="Villa F4">Villa F4</option>
                </select>
              </div>
            </div>

            <div className="mb-8">
              <label className="flex items-start gap-3 cursor-pointer">
                <input 
                  type="checkbox" 
                  name="consent"
                  required
                  checked={formData.consent}
                  onChange={handleChange}
                  className="mt-1 w-5 h-5 rounded border-border text-primary focus:ring-primary"
                />
                <span className="text-sm text-muted-foreground">
                  J'accepte d'être contacté par l'équipe CPI Immobilier concernant ma demande de réservation et je confirme l'exactitude des informations fournies.
                </span>
              </label>
            </div>

            <button 
              type="submit" 
              disabled={loading}
              className="w-full bg-primary text-white hover:bg-primary/90 rounded-xl py-4 text-lg font-bold transition-all duration-300 active:scale-[0.98] disabled:opacity-70 flex items-center justify-center gap-2"
            >
              {loading ? <Loader2 className="animate-spin" size={24} /> : "Confirmer ma réservation"}
            </button>

            <div className="mt-6 flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <Lock size={14} />
              <span>Vos informations sont confidentielles et ne seront jamais partagées.</span>
            </div>
          </form>
        )}
      </div>
    </section>
  );
};

export default RegistrationFormSection;