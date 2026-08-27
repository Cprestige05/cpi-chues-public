import React, { useState, useEffect, useRef } from 'react';
import { Helmet } from 'react-helmet';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Home, UserPlus, LayoutDashboard, Building2, FileText, CreditCard,
  Users, Bell, HelpCircle, ChevronDown, ChevronRight, Printer,
  CheckCircle, AlertTriangle, Info, Upload, Calendar, Star,
  ArrowLeft, BookOpen, MessageSquare, Shield
} from 'lucide-react';

const BRAND_RED = '#1400FF';
const BRAND_GOLD = '#D38918';

const sections = [
  { id: 'bienvenue', label: 'Bienvenue & Démarrage', icon: Home },
  { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
  { id: 'reservation', label: 'Ma Réservation', icon: Building2 },
  { id: 'documents', label: 'Documents', icon: FileText },
  { id: 'paiements', label: 'Échéancier', icon: CreditCard },
  { id: 'parrainage', label: 'Parrainage', icon: Users },
  { id: 'messages', label: 'Messages & Notifications', icon: Bell },
  { id: 'faq', label: 'FAQ', icon: HelpCircle },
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
      <div
        className="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0"
        style={{ backgroundColor: BRAND_RED }}
      >
        {number}
      </div>
      <div>
        <p className="font-semibold text-gray-800">{title}</p>
        <p className="text-gray-600 text-sm mt-0.5">{description}</p>
      </div>
    </div>
  );
}

function SectionHeader({ icon: Icon, title, id }) {
  return (
    <div className="flex items-center gap-3 mb-6">
      <div className="p-2 rounded-lg" style={{ backgroundColor: `${BRAND_RED}15` }}>
        <Icon className="w-6 h-6" style={{ color: BRAND_RED }} />
      </div>
      <h2 className="text-2xl font-bold" style={{ color: BRAND_RED }}>{title}</h2>
    </div>
  );
}

const faqItems = [
  {
    q: 'Comment modifier mes informations personnelles ?',
    a: "Rendez-vous dans votre profil en cliquant sur votre nom en haut à droite. Vous pouvez y modifier votre adresse, téléphone et photo. Le nom et l'e-mail nécessitent une demande à l'équipe CPI.",
  },
  {
    q: 'Mon dossier est "En attente" depuis plusieurs jours, que faire ?',
    a: "Le traitement peut prendre 3 à 5 jours ouvrables. Si le délai est dépassé, utilisez la messagerie interne pour contacter votre conseiller. Vérifiez aussi que tous vos documents sont bien téléversés.",
  },
  {
    q: 'Je ne retrouve pas mon échéancier de paiement.',
    a: "L'échéancier apparaît dans la section \"Ma Réservation\" > onglet \"Paiements\". Il est disponible uniquement après validation de votre dossier par l'équipe CPI.",
  },
  {
    q: 'Comment obtenir une quittance ou une attestation ?',
    a: 'Depuis la section "Documents", cliquez sur "Demander un document officiel". Votre conseiller génèrera le document sous 48h.',
  },
  {
    q: 'Mon code de parrainage ne fonctionne pas.',
    a: "Vérifiez que le code est bien saisi sans espace. Si le problème persiste, contactez le support via la messagerie. Les codes sont valables uniquement pour de nouveaux clients non encore inscrits.",
  },
  {
    q: 'Puis-je changer de lot ou de programme ?',
    a: "Un changement de lot est possible avant la signature du contrat de vente définitif. Contactez votre conseiller via la messagerie pour initier la demande. Des frais administratifs peuvent s'appliquer.",
  },
];

