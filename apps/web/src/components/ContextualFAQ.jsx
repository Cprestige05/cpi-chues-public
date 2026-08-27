
import React from 'react';
import { HelpCircle } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

const faqData = {
  registration: [
    { q: "Qui peut s'inscrire?", a: "Les enseignants membres actifs de CHUES." },
    { q: "Faut-il être déjà membre CHUES?", a: "Oui, l'adhésion CHUES est obligatoire." },
    { q: "Combien de temps prend l'inscription?", a: "Environ 5 minutes." }
  ],
  dashboard: [
    { q: "Que signifie Pré-approuvé?", a: "Votre dossier a été validé par CPI, en attente de la banque partenaire." },
    { q: "Combien de temps prend la validation bancaire?", a: "Entre 5 et 10 jours ouvrables." },
    { q: "Puis-je modifier mon dossier après l'inscription?", a: "Oui, tant qu'il n'est pas signé." }
  ],
  documents: [
    { q: "Quels formats sont acceptés?", a: "PDF, JPG, PNG." },
    { q: "Puis-je uploader plusieurs documents?", a: "Oui, jusqu'à 10 fichiers par dossier." }
  ]
};

const ContextualFAQ = ({ page = 'registration' }) => {
  const questions = faqData[page] || faqData.registration;

  return (
    <div className="bg-card rounded-2xl border p-6 shadow-sm">
      <h3 className="font-display font-bold text-xl text-foreground mb-4 flex items-center gap-2">
        <HelpCircle className="text-primary" size={20} /> Questions Fréquentes
      </h3>
      <Accordion type="single" collapsible className="w-full">
        {questions.map((item, i) => (
          <AccordionItem key={i} value={`item-${i}`} className="border-b border-border/50">
            <AccordionTrigger className="text-left font-medium hover:no-underline text-foreground hover:text-primary transition-colors py-3">
              <span className="flex items-center gap-2">
                <span className="text-muted-foreground">?</span> {item.q}
              </span>
            </AccordionTrigger>
            <AccordionContent className="text-muted-foreground leading-relaxed">
              {item.a}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
};

export default ContextualFAQ;
