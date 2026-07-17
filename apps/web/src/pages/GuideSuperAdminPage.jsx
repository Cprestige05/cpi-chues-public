import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Crown, UserCog, Building2, CreditCard, BarChart2, HardHat, Settings,
  FileText, ScrollText, Users, Gift, Calendar, Upload, Zap, Shield,
  ArrowLeft, BookOpen, Printer, CheckCircle, XCircle, AlertTriangle,
  Info, Star, Database, Lock, Eye, TrendingUp, Globe, Layers
} from 'lucide-react';

const BRAND_RED = '#8B1A1A';
const BRAND_GOLD = '#C8A96E';

const sections = [
  { id: 'overview', label: 'Vue d\'ensemble', icon: Crown },
  { id: 'inscriptions', label: 'Inscriptions & Dossiers', icon: UserCog },
  { id: 'programmes', label: 'Programmes & Biens', icon: Building2 },
  { id: 'paiements', label: 'Paiements & Validation', icon: CreditCard },
  { id: 'tableau-bord', label: 'Tableau de Bord KPIs', icon: BarChart2 },
  { id: 'terrain-commercial', label: 'Terrain & Commercial', icon: HardHat },
  { id: 'parametres', label: 'Paramètres Système', icon: Settings },
  { id: 'documents-officiels', label: 'Documents Officiels', icon: FileText },
  { id: 'audit', label: "Journal d'Audit", icon: ScrollText },
  { id: 'crm', label: 'CRM & Leads', icon: Users },
  { id: 'commissions', label: 'Commissions & Parrainage', icon: Gift },
  { id: 'calendrier', label: 'Calendrier RDV', icon: Calendar },
  { id: 'import', label: 'Import Excel', icon: Upload },
  { id: 'automatisations', label: 'Automatisations', icon: Zap },
  { id: 'roles', label: 'Rôles & Permissions', icon: Shield },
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

export default function GuideSuperAdminPage() {
  const [activeSection, setActiveSection] = useState('overview');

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
        <title>Guide SuperAdmin — CPI Immobilier</title>
      </Helmet>

      {/* Sticky Header */}
      <div className="sticky top-0 z-40 bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/admin/dashboard">
              <Button variant="ghost" size="sm" className="gap-2 text-gray-600">
                <ArrowLeft className="w-4 h-4" />
                <span className="hidden sm:inline">Tableau de bord</span>
              </Button>
            </Link>
            <div className="h-5 w-px bg-gray-200" />
            <div className="flex items-center gap-2">
              <BookOpen className="w-5 h-5" style={{ color: BRAND_RED }} />
              <span className="font-semibold text-gray-800">Guide SuperAdmin</span>
              <Badge style={{ backgroundColor: `${BRAND_RED}15`, color: BRAND_RED, borderColor: `${BRAND_RED}40` }} variant="outline">
                <Crown className="w-3 h-3 mr-1" />
                SuperAdmin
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
        <aside className="hidden lg:block w-60 flex-shrink-0">
          <div className="sticky top-20">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Sommaire</p>
            <nav className="space-y-0.5 max-h-[80vh] overflow-y-auto pr-1">
              {sections.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => scrollTo(id)}
                  className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-left transition-colors ${
                    activeSection === id ? 'font-semibold text-white' : 'text-gray-600 hover:bg-gray-100'
                  }`}
                  style={activeSection === id ? { backgroundColor: BRAND_RED } : {}}
                >
                  <Icon className="w-3.5 h-3.5 flex-shrink-0" />
                  <span className="truncate">{label}</span>
                </button>
              ))}
            </nav>
          </div>
        </aside>

        <main className="flex-1 space-y-12 min-w-0">

          {/* 1. Overview */}
          <motion.section id="overview" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
            <Card className="overflow-hidden">
              <div className="h-2" style={{ background: `linear-gradient(90deg, ${BRAND_RED}, ${BRAND_GOLD})` }} />
              <CardHeader>
                <SectionHeader icon={Crown} title="Vue d'ensemble SuperAdmin" />
              </CardHeader>
              <CardContent className="space-y-5">
                <p className="text-gray-600 leading-relaxed">
                  Le rôle <strong>SuperAdmin</strong> vous confère un contrôle total sur la plateforme CPI Immobilier.
                  Vous avez accès à l'intégralité des fonctionnalités : configuration système, gestion des utilisateurs,
                  tableaux de bord exclusifs (Terrain et Commercial), journal d'audit, CRM, et bien plus.
                </p>
                <div className="grid sm:grid-cols-3 gap-4">
                  {[
                    { label: 'Dossiers actifs', icon: UserCog, color: '#3B82F6' },
                    { label: 'Programmes gérés', icon: Building2, color: BRAND_RED },
                    { label: 'Paiements ce mois', icon: CreditCard, color: '#16A34A' },
                    { label: 'Leads CRM', icon: Users, color: '#8B5CF6' },
                    { label: 'RDV planifiés', icon: Calendar, color: '#D97706' },
                    { label: 'Automatisations actives', icon: Zap, color: '#EC4899' },
                  ].map((kpi) => (
                    <div key={kpi.label} className="p-4 rounded-lg bg-white border border-gray-100 shadow-sm flex items-center gap-3">
                      <div className="p-2 rounded-lg" style={{ backgroundColor: `${kpi.color}15` }}>
                        <kpi.icon className="w-5 h-5" style={{ color: kpi.color }} />
                      </div>
                      <p className="font-medium text-sm text-gray-700">{kpi.label}</p>
                    </div>
                  ))}
                </div>
                <WarnBox>
                  Vos actions sont permanentes et loguées dans le journal d'audit. Toute modification de paramètre système est irréversible sans intervention manuelle en base de données.
                </WarnBox>
              </CardContent>
            </Card>
          </motion.section>

          {/* 2. Inscriptions */}
          <motion.section id="inscriptions" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
            <Card className="overflow-hidden">
              <div className="h-2" style={{ backgroundColor: BRAND_RED }} />
              <CardHeader>
                <SectionHeader icon={UserCog} title="Inscriptions & Dossiers" />
              </CardHeader>
              <CardContent className="space-y-5">
                <p className="text-gray-600">
                  En tant que SuperAdmin, vous gérez l'intégralité du cycle d'inscription client, avec des capacités
                  étendues par rapport au rôle Admin.
                </p>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-lg bg-gray-50 border border-gray-100">
                    <p className="font-semibold text-sm mb-2" style={{ color: BRAND_RED }}>Capacités SuperAdmin supplémentaires</p>
                    <ul className="space-y-1.5 text-sm text-gray-600">
                      {[
                        "Modifier directement un dossier client",
                        "Réassigner un dossier à un autre admin",
                        "Archiver ou supprimer un dossier",
                        "Voir l'historique complet des modifications",
                        "Exporter tous les dossiers en masse",
                      ].map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <CheckCircle className="w-3.5 h-3.5 text-green-500 mt-0.5 flex-shrink-0" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="p-4 rounded-lg bg-gray-50 border border-gray-100">
                    <p className="font-semibold text-sm mb-2" style={{ color: BRAND_RED }}>Nouvelles inscriptions</p>
                    <div className="space-y-2">
                      <StepCard number={1} title="Révision en masse" description="Filtrez les inscriptions du jour et traitez-les par lot via la vue Kanban." />
                      <StepCard number={2} title="Assignation" description="Attribuez chaque dossier à l'admin responsable selon la charge de travail." />
                    </div>
                  </div>
                </div>
                <TipBox>
                  Utilisez la vue Kanban (SuperAdminKanbanPage) pour une gestion visuelle et rapide des dossiers par statut.
                </TipBox>
              </CardContent>
            </Card>
          </motion.section>

          {/* 3. Programmes */}
          <motion.section id="programmes" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
            <Card className="overflow-hidden">
              <div className="h-2" style={{ backgroundColor: BRAND_GOLD }} />
              <CardHeader>
                <SectionHeader icon={Building2} title="Programmes, Villas & Parcelles" />
              </CardHeader>
              <CardContent className="space-y-5">
                <p className="text-gray-600">
                  La plateforme distingue clairement <strong>Villas</strong> et <strong>Parcelles (Terrain)</strong> — deux modules séparés dans le menu.
                </p>

                {/* Architecture des modules */}
                <div className="grid sm:grid-cols-3 gap-3">
                  {[
                    {
                      icon: '🏠',
                      title: 'Villas',
                      route: '/superadmin/biens',
                      desc: 'Gérez les 3 typologies de villas : F3 (85 m²), F4 RDC (110 m²), F4 R+1 (130 m²). Prix, stock, statut modifiables en temps réel.',
                      color: 'bg-blue-50 border-blue-200',
                    },
                    {
                      icon: '🌍',
                      title: 'Terrain — Parcelles',
                      route: '/superadmin/terrain',
                      desc: 'Inventaire de toutes les parcelles (PARCELLE_225 / PARCELLE_200). Changez le statut lot par lot. Onglet "Suivi chantier" pour l\'avancement.',
                      color: 'bg-green-50 border-green-200',
                    },
                    {
                      icon: '🏗️',
                      title: 'Programmes',
                      route: '/superadmin/programmes',
                      desc: 'Créez et modifiez les programmes immobiliers. Section "Gestion des lots" intégrée : ajoutez / modifiez les lots de chaque programme.',
                      color: 'bg-[#F7F3EC] border-[#C8A96E]/30',
                    },
                  ].map(m => (
                    <div key={m.title} className={`p-4 rounded-xl border ${m.color}`}>
                      <p className="text-2xl mb-2">{m.icon}</p>
                      <p className="font-bold text-sm text-foreground">{m.title}</p>
                      <p className="text-xs text-muted-foreground mt-1">{m.desc}</p>
                      <p className="text-[10px] font-mono text-muted-foreground/60 mt-2">{m.route}</p>
                    </div>
                  ))}
                </div>

                <div className="space-y-2">
                  <StepCard number={1} title="Créer un programme" description="Dans «Programmes», cliquez sur «Nouveau programme». Renseignez le nom, la localisation (ex: Ngolfagnick, Thiès), le type (Parcelles / Villas / Mixte) et la description." />
                  <StepCard number={2} title="Ajouter les lots parcelles" description="Depuis la fiche programme → section «Gestion des lots» → ajoutez les lots avec leur numéro réel, typologie (PARCELLE_225 ou PARCELLE_200), surface et prix." />
                  <StepCard number={3} title="Gérer les villas" description="Dans «Villas» (/superadmin/biens), créez une fiche par typologie de villa (F3/F4/F4_R1) avec stock disponible et prix. Ces données alimentent la page Villas du site." />
                  <StepCard number={4} title="Mettre à jour les statuts parcelles" description="Dans «Terrain — Parcelles» → onglet «Inventaire des parcelles» → utilisez le sélecteur rapide pour passer un lot de Disponible à Réservé ou Vendu dès signature." />
                  <StepCard number={5} title="Suivi chantier" description="Dans «Terrain — Parcelles» → onglet «Suivi chantier» → publiez des rapports d'avancement (phase, %, description) visibles par les clients." />
                </div>
                <WarnBox>
                  La modification du prix d'un lot déjà réservé nécessite un avenant contractuel. Ne modifiez jamais un prix sans accord formel du client et de la direction.
                </WarnBox>
              </CardContent>
            </Card>
          </motion.section>

          {/* 4. Paiements */}
          <motion.section id="paiements" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
            <Card className="overflow-hidden">
              <div className="h-2" style={{ backgroundColor: BRAND_RED }} />
              <CardHeader>
                <SectionHeader icon={CreditCard} title="Paiements & Validation" />
              </CardHeader>
              <CardContent className="space-y-5">
                <p className="text-gray-600">
                  Le SuperAdmin supervise tous les paiements et peut accéder à l'export comptable complet.
                </p>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-lg bg-green-50 border border-green-100">
                    <p className="font-semibold text-green-800 text-sm mb-2">Actions disponibles</p>
                    <ul className="space-y-1 text-xs text-green-700">
                      <li className="flex items-center gap-1.5"><CheckCircle className="w-3.5 h-3.5" />Valider/annuler un paiement</li>
                      <li className="flex items-center gap-1.5"><CheckCircle className="w-3.5 h-3.5" />Modifier un montant enregistré</li>
                      <li className="flex items-center gap-1.5"><CheckCircle className="w-3.5 h-3.5" />Générer une quittance PDF</li>
                      <li className="flex items-center gap-1.5"><CheckCircle className="w-3.5 h-3.5" />Export comptable (Excel)</li>
                      <li className="flex items-center gap-1.5"><CheckCircle className="w-3.5 h-3.5" />Vue consolidée tous programmes</li>
                    </ul>
                  </div>
                  <div className="p-4 rounded-lg bg-red-50 border border-red-100">
                    <p className="font-semibold text-red-800 text-sm mb-2">Alertes à surveiller</p>
                    <ul className="space-y-1 text-xs text-red-700">
                      <li className="flex items-center gap-1.5"><AlertTriangle className="w-3.5 h-3.5" />Échéances dépassées de plus de 30 jours</li>
                      <li className="flex items-center gap-1.5"><AlertTriangle className="w-3.5 h-3.5" />Paiements partiels non justifiés</li>
                      <li className="flex items-center gap-1.5"><AlertTriangle className="w-3.5 h-3.5" />Montants incohérents vs échéancier</li>
                      <li className="flex items-center gap-1.5"><AlertTriangle className="w-3.5 h-3.5" />Justificatifs manquants</li>
                    </ul>
                  </div>
                </div>
                <TipBox>
                  Utilisez SuperAdminExportComptablePage pour générer les états financiers mensuels et les transmettre à la comptabilité.
                </TipBox>
              </CardContent>
            </Card>
          </motion.section>

          {/* 5. Tableau de bord KPIs */}
          <motion.section id="tableau-bord" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
            <Card className="overflow-hidden">
              <div className="h-2" style={{ backgroundColor: BRAND_GOLD }} />
              <CardHeader>
                <SectionHeader icon={BarChart2} title="Tableau de Bord & KPIs" />
              </CardHeader>
              <CardContent className="space-y-5">
                <p className="text-gray-600">
                  Le tableau de bord SuperAdmin offre une vision analytique complète de la performance de la plateforme.
                </p>
                <div className="grid sm:grid-cols-2 gap-3">
                  {[
                    { kpi: 'Taux de conversion', desc: 'Ratio inscriptions → dossiers validés → ventes signées.' },
                    { kpi: 'Encaissements du mois', desc: 'Total des paiements reçus sur la période, par programme.' },
                    { kpi: 'Dossiers en retard', desc: 'Dossiers en attente depuis plus de 7 jours sans action admin.' },
                    { kpi: 'Lots disponibles', desc: 'Inventaire en temps réel par programme et type de bien.' },
                    { kpi: 'Performance agents', desc: 'Nombre de leads et ventes générés par chaque agent commercial.' },
                    { kpi: 'Satisfaction client', desc: 'Taux de réponse aux messages et délai moyen de traitement.' },
                  ].map((item) => (
                    <div key={item.kpi} className="p-3 rounded-lg bg-white border border-gray-100 shadow-sm">
                      <div className="flex items-center gap-2 mb-1">
                        <TrendingUp className="w-4 h-4" style={{ color: BRAND_GOLD }} />
                        <p className="font-semibold text-sm text-gray-800">{item.kpi}</p>
                      </div>
                      <p className="text-xs text-gray-500 pl-6">{item.desc}</p>
                    </div>
                  ))}
                </div>
                <TipBox>
                  La page SuperAdminAnalyticsPage offre des graphiques interactifs. Utilisez les filtres de période pour comparer les performances mois par mois.
                </TipBox>
              </CardContent>
            </Card>
          </motion.section>

          {/* 6. Terrain & Commercial */}
          <motion.section id="terrain-commercial" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
            <Card className="overflow-hidden">
              <div className="h-2" style={{ backgroundColor: BRAND_RED }} />
              <CardHeader>
                <SectionHeader icon={HardHat} title="Terrain — Parcelles & Commercial (Exclusif SuperAdmin)" />
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="p-3 rounded-lg flex items-center gap-2 text-sm font-medium" style={{ backgroundColor: `${BRAND_RED}10`, color: BRAND_RED, border: `1px solid ${BRAND_RED}30` }}>
                  <Lock className="w-4 h-4" />
                  Ces tableaux de bord sont accessibles uniquement par le SuperAdmin. Les Admins n'y ont pas accès.
                </div>

                <div className="grid sm:grid-cols-2 gap-5">
                  <div className="space-y-3">
                    <h3 className="font-semibold" style={{ color: BRAND_RED }}>Terrain — Parcelles</h3>
                    <p className="text-sm text-gray-600">
                      Deux onglets dans ce module :
                      <br/><strong>Inventaire des parcelles</strong> : 2 500 lots PARCELLE_225 (225 m²), filtrable par statut, avec changement rapide Disponible/Réservé/Vendu.
                      <br/><strong>Suivi chantier</strong> : rapports d'avancement par phase.
                    </p>
                    <ul className="space-y-1.5 text-sm text-gray-600">
                      {[
                        "2 500 lots numérotés — programme Ngolfagnick (Thiès)",
                        "Statut par lot : Disponible → Réservé → Vendu",
                        "Suivi chantier : phases, avancement %, rapports",
                        "Carte visuelle des parcelles (ParcelMap)",
                        "Export CSV / Excel des rapports",
                      ].map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <CheckCircle className="w-3.5 h-3.5 text-green-500 mt-0.5 flex-shrink-0" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="space-y-3">
                    <h3 className="font-semibold" style={{ color: BRAND_RED }}>Tableau de bord Commercial</h3>
                    <p className="text-sm text-gray-600">
                      Vue consolidée des performances commerciales : agents, leads, taux de conversion et revenus.
                    </p>
                    <ul className="space-y-1.5 text-sm text-gray-600">
                      {[
                        "Pipeline de ventes par programme",
                        "Performance par agent commercial",
                        "Taux de conversion leads → clients",
                        "Chiffre d'affaires prévisionnel",
                        "Commissions dues aux agents",
                      ].map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <CheckCircle className="w-3.5 h-3.5 text-green-500 mt-0.5 flex-shrink-0" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.section>

          {/* 7. Paramètres */}
          <motion.section id="parametres" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
            <Card className="overflow-hidden">
              <div className="h-2" style={{ backgroundColor: BRAND_GOLD }} />
              <CardHeader>
                <SectionHeader icon={Settings} title="Paramètres Système" />
              </CardHeader>
              <CardContent className="space-y-5">
                <p className="text-gray-600">
                  La section Paramètres vous permet de configurer l'ensemble du comportement de la plateforme.
                </p>
                <div className="space-y-3">
                  {[
                    { cat: "Paramètres généraux", items: ["Nom de l'entreprise et logo", "Devise et langue par défaut", "Fuseau horaire", "Coordonnées du siège"] },
                    { cat: "Notifications", items: ["Templates d'e-mails automatiques", "Délais de rappel (paiements, documents)", "Notifications SMS (si activé)"] },
                    { cat: "Documents & Contrats", items: ["Templates PDF (contrats, quittances)", "En-têtes et pieds de page officiels", "Numérotation automatique"] },
                    { cat: "Sécurité", items: ["Politique de mot de passe", "Durée de session", "Authentification à deux facteurs"] },
                  ].map((section) => (
                    <div key={section.cat} className="p-4 rounded-lg bg-gray-50 border border-gray-100">
                      <p className="font-semibold text-sm text-gray-800 mb-2">{section.cat}</p>
                      <ul className="grid sm:grid-cols-2 gap-1">
                        {section.items.map((item) => (
                          <li key={item} className="flex items-center gap-1.5 text-xs text-gray-600">
                            <Settings className="w-3 h-3 text-gray-400 flex-shrink-0" />
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
                <WarnBox>
                  Toute modification des paramètres système entre en vigueur immédiatement. Testez d'abord en conditions contrôlées. Certains changements (devise, numérotation) affectent les documents déjà générés.
                </WarnBox>
              </CardContent>
            </Card>
          </motion.section>

          {/* 8. Documents officiels */}
          <motion.section id="documents-officiels" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
            <Card className="overflow-hidden">
              <div className="h-2" style={{ backgroundColor: BRAND_RED }} />
              <CardHeader>
                <SectionHeader icon={FileText} title="Documents Officiels" />
              </CardHeader>
              <CardContent className="space-y-5">
                <p className="text-gray-600">
                  Générez et gérez les documents contractuels et officiels depuis la plateforme.
                </p>
                <div className="grid sm:grid-cols-2 gap-4">
                  {[
                    { doc: "Compromis de vente", desc: "Généré automatiquement à partir des données du dossier et du lot réservé." },
                    { doc: "Contrat de vente définitif", desc: "Après validation de tous les paiements et levée des conditions suspensives." },
                    { doc: "Attestation de réservation", desc: "Document provisoire remis au client après versement de l'acompte." },
                    { doc: "Quittance de paiement", desc: "Générée pour chaque tranche encaissée et validée." },
                    { doc: "Attestation de propriété", desc: "Délivrée après signature de l'acte définitif et livraison du bien." },
                    { doc: "Rapport de situation", desc: "Synthèse de l'état d'avancement du dossier à un instant T." },
                  ].map((item) => (
                    <div key={item.doc} className="p-3 rounded-lg bg-white border border-gray-100 shadow-sm">
                      <p className="font-semibold text-sm text-gray-800">{item.doc}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{item.desc}</p>
                    </div>
                  ))}
                </div>
                <TipBox>
                  Utilisez SuperAdminPDFGeneratorPage pour personnaliser les modèles et SuperAdminSignaturePage pour la signature électronique intégrée.
                </TipBox>
              </CardContent>
            </Card>
          </motion.section>

          {/* 9. Audit */}
          <motion.section id="audit" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
            <Card className="overflow-hidden">
              <div className="h-2" style={{ backgroundColor: BRAND_GOLD }} />
              <CardHeader>
                <SectionHeader icon={ScrollText} title="Journal d'Audit" />
              </CardHeader>
              <CardContent className="space-y-5">
                <p className="text-gray-600">
                  Le journal d'audit enregistre chaque action effectuée sur la plateforme avec l'identité de l'auteur,
                  la date et les données modifiées.
                </p>
                <div className="p-4 rounded-lg bg-gray-50 border border-gray-100 font-mono text-xs space-y-2">
                  {[
                    { user: 'admin@cpi.ma', action: 'DOSSIER_VALIDATED', target: 'Client #1234', time: '2026-04-18 09:32' },
                    { user: 'superadmin@cpi.ma', action: 'PAYMENT_RECORDED', target: 'Échéance #567 — 150 000 MAD', time: '2026-04-18 10:15' },
                    { user: 'admin@cpi.ma', action: 'DOC_REJECTED', target: 'CNI Client #890', time: '2026-04-18 11:02' },
                  ].map((log) => (
                    <div key={log.time} className="p-2 rounded bg-white border border-gray-200">
                      <span className="text-gray-400">[{log.time}]</span>{' '}
                      <span className="font-bold" style={{ color: BRAND_RED }}>{log.action}</span>{' '}
                      <span className="text-gray-600">par {log.user}</span>{' '}
                      <span className="text-gray-500">→ {log.target}</span>
                    </div>
                  ))}
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-lg bg-blue-50 border border-blue-100">
                    <p className="font-semibold text-blue-800 text-sm mb-2">Filtres disponibles</p>
                    <ul className="text-xs text-blue-700 space-y-1">
                      <li>• Par utilisateur (admin, agent, client)</li>
                      <li>• Par type d'action (validation, paiement...)</li>
                      <li>• Par entité (dossier, lot, paiement)</li>
                      <li>• Par plage de dates</li>
                    </ul>
                  </div>
                  <div className="p-4 rounded-lg" style={{ backgroundColor: `${BRAND_RED}08`, border: `1px solid ${BRAND_RED}20` }}>
                    <p className="font-semibold text-sm mb-2" style={{ color: BRAND_RED }}>Rétention</p>
                    <p className="text-xs text-gray-600">
                      Le journal conserve 24 mois d'historique. Exportez régulièrement les logs pour archivage selon votre politique de conformité.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.section>

          {/* 10. CRM */}
          <motion.section id="crm" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
            <Card className="overflow-hidden">
              <div className="h-2" style={{ backgroundColor: BRAND_RED }} />
              <CardHeader>
                <SectionHeader icon={Users} title="CRM & Leads" />
              </CardHeader>
              <CardContent className="space-y-5">
                <p className="text-gray-600">
                  Le CRM vous permet de suivre les prospects (leads) avant leur inscription, de les qualifier
                  et de les convertir en clients.
                </p>
                <div className="flex items-center gap-2 flex-wrap mb-2">
                  {['Nouveau lead', 'Contacté', 'Qualifié', 'Rendez-vous planifié', 'Proposition envoyée', 'Converti', 'Perdu'].map((stage) => (
                    <span key={stage} className="px-2 py-1 rounded-full text-xs border border-gray-200 bg-white text-gray-600">
                      {stage}
                    </span>
                  ))}
                </div>
                <div className="space-y-2">
                  <StepCard number={1} title="Saisir un nouveau lead" description="Renseignez nom, contact, programme d'intérêt et source (site, recommandation, agent)." />
                  <StepCard number={2} title="Qualifier le lead" description="Évaluez la capacité financière, le calendrier d'achat et le type de bien recherché." />
                  <StepCard number={3} title="Planifier un RDV" description="Synchronisez avec le calendrier pour programmer une visite ou une présentation." />
                  <StepCard number={4} title="Convertir en client" description="Lors de la réservation, liez le lead au dossier créé pour le suivi de conversion." />
                </div>
                <TipBox>
                  Utilisez SuperAdminLeadsCRMPage pour une vue pipeline complète. Les leads non contactés depuis 7 jours sont automatiquement marqués en rouge.
                </TipBox>
              </CardContent>
            </Card>
          </motion.section>

          {/* 11. Commissions */}
          <motion.section id="commissions" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
            <Card className="overflow-hidden">
              <div className="h-2" style={{ backgroundColor: BRAND_GOLD }} />
              <CardHeader>
                <SectionHeader icon={Gift} title="Commissions & Parrainage" />
              </CardHeader>
              <CardContent className="space-y-5">
                <p className="text-gray-600">
                  Gérez les commissions dues aux agents commerciaux et les récompenses du programme de parrainage client.
                </p>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-lg bg-amber-50 border border-amber-100">
                    <p className="font-semibold text-amber-800 text-sm mb-2">Commissions agents</p>
                    <ul className="text-xs text-amber-700 space-y-1">
                      <li>• Calculées sur le prix de vente du lot</li>
                      <li>• Versées après validation du dossier</li>
                      <li>• Suivi par agent et par programme</li>
                      <li>• Export pour comptabilité</li>
                    </ul>
                  </div>
                  <div className="p-4 rounded-lg" style={{ backgroundColor: `${BRAND_GOLD}15`, border: `1px solid ${BRAND_GOLD}` }}>
                    <p className="font-semibold text-sm mb-2" style={{ color: '#92400e' }}>Parrainage client</p>
                    <ul className="text-xs text-amber-800 space-y-1">
                      <li>• Codes uniques par client</li>
                      <li>• Commission déclenchée à la validation du filleul</li>
                      <li>• Suivi des filleuls actifs/convertis</li>
                      <li>• Historique des versements</li>
                    </ul>
                  </div>
                </div>
                <TipBox>
                  Accédez à SuperAdminCommissionsPage pour valider les commissions en attente et générer les ordres de paiement correspondants.
                </TipBox>
              </CardContent>
            </Card>
          </motion.section>

          {/* 12. Calendrier */}
          <motion.section id="calendrier" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
            <Card className="overflow-hidden">
              <div className="h-2" style={{ backgroundColor: BRAND_RED }} />
              <CardHeader>
                <SectionHeader icon={Calendar} title="Calendrier RDV" />
              </CardHeader>
              <CardContent className="space-y-5">
                <p className="text-gray-600">
                  Le calendrier centralise tous les rendez-vous : visites de chantier, réunions clients, présentations commerciales.
                </p>
                <div className="space-y-2">
                  <StepCard number={1} title="Créer un RDV" description="Cliquez sur un créneau dans le calendrier. Saisissez le titre, les participants et le type (client/interne/visite)." />
                  <StepCard number={2} title="Inviter des participants" description="Ajoutez des clients ou des membres de l'équipe. Ils reçoivent une notification automatique." />
                  <StepCard number={3} title="Lier à un dossier" description="Associez le RDV à un dossier client pour retrouver l'historique dans la fiche client." />
                  <StepCard number={4} title="Rappels automatiques" description="Des rappels sont envoyés 24h et 2h avant le rendez-vous." />
                </div>
                <TipBox>
                  Utilisez la vue «Semaine» pour avoir une vue équipe et éviter les doublons de planification entre agents.
                </TipBox>
              </CardContent>
            </Card>
          </motion.section>

          {/* 13. Import Excel */}
          <motion.section id="import" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
            <Card className="overflow-hidden">
              <div className="h-2" style={{ backgroundColor: BRAND_GOLD }} />
              <CardHeader>
                <SectionHeader icon={Upload} title="Import Excel" />
              </CardHeader>
              <CardContent className="space-y-5">
                <p className="text-gray-600">
                  L'import Excel permet de charger en masse des clients, des lots ou des données de paiement
                  depuis des fichiers tableur existants.
                </p>
                <div className="space-y-2">
                  <StepCard number={1} title="Télécharger le modèle" description="Chaque type d'import dispose d'un modèle Excel officiel. Téléchargez-le depuis SuperAdminImportPage." />
                  <StepCard number={2} title="Remplir le fichier" description="Respectez exactement les colonnes et formats indiqués. Ne pas modifier les en-têtes." />
                  <StepCard number={3} title="Valider avant import" description="Cliquez sur «Valider» pour détecter les erreurs (cellules vides, formats incorrects) avant l'import réel." />
                  <StepCard number={4} title="Lancer l'import" description="Après validation sans erreur, confirmez l'import. Un rapport de résultat est généré." />
                </div>
                <WarnBox>
                  L'import en masse est irréversible. Faites toujours une sauvegarde avant un import important. En cas d'erreur, contactez le support technique CPI.
                </WarnBox>
                <div className="grid sm:grid-cols-3 gap-3">
                  {['Clients', 'Lots / Programmes', 'Paiements'].map((type) => (
                    <div key={type} className="p-3 rounded-lg bg-gray-50 border border-gray-100 text-center">
                      <Upload className="w-5 h-5 mx-auto mb-1" style={{ color: BRAND_GOLD }} />
                      <p className="text-sm font-medium text-gray-700">Import {type}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.section>

          {/* 14. Automatisations */}
          <motion.section id="automatisations" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
            <Card className="overflow-hidden">
              <div className="h-2" style={{ backgroundColor: BRAND_RED }} />
              <CardHeader>
                <SectionHeader icon={Zap} title="Automatisations" />
              </CardHeader>
              <CardContent className="space-y-5">
                <p className="text-gray-600">
                  Les automatisations réduisent les tâches répétitives en déclenchant des actions automatiques
                  selon des événements définis.
                </p>
                <div className="grid sm:grid-cols-2 gap-4">
                  {[
                    { trigger: "Dossier soumis", action: "Notifier l'admin assigné par e-mail" },
                    { trigger: "Dossier validé", action: "Envoyer l'attestation de réservation au client" },
                    { trigger: "Échéance J-7", action: "Envoyer un rappel de paiement au client" },
                    { trigger: "Paiement enregistré", action: "Générer et envoyer la quittance PDF" },
                    { trigger: "Document manquant", action: "Relance automatique après 48h sans réponse" },
                    { trigger: "Avancement chantier ≥ 50%", action: "Notifier les clients concernés" },
                  ].map((auto) => (
                    <div key={auto.trigger} className="p-3 rounded-lg bg-white border border-gray-100 shadow-sm">
                      <div className="flex items-start gap-2">
                        <Zap className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: BRAND_GOLD }} />
                        <div>
                          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Déclencheur</p>
                          <p className="text-sm text-gray-800">{auto.trigger}</p>
                          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mt-1">Action</p>
                          <p className="text-sm text-gray-600">{auto.action}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <TipBox>
                  Accédez à SuperAdminAutomationPage pour activer, désactiver ou modifier les automatisations. Chaque automatisation peut être testée en mode «dry run» avant activation.
                </TipBox>
              </CardContent>
            </Card>
          </motion.section>

          {/* 15. Rôles & Permissions */}
          <motion.section id="roles" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
            <Card className="overflow-hidden">
              <div className="h-2" style={{ background: `linear-gradient(90deg, ${BRAND_RED}, ${BRAND_GOLD})` }} />
              <CardHeader>
                <SectionHeader icon={Shield} title="Rôles & Permissions" />
              </CardHeader>
              <CardContent className="space-y-5">
                <p className="text-gray-600">
                  La plateforme distingue trois rôles avec des niveaux d'accès strictement hiérarchisés.
                  Ne jamais confondre ces rôles lors de la configuration d'un compte.
                </p>

                <WarnBox>
                  <strong>Règle absolue :</strong> SuperAdmin &gt; Admin &gt; Client (user). Un utilisateur ne peut avoir qu'un seul rôle. Attribuer le mauvais rôle donne accès à des données sensibles ou bloque l'accès légitime.
                </WarnBox>

                <div className="space-y-4">
                  {[
                    {
                      role: 'SuperAdmin',
                      color: BRAND_RED,
                      desc: 'Contrôle total. Configuration, audit, terrain, commercial, utilisateurs.',
                      access: ['Tous les modules sans exception', 'Paramètres système', 'Journal d\'audit', 'Terrain & Commercial', 'Gestion des rôles'],
                    },
                    {
                      role: 'Admin',
                      color: '#2563EB',
                      desc: 'Gestion opérationnelle des dossiers, paiements, documents et chantier.',
                      access: ['Dossiers & inscriptions', 'Paiements & documents', 'Suivi chantier', 'Rapports opérationnels'],
                      denied: ['Terrain', 'Commercial', 'Paramètres', 'Utilisateurs', 'Audit'],
                    },
                    {
                      role: 'Client (user)',
                      color: '#16A34A',
                      desc: 'Espace personnel limité à sa réservation, ses documents et son suivi.',
                      access: ['Tableau de bord personnel', 'Ma réservation', 'Mes documents', 'Échéancier', 'Parrainage', 'Messagerie'],
                    },
                  ].map((r) => (
                    <div key={r.role} className="p-4 rounded-lg border border-gray-100 bg-white shadow-sm">
                      <div className="flex items-center gap-2 mb-3">
                        <Badge style={{ backgroundColor: `${r.color}15`, color: r.color, borderColor: `${r.color}40` }} variant="outline">
                          {r.role}
                        </Badge>
                        <p className="text-sm text-gray-600">{r.desc}</p>
                      </div>
                      <div className="grid sm:grid-cols-2 gap-3">
                        <div>
                          <p className="text-xs font-semibold text-green-600 mb-1">Accès accordé</p>
                          <ul className="space-y-0.5">
                            {r.access.map((a) => (
                              <li key={a} className="flex items-center gap-1.5 text-xs text-gray-600">
                                <CheckCircle className="w-3 h-3 text-green-500 flex-shrink-0" />
                                {a}
                              </li>
                            ))}
                          </ul>
                        </div>
                        {r.denied && (
                          <div>
                            <p className="text-xs font-semibold text-red-600 mb-1">Accès refusé</p>
                            <ul className="space-y-0.5">
                              {r.denied.map((d) => (
                                <li key={d} className="flex items-center gap-1.5 text-xs text-gray-600">
                                  <XCircle className="w-3 h-3 text-red-400 flex-shrink-0" />
                                  {d}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <TipBox>
                  Pour modifier le rôle d'un utilisateur, accédez à AdminUtilisateursPage, recherchez l'utilisateur et modifiez son rôle dans sa fiche. Le changement prend effet immédiatement à sa prochaine connexion.
                </TipBox>
              </CardContent>
            </Card>
          </motion.section>

        </main>
      </div>
    </div>
  );
}
