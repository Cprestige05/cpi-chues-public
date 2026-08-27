import React, { useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { ShieldCheck, Users, Landmark, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

/**
 * PartnersSection — Les 3 partenaires institutionnels du Programme Enseignants Sénégal
 *
 * ⚠️ RÈGLE ABSOLUE :
 * - CPI Immobilier : commercialise et accompagne — NE finance PAS
 * - Banques partenaires (dont la CBAO Attijariwafa Bank) : assurent le financement
 * - CHUES : facilite les adhésions et la communication
 *
 * TODO : Remplacer les blocs colorés par les vrais logos une fois
 * les fichiers déposés dans /public/logos/
 */

const partners = [
  {
    key: 'cpi',
    shortName: 'CPI',
    fullName: 'CPI Immobilier',
    legalName: 'Compagnie Prestige Immobilier — SARL',
    role: 'Promoteur immobilier',
    description:
      "Plus de 22 ans d'expérience dans l'immobilier et le foncier au Sénégal. CPI commercialise les terrains et villas, vérifie les dossiers et accompagne chaque client jusqu'à la livraison.",
    details: [
      'Fondée en 2003',
      '+10 000 clients accompagnés',
      'Promoteur officiel du programme',
    ],
    badge: { text: 'Promoteur officiel', bg: 'bg-[#1400FF]/10', color: 'text-[#1400FF]' },
    icon: ShieldCheck,
    brandBg: '#1400FF',
    borderColor: 'border-[#1400FF]/20',
    accentColor: '#1400FF',
    // Remplacer par : logoSrc: '/logos/cpi-logo.svg'
  },
  {
    key: 'chues',
    shortName: 'CHUES',
    fullName: 'CHUES',
    legalName: "Coopérative d'Habitat des Enseignants du Sénégal",
    role: 'Coopérative institutionnelle',
    description:
      "Initiateur du programme, la CHUES facilite les adhésions, accompagne les enseignants dans leurs démarches administratives et garantit l'accès à la propriété pour le corps enseignant sénégalais.",
    details: [
      '+50 000 membres potentiels',
      'Cadre institutionnel reconnu',
      'Convention signée le 07/01/2026',
    ],
    badge: { text: 'Convention signée', bg: 'bg-blue-50', color: 'text-blue-800' },
    icon: Users,
    brandBg: '#1A3A5C',
    borderColor: 'border-blue-200',
    accentColor: '#1A3A5C',
    // Remplacer par : logoSrc: '/logos/chues-logo.svg'
  },
  {
    key: 'cbao',
    shortName: 'CBAO',
    fullName: 'CBAO Groupe Attijariwafa Bank',
    legalName: 'CBAO Groupe Attijariwafa Bank',
    role: 'Banque partenaire',
    description:
      "Nos banques partenaires assurent le financement du programme. Conditions préférentielles pour les enseignants membres de la CHUES : taux bonifiés, durée jusqu'à 25 ans, financement jusqu'à 100%.",
    details: [
      'Taux préférentiel bonifié',
      "Financement jusqu'à 100%",
      "Durée jusqu'à 25 ans",
    ],
    badge: { text: 'Seul financeur officiel', bg: 'bg-green-50', color: 'text-green-800' },
    icon: Landmark,
    brandBg: '#E2231A',
    borderColor: 'border-red-200',
    accentColor: '#E2231A',
    // Remplacer par : logoSrc: '/logos/cbao-logo.svg'
  },
];

const PartnerCard = ({ partner, index }) => {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-60px' });
  const Icon = partner.icon;

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 32 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1], delay: index * 0.12 }}
      className={`bg-white rounded-2xl border ${partner.borderColor} shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-300 flex flex-col overflow-hidden group`}
    >
      {/* Color accent top bar */}
      <div className="h-1.5 w-full" style={{ backgroundColor: partner.brandBg }} />

      <div className="p-8 flex flex-col flex-1">
        {/* Logo area */}
        <div className="flex items-center gap-4 mb-6">
          {/* TODO : remplacer par <img src={partner.logoSrc} alt={partner.fullName} className="h-12 object-contain" /> */}
          <div
            className="w-14 h-14 rounded-xl flex items-center justify-center text-white font-bold text-sm flex-shrink-0 shadow-md"
            style={{ backgroundColor: partner.brandBg }}
          >
            {partner.shortName}
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-900 leading-tight">{partner.fullName}</h3>
            <p className="text-xs text-gray-500 mt-0.5 leading-snug">{partner.legalName}</p>
          </div>
        </div>

        {/* Role badge */}
        <div className="mb-4">
          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${partner.badge.bg} ${partner.badge.color}`}>
            <Icon size={12} />
            {partner.badge.text}
          </span>
        </div>

        {/* Description */}
        <p className="text-gray-600 text-sm leading-relaxed mb-6 flex-1">
          {partner.description}
        </p>

        {/* Key details */}
        <ul className="space-y-2">
          {partner.details.map((d, i) => (
            <li key={i} className="flex items-center gap-2 text-sm text-gray-700">
              <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ backgroundColor: partner.brandBg }} />
              {d}
            </li>
          ))}
        </ul>
      </div>
    </motion.div>
  );
};

const PartnersSection = () => {
  const titleRef = useRef(null);
  const titleInView = useInView(titleRef, { once: true, margin: '-60px' });

  return (
    <section className="py-24 bg-white">
      <div className="container-custom">

        {/* Header */}
        <motion.div
          ref={titleRef}
          initial={{ opacity: 0, y: 24 }}
          animate={titleInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <span className="inline-block px-4 py-1.5 rounded-full bg-[#1400FF]/10 text-[#1400FF] text-sm font-semibold mb-4 uppercase tracking-wider">
            Partenaires institutionnels
          </span>
          <h2 className="text-3xl md:text-4xl font-display font-bold text-gray-900 mb-4">
            Un programme soutenu par trois institutions solides
          </h2>
          <p className="text-gray-600 text-lg max-w-2xl mx-auto leading-relaxed">
            CPI Immobilier, la CHUES et la CBAO Groupe Attijariwafa Bank unissent leur expertise
            pour vous garantir un accès à la propriété sécurisé, accompagné et financé.
          </p>
        </motion.div>

        {/* Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          {partners.map((partner, index) => (
            <PartnerCard key={partner.key} partner={partner} index={index} />
          ))}
        </div>

        {/* Convention highlight */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ duration: 0.55 }}
          className="bg-[#F4F6FB] border border-[#E2E6F0] rounded-2xl p-8 flex flex-col md:flex-row items-center justify-between gap-6"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-[#D38918]/20 flex items-center justify-center flex-shrink-0">
              <ShieldCheck className="w-6 h-6 text-[#D38918]" />
            </div>
            <div>
              <p className="font-bold text-gray-900 text-lg">Convention tripartite signée le 07 janvier 2026</p>
              <p className="text-gray-600 text-sm mt-0.5">
                CPI Immobilier, CHUES et CBAO Attijariwafa Bank — un engagement officiel et durable pour les enseignants du Sénégal.
              </p>
            </div>
          </div>
          <Link
            to="/financement"
            className="flex-shrink-0 inline-flex items-center gap-2 px-6 py-3 bg-[#1400FF] text-white font-bold rounded-xl hover:bg-[#7A1515] transition-colors text-sm whitespace-nowrap"
          >
            Voir les conditions <ArrowRight size={16} />
          </Link>
        </motion.div>
      </div>
    </section>
  );
};

export default PartnersSection;
