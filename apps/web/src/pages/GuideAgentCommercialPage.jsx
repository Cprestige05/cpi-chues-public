import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  LayoutDashboard, Users, Building2, Gift, FileText, Wrench,
  ArrowLeft, BookOpen, Printer, CheckCircle, AlertTriangle,
  Info, Star, Phone, Mail, MessageSquare, TrendingUp,
  Target, UserCheck, ChevronRight, Calendar, BarChart2, Award
} from 'lucide-react';

const BRAND_RED = '#1400FF';
const BRAND_GOLD = '#D38918';

const sections = [
  { id: 'dashboard', label: "Vue d'ensemble", icon: LayoutDashboard },
  { id: 'leads', label: 'Leads & Prospects', icon: Users },
  { id: 'programmes', label: 'Programmes & Biens', icon: Building2 },
  { id: 'parrainage', label: 'Parrainage & Commissions', icon: Gift },
  { id: 'reporting', label: 'Reporting Admin', icon: FileText },
  { id: 'outils', label: 'Outils disponibles', icon: Wrench },
];

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};

function TipBox({ children }) {
  return (
    <div className="flex gap-3 p-4 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-sm">
      <Info className="w-5 h-5 flex-shrink-0 mt-0.5" style={{ color: '#D97706' }} />
      <div>{children}</div>
    </div>
  );
}

function WarnBox({ children }) {
  return (
    <div className="flex gap-3 p-4 rounded-lg bg-red-50 border border-red-200 text-red-800 text-sm">
      <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
      <div>{children}</div>
    </div>
  );
}

function StepCard({ number, title, description }) {
  return (
    <div className="flex gap-4 p-4 rounded-lg border border-gray-100 bg-white shadow-sm">
      <div className="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0"
        style={{ backgroundColor: BRAND_RED }}>
        {number}
      </div>
      <div>
        <p className="font-semibold text-gray-800">{title}</p>
        <p className="text-gray-600 text-sm mt-0.5">{description}</p>
      </div>
    </div>
  );
}

function SectionHeader({ icon: Icon, title }) {
  return (
    <div className="flex items-center gap-3 mb-6">
      <div className="p-2 rounded-lg" style={{ backgroundColor: `${BRAND_RED}15` }}>
        <Icon className="w-6 h-6" style={{ color: BRAND_RED }} />
      </div>
      <h2 className="text-2xl font-bold" style={{ color: BRAND_RED }}>{title}</h2>
    </div>
  );
}

