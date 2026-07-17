import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, useInView } from 'framer-motion';
import {
  UserPlus, FolderOpen, ShieldCheck, Send, Landmark,
  CheckCircle2, Banknote, KeyRound, ArrowRight
} from 'lucide-react';

/**
 * ProcessStepsSection — Les 8 vraies étapes du Programme Immobilier des Enseignants
 * Parcours réel : Client → CPI → CBAO Attijariwafa Bank → Décaissement → Livraison
 *
 * ⚠️ Ne pas modifier les étapes sans validation du responsable CPI.
 * CPI ne finance jamais directement — la CBAO est l'unique financeur.
 */

const steps = [
  {
    number: 1,
    icon: UserPlus,
    title: "Inscription & Réservation",
    description: "Créez votre compte, choisissez votre bien (parcelle ou villa) et initiez votre réservation en ligne.",
    actor: "Client",
    actorColor: "bg-blue-100 text-blue-800",
  },
  {
    number: 2,
    icon: FolderOpen,
    title: "Constitution du dossier",
    description: "Téléversez vos pièces justificatives : pièce d'identité, bulletins de salaire, justificatifs de revenus et documents bancaires.",
    actor: "Client",
    actorColor: "bg-blue-100 text-blue-800",
  },
  {
    number: 3,
    icon: ShieldCheck,
    title: "Vérification par CPI",
    description: "L'équipe CPI Immobilier vérifie la conformité et la complétude de votre dossier. Vous êtes notifié à chaque étape.",
    actor: "CPI Immobilier",
    actorColor: "bg-red-100 text-[#8B1A1A]",
  },
  {
    number: 4,
    icon: Send,
    title: "Dépôt à la CBAO",
    description: "CPI Immobilier transmet officiellement votre dossier complet à la CBAO Groupe Attijariwafa Bank.",
    actor: "CPI → CBAO",
    actorColor: "bg-orange-100 text-orange-800",
  },
  {
    number: 5,
    icon: Landmark,
    title: "Analyse bancaire",
    description: "La CBAO Attijariwafa Bank évalue votre dossier de financement selon ses critères d'analyse de risque. Durée estimée : 2 à 4 semaines.",
    actor: "CBAO Attijariwafa Bank",
    actorColor: "bg-green-100 text-green-800",
  },
  {
    number: 6,
    icon: CheckCircle2,
    title: "Validation du financement",
    description: "La CBAO valide votre crédit et vous informe des conditions définitives (taux, durée, mensualités). Signature du contrat de crédit.",
    actor: "CBAO Attijariwafa Bank",
    actorColor: "bg-green-100 text-green-800",
  },
  {
    number: 7,
    icon: Banknote,
    title: "Décaissement des fonds",
    description: "La banque vire les fonds directement à CPI Immobilier. Pour les villas : 35% au démarrage, 30% après élévation, 35% à la livraison.",
    actor: "CBAO → CPI",
    actorColor: "bg-green-100 text-green-800",
  },
  {
    number: 8,
    icon: KeyRound,
    title: "Attribution & Livraison",
    description: "Votre terrain est attribué ou la construction démarre. Vous suivez l'avancement en temps réel sur votre espace client.",
    actor: "CPI Immobilier",
    actorColor: "bg-red-100 text-[#8B1A1A]",
  },
];

