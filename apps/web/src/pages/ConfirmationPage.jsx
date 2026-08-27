
import React from 'react';
import { useLocation, Link, Navigate } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import {
  CheckCircle, Mail, MessageCircle, Home, ChevronRight,
  ClipboardList, Clock, ShieldCheck,
} from 'lucide-react';
import Header from '@/components/Header.jsx';
import Footer from '@/components/Footer.jsx';
import HeroSection from '@/components/HeroSection.jsx';

const ConfirmationPage = () => {
  const location = useLocation();
  const user = location.state?.user;
  const reservation = location.state?.reservation;

  const displayName = user?.firstName || user?.prenom || reservation?.firstName || 'Enseignant';
  const displayEmail = user?.email?.trim().toLowerCase() || reservation?.email || '';

  if (!user && !reservation) {
    return <Navigate to="/inscription" replace />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Helmet>
        <title>Inscription Confirmée | CPI Immobilier</title>
      </Helmet>
      <Header />

      <main id="main-content" tabIndex={-1} className="flex-grow" style={{ paddingTop: '68px' }}>
        <HeroSection
          title="Confirmation"
          breadcrumb={
            <>
              <Link to="/" style={{ color: 'rgba(255,255,255,.6)' }} className="hover:text-white transition-colors">Accueil</Link>
              <ChevronRight size={12} style={{ color: 'rgba(255,255,255,.6)' }} />
              <span style={{ color: 'rgba(255,255,255,.6)' }}>Confirmation</span>
            </>
          }
        />

        <div className="max-w-2xl mx-auto px-4 py-10 w-full">
          <div className="bg-white rounded-3xl shadow-xl p-8 md:p-12 border border-border animate-in zoom-in-95 duration-500 space-y-8">

            {/* Header */}
            <div className="text-center">
              <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <CheckCircle className="text-green-500" size={48} />
              </div>
              <h2 className="text-3xl md:text-4xl font-bold mb-3 text-foreground">
                Demande enregistrée !
              </h2>
              <p className="text-lg text-muted-foreground">
                Merci <strong className="text-foreground">{displayName}</strong>. Votre dossier a bien été reçu.
              </p>
            </div>

            {/* Next steps */}
            <div className="space-y-3">
              <h3 className="font-bold text-foreground flex items-center gap-2">
                <ClipboardList size={20} className="text-primary" /> Prochaines étapes
              </h3>

              <div className="flex items-start gap-4 p-4 bg-muted/30 rounded-xl border border-border">
                <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm shrink-0">1</div>
                <div>
                  <p className="font-semibold text-foreground text-sm">Dossier en cours d'étude</p>
                  <p className="text-sm text-muted-foreground mt-0.5">Notre équipe analyse votre candidature. Délai : 24–48h ouvrables.</p>
                </div>
              </div>

              <div className="flex items-start gap-4 p-4 bg-muted/30 rounded-xl border border-border">
                <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm shrink-0">2</div>
                <div>
                  <p className="font-semibold text-foreground text-sm">Validation de votre dossier</p>
                  <p className="text-sm text-muted-foreground mt-0.5">Une fois validé par l'administrateur, vous recevrez une confirmation pour accéder à votre espace complet.</p>
                </div>
              </div>

              <div className="flex items-start gap-4 p-4 bg-muted/30 rounded-xl border border-border">
                <Clock size={20} className="text-primary shrink-0 mt-1" />
                <div>
                  <p className="font-semibold text-foreground text-sm">Suivi depuis votre tableau de bord</p>
                  <p className="text-sm text-muted-foreground mt-0.5">Connectez-vous à tout moment pour suivre l'avancement de votre dossier et déposer vos documents.</p>
                </div>
              </div>
            </div>

            {/* Contact */}
            <div className="bg-muted/20 border border-border rounded-2xl p-5 flex items-start gap-4">
              <Mail className="text-primary shrink-0 mt-1" size={20} />
              <div>
                <p className="font-semibold text-foreground text-sm">Un email de confirmation a été envoyé à</p>
                <p className="text-primary font-medium text-sm mt-0.5">{displayEmail}</p>
              </div>
            </div>

            {/* Pending validation notice */}
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 flex items-start gap-4">
              <Clock className="text-amber-500 shrink-0 mt-0.5" size={20} />
              <div>
                <p className="font-semibold text-amber-800 text-sm">Votre compte est en attente de validation</p>
                <p className="text-amber-700 text-sm mt-1 leading-relaxed">
                  Notre équipe examinera votre dossier sous <strong>24–48h ouvrables</strong>.
                  Vous recevrez un email de confirmation dès que votre accès sera activé.
                </p>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-4">
              <Link
                to="/en-attente-validation"
                className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground py-4 px-6 rounded-xl font-bold flex items-center justify-center gap-2 transition-colors shadow-md"
              >
                <ShieldCheck size={20} /> Suivre mon dossier
              </Link>
              <a
                href="https://wa.me/221776649400"
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 bg-[#25D366] hover:bg-[#1da851] text-white py-4 px-6 rounded-xl font-bold flex items-center justify-center gap-2 transition-colors"
              >
                <MessageCircle size={20} /> Contacter sur WhatsApp
              </a>
            </div>

            <div className="text-center">
              <Link to="/" className="text-sm text-muted-foreground hover:text-primary transition-colors flex items-center justify-center gap-1">
                <Home size={14} /> Retour à l'accueil
              </Link>
            </div>

          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default ConfirmationPage;