export default function GuideAgentCommercialPage() {
  const [activeSection, setActiveSection] = useState('dashboard');

  useEffect(() => {
    const observers = [];
    sections.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (!el) return;
      const obs = new IntersectionObserver(
        ([entry]) => { if (entry.isIntersecting) setActiveSection(id); },
        { rootMargin: '-20% 0px -70% 0px' }
      );
      obs.observe(el);
      observers.push(obs);
    });
    return () => observers.forEach((o) => o.disconnect());
  }, []);

  const scrollTo = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Helmet>
        <title>Guide Agent Commercial — CPI Immobilier</title>
      </Helmet>

      {/* Sticky Header */}
      <div className="sticky top-0 z-40 bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/agent/dashboard">
              <Button variant="ghost" size="sm" className="gap-2 text-gray-600">
                <ArrowLeft className="w-4 h-4" />
                <span className="hidden sm:inline">Tableau de bord</span>
              </Button>
            </Link>
            <div className="h-5 w-px bg-gray-200" />
            <div className="flex items-center gap-2">
              <BookOpen className="w-5 h-5" style={{ color: BRAND_RED }} />
              <span className="font-semibold text-gray-800">Guide Agent Commercial</span>
              <Badge style={{ backgroundColor: `${BRAND_GOLD}20`, color: '#92400e', borderColor: BRAND_GOLD }} variant="outline">
                <Award className="w-3 h-3 mr-1" />
                Agent Commercial
              </Badge>
            </div>
          </div>
          <Button variant="outline" size="sm" className="gap-2" onClick={() => window.print()}>
            <Printer className="w-4 h-4" />
            <span className="hidden sm:inline">Imprimer</span>
          </Button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8 flex gap-8">
        {/* Sidebar TOC */}
        <aside className="hidden lg:block w-56 flex-shrink-0">
          <div className="sticky top-20">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Sommaire</p>
            <nav className="space-y-1">
              {sections.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => scrollTo(id)}
                  className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-left transition-colors ${
                    activeSection === id ? 'font-semibold text-white' : 'text-gray-600 hover:bg-gray-100'
                  }`}
                  style={activeSection === id ? { backgroundColor: BRAND_RED } : {}}
                >
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  <span className="truncate">{label}</span>
                </button>
              ))}
            </nav>
          </div>
        </aside>

        <main id="main-content" tabIndex={-1} className="flex-1 space-y-12 min-w-0">

          {/* Section 1: Dashboard */}
          <motion.section id="dashboard" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
            <Card className="overflow-hidden">
              <div className="h-2" style={{ background: `linear-gradient(90deg, ${BRAND_RED}, ${BRAND_GOLD})` }} />
              <CardHeader>
                <SectionHeader icon={LayoutDashboard} title="Vue d'ensemble Agent Commercial" />
              </CardHeader>
              <CardContent className="space-y-5">
                <p className="text-gray-600 leading-relaxed">
                  Bienvenue dans votre espace Agent Commercial CPI. Ce tableau de bord est votre centre de pilotage
                  pour gérer vos prospects, suivre vos performances et accéder aux informations sur les programmes disponibles.
                </p>

                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {[
                    { label: 'Mes leads actifs', icon: Users, color: '#3B82F6', desc: "Prospects en cours de qualification" },
                    { label: 'Conversions du mois', icon: UserCheck, color: '#16A34A', desc: "Leads convertis en clients" },
                    { label: 'Commissions en attente', icon: Gift, color: BRAND_GOLD, desc: "Commissions à percevoir" },
                    { label: 'RDV planifiés', icon: Calendar, color: '#8B5CF6', desc: "Cette semaine" },
                    { label: 'Objectif mensuel', icon: Target, color: BRAND_RED, desc: "Suivi de votre objectif" },
                    { label: 'Classement', icon: Award, color: '#D97706', desc: "Votre position dans l'équipe" },
                  ].map((kpi) => (
                    <div key={kpi.label} className="p-4 rounded-lg bg-white border border-gray-100 shadow-sm">
                      <div className="flex items-center gap-2 mb-1">
                        <div className="p-1.5 rounded-lg" style={{ backgroundColor: `${kpi.color}15` }}>
                          <kpi.icon className="w-4 h-4" style={{ color: kpi.color }} />
                        </div>
                        <p className="font-semibold text-sm text-gray-800">{kpi.label}</p>
                      </div>
                      <p className="text-xs text-gray-500 pl-8">{kpi.desc}</p>
                    </div>
                  ))}
                </div>

                <div className="p-4 rounded-lg border-l-4 bg-gray-50" style={{ borderColor: BRAND_GOLD }}>
                  <p className="font-semibold text-gray-800 mb-1">Routine quotidienne recommandée</p>
                  <ol className="text-sm text-gray-600 space-y-1 list-decimal pl-4">
                    <li>Consulter les nouveaux leads assignés</li>
                    <li>Appeler les prospects non contactés depuis 24h</li>
                    <li>Mettre à jour le statut de chaque lead dans le CRM</li>
                    <li>Confirmer les RDV du lendemain</li>
                    <li>Soumettre le rapport d'activité quotidien</li>
                  </ol>
                </div>
              </CardContent>
            </Card>
          </motion.section>

          {/* Section 2: Leads */}
          <motion.section id="leads" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
            <Card className="overflow-hidden">
              <div className="h-2" style={{ backgroundColor: BRAND_RED }} />
              <CardHeader>
                <SectionHeader icon={Users} title="Leads & Prospects" />
              </CardHeader>
              <CardContent className="space-y-5">
                <p className="text-gray-600">
                  Un lead est un prospect intéressé par un bien CPI mais pas encore inscrit sur la plateforme.
                  Votre mission est de les qualifier et de les accompagner jusqu'à la réservation.
                </p>

                <h3 className="font-semibold" style={{ color: BRAND_RED }}>Cycle de vie d'un lead</h3>
                <div className="flex items-center gap-1 flex-wrap">
                  {[
                    { label: 'Nouveau', color: '#6366F1' },
                    { label: 'Contacté', color: '#D97706' },
                    { label: 'Qualifié', color: '#2563EB' },
                    { label: 'RDV planifié', color: '#7C3AED' },
                    { label: 'Proposition', color: '#D97706' },
                    { label: 'Converti ✓', color: '#16A34A' },
                    { label: 'Perdu ✗', color: '#6B7280' },
                  ].map((stage, i) => (
                    <React.Fragment key={stage.label}>
                      <span className="px-2.5 py-1 rounded-full text-xs font-medium border"
                        style={{ color: stage.color, backgroundColor: `${stage.color}12`, borderColor: `${stage.color}40` }}>
                        {stage.label}
                      </span>
                      {i < 5 && <ChevronRight className="w-3 h-3 text-gray-300 flex-shrink-0" />}
                    </React.Fragment>
                  ))}
                </div>

                <h3 className="font-semibold" style={{ color: BRAND_RED }}>Qualifier un prospect</h3>
                <div className="grid sm:grid-cols-2 gap-3">
                  {[
                    { q: 'Budget disponible ?', tip: 'Apport personnel + capacité de financement. Oriente vers le bon programme.' },
                    { q: 'Type de bien recherché ?', tip: 'Villa, appartement, terrain. Permet de cibler les lots disponibles adaptés.' },
                    { q: "Délai d'achat ?", tip: 'Achat immédiat, dans 6 mois, dans 1 an. Priorisez les prospects chauds.' },
                    { q: 'Usage du bien ?', tip: 'Résidence principale, investissement, diaspora. Adapte votre argumentaire.' },
                    { q: 'Localisation souhaitée ?', tip: 'Ville, quartier. Oriente vers les programmes géographiquement adaptés.' },
                    { q: 'Comment a-t-il entendu parler de CPI ?', tip: "Source du lead : site web, réseaux sociaux, bouche-à-oreille, parrainage." },
                  ].map((item) => (
                    <div key={item.q} className="p-3 rounded-lg bg-gray-50 border border-gray-100">
                      <p className="font-semibold text-sm text-gray-800">{item.q}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{item.tip}</p>
                    </div>
                  ))}
                </div>

                <h3 className="font-semibold" style={{ color: BRAND_RED }}>Bonnes pratiques de prospection</h3>
                <div className="space-y-2">
                  <StepCard number={1} title="Premier contact dans les 2h" description="Un lead contacté rapidement a 7x plus de chances d'être converti. Appelez dès réception." />
                  <StepCard number={2} title="Écouter avant de vendre" description="Posez les questions de qualification avant de présenter un programme. Adaptez votre offre." />
                  <StepCard number={3} title="Toujours fixer une prochaine étape" description="Chaque appel doit se terminer avec une action définie : rappel, RDV, envoi de doc." />
                  <StepCard number={4} title="Mettre à jour le CRM immédiatement" description="Notez le résultat de chaque contact dans la fiche lead. Ne jamais faire confiance à la mémoire." />
                </div>

                <TipBox>
                  Les leads non contactés depuis plus de 48h sont automatiquement signalés en rouge dans votre tableau de bord. Traitez-les en priorité.
                </TipBox>
              </CardContent>
            </Card>
          </motion.section>

          {/* Section 3: Programmes */}
          <motion.section id="programmes" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
            <Card className="overflow-hidden">
              <div className="h-2" style={{ backgroundColor: BRAND_GOLD }} />
              <CardHeader>
                <SectionHeader icon={Building2} title="Programmes & Biens — Ce qu'il faut montrer aux clients" />
              </CardHeader>
              <CardContent className="space-y-5">
                <p className="text-gray-600">
                  Maîtrisez parfaitement le catalogue CPI pour conseiller vos prospects efficacement et répondre
                  à toutes leurs questions.
                </p>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-lg border border-gray-100 bg-white shadow-sm">
                    <p className="font-semibold text-sm mb-3" style={{ color: BRAND_RED }}>Informations clés par programme</p>
                    <ul className="space-y-1.5 text-sm text-gray-600">
                      {[
                        "Nom et localisation exacte",
                        "Types de biens disponibles",
                        "Gamme de prix (plancher / plafond)",
                        "Disponibilité (lots libres)",
                        "Calendrier prévisionnel de livraison",
                        "Plan de financement proposé",
                        "Avancement actuel du chantier",
                      ].map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <CheckCircle className="w-3.5 h-3.5 text-green-500 mt-0.5 flex-shrink-0" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="p-4 rounded-lg border border-gray-100 bg-white shadow-sm">
                    <p className="font-semibold text-sm mb-3" style={{ color: BRAND_RED }}>Argumentaire de vente</p>
                    <ul className="space-y-1.5 text-sm text-gray-600">
                      {[
                        "Localisation stratégique (accès, commodités)",
                        "Qualité des matériaux et finitions",
                        "Promoteur reconnu et fiable (CPI)",
                        "Flexibilité de paiement",
                        "Potentiel de valorisation",
                        "Accompagnement personnalisé",
                        "Documents légaux en règle",
                      ].map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <Star className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" style={{ color: BRAND_GOLD }} />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <h3 className="font-semibold" style={{ color: BRAND_RED }}>Processus de présentation client</h3>
                <div className="space-y-2">
                  <StepCard number={1} title="Présenter le programme général" description="Commencez par la localisation, le concept et le promoteur (CPI) avant les détails techniques." />
                  <StepCard number={2} title="Montrer les lots disponibles" description="Depuis la plateforme, affichez le plan du programme et les lots disponibles correspondant au budget." />
                  <StepCard number={3} title="Simuler le financement" description="Utilisez le simulateur de paiement pour montrer les tranches et l'impact sur leur budget mensuel." />
                  <StepCard number={4} title="Proposer une visite" description="Si possible, organisez une visite de chantier ou montrez les photos d'avancement disponibles." />
                  <StepCard number={5} title="Initier la réservation" description="Guidez le client vers la création de son compte et le remplissage de son dossier." />
                </div>

                <WarnBox>
                  Ne jamais promettre verbalement une date de livraison ou un prix sans vérification sur la plateforme. Seuls les documents officiels CPI font foi.
                </WarnBox>
              </CardContent>
            </Card>
          </motion.section>

          {/* Section 4: Parrainage & Commissions */}
          <motion.section id="parrainage" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
            <Card className="overflow-hidden">
              <div className="h-2" style={{ backgroundColor: BRAND_RED }} />
              <CardHeader>
                <SectionHeader icon={Gift} title="Parrainage & Commissions" />
              </CardHeader>
              <CardContent className="space-y-5">
                <p className="text-gray-600">
                  Vos revenus sont directement liés aux ventes que vous générez et aux parrainages que vous animez.
                  Comprenez bien le mécanisme pour maximiser vos commissions.
                </p>

                <div className="grid sm:grid-cols-2 gap-5">
                  <div className="space-y-3">
                    <h3 className="font-semibold" style={{ color: BRAND_RED }}>Commissions sur ventes</h3>
                    <div className="p-4 rounded-lg" style={{ backgroundColor: `${BRAND_GOLD}15`, border: `1px solid ${BRAND_GOLD}` }}>
                      <div className="flex items-center gap-2 mb-2">
                        <TrendingUp className="w-5 h-5" style={{ color: BRAND_GOLD }} />
                        <p className="font-semibold text-sm" style={{ color: '#92400e' }}>Comment ça marche ?</p>
                      </div>
                      <ul className="text-xs text-amber-800 space-y-1.5">
                        <li className="flex items-start gap-1.5"><ChevronRight className="w-3 h-3 mt-0.5 flex-shrink-0" />Vous présentez un client à CPI</li>
                        <li className="flex items-start gap-1.5"><ChevronRight className="w-3 h-3 mt-0.5 flex-shrink-0" />Le client s'inscrit avec votre code agent</li>
                        <li className="flex items-start gap-1.5"><ChevronRight className="w-3 h-3 mt-0.5 flex-shrink-0" />Son dossier est validé et l'acompte versé</li>
                        <li className="flex items-start gap-1.5"><ChevronRight className="w-3 h-3 mt-0.5 flex-shrink-0" />Votre commission est calculée et enregistrée</li>
                        <li className="flex items-start gap-1.5"><ChevronRight className="w-3 h-3 mt-0.5 flex-shrink-0" />Versement selon le calendrier défini avec CPI</li>
                      </ul>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h3 className="font-semibold" style={{ color: BRAND_RED }}>Parrainage multi-niveaux</h3>
                    <div className="p-4 rounded-lg bg-blue-50 border border-blue-100">
                      <div className="flex items-center gap-2 mb-2">
                        <Users className="w-5 h-5 text-blue-600" />
                        <p className="font-semibold text-blue-800 text-sm">Réseau de parrainage</p>
                      </div>
                      <ul className="text-xs text-blue-700 space-y-1.5">
                        <li className="flex items-start gap-1.5"><ChevronRight className="w-3 h-3 mt-0.5 flex-shrink-0" />Partagez votre code avec vos clients satisfaits</li>
                        <li className="flex items-start gap-1.5"><ChevronRight className="w-3 h-3 mt-0.5 flex-shrink-0" />Chaque client peut parrainer d'autres clients</li>
                        <li className="flex items-start gap-1.5"><ChevronRight className="w-3 h-3 mt-0.5 flex-shrink-0" />Suivez les filleuls depuis votre tableau de bord</li>
                        <li className="flex items-start gap-1.5"><ChevronRight className="w-3 h-3 mt-0.5 flex-shrink-0" />Les commissions de parrainage s'ajoutent aux vôtres</li>
                      </ul>
                    </div>
                  </div>
                </div>

                <h3 className="font-semibold" style={{ color: BRAND_RED }}>Suivi de vos commissions</h3>
                <div className="space-y-2">
                  <div className="p-4 rounded-lg bg-gray-50 border border-gray-100">
                    <div className="grid sm:grid-cols-3 gap-4 text-center">
                      {[
                        { label: 'En attente', desc: 'Dossiers validés, paiement commission à venir', color: '#D97706' },
                        { label: 'En cours de traitement', desc: 'Ordre de virement émis par CPI', color: '#2563EB' },
                        { label: 'Versé', desc: 'Commission reçue sur votre compte', color: '#16A34A' },
                      ].map((status) => (
                        <div key={status.label}>
                          <div className="w-10 h-10 rounded-full mx-auto mb-2 flex items-center justify-center"
                            style={{ backgroundColor: `${status.color}15` }}>
                            <span className="w-3 h-3 rounded-full" style={{ backgroundColor: status.color }} />
                          </div>
                          <p className="text-xs font-semibold" style={{ color: status.color }}>{status.label}</p>
                          <p className="text-xs text-gray-500 mt-0.5">{status.desc}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <TipBox>
                  Consultez votre tableau de bord commercial quotidiennement pour suivre l'évolution de vos commissions. En cas de désaccord sur un montant, contactez l'administrateur.
                </TipBox>

                <WarnBox>
                  Votre code agent est personnel et confidentiel. Ne le partagez qu'avec des prospects réels. Tout abus peut entraîner la suspension de votre accès et l'annulation des commissions associées.
                </WarnBox>
              </CardContent>
            </Card>
          </motion.section>

          {/* Section 5: Reporting */}
          <motion.section id="reporting" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
            <Card className="overflow-hidden">
              <div className="h-2" style={{ backgroundColor: BRAND_GOLD }} />
              <CardHeader>
                <SectionHeader icon={FileText} title="Reporting à l'Administration" />
              </CardHeader>
              <CardContent className="space-y-5">
                <p className="text-gray-600">
                  En tant qu'agent commercial, vous devez rendre compte régulièrement de votre activité à l'équipe
                  d'administration CPI. Voici les rapports attendus.
                </p>

                <div className="space-y-4">
                  {[
                    {
                      frequency: 'Quotidien',
                      color: '#16A34A',
                      reports: [
                        "Nombre de contacts effectués (appels, messages)",
                        "Nouveaux leads ajoutés dans le CRM",
                        "Statut mis à jour pour chaque lead actif",
                      ],
                    },
                    {
                      frequency: 'Hebdomadaire',
                      color: '#2563EB',
                      reports: [
                        "Bilan des RDV réalisés et résultats",
                        "Pipeline de leads par stade de qualification",
                        "Obstacles rencontrés et besoins de support",
                      ],
                    },
                    {
                      frequency: 'Mensuel',
                      color: BRAND_RED,
                      reports: [
                        "Nombre de clients convertis (réservations)",
                        "Chiffre d'affaires généré",
                        "Taux de conversion leads → clients",
                        "Demande de commissions à valider",
                      ],
                    },
                  ].map((period) => (
                    <div key={period.frequency} className="p-4 rounded-lg bg-white border border-gray-100 shadow-sm">
                      <div className="flex items-center gap-2 mb-3">
                        <Badge style={{ backgroundColor: `${period.color}15`, color: period.color, borderColor: `${period.color}40` }} variant="outline">
                          {period.frequency}
                        </Badge>
                      </div>
                      <ul className="space-y-1.5">
                        {period.reports.map((r) => (
                          <li key={r} className="flex items-start gap-2 text-sm text-gray-600">
                            <BarChart2 className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" style={{ color: period.color }} />
                            {r}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>

                <TipBox>
                  Utilisez la messagerie interne de la plateforme pour envoyer vos rapports. Cela garantit la traçabilité et évite les pertes par e-mail.
                </TipBox>

                <div className="p-4 rounded-lg border-l-4 bg-gray-50" style={{ borderColor: BRAND_RED }}>
                  <p className="font-semibold text-gray-800 mb-2">Que faire en cas de situation difficile ?</p>
                  <ul className="text-sm text-gray-600 space-y-1">
                    <li className="flex items-start gap-2"><ChevronRight className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" style={{ color: BRAND_RED }} />
                      Un client hésite depuis longtemps → Signalez à l'admin pour un contact de relance officiel CPI.
                    </li>
                    <li className="flex items-start gap-2"><ChevronRight className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" style={{ color: BRAND_RED }} />
                      Un client pose une question technique (juridique, notariale) → Redirigez vers l'admin ou le responsable CPI.
                    </li>
                    <li className="flex items-start gap-2"><ChevronRight className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" style={{ color: BRAND_RED }} />
                      Un lot qui vous intéresse semble déjà réservé → Vérifiez sur la plateforme avant d'en parler au client.
                    </li>
                  </ul>
                </div>
              </CardContent>
            </Card>
          </motion.section>

          {/* Section 6: Outils */}
          <motion.section id="outils" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
            <Card className="overflow-hidden">
              <div className="h-2" style={{ backgroundColor: BRAND_RED }} />
              <CardHeader>
                <SectionHeader icon={Wrench} title="Outils Disponibles" />
              </CardHeader>
              <CardContent className="space-y-5">
                <p className="text-gray-600">
                  La plateforme met à votre disposition plusieurs outils pour faciliter votre travail commercial au quotidien.
                </p>

                <div className="grid sm:grid-cols-2 gap-4">
                  {[
                    {
                      tool: 'Catalogue programmes',
                      icon: Building2,
                      color: '#3B82F6',
                      desc: "Accédez à tous les programmes actifs avec leurs lots, prix et disponibilités en temps réel.",
                      link: '/programmes',
                    },
                    {
                      tool: 'Simulateur de financement',
                      icon: BarChart2,
                      color: '#16A34A',
                      desc: "Calculez les tranches de paiement en fonction du prix et du plan de financement choisi.",
                      link: '/simulateur',
                    },
                    {
                      tool: 'CRM Leads',
                      icon: Users,
                      color: BRAND_RED,
                      desc: "Gérez votre pipeline de prospects, suivez les stades de qualification et planifiez les relances.",
                      link: '/agent/leads',
                    },
                    {
                      tool: 'Calendrier RDV',
                      icon: Calendar,
                      color: '#8B5CF6',
                      desc: "Planifiez et gérez vos rendez-vous clients. Synchronisable avec votre agenda personnel.",
                      link: '/agent/calendrier',
                    },
                    {
                      tool: 'Messagerie interne',
                      icon: MessageSquare,
                      color: '#D97706',
                      desc: "Communiquez avec l'équipe admin, partagez des informations et recevez les mises à jour.",
                      link: '/messages',
                    },
                    {
                      tool: 'Tableau de performance',
                      icon: TrendingUp,
                      color: BRAND_GOLD,
                      desc: "Suivez vos KPIs : leads, conversions, commissions et classement dans l'équipe.",
                      link: '/agent/performance',
                    },
                  ].map((tool) => (
                    <div key={tool.tool} className="p-4 rounded-lg bg-white border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
                      <div className="flex items-start gap-3">
                        <div className="p-2 rounded-lg flex-shrink-0" style={{ backgroundColor: `${tool.color}15` }}>
                          <tool.icon className="w-5 h-5" style={{ color: tool.color }} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-sm text-gray-800">{tool.tool}</p>
                          <p className="text-xs text-gray-500 mt-0.5 mb-2">{tool.desc}</p>
                          <Link to={tool.link}>
                            <span className="text-xs font-medium" style={{ color: BRAND_RED }}>
                              Accéder →
                            </span>
                          </Link>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <h3 className="font-semibold" style={{ color: BRAND_RED }}>Contacts utiles</h3>
                <div className="grid sm:grid-cols-3 gap-4">
                  {[
                    { label: 'Support technique', contact: 'Via messagerie interne', icon: MessageSquare },
                    { label: 'Responsable commercial', contact: 'Votre manager direct', icon: Phone },
                    { label: 'Administration CPI', contact: 'admin@cpiimmobilier.ma', icon: Mail },
                  ].map((c) => (
                    <div key={c.label} className="p-3 rounded-lg bg-gray-50 border border-gray-100 text-center">
                      <c.icon className="w-5 h-5 mx-auto mb-1" style={{ color: BRAND_GOLD }} />
                      <p className="text-xs font-semibold text-gray-700">{c.label}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{c.contact}</p>
                    </div>
                  ))}
                </div>

                <TipBox>
                  En cas de bug ou de problème technique sur la plateforme, signalez-le immédiatement via la messagerie interne en précisant la page concernée et le message d'erreur exact.
                </TipBox>
              </CardContent>
            </Card>
          </motion.section>

        </main>
      </div>
    </div>
  );
}