const StepCard = ({ step, index, isEven }) => {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-60px' });
  const Icon = step.icon;

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, x: isEven ? 40 : -40 }}
      animate={inView ? { opacity: 1, x: 0 } : {}}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1], delay: 0.05 }}
      className={`relative flex flex-col md:flex-row items-center gap-6 md:gap-0 ${isEven ? 'md:flex-row-reverse' : ''}`}
    >
      {/* Content card */}
      <div className={`md:w-5/12 w-full bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-gray-100 hover:shadow-md hover:border-[#C8A96E]/40 transition-all duration-300 ${isEven ? 'md:ml-auto' : 'md:mr-auto'}`}>
        <div className="flex items-start gap-4">
          <div className="w-11 h-11 rounded-xl bg-[#8B1A1A]/8 flex items-center justify-center flex-shrink-0"
            style={{ backgroundColor: 'rgba(139,26,26,0.08)' }}>
            <Icon className="w-5 h-5 text-[#8B1A1A]" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-lg font-bold text-gray-900 mb-2 leading-snug">{step.title}</h3>
            <p className="text-gray-600 text-sm leading-relaxed mb-3">{step.description}</p>
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${step.actorColor}`}>
              {step.actor}
            </span>
          </div>
        </div>
      </div>

      {/* Center number bubble — desktop only */}
      <div className="hidden md:flex md:w-2/12 justify-center relative z-10">
        <motion.div
          initial={{ scale: 0 }}
          animate={inView ? { scale: 1 } : {}}
          transition={{ duration: 0.4, delay: 0.15, type: 'spring', stiffness: 300 }}
          className="w-14 h-14 rounded-full bg-[#8B1A1A] border-4 border-[#F7F3EC] flex items-center justify-center text-white font-display font-bold text-xl shadow-lg"
        >
          {step.number}
        </motion.div>
      </div>

      {/* Spacer (other side) */}
      <div className="hidden md:block md:w-5/12" />

      {/* Mobile: step number */}
      <div className="flex md:hidden items-center gap-3 self-start">
        <div className="w-9 h-9 rounded-full bg-[#8B1A1A] flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
          {step.number}
        </div>
        <span className="text-xs text-gray-400 font-medium">Étape {step.number}</span>
      </div>
    </motion.div>
  );
};

const ProcessStepsSection = () => {
  const titleRef = useRef(null);
  const titleInView = useInView(titleRef, { once: true, margin: '-60px' });

  return (
    <section className="py-24 bg-[#F7F3EC] overflow-hidden">
      <div className="max-w-5xl mx-auto px-4">

        {/* Header */}
        <motion.div
          ref={titleRef}
          initial={{ opacity: 0, y: 30 }}
          animate={titleInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center mb-20"
        >
          <span className="inline-block px-4 py-1.5 rounded-full bg-[#8B1A1A]/10 text-[#8B1A1A] text-sm font-semibold mb-4 uppercase tracking-wider">
            Votre parcours
          </span>
          <h2 className="text-3xl md:text-4xl font-display font-bold text-gray-900 mb-4">
            De la réservation à la remise des clés
          </h2>
          <p className="text-gray-600 text-lg max-w-2xl mx-auto leading-relaxed">
            Un processus transparent en 8 étapes, piloté par CPI Immobilier et financé exclusivement
            par la <strong>CBAO Groupe Attijariwafa Bank</strong>.
          </p>
        </motion.div>

        {/* Steps */}
        <div className="relative">
          {/* Vertical connector line — desktop */}
          <div className="hidden md:block absolute left-1/2 top-7 bottom-7 w-0.5 bg-gradient-to-b from-[#C8A96E]/20 via-[#C8A96E]/60 to-[#C8A96E]/20 -translate-x-1/2 z-0" />

          <div className="space-y-10 md:space-y-8 relative z-10">
            {steps.map((step, index) => (
              <StepCard key={step.number} step={step} index={index} isEven={index % 2 === 1} />
            ))}
          </div>
        </div>

        {/* Important note */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ duration: 0.55 }}
          className="mt-16 bg-[#8B1A1A]/5 border border-[#8B1A1A]/20 rounded-2xl p-6 flex items-start gap-4"
        >
          <div className="w-10 h-10 rounded-full bg-[#8B1A1A] flex items-center justify-center flex-shrink-0">
            <Landmark className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="font-bold text-[#8B1A1A] mb-1">Financement exclusivement par la CBAO Attijariwafa Bank</p>
            <p className="text-gray-700 text-sm leading-relaxed">
              CPI Immobilier ne gère pas les remboursements ni les échéanciers de crédit. Une fois le financement accordé,
              votre relation bancaire se fait directement avec la CBAO pour tous les remboursements.
            </p>
          </div>
        </motion.div>

        {/* CTA */}
        <div className="mt-12 text-center">
          <Link
            to="/financement"
            className="inline-flex items-center gap-2 px-8 py-3 rounded-xl border-2 border-[#8B1A1A] text-[#8B1A1A] font-bold hover:bg-[#8B1A1A] hover:text-white transition-all duration-300 active:scale-[0.98] mr-4"
          >
            En savoir plus sur le financement
          </Link>
          <Link
            to="/inscription"
            className="inline-flex items-center gap-2 px-8 py-3 rounded-xl bg-[#8B1A1A] text-white font-bold hover:bg-[#7A1515] transition-all duration-300 active:scale-[0.98]"
          >
            Commencer mon dossier <ArrowRight size={18} />
          </Link>
        </div>
      </div>
    </section>
  );
};

export default ProcessStepsSection;
