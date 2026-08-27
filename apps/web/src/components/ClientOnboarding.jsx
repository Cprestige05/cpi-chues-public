import React, { useState, useEffect } from 'react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

const STORAGE_KEY = 'cpi_onboarding_done';

const STEPS = [
  {
    emoji: '🏠',
    title: 'Bienvenue sur votre espace CPI Immobilier !',
    description:
      "Bienvenue sur votre espace CPI Immobilier ! Voici comment utiliser votre tableau de bord.",
  },
  {
    emoji: '📄',
    title: 'Vos documents',
    description:
      "Uploadez vos 5 documents CBAO dans 'Mes Documents' pour que votre dossier avance rapidement.",
  },
  {
    emoji: '🏗️',
    title: 'Suivi chantier',
    description:
      "Suivez l'avancement de votre construction en temps réel dans 'Mon Chantier'.",
  },
  {
    emoji: '💬',
    title: 'Besoin d\'aide ?',
    description:
      "L'assistant CPI est disponible en bas à droite. Notre équipe répond aussi via Messages.",
  },
];

const ClientOnboarding = () => {
  const [visible, setVisible] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!localStorage.getItem(STORAGE_KEY)) {
      setVisible(true);
    }
  }, []);

  const finish = () => {
    localStorage.setItem(STORAGE_KEY, '1');
    setVisible(false);
  };

  if (!visible) return null;

  const current = STEPS[step];
  const isLast = step === STEPS.length - 1;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4" style={{ backdropFilter: 'blur(4px)', backgroundColor: 'rgba(0,0,0,0.45)' }}>
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md p-8 animate-in fade-in zoom-in-95 duration-300">
        {/* Close button */}
        <button
          onClick={finish}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-muted-foreground hover:bg-muted transition-colors"
          title="Fermer"
        >
          <X size={18} />
        </button>

        {/* Step content */}
        <div className="text-center">
          <div className="text-6xl mb-5">{current.emoji}</div>
          <h2 className="text-xl font-bold text-foreground mb-3">{current.title}</h2>
          <p className="text-muted-foreground leading-relaxed">{current.description}</p>
        </div>

        {/* Step dots */}
        <div className="flex justify-center gap-2 mt-8">
          {STEPS.map((_, i) => (
            <button
              key={i}
              onClick={() => setStep(i)}
              className={`w-2.5 h-2.5 rounded-full transition-all ${
                i === step ? 'bg-[#1400FF] w-6' : 'bg-border'
              }`}
            />
          ))}
        </div>

        {/* Navigation buttons */}
        <div className="flex items-center justify-between mt-6 gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setStep(s => s - 1)}
            disabled={step === 0}
            className="gap-1"
          >
            <ChevronLeft size={16} /> Précédent
          </Button>

          {isLast ? (
            <Button
              size="sm"
              onClick={finish}
              className="bg-[#1400FF] hover:bg-[#6e1515] text-white gap-1"
            >
              Commencer
            </Button>
          ) : (
            <Button
              size="sm"
              onClick={() => setStep(s => s + 1)}
              className="bg-[#1400FF] hover:bg-[#6e1515] text-white gap-1"
            >
              Suivant <ChevronRight size={16} />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ClientOnboarding;
