import React from 'react';
import { Link } from 'react-router-dom';
import { FileText, Clock, Key, ArrowRight } from 'lucide-react';

const FinancingSection = () => {
  return (
    <section id="financing" className="section-padding bg-white scroll-mt-20 border-t border-border">
      <div className="container-custom">
        <div className="text-center mb-16">
          <h2 className="text-foreground mb-4">Financement facilité avec nos banques partenaires</h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            En tant qu'enseignant, bénéficiez de conditions de crédit exceptionnelles grâce à notre partenariat privilégié avec nos banques partenaires.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative mb-16">
          {/* Connecting Line (Desktop only) */}
          <div className="hidden md:block absolute top-12 left-[16%] right-[16%] h-0.5 bg-muted"></div>

          {/* Step 1 */}
          <div className="relative z-10 flex flex-col items-center text-center">
            <div className="w-24 h-24 bg-white rounded-full border-4 border-primary flex items-center justify-center mb-6 shadow-lg">
              <FileText size={32} className="text-primary" />
            </div>
            <h3 className="text-xl font-bold mb-3 text-foreground">1. Je constitue mon dossier</h3>
            <p className="text-muted-foreground text-sm">
              Pièce d'identité, bulletins de salaire, attestation de service et formulaire de réservation CPI.
            </p>
          </div>

          {/* Step 2 */}
          <div className="relative z-10 flex flex-col items-center text-center">
            <div className="w-24 h-24 bg-white rounded-full border-4 border-accent flex items-center justify-center mb-6 shadow-lg">
              <Clock size={32} className="text-accent" />
            </div>
            <h3 className="text-xl font-bold mb-3 text-foreground">2. La banque partenaire étudie ma demande</h3>
            <p className="text-muted-foreground text-sm">
              Traitement prioritaire pour les enseignants. Réponse de principe sous <strong className="text-foreground">15 à 30 jours</strong>.
            </p>
          </div>

          {/* Step 3 */}
          <div className="relative z-10 flex flex-col items-center text-center">
            <div className="w-24 h-24 bg-white rounded-full border-4 border-green-500 flex items-center justify-center mb-6 shadow-lg">
              <Key size={32} className="text-green-500" />
            </div>
            <h3 className="text-xl font-bold mb-3 text-foreground">3. Je signe et j'emménage</h3>
            <p className="text-muted-foreground text-sm">
              Remboursement étalé <strong className="text-foreground">jusqu'à 20 ans</strong> avec des taux d'intérêt préférentiels.
            </p>
          </div>
        </div>

        <div className="text-center">
          <Link to="/financement" className="btn-outline inline-flex items-center gap-2 text-lg">
            Simuler mon financement <ArrowRight size={20} />
          </Link>
        </div>
      </div>
    </section>
  );
};

export default FinancingSection;