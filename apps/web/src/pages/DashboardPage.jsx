
import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Loader2, 
  Building2, 
  Home, 
  Wallet, 
  CalendarDays, 
  FileText, 
  CreditCard, 
  MessageCircle, 
  Clock,
  CheckCircle2,
  XCircle,
  Hourglass,
  RefreshCw,
  Mail
} from 'lucide-react';
import pb from '@/lib/pocketbaseClient';
import { useAuth } from '@/contexts/AuthContext.jsx';
import DashboardHeader from '@/components/DashboardHeader.jsx';

const DashboardPage = () => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [data, setData] = useState({
    registration: null,
    program: null
  });

  // Redirect to onboarding if it hasn't been completed
  useEffect(() => {
    if (currentUser && currentUser.onboarding_completed === false) {
      navigate('/onboarding');
    }
  }, [currentUser, navigate]);

  useEffect(() => {
    const fetchDashboardData = async () => {
      // Don't fetch data if we're about to redirect or have no user
      if (!currentUser || currentUser.onboarding_completed === false) return;
      
      try {
        setLoading(true);
        // Fetch user's registration
        const registrations = await pb.collection('registrations').getFullList({
          filter: `userId = "${currentUser.id}"`,
          sort: '-created',
          $autoCancel: false
        });
        
        const registration = registrations.length > 0 ? registrations[0] : null;
        let program = null;

        if (registration) {
          // Fetch related program
          if (registration.programId) {
            try {
              program = await pb.collection('programs').getOne(registration.programId, { $autoCancel: false });
            } catch (e) {
              console.warn("Program not found");
            }
          }

        }

        setData({
          registration,
          program
        });
      } catch (err) {
        console.error("Error fetching dashboard data:", err);
        setError("Impossible de charger les données de votre espace.");
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [currentUser]);

  if (loading) {
    return (
      <div className="min-h-screen bg-secondary/10 flex flex-col">
        <DashboardHeader />
        <div className="flex-grow flex items-center justify-center">
          <Loader2 className="animate-spin text-primary" size={48} />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-secondary/10 flex flex-col">
        <DashboardHeader />
        <div className="flex-grow flex items-center justify-center p-4">
          <div className="bg-white p-8 rounded-2xl shadow-lg text-center max-w-md">
            <XCircle className="w-16 h-16 text-destructive mx-auto mb-4" />
            <h2 className="text-2xl font-bold mb-2">Erreur</h2>
            <p className="text-muted-foreground">{error}</p>
            <button 
              onClick={() => window.location.reload()} 
              className="mt-6 btn-primary w-full py-3"
            >
              Réessayer
            </button>
          </div>
        </div>
      </div>
    );
  }

  const { registration, program } = data;

  // Format currency
  const formatCFA = (amount) => {
    return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'XOF' }).format(amount || 0);
  };

  // Status Banner Configuration
  const getStatusConfig = (status) => {
    switch (status) {
      case 'Nouveau':
        return { bg: 'bg-[#E8F5E9]', text: 'text-[#2E7D32]', icon: <CheckCircle2 className="w-8 h-8" />, label: 'Dossier reçu' };
      case 'En traitement':
        return { bg: 'bg-[#FFF3E0]', text: 'text-[#E65100]', icon: <Hourglass className="w-8 h-8 animate-pulse" />, label: "Dossier en cours d'analyse" };
      case 'Pré-approuvé':
        return { bg: 'bg-[#E8F5E9]', text: 'text-[#2E7D32]', icon: <CheckCircle2 className="w-8 h-8" />, label: 'Dossier pré-approuvé' };
      case 'Accord CBAO':
        return { bg: 'bg-[#E8F5E9]', text: 'text-[#2E7D32]', icon: <CheckCircle2 className="w-8 h-8" />, label: 'Accord CBAO obtenu' };
      case 'Signé':
        return { bg: 'bg-[#1B5E20]/10', text: 'text-[#1B5E20]', icon: <CheckCircle2 className="w-8 h-8" />, label: 'Contrat signé' };
      case 'Commande créée':
        return { bg: 'bg-[#1B5E20]/10', text: 'text-[#1B5E20]', icon: <CheckCircle2 className="w-8 h-8" />, label: 'Commande créée' };
      case 'Construction en cours':
        return { bg: 'bg-[#E3F2FD]', text: 'text-[#1565C0]', icon: <RefreshCw className="w-8 h-8 animate-spin" />, label: 'Chantier en cours' };
      case 'Rejeté':
        return { bg: 'bg-[#FFEBEE]', text: 'text-[#C62828]', icon: <XCircle className="w-8 h-8" />, label: 'Dossier rejeté' };
      default:
        return { bg: 'bg-[#FFF3E0]', text: 'text-[#E65100]', icon: <Hourglass className="w-8 h-8 animate-pulse" />, label: 'Dossier en attente' };
    }
  };

  const statusConfig = getStatusConfig(registration?.status || 'Nouveau');

  // Program Steps Logic
  const defaultSteps = [
    { id: 1, title: 'Inscription', status: 'completed' },
    { id: 2, title: 'Validation du dossier', status: registration?.status === 'Signé' ? 'completed' : (registration?.status === 'Rejeté' ? 'error' : 'current') },
    { id: 3, title: 'Accord CBAO', status: registration?.status === 'Signé' ? 'current' : 'upcoming' },
    { id: 4, title: 'Attribution du lot', status: 'upcoming' },
    { id: 5, title: 'Remise des clés', status: 'upcoming' }
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col pb-0">
      <Helmet>
        <title>Mon Espace | CPI Immobilier</title>
      </Helmet>
      
      <DashboardHeader />

      <main className="flex-grow container-custom py-8 md:py-12 space-y-10">
        
        {/* 1. Status Banner */}
        {registration ? (
          <div className={`${statusConfig.bg} ${statusConfig.text} rounded-2xl p-6 md:p-8 flex flex-col md:flex-row items-center md:justify-between gap-6 shadow-sm transition-all duration-300`}>
            <div className="flex items-center gap-4">
              <div className="p-3 bg-white/50 rounded-full">
                {statusConfig.icon}
              </div>
              <div>
                <h2 className="text-2xl md:text-3xl font-bold tracking-tight">{statusConfig.label}</h2>
                <p className="text-lg opacity-90 mt-1">
                  {program?.title || registration.program} • {registration.propertyType}
                </p>
              </div>
            </div>
            <div className="text-center md:text-right bg-white/40 px-6 py-3 rounded-xl">
              <p className="text-sm font-medium uppercase tracking-wider opacity-80">Date d'inscription</p>
              <p className="text-xl font-bold">
                {new Date(registration.created).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
              </p>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl p-8 text-center shadow-sm border border-border">
            <h2 className="text-2xl font-bold mb-2">Bienvenue sur votre espace</h2>
            <p className="text-muted-foreground mb-6">Vous n'avez pas encore de dossier d'inscription actif.</p>
            <Link to="/programmes" className="btn-primary px-8 py-3">
              Découvrir nos programmes
            </Link>
          </div>
        )}

        {/* 2. Enhanced KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
          {/* MON PROGRAMME */}
          <div className="bg-[#6B1E2A] text-white rounded-2xl p-6 shadow-lg relative overflow-hidden group hover:-translate-y-1 transition-all duration-300">
            <div className="absolute -right-6 -top-6 opacity-10 group-hover:scale-110 transition-transform duration-500">
              <Building2 className="w-32 h-32" />
            </div>
            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-4">
                <Building2 className="w-10 h-10" />
                <h3 className="text-sm font-bold uppercase tracking-wider opacity-90">Mon Programme</h3>
              </div>
              <p className="text-2xl font-bold leading-tight mb-1 line-clamp-2">
                {program?.title || registration?.program || 'Aucun programme'}
              </p>
              <p className="text-sm opacity-80">
                {program?.location || registration?.city || 'Localisation non définie'}
              </p>
            </div>
          </div>

          {/* MON BIEN */}
          <div className="bg-[#F5A623] text-white rounded-2xl p-6 shadow-lg relative overflow-hidden group hover:-translate-y-1 transition-all duration-300">
            <div className="absolute -right-6 -top-6 opacity-10 group-hover:scale-110 transition-transform duration-500">
              <Home className="w-32 h-32" />
            </div>
            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-4">
                <Home className="w-10 h-10" />
                <h3 className="text-sm font-bold uppercase tracking-wider opacity-90">Mon Bien</h3>
              </div>
              <p className="text-2xl font-bold leading-tight mb-1">
                {registration?.propertyType || 'Non défini'}
              </p>
              <p className="text-sm opacity-80">
                Budget: {formatCFA(registration?.monthlyBudget)}/mois
              </p>
            </div>
          </div>

          {/* REMBOURSEMENTS CBAO */}
          <div className="md:col-span-2 bg-[#E3F2FD] text-[#1565C0] rounded-2xl p-6 shadow-lg flex items-center gap-6 border border-[#1565C0]/20">
            <div className="p-4 bg-white/60 rounded-full shrink-0">
              <CreditCard className="w-10 h-10" />
            </div>
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider opacity-70 mb-1">Remboursements</h3>
              <p className="text-lg font-bold leading-tight">Vos remboursements sont gérés directement par la CBAO</p>
              <p className="text-sm opacity-70 mt-1">Contactez votre agence CBAO pour toute question sur vos mensualités.</p>
            </div>
          </div>
        </div>

        {/* 3. Actions Rapides */}
        <section>
          <h3 className="text-2xl font-bold mb-6 text-gray-900">Actions rapides</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Link 
              to="/client/documents" 
              className="flex items-center gap-4 p-5 bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md hover:border-[#6B1E2A] hover:bg-[#6B1E2A]/5 transition-all duration-300 group"
            >
              <div className="p-3 bg-gray-50 rounded-lg group-hover:bg-[#6B1E2A] group-hover:text-white transition-colors duration-300">
                <FileText className="w-6 h-6" />
              </div>
              <span className="font-semibold text-gray-800 group-hover:text-[#6B1E2A] transition-colors">Télécharger mes documents</span>
            </Link>
            
            <Link 
              to="/client/paiements" 
              className="flex items-center gap-4 p-5 bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md hover:border-[#6B1E2A] hover:bg-[#6B1E2A]/5 transition-all duration-300 group"
            >
              <div className="p-3 bg-gray-50 rounded-lg group-hover:bg-[#6B1E2A] group-hover:text-white transition-colors duration-300">
                <CreditCard className="w-6 h-6" />
              </div>
              <span className="font-semibold text-gray-800 group-hover:text-[#6B1E2A] transition-colors">Voir mes paiements</span>
            </Link>

            <Link 
              to="/client/echeances" 
              className="flex items-center gap-4 p-5 bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md hover:border-[#6B1E2A] hover:bg-[#6B1E2A]/5 transition-all duration-300 group"
            >
              <div className="p-3 bg-gray-50 rounded-lg group-hover:bg-[#6B1E2A] group-hover:text-white transition-colors duration-300">
                <CalendarDays className="w-6 h-6" />
              </div>
              <span className="font-semibold text-gray-800 group-hover:text-[#6B1E2A] transition-colors">Mes échéances</span>
            </Link>

            <a 
              href="https://wa.me/221776649400" 
              target="_blank" 
              rel="noopener noreferrer"
              className="flex items-center gap-4 p-5 bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md hover:border-[#6B1E2A] hover:bg-[#6B1E2A]/5 transition-all duration-300 group"
            >
              <div className="p-3 bg-gray-50 rounded-lg group-hover:bg-[#6B1E2A] group-hover:text-white transition-colors duration-300">
                <MessageCircle className="w-6 h-6" />
              </div>
              <span className="font-semibold text-gray-800 group-hover:text-[#6B1E2A] transition-colors">Contacter un conseiller</span>
            </a>
          </div>
        </section>

        {/* 4. Program Steps Display */}
        <section className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100">
          <h3 className="text-2xl font-bold mb-8 text-gray-900">Avancement de votre dossier</h3>
          <div className="relative">
            {/* Connecting Line */}
            <div className="absolute top-6 left-6 right-6 h-1 bg-gray-100 hidden md:block -z-10 rounded-full"></div>
            
            <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
              {defaultSteps.map((step, index) => (
                <div key={step.id} className="flex flex-row md:flex-col items-center md:text-center gap-4 md:gap-3 relative">
                  {/* Mobile connecting line */}
                  {index !== defaultSteps.length - 1 && (
                    <div className="absolute top-12 bottom-[-24px] left-6 w-0.5 bg-gray-100 md:hidden -z-10"></div>
                  )}
                  
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center border-4 border-white shadow-sm z-10 transition-all duration-300
                    ${step.status === 'completed' ? 'bg-[#27AE60] text-white' : 
                      step.status === 'current' ? 'bg-[#F5A623] text-white ring-4 ring-[#F5A623]/20' : 
                      step.status === 'error' ? 'bg-[#C62828] text-white' :
                      'bg-gray-100 text-gray-400'}`}
                  >
                    {step.status === 'completed' && <CheckCircle2 className="w-6 h-6" />}
                    {step.status === 'current' && <RefreshCw className="w-6 h-6 animate-spin-slow" style={{ animationDuration: '3s' }} />}
                    {step.status === 'error' && <XCircle className="w-6 h-6" />}
                    {step.status === 'upcoming' && <Hourglass className="w-5 h-5" />}
                  </div>
                  
                  <div className="flex-1 md:flex-none">
                    <h4 className={`font-bold text-sm md:text-base ${
                      step.status === 'completed' ? 'text-gray-900' : 
                      step.status === 'current' ? 'text-[#F5A623]' : 
                      step.status === 'error' ? 'text-[#C62828]' :
                      'text-gray-400'
                    }`}>
                      {step.title}
                    </h4>
                    {step.status === 'current' && (
                      <span className="inline-block mt-1 px-2 py-0.5 bg-[#FFF3E0] text-[#E65100] text-xs font-bold rounded-full">
                        En cours
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

      </main>

      {/* 5. Besoin d'aide ? Section */}
      <section className="bg-[#6B1E2A] text-white py-12 mt-12">
        <div className="container-custom text-center max-w-3xl mx-auto">
          <h2 className="text-3xl font-bold mb-4">Une question sur votre dossier ?</h2>
          <p className="text-lg opacity-90 mb-8">
            Notre équipe est disponible du lundi au vendredi de 8h à 18h pour vous accompagner dans toutes vos démarches.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <a 
              href="https://wa.me/221776649400" 
              target="_blank" 
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#20BD5A] text-white font-bold py-3 px-8 rounded-xl transition-all duration-300 hover:-translate-y-1 shadow-lg w-full sm:w-auto"
            >
              <MessageCircle className="w-5 h-5" />
              WhatsApp
            </a>
            <a 
              href="mailto:contact@cpi-immobilier.sn" 
              className="inline-flex items-center justify-center gap-2 bg-transparent border-2 border-white/30 hover:border-white hover:bg-white/10 text-white font-bold py-3 px-8 rounded-xl transition-all duration-300 w-full sm:w-auto"
            >
              <Mail className="w-5 h-5" />
              Nous écrire
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};

export default DashboardPage;