function FAQItem({ q, a }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      <button
        className="w-full flex items-center justify-between p-4 text-left bg-white hover:bg-gray-50 transition-colors"
        onClick={() => setOpen(!open)}
      >
        <span className="font-medium text-gray-800 pr-4">{q}</span>
        <ChevronDown
          className={`w-5 h-5 flex-shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          style={{ color: BRAND_RED }}
        />
      </button>
      {open && (
        <div className="px-4 pb-4 text-sm text-gray-600 bg-gray-50 border-t border-gray-100">
          <p className="pt-3">{a}</p>
        </div>
      )}
    </div>
  );
}

export default function GuideClientPage() {
  const [activeSection, setActiveSection] = useState('bienvenue');
  const sectionRefs = useRef({});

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
        <title>Guide Client — CPI Immobilier</title>
      </Helmet>

      {/* Sticky Header */}
      <div className="sticky top-0 z-40 bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/client/dashboard">
              <Button variant="ghost" size="sm" className="gap-2 text-gray-600">
                <ArrowLeft className="w-4 h-4" />
                <span className="hidden sm:inline">Tableau de bord</span>
              </Button>
            </Link>
            <div className="h-5 w-px bg-gray-200" />
            <div className="flex items-center gap-2">
              <BookOpen className="w-5 h-5" style={{ color: BRAND_RED }} />
              <span className="font-semibold text-gray-800">Guide Client</span>
              <Badge style={{ backgroundColor: `${BRAND_GOLD}30`, color: '#92400e', borderColor: BRAND_GOLD }} variant="outline">
                Rôle: Client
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
                    activeSection === id
                      ? 'font-semibold text-white'
                      : 'text-gray-600 hover:bg-gray-100'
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

        {/* Main Content */}
        <main id="main-content" tabIndex={-1} className="flex-1 space-y-12 min-w-0">

          {/* Section 1: Bienvenue */}
          <motion.section id="bienvenue" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
            <Card className="overflow-hidden">
              <div className="h-2" style={{ backgroundColor: BRAND_RED }} />
              <CardHeader>
                <SectionHeader icon={Home} title="Bienvenue & Démarrage" id="bienvenue" />
              </CardHeader>
              <CardContent className="space-y-6">
                <p className="text-gray-600 leading-relaxed">
                  Bienvenue sur la plateforme CPI Immobilier. Ce guide vous accompagne pas à pas dans l'utilisation
                  de votre espace client. En quelques étapes simples, vous pouvez suivre votre réservation, envoyer
                  vos documents et consulter votre échéancier de paiement.
                </p>

                <h3 className="font-semibold text-lg" style={{ color: BRAND_RED }}>Étapes de démarrage</h3>
                <div className="space-y-3">
                  <StepCard number={1} title="Créer votre compte" description="Cliquez sur «S'inscrire» et renseignez vos informations personnelles (nom, prénom, e-mail, téléphone)." />
                  <StepCard number={2} title="Vérifier votre e-mail" description="Un e-mail de confirmation vous est envoyé. Cliquez sur le lien pour activer votre compte." />
                  <StepCard number={3} title="Compléter votre dossier" description="Remplissez toutes les informations requises : identité, situation professionnelle, coordonnées bancaires." />
                  <StepCard number={4} title="Téléverser vos pièces justificatives" description="Joignez les documents demandés (pièce d'identité, justificatif de domicile, relevé bancaire)." />
                  <StepCard number={5} title="Attendre la validation" description="L'équipe CPI examine votre dossier sous 3 à 5 jours ouvrables. Vous recevrez une notification par e-mail." />
                </div>

                <TipBox>
                  Complétez votre dossier en une seule fois pour éviter les délais. Un dossier incomplet ne peut pas être traité.
                </TipBox>
              </CardContent>
            </Card>
          </motion.section>

          {/* Section 2: Dashboard */}
          <motion.section id="dashboard" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
            <Card className="overflow-hidden">
              <div className="h-2" style={{ backgroundColor: BRAND_GOLD }} />
              <CardHeader>
                <SectionHeader icon={LayoutDashboard} title="Tableau de bord" id="dashboard" />
              </CardHeader>
              <CardContent className="space-y-5">
                <p className="text-gray-600">
                  Votre tableau de bord est la page d'accueil de votre espace client. Il regroupe toutes les
                  informations importantes en un coup d'œil.
                </p>
                <div className="grid sm:grid-cols-2 gap-4">
                  {[
                    { title: 'Statut du dossier', desc: 'Indique si votre dossier est en attente, en cours de validation, validé ou rejeté.', color: '#EFF6FF', border: '#BFDBFE' },
                    { title: 'Ma réservation', desc: 'Récapitulatif du programme, du lot réservé et du type de bien (villa, appartement, terrain).', color: '#F0FDF4', border: '#BBF7D0' },
                    { title: 'Prochaine échéance', desc: 'Date et montant du prochain paiement à effectuer selon votre échéancier.', color: '#FEF3C7', border: '#FDE68A' },
                    { title: 'Documents manquants', desc: 'Liste des pièces justificatives encore attendues pour compléter votre dossier.', color: '#FFF1F2', border: '#FECDD3' },
                  ].map((card) => (
                    <div key={card.title} className="p-4 rounded-lg border" style={{ backgroundColor: card.color, borderColor: card.border }}>
                      <p className="font-semibold text-gray-800 mb-1">{card.title}</p>
                      <p className="text-sm text-gray-600">{card.desc}</p>
                    </div>
                  ))}
                </div>
                <TipBox>
                  Si la carte "Documents manquants" affiche des éléments, pensez à les téléverser rapidement pour ne pas retarder le traitement de votre dossier.
                </TipBox>
              </CardContent>
            </Card>
          </motion.section>

          {/* Section 3: Reservation */}
          <motion.section id="reservation" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
            <Card className="overflow-hidden">
              <div className="h-2" style={{ backgroundColor: BRAND_RED }} />
              <CardHeader>
                <SectionHeader icon={Building2} title="Ma Réservation" id="reservation" />
              </CardHeader>
              <CardContent className="space-y-5">
                <p className="text-gray-600">
                  La section "Ma Réservation" détaille votre engagement immobilier avec CPI.
                </p>
                <div className="space-y-3">
                  {[
                    { label: 'Programme', desc: "Nom du projet immobilier auquel vous participez (ex. «Résidence Les Lauriers»). Chaque programme a ses propres caractéristiques, localisation et calendrier." },
                    { label: 'Lot', desc: "Numéro et référence de votre bien spécifique au sein du programme. C'est votre identifiant unique de propriété." },
                    { label: 'Type de bien', desc: "Villa, appartement, terrain ou bien commercial. Détermine les modalités contractuelles et l'échéancier applicable." },
                    { label: 'Surface & Prix', desc: "Superficie en m² et prix total de votre bien, hors et toutes taxes comprises." },
                    { label: 'Statut contrat', desc: "Indique si le compromis de vente ou l'acte définitif a été signé." },
                  ].map((item, i) => (
                    <div key={item.label} className="flex gap-4 p-4 rounded-lg bg-gray-50 border border-gray-100">
                      <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
                        style={{ backgroundColor: BRAND_GOLD }}>
                        {i + 1}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-800">{item.label}</p>
                        <p className="text-sm text-gray-600 mt-0.5">{item.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <WarnBox>
                  Si vous constatez une erreur dans les détails de votre réservation (lot, surface, prix), contactez immédiatement votre conseiller via la messagerie.
                </WarnBox>
              </CardContent>
            </Card>
          </motion.section>

          {/* Section 4: Documents */}
          <motion.section id="documents" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
            <Card className="overflow-hidden">
              <div className="h-2" style={{ backgroundColor: BRAND_GOLD }} />
              <CardHeader>
                <SectionHeader icon={FileText} title="Documents" id="documents" />
              </CardHeader>
              <CardContent className="space-y-5">
                <p className="text-gray-600">
                  La section Documents vous permet de téléverser et consulter toutes vos pièces justificatives.
                </p>
                <h3 className="font-semibold" style={{ color: BRAND_RED }}>Documents requis</h3>
                <div className="grid sm:grid-cols-2 gap-3">
                  {[
                    { doc: "Pièce d'identité", detail: "CNI recto-verso ou passeport en cours de validité. Format PDF ou image (JPG, PNG). Taille max : 5 Mo." },
                    { doc: "Justificatif de domicile", detail: "Facture EDF, eau ou téléphone de moins de 3 mois. Ou quittance de loyer signée." },
                    { doc: "Relevé bancaire", detail: "3 derniers relevés de compte bancaire. Permet d'évaluer votre capacité de financement." },
                    { doc: "Bulletins de salaire", detail: "3 derniers bulletins si salarié. Avis d'imposition si indépendant ou commerçant." },
                  ].map((item) => (
                    <div key={item.doc} className="p-3 rounded-lg bg-white border border-gray-200 shadow-sm">
                      <div className="flex items-center gap-2 mb-1">
                        <FileText className="w-4 h-4" style={{ color: BRAND_RED }} />
                        <p className="font-semibold text-sm text-gray-800">{item.doc}</p>
                      </div>
                      <p className="text-xs text-gray-500 pl-6">{item.detail}</p>
                    </div>
                  ))}
                </div>
                <h3 className="font-semibold" style={{ color: BRAND_RED }}>Comment téléverser un document</h3>
                <div className="space-y-2">
                  <StepCard number={1} title="Accéder à la section Documents" description='Cliquez sur "Documents" dans le menu latéral de votre espace client.' />
                  <StepCard number={2} title="Choisir le type de document" description="Sélectionnez la catégorie correspondante dans le menu déroulant." />
                  <StepCard number={3} title="Téléverser le fichier" description='Cliquez sur "Choisir un fichier" ou glissez-déposez votre fichier dans la zone prévue.' />
                  <StepCard number={4} title="Confirmer l'envoi" description="Cliquez sur «Envoyer». Un message de confirmation s'affiche si le téléversement est réussi." />
                </div>
                <TipBox>
                  Formats acceptés : PDF, JPG, PNG. Taille maximale par fichier : 10 Mo. Pour les documents recto-verso, téléversez un fichier PDF combiné plutôt que deux images séparées.
                </TipBox>
              </CardContent>
            </Card>
          </motion.section>

          {/* Section 5: Paiements */}
          <motion.section id="paiements" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
            <Card className="overflow-hidden">
              <div className="h-2" style={{ backgroundColor: BRAND_RED }} />
              <CardHeader>
                <SectionHeader icon={CreditCard} title="Échéancier de Paiement" id="paiements" />
              </CardHeader>
              <CardContent className="space-y-5">
                <p className="text-gray-600">
                  L'échéancier présente toutes vos échéances de paiement, du premier acompte jusqu'au solde final.
                  Il est généré automatiquement après validation de votre dossier.
                </p>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="text-left py-2 pr-4 font-semibold text-gray-700">Échéance</th>
                        <th className="text-left py-2 pr-4 font-semibold text-gray-700">Date</th>
                        <th className="text-left py-2 pr-4 font-semibold text-gray-700">Montant</th>
                        <th className="text-left py-2 font-semibold text-gray-700">Statut</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        { name: 'Acompte initial (30%)', date: 'À la réservation', montant: 'Variable', statut: 'Payé', color: '#16a34a' },
                        { name: 'Tranche 2 (20%)', date: 'Mise hors d\'eau', montant: 'Variable', statut: 'À venir', color: '#D97706' },
                        { name: 'Tranche 3 (20%)', date: 'Mise hors d\'air', montant: 'Variable', statut: 'À venir', color: '#D97706' },
                        { name: 'Solde (30%)', date: 'Livraison', montant: 'Variable', statut: 'En attente', color: '#6B7280' },
                      ].map((row) => (
                        <tr key={row.name} className="border-b border-gray-100">
                          <td className="py-2 pr-4 text-gray-700">{row.name}</td>
                          <td className="py-2 pr-4 text-gray-500">{row.date}</td>
                          <td className="py-2 pr-4 text-gray-700">{row.montant}</td>
                          <td className="py-2">
                            <span className="text-xs font-medium px-2 py-0.5 rounded-full" style={{ color: row.color, backgroundColor: `${row.color}15` }}>
                              {row.statut}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <TipBox>
                  Les montants exacts de chaque tranche sont visibles dans votre échéancier personnalisé. Chaque paiement doit être accompagné de la référence de votre dossier.
                </TipBox>
                <WarnBox>
                  Tout retard de paiement peut entraîner des pénalités selon les conditions contractuelles. Contactez votre conseiller avant la date d'échéance si vous anticipez une difficulté.
                </WarnBox>
              </CardContent>
            </Card>
          </motion.section>

          {/* Section 6: Parrainage */}
          <motion.section id="parrainage" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
            <Card className="overflow-hidden">
              <div className="h-2" style={{ backgroundColor: BRAND_GOLD }} />
              <CardHeader>
                <SectionHeader icon={Users} title="Programme de Parrainage" id="parrainage" />
              </CardHeader>
              <CardContent className="space-y-5">
                <p className="text-gray-600">
                  Le parrainage CPI vous permet de recommander la plateforme à vos proches et de recevoir une commission
                  pour chaque client parrainé ayant finalisé son dossier.
                </p>
                <div className="p-4 rounded-xl border-2 text-center" style={{ borderColor: BRAND_GOLD, backgroundColor: `${BRAND_GOLD}10` }}>
                  <Star className="w-8 h-8 mx-auto mb-2" style={{ color: BRAND_GOLD }} />
                  <p className="text-sm text-gray-500 mb-1">Votre code de parrainage</p>
                  <p className="text-2xl font-bold tracking-widest font-mono" style={{ color: BRAND_RED }}>CPI-XXXX</p>
                  <p className="text-xs text-gray-500 mt-2">Visible dans votre espace Parrainage</p>
                </div>
                <div className="space-y-3">
                  <StepCard number={1} title="Partager votre code" description="Transmettez votre code personnel à vos contacts intéressés par un bien CPI." />
                  <StepCard number={2} title="L'ami s'inscrit" description="Votre filleul crée son compte et saisit votre code lors de l'inscription." />
                  <StepCard number={3} title="Dossier validé" description="Une fois son dossier validé et son acompte versé, vous recevez votre commission." />
                  <StepCard number={4} title="Suivi des filleuls" description="Consultez la liste de vos filleuls et le statut de leurs dossiers dans l'onglet Parrainage." />
                </div>
                <TipBox>
                  Le montant de la commission est défini par CPI et communiqué lors de l'activation de votre programme de parrainage. Renseignez-vous auprès de votre conseiller.
                </TipBox>
              </CardContent>
            </Card>
          </motion.section>

          {/* Section 7: Messages */}
          <motion.section id="messages" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
            <Card className="overflow-hidden">
              <div className="h-2" style={{ backgroundColor: BRAND_RED }} />
              <CardHeader>
                <SectionHeader icon={Bell} title="Messages & Notifications" id="messages" />
              </CardHeader>
              <CardContent className="space-y-5">
                <p className="text-gray-600">
                  La plateforme vous envoie des notifications automatiques et vous permet d'échanger directement
                  avec votre conseiller CPI.
                </p>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-lg bg-blue-50 border border-blue-100">
                    <div className="flex items-center gap-2 mb-2">
                      <Bell className="w-4 h-4 text-blue-600" />
                      <p className="font-semibold text-blue-800 text-sm">Notifications automatiques</p>
                    </div>
                    <ul className="text-xs text-blue-700 space-y-1 list-disc pl-4">
                      <li>Validation ou rejet de votre dossier</li>
                      <li>Nouveau document disponible</li>
                      <li>Rappel d'échéance de paiement</li>
                      <li>Mise à jour du suivi chantier</li>
                    </ul>
                  </div>
                  <div className="p-4 rounded-lg bg-green-50 border border-green-100">
                    <div className="flex items-center gap-2 mb-2">
                      <MessageSquare className="w-4 h-4 text-green-600" />
                      <p className="font-semibold text-green-800 text-sm">Messagerie interne</p>
                    </div>
                    <ul className="text-xs text-green-700 space-y-1 list-disc pl-4">
                      <li>Contact direct avec votre conseiller</li>
                      <li>Réponse sous 24-48h ouvrables</li>
                      <li>Historique de conversation conservé</li>
                      <li>Possibilité de joindre des fichiers</li>
                    </ul>
                  </div>
                </div>
                <TipBox>
                  Activez les notifications par e-mail dans votre profil pour ne manquer aucune information importante concernant votre dossier.
                </TipBox>
              </CardContent>
            </Card>
          </motion.section>

          {/* Section 8: FAQ */}
          <motion.section id="faq" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
            <Card className="overflow-hidden">
              <div className="h-2" style={{ backgroundColor: BRAND_GOLD }} />
              <CardHeader>
                <SectionHeader icon={HelpCircle} title="Foire Aux Questions" id="faq" />
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-gray-600 mb-4">
                  Retrouvez les réponses aux questions les plus fréquentes. Si vous ne trouvez pas votre réponse,
                  contactez-nous via la messagerie interne.
                </p>
                {faqItems.map((item) => (
                  <FAQItem key={item.q} q={item.q} a={item.a} />
                ))}
                <div className="mt-6 p-4 rounded-lg text-center" style={{ backgroundColor: `${BRAND_RED}08`, border: `1px solid ${BRAND_RED}20` }}>
                  <p className="text-sm text-gray-600 mb-3">Vous n'avez pas trouvé votre réponse ?</p>
                  <Link to="/client/messages">
                    <Button style={{ backgroundColor: BRAND_RED }} className="text-white gap-2">
                      <MessageSquare className="w-4 h-4" />
                      Contacter mon conseiller
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </motion.section>

        </main>
      </div>
    </div>
  );
}
