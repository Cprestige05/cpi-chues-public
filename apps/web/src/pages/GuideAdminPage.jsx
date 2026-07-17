import React, { useState, useEffect, useRef } from 'react';
import { Helmet } from 'react-helmet';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Shield, FolderOpen, Users, CreditCard, FileText, HardHat,
  BarChart2, Lightbulb, ArrowLeft, BookOpen, Printer,
  CheckCircle, XCircle, Clock, AlertTriangle, Info, Eye,
  Lock, Star, ChevronRight, ListChecks, Settings
} from 'lucide-react';

const BRAND_RED = '#8B1A1A';
const BRAND_GOLD = '#C8A96E';

const sections = [
  { id: 'role', label: 'Rôle Admin vs SuperAdmin', icon: Shield },
  { id: 'dossiers', label: 'Gestion des dossiers', icon: FolderOpen },
  { id: 'clients', label: 'Clients & Commandes', icon: Users },
  { id: 'paiements', label: 'Paiements', icon: CreditCard },
  { id: 'documents', label: 'Documents clients', icon: FileText },
  { id: 'chantier', label: 'Suivi chantier', icon: HardHat },
  { id: 'rapports', label: 'Rapports & Exports', icon: BarChart2 },
  { id: 'bonnes-pratiques', label: 'Bonnes pratiques', icon: Lightbulb },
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

function PermRow({ label, admin, superAdmin }) {
  return (
    <tr className="border-b border-gray-100">
      <td className="py-2 pr-4 text-sm text-gray-700">{label}</td>
      <td className="py-2 pr-4 text-center">
        {admin
          ? <CheckCircle className="w-4 h-4 text-green-500 mx-auto" />
          : <XCircle className="w-4 h-4 text-red-400 mx-auto" />}
      </td>
      <td className="py-2 text-center">
        <CheckCircle className="w-4 h-4 text-green-500 mx-auto" />
      </td>
    </tr>
  );
}

export default function GuideAdminPage() {
  const [activeSection, setActiveSection] = useState('role');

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
        <title>Guide Administrateur — CPI Immobilier</title>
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
              <span className="font-semibold text-gray-800">Guide Administrateur</span>
              <Badge style={{ backgroundColor: '#EFF6FF', color: '#1D4ED8', borderColor: '#BFDBFE' }} variant="outline">
                Rôle: Admin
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
        {/* Sidebar */}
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

        <main className="flex-1 space-y-12 min-w-0">

          {/* Section 1: Rôles */}
          <motion.section id="role" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
            <Card className="overflow-hidden">
              <div className="h-2" style={{ backgroundColor: BRAND_RED }} />
              <CardHeader>
                <SectionHeader icon={Shield} title="Rôle Admin vs SuperAdmin" />
              </CardHeader>
              <CardContent className="space-y-5">
                <p className="text-gray-600">
                  La plateforme CPI distingue deux niveaux d'accès privilégiés : <strong>Admin</strong> et <strong>SuperAdmin</strong>.
                  En tant qu'administrateur, votre périmètre est défini ci-dessous.
                </p>

                <WarnBox>
                  <strong>Important :</strong> Les sections Terrain, Commercial, Paramètres système et Gestion des utilisateurs sont réservées exclusivement au SuperAdmin. Vous n'y avez pas accès et ne devez pas tenter d'y naviguer.
                </WarnBox>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b-2 border-gray-200">
                        <th className="text-left py-3 pr-4 font-semibold text-gray-700">Fonctionnalité</th>
                        <th className="py-3 pr-4 font-semibold text-center text-blue-700">Admin</th>
                        <th className="py-3 font-semibold text-center" style={{ color: BRAND_RED }}>SuperAdmin</th>
                      </tr>
                    </thead>
                    <tbody>
                      <PermRow label="Voir les dossiers clients" admin={true} superAdmin={true} />
                      <PermRow label="Valider / Rejeter dossiers" admin={true} superAdmin={true} />
                      <PermRow label="Gérer les paiements" admin={true} superAdmin={true} />
                      <PermRow label="Accéder aux documents clients" admin={true} superAdmin={true} />
                      <PermRow label="Suivi chantier" admin={true} superAdmin={true} />
                      <PermRow label="Rapports & exports" admin={true} superAdmin={true} />
                      <PermRow label="Tableau de bord Terrain" admin={false} superAdmin={true} />
                      <PermRow label="Tableau de bord Commercial" admin={false} superAdmin={true} />
                      <PermRow label="Paramètres système" admin={false} superAdmin={true} />
                      <PermRow label="Gestion des utilisateurs & rôles" admin={false} superAdmin={true} />
                      <PermRow label="Journal d'audit" admin={false} superAdmin={true} />
                      <PermRow label="CRM & Leads" admin={false} superAdmin={true} />
                    </tbody>
                  </table>
                </div>

                <div className="grid sm:grid-cols-2 gap-4 mt-4">
                  <div className="p-4 rounded-lg bg-blue-50 border border-blue-100">
                    <div className="flex items-center gap-2 mb-2">
                      <Shield className="w-4 h-4 text-blue-600" />
                      <p className="font-semibold text-blue-800 text-sm">Votre rôle : Admin</p>
                    </div>
                    <p className="text-xs text-blue-700">
                      Vous gérez les dossiers clients, validez les paiements, suivez l'avancement du chantier et produisez des rapports opérationnels.
                    </p>
                  </div>
                  <div className="p-4 rounded-lg border" style={{ backgroundColor: `${BRAND_RED}08`, borderColor: `${BRAND_RED}30` }}>
                    <div className="flex items-center gap-2 mb-2">
                      <Lock className="w-4 h-4" style={{ color: BRAND_RED }} />
                      <p className="font-semibold text-sm" style={{ color: BRAND_RED }}>SuperAdmin</p>
                    </div>
                    <p className="text-xs text-gray-600">
                      Contrôle total du système : configuration, utilisateurs, terrain, commercial, audit complet.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.section>

          {/* Section 2: Dossiers */}
          <motion.section id="dossiers" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
            <Card className="overflow-hidden">
              <div className="h-2" style={{ backgroundColor: BRAND_GOLD }} />
              <CardHeader>
                <SectionHeader icon={FolderOpen} title="Gestion des Dossiers Clients" />
              </CardHeader>
              <CardContent className="space-y-5">
                <p className="text-gray-600">
                  La gestion des dossiers est au cœur de votre activité. Chaque dossier client suit un cycle de vie précis.
                </p>

                <div className="flex items-center gap-2 flex-wrap">
                  {[
                    { label: 'Nouveau', color: '#6366F1', bg: '#EEF2FF' },
                    { label: 'En cours', color: '#D97706', bg: '#FEF3C7' },
                    { label: 'Documents manquants', color: '#DC2626', bg: '#FEF2F2' },
                    { label: 'Validé', color: '#16A34A', bg: '#F0FDF4' },
                    { label: 'Rejeté', color: '#6B7280', bg: '#F9FAFB' },
                  ].map((s) => (
                    <span key={s.label} className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border"
                      style={{ color: s.color, backgroundColor: s.bg, borderColor: `${s.color}40` }}>
                      <ChevronRight className="w-3 h-3" />
                      {s.label}
                    </span>
                  ))}
                </div>

                <h3 className="font-semibold" style={{ color: BRAND_RED }}>Valider un dossier</h3>
                <div className="space-y-2">
                  <StepCard number={1} title="Ouvrir le dossier" description="Dans la liste des dossiers, cliquez sur le nom du client pour afficher le détail complet." />
                  <StepCard number={2} title="Vérifier les informations" description="Contrôlez les données personnelles, le type de bien, le programme et le lot réservé." />
                  <StepCard number={3} title="Contrôler les documents" description="Vérifiez que tous les documents obligatoires sont présents et lisibles (CNI, RIB, bulletins)." />
                  <StepCard number={4} title="Valider ou demander des compléments" description='Cliquez sur "Valider" si tout est conforme, ou sur "Documents manquants" pour notifier le client.' />
                  <StepCard number={5} title="Rejeter si nécessaire" description={"En cas de fraude ou d'incohérence grave, utilisez \"Rejeter\" en précisant le motif dans le champ prévu."} />
                </div>

                <TipBox>
                  Toujours renseigner un commentaire lors d'un rejet. Le client reçoit ce message et doit comprendre ce qui est attendu pour soumettre à nouveau son dossier.
                </TipBox>

                <WarnBox>
                  Ne jamais valider un dossier sans avoir vérifié l'authenticité de la pièce d'identité. En cas de doute, escaladez au SuperAdmin.
                </WarnBox>
              </CardContent>
            </Card>
          </motion.section>

          {/* Section 3: Clients */}
          <motion.section id="clients" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
            <Card className="overflow-hidden">
              <div className="h-2" style={{ backgroundColor: BRAND_RED }} />
              <CardHeader>
                <SectionHeader icon={Users} title="Clients & Commandes" />
              </CardHeader>
              <CardContent className="space-y-5">
                <p className="text-gray-600">
                  La section Clients vous offre une vue 360° sur chaque client et ses commandes associées.
                </p>
                <div className="grid sm:grid-cols-2 gap-4">
                  {[
                    { title: 'Fiche client', items: ["Informations d'identité", 'Coordonnées (tél, mail)', 'Historique des dossiers', 'Documents téléversés'] },
                    { title: 'Commandes', items: ['Programme et lot réservé', 'Statut de la commande', 'Historique des paiements', 'Documents contractuels'] },
                  ].map((col) => (
                    <div key={col.title} className="p-4 rounded-lg bg-gray-50 border border-gray-100">
                      <p className="font-semibold text-gray-800 mb-3" style={{ color: BRAND_RED }}>{col.title}</p>
                      <ul className="space-y-1.5">
                        {col.items.map((item) => (
                          <li key={item} className="flex items-center gap-2 text-sm text-gray-600">
                            <CheckCircle className="w-3.5 h-3.5 text-green-500 flex-shrink-0" />
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
                <TipBox>
                  Utilisez la barre de recherche pour filtrer par nom, téléphone ou numéro de dossier. Vous pouvez également filtrer par statut (validé, en attente, rejeté).
                </TipBox>
              </CardContent>
            </Card>
          </motion.section>

          {/* Section 4: Paiements */}
          <motion.section id="paiements" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
            <Card className="overflow-hidden">
              <div className="h-2" style={{ backgroundColor: BRAND_GOLD }} />
              <CardHeader>
                <SectionHeader icon={CreditCard} title="Paiements" />
              </CardHeader>
              <CardContent className="space-y-5">
                <p className="text-gray-600">
                  Vous avez la responsabilité d'enregistrer et de vérifier les paiements effectués par les clients.
                </p>

                <h3 className="font-semibold" style={{ color: BRAND_RED }}>Enregistrer un paiement</h3>
                <div className="space-y-2">
                  <StepCard number={1} title="Accéder à la section Paiements" description="Dans le menu latéral, cliquez sur «Paiements» pour afficher la liste des échéances." />
                  <StepCard number={2} title="Rechercher l'échéance du client" description="Filtrez par nom, numéro de dossier ou date d'échéance pour trouver la ligne à traiter." />
                  <StepCard number={3} title="Saisir les informations" description="Renseignez le montant reçu, la date de réception, le mode de paiement (virement, chèque, espèces) et la référence." />
                  <StepCard number={4} title="Joindre le justificatif" description="Téléversez la preuve de paiement (bordereau de virement, reçu de chèque)." />
                  <StepCard number={5} title="Confirmer" description="Cliquez sur «Enregistrer». Le statut de l'échéance passe automatiquement à «Payé»." />
                </div>

                <h3 className="font-semibold" style={{ color: BRAND_RED }}>Vérifier un paiement</h3>
                <div className="p-4 rounded-lg bg-gray-50 border border-gray-100 space-y-2 text-sm text-gray-700">
                  <div className="flex items-start gap-2"><CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" /><span>Montant correspond à l'échéancier signé</span></div>
                  <div className="flex items-start gap-2"><CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" /><span>Référence du dossier indiquée sur le virement</span></div>
                  <div className="flex items-start gap-2"><CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" /><span>Justificatif lisible et authentique</span></div>
                  <div className="flex items-start gap-2"><CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" /><span>Date cohérente avec l'échéance prévue</span></div>
                </div>

                <WarnBox>
                  Ne jamais enregistrer un paiement sans justificatif. En cas de paiement partiel, enregistrez le montant reçu et laissez un commentaire expliquant la situation.
                </WarnBox>
              </CardContent>
            </Card>
          </motion.section>

          {/* Section 5: Documents */}
          <motion.section id="documents" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
            <Card className="overflow-hidden">
              <div className="h-2" style={{ backgroundColor: BRAND_RED }} />
              <CardHeader>
                <SectionHeader icon={FileText} title="Documents Clients" />
              </CardHeader>
              <CardContent className="space-y-5">
                <p className="text-gray-600">
                  Vous pouvez consulter, valider ou rejeter les documents téléversés par les clients.
                </p>
                <div className="space-y-3">
                  {[
                    { action: 'Consulter un document', desc: "Cliquez sur l'icône œil pour ouvrir le document dans un visualiseur intégré sans le télécharger.", icon: Eye },
                    { action: 'Valider un document', desc: "Après vérification de l'authenticité et de la lisibilité, cliquez sur «Accepter». Le document est marqué comme conforme.", icon: CheckCircle },
                    { action: 'Rejeter un document', desc: "Si le document est illisible, expiré ou non conforme, cliquez sur «Rejeter» et indiquez le motif.", icon: XCircle },
                    { action: 'Demander un document manquant', desc: "Via le dossier client, utilisez «Demander un document» pour notifier automatiquement le client.", icon: Clock },
                  ].map((item) => (
                    <div key={item.action} className="flex gap-4 p-4 rounded-lg border border-gray-100 bg-white shadow-sm">
                      <item.icon className="w-5 h-5 flex-shrink-0 mt-0.5" style={{ color: BRAND_RED }} />
                      <div>
                        <p className="font-semibold text-sm text-gray-800">{item.action}</p>
                        <p className="text-xs text-gray-500 mt-0.5">{item.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <TipBox>
                  Pour les documents d'identité : vérifiez que la photo est nette, que la date d'expiration est valide et que les deux faces (recto-verso) sont présentes.
                </TipBox>
              </CardContent>
            </Card>
          </motion.section>

          {/* Section 6: Chantier */}
          <motion.section id="chantier" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
            <Card className="overflow-hidden">
              <div className="h-2" style={{ backgroundColor: BRAND_GOLD }} />
              <CardHeader>
                <SectionHeader icon={HardHat} title="Suivi Chantier" />
              </CardHeader>
              <CardContent className="space-y-5">
                <p className="text-gray-600">
                  Le suivi chantier vous permet de mettre à jour l'avancement des travaux et d'informer les clients en temps réel.
                </p>
                <div className="grid sm:grid-cols-3 gap-3">
                  {[
                    { phase: 'Fondations', pct: '0–20%' },
                    { phase: 'Gros œuvre', pct: '20–50%' },
                    { phase: 'Mise hors d\'eau', pct: '50–60%' },
                    { phase: 'Mise hors d\'air', pct: '60–75%' },
                    { phase: 'Second œuvre', pct: '75–90%' },
                    { phase: 'Livraison', pct: '100%' },
                  ].map((phase) => (
                    <div key={phase.phase} className="p-3 rounded-lg bg-gray-50 border border-gray-100 text-center">
                      <p className="text-xs font-medium text-gray-500">{phase.pct}</p>
                      <p className="font-semibold text-sm text-gray-800 mt-1">{phase.phase}</p>
                    </div>
                  ))}
                </div>
                <div className="space-y-2">
                  <StepCard number={1} title="Sélectionner le programme" description="Choisissez le projet immobilier concerné dans la liste des programmes actifs." />
                  <StepCard number={2} title="Mettre à jour le pourcentage" description="Saisissez le nouveau pourcentage d'avancement validé sur chantier." />
                  <StepCard number={3} title="Ajouter des photos" description="Joignez des photos du chantier pour rassurer les acquéreurs sur l'avancement réel." />
                  <StepCard number={4} title="Publier la mise à jour" description="Cliquez sur «Publier». Tous les clients concernés reçoivent une notification automatique." />
                </div>
                <TipBox>
                  Mettez à jour le suivi au moins une fois par mois pour maintenir la confiance des acquéreurs. Les retards non communiqués génèrent des inquiétudes et des appels au service client.
                </TipBox>
              </CardContent>
            </Card>
          </motion.section>

          {/* Section 7: Rapports */}
          <motion.section id="rapports" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
            <Card className="overflow-hidden">
              <div className="h-2" style={{ backgroundColor: BRAND_RED }} />
              <CardHeader>
                <SectionHeader icon={BarChart2} title="Rapports & Exports" />
              </CardHeader>
              <CardContent className="space-y-5">
                <p className="text-gray-600">
                  La section Rapports vous permet de générer des états récapitulatifs et d'exporter des données pour vos analyses.
                </p>
                <div className="grid sm:grid-cols-2 gap-4">
                  {[
                    { title: 'Rapport des dossiers', desc: "Liste complète avec statuts, filtrable par date, programme ou statut. Export en PDF ou Excel.", color: '#F0FDF4', border: '#BBF7D0' },
                    { title: 'Rapport des paiements', desc: "Récapitulatif des paiements reçus, en retard et à venir. Utile pour le suivi de trésorerie.", color: '#EFF6FF', border: '#BFDBFE' },
                    { title: 'Rapport des documents', desc: "Liste des documents manquants par client. Permet d'identifier les dossiers bloquants.", color: '#FEF3C7', border: '#FDE68A' },
                    { title: 'Rapport chantier', desc: "Avancement de chaque programme avec dates clés et jalons. Partageable avec la direction.", color: '#F5F3FF', border: '#DDD6FE' },
                  ].map((r) => (
                    <div key={r.title} className="p-4 rounded-lg border" style={{ backgroundColor: r.color, borderColor: r.border }}>
                      <p className="font-semibold text-gray-800 mb-1 text-sm">{r.title}</p>
                      <p className="text-xs text-gray-600">{r.desc}</p>
                    </div>
                  ))}
                </div>
                <TipBox>
                  Pour exporter, cliquez sur le bouton «Exporter» en haut à droite de chaque rapport. Choisissez le format PDF pour les présentations et Excel pour les analyses de données.
                </TipBox>
              </CardContent>
            </Card>
          </motion.section>

          {/* Section 8: Bonnes pratiques */}
          <motion.section id="bonnes-pratiques" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
            <Card className="overflow-hidden">
              <div className="h-2" style={{ backgroundColor: BRAND_GOLD }} />
              <CardHeader>
                <SectionHeader icon={Lightbulb} title="Bonnes Pratiques & Workflow" />
              </CardHeader>
              <CardContent className="space-y-5">
                <p className="text-gray-600">
                  Adoptez ces pratiques pour travailler efficacement et réduire les erreurs opérationnelles.
                </p>

                <div className="space-y-3">
                  {[
                    { title: 'Traiter les dossiers par ordre d\'ancienneté', desc: "Un client qui attend depuis longtemps est prioritaire. Utilisez le tri par date de soumission." },
                    { title: 'Toujours commenter les actions', desc: "Chaque validation, rejet ou demande de complément doit être accompagnée d'un commentaire clair." },
                    { title: 'Vérifier quotidiennement les notifications', desc: "Consultez votre tableau de bord chaque matin pour traiter les nouvelles soumissions." },
                    { title: 'Ne jamais partager vos identifiants', desc: "Votre session est nominative. Chaque action est tracée à votre nom dans le système." },
                    { title: 'Escalader les cas litigieux', desc: "En cas de doute sur un document ou une situation client, contactez le SuperAdmin plutôt que de décider seul." },
                    { title: 'Mettre à jour le chantier régulièrement', desc: "Une mise à jour mensuelle minimum est attendue pour chaque programme en cours." },
                  ].map((tip, i) => (
                    <div key={tip.title} className="flex gap-4 p-4 rounded-lg border border-gray-100 bg-white shadow-sm">
                      <div className="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0"
                        style={{ backgroundColor: BRAND_GOLD }}>
                        {i + 1}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-800 text-sm">{tip.title}</p>
                        <p className="text-xs text-gray-500 mt-0.5">{tip.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-6 p-4 rounded-lg border-l-4 bg-gray-50" style={{ borderColor: BRAND_RED }}>
                  <p className="font-semibold text-gray-800 mb-1">Workflow quotidien recommandé</p>
                  <ol className="text-sm text-gray-600 space-y-1 list-decimal pl-4">
                    <li>Vérifier les nouvelles inscriptions et dossiers soumis</li>
                    <li>Traiter les dossiers en attente de validation</li>
                    <li>Enregistrer les paiements reçus de la journée</li>
                    <li>Répondre aux messages clients dans la messagerie</li>
                    <li>Mettre à jour le suivi chantier si nécessaire</li>
                    <li>Générer les rapports hebdomadaires le vendredi</li>
                  </ol>
                </div>
              </CardContent>
            </Card>
          </motion.section>

        </main>
      </div>
    </div>
  );
}
