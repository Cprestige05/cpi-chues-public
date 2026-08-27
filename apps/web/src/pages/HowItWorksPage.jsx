
import React from 'react';
import { Helmet } from 'react-helmet';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FileText, UserCheck, Landmark, FileSignature, Home, ArrowRight, ChevronRight } from 'lucide-react';
import Header from '@/components/Header.jsx';
import Footer from '@/components/Footer.jsx';
import HeroSection from '@/components/HeroSection.jsx';
import WhatsAppButton from '@/components/WhatsAppButton.jsx';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const steps = [
  {
    icon: FileText,
    title: "Je m'inscris en ligne",
    duration: "5 minutes",
    desc: "Remplissez le formulaire depuis votre téléphone. Votre numéro IPN suffit pour commencer.",
    cta: { text: "Commencer mon inscription →", link: "/inscription" }
  },
  {
    icon: UserCheck,
    title: "Mon dossier est étudié",
    duration: "48h ouvrables",
    desc: "Notre équipe vérifie votre profil et vous contacte pour confirmer votre intérêt et vous présenter les biens disponibles."
  },
  {
    icon: Landmark,
    title: "Je monte mon dossier de financement",
    duration: "15 à 30 jours",
    desc: "Notre équipe vous accompagne dans la constitution de votre dossier bancaire. Conditions préférentielles pour les fonctionnaires."
  },
  {
    icon: FileSignature,
    title: "Je signe mon contrat",
    duration: "Dès accord bancaire",
    desc: "Signature du contrat de vente et de la convention de financement. Titre foncier remis à la livraison."
  },
  {
    icon: Home,
    title: "Je suis mon chantier en ligne",
    duration: "Tout au long du projet",
    desc: "Depuis votre espace personnel, suivez l'avancement de votre logement en temps réel, avec photos et journal de chantier."
  }
];

const HowItWorksPage = () => {
  return (
    <div className="min-h-screen flex flex-col">
      <Helmet>
        <title>Comment ça marche ? | CPI Immobilier</title>
        <meta name="description" content="Découvrez les 5 étapes simples pour devenir propriétaire avec le programme CHUES." />
      </Helmet>

      <Header />

      <main id="main-content" tabIndex={-1} className="flex-grow" style={{ paddingTop: '68px' }}>
        <HeroSection 
          title="Comment ça marche"
          subtitle="Un parcours simple, guidé étape par étape."
          breadcrumb={
            <>
              <Link to="/" style={{ color: 'rgba(255,255,255,.6)' }} className="hover:text-white transition-colors">Accueil</Link>
              <ChevronRight size={12} style={{ color: 'rgba(255,255,255,.6)' }} />
              <span style={{ color: 'rgba(255,255,255,.6)' }}>Comment ça marche</span>
            </>
          }
        />

        {/* Timeline Section */}
        <section className="section-padding bg-background overflow-hidden">
          <div className="container-custom max-w-5xl">
            <div className="relative">
              {/* Vertical Line (Desktop) */}
              <div className="hidden md:block absolute left-1/2 top-0 bottom-0 w-1 bg-muted -translate-x-1/2 rounded-full"></div>

              <div className="space-y-12 md:space-y-24">
                {steps.map((step, index) => {
                  const isEven = index % 2 === 0;
                  return (
                    <motion.div 
                      key={index}
                      initial={{ opacity: 0, y: 50 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, margin: "-100px" }}
                      transition={{ duration: 0.6 }}
                      className={`flex flex-col md:flex-row items-center gap-8 md:gap-16 ${isEven ? 'md:flex-row-reverse' : ''}`}
                    >
                      {/* Content */}
                      <div className={`flex-1 w-full ${isEven ? 'md:text-left' : 'md:text-right'}`}>
                        <div className="bg-card p-8 rounded-2xl border border-border shadow-sm hover:shadow-md transition-shadow relative">
                          <div className="inline-block px-3 py-1 bg-secondary text-secondary-foreground text-sm font-bold rounded-full mb-4">
                            Étape {index + 1} • {step.duration}
                          </div>
                          <h3 className="text-2xl font-bold mb-4 text-foreground">{step.title}</h3>
                          <p className="text-muted-foreground text-lg leading-relaxed mb-6">
                            {step.desc}
                          </p>
                          {step.cta && (
                            <Link to={step.cta.link} className="inline-flex items-center font-bold text-primary hover:text-primary/80 transition-colors">
                              {step.cta.text}
                            </Link>
                          )}
                        </div>
                      </div>

                      {/* Center Icon */}
                      <div className="relative z-10 flex shrink-0 items-center justify-center w-20 h-20 rounded-full bg-primary text-white shadow-xl border-4 border-background">
                        <step.icon size={32} />
                      </div>

                      {/* Empty space for alternating layout */}
                      <div className="flex-1 hidden md:block"></div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Quick FAQ Section */}
        <section className="section-padding bg-secondary">
          <div className="container-custom max-w-3xl">
            <div className="text-center mb-12">
              <h2 className="text-secondary-foreground mb-4">Questions rapides</h2>
              <p className="text-secondary-foreground/70">Les points essentiels à retenir avant de vous lancer.</p>
            </div>

            <Accordion type="single" collapsible className="w-full space-y-4 bg-white p-6 rounded-2xl shadow-sm border border-border/50">
              <AccordionItem value="q1" className="border-b border-border">
                <AccordionTrigger className="text-left font-bold text-lg hover:no-underline hover:text-primary">
                  Dois-je payer pour m'inscrire ?
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground text-base">
                  Non, l'inscription sur la plateforme et l'étude de votre dossier sont 100% gratuites. Vous ne payez rien tant que votre dossier bancaire n'est pas validé.
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="q2" className="border-b border-border">
                <AccordionTrigger className="text-left font-bold text-lg hover:no-underline hover:text-primary">
                  Que se passe-t-il si la banque refuse mon dossier ?
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground text-base">
                  Si votre demande de financement est refusée, votre réservation est annulée sans aucun frais ni pénalité. Notre équipe peut également vous conseiller sur d'autres modes de financement.
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="q3" className="border-none">
                <AccordionTrigger className="text-left font-bold text-lg hover:no-underline hover:text-primary">
                  Puis-je visiter le site avant de signer ?
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground text-base">
                  Oui, des visites de sites sont organisées régulièrement pour les candidats dont le dossier est en cours de validation. Vous pourrez voir l'emplacement exact de votre futur bien.
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>
        </section>

        {/* Final CTA */}
        <section className="py-20 bg-primary text-center">
          <div className="container-custom">
            <h2 className="text-white mb-8">Prêt à concrétiser votre projet ?</h2>
            <Link to="/inscription" className="inline-flex items-center justify-center rounded-xl bg-white text-primary px-8 py-4 text-lg font-bold transition-all hover:bg-secondary hover:shadow-xl hover:-translate-y-1 gap-2">
              Je commence mon inscription <ArrowRight size={20} />
            </Link>
          </div>
        </section>
      </main>

      <WhatsAppButton />
      <Footer />
    </div>
  );
};

export default HowItWorksPage;
