
import React, { Suspense, lazy, useEffect, useRef } from 'react';
import { Route, Routes, BrowserRouter as Router, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AuthProvider, useAuth } from '@/contexts/AuthContext.jsx';
import pb from '@/lib/pocketbaseClient.js';
import { LanguageProvider } from '@/contexts/LanguageContext.jsx';
import { ThemeProvider } from '@/contexts/ThemeContext.jsx';
import ProtectedRoute from '@/components/ProtectedRoute.jsx';
import ScrollToTop from '@/components/ScrollToTop.jsx';
import MaintenanceMode from '@/components/MaintenanceMode.jsx';
import ClientDashboardLayout from '@/components/ClientDashboardLayout.jsx';
import AdminLayout from '@/components/AdminLayout.jsx';
import SuperAdminLayout from '@/components/SuperAdminLayout.jsx';
import LoadingSpinner from '@/components/LoadingSpinner.jsx';
import SystemVerification from '@/components/SystemVerification.jsx';
import ErrorBoundary from '@/components/ErrorBoundary.jsx';

// Critical Pages (lazy loaded for better code-splitting)
const ConfirmationPage = lazy(() => import('@/pages/ConfirmationPage.jsx'));

const PendingValidationPage   = lazy(() => import('@/pages/PendingValidationPage.jsx'));
const InscriptionRefuseePage  = lazy(() => import('@/pages/InscriptionRefuseePage.jsx'));
const HomePage = lazy(() => import('@/pages/HomePage.jsx'));
const LoginPage = lazy(() => import('@/pages/LoginPage.jsx'));
const RegistrationPage = lazy(() => import('@/pages/RegistrationPage.jsx'));
const ProgramsCatalogPage = lazy(() => import('@/pages/ProgramsCatalogPage.jsx'));
const ProgramDetailPage = lazy(() => import('@/pages/ProgramDetailPage.jsx'));
const ContactPage = lazy(() => import('@/pages/ContactPage.jsx'));

// Auth Pages (Lazy)
const ForgotPasswordPage = lazy(() => import('@/pages/ForgotPasswordPage.jsx'));
const ResetPasswordPage = lazy(() => import('@/pages/ResetPasswordPage.jsx'));

// Lazy-loaded Pages
const FAQPage = lazy(() => import('@/pages/FAQPage.jsx'));
const AboutPage = lazy(() => import('@/pages/AboutPage.jsx'));
const HowItWorksPage = lazy(() => import('@/pages/HowItWorksPage.jsx'));
const SetupAdminPage = lazy(() => import('@/pages/SetupAdminPage.jsx'));
const ReserveParcellePage = lazy(() => import('@/pages/ReserveParcellePage.jsx'));
const ReserveVillaPage = lazy(() => import('@/pages/ReserveVillaPage.jsx'));
const ParcelleConstructionPage = lazy(() => import('@/pages/ParcelleConstructionPage.jsx'));
const CommentCaMarchePage = lazy(() => import('@/pages/CommentCaMarchePage.jsx'));
const FinancementPage = lazy(() => import('@/pages/FinancementPage.jsx'));
const MentionsLegalesPage = lazy(() => import('@/pages/MentionsLegalesPage.jsx'));
const ConfidentialitePage = lazy(() => import('@/pages/ConfidentialitePage.jsx'));
const CguPage = lazy(() => import('@/pages/CguPage.jsx'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage.jsx'));

// New Public
const SimulateurPage = lazy(() => import('@/pages/SimulateurPage.jsx'));
const ProgramsPage = lazy(() => import('@/pages/ProgramsPage.jsx'));
const VillasPage = lazy(() => import('@/pages/VillasPage.jsx'));
const VillaDetailPage = lazy(() => import('@/pages/VillaDetailPage.jsx'));
const ParcellePage = lazy(() => import('@/pages/ParcellePage.jsx'));
const ActualitesPage = lazy(() => import('@/pages/ActualitesPage.jsx'));
const ActualiteDetailPage = lazy(() => import('@/pages/ActualiteDetailPage.jsx'));
const LogementEnseignantPage = lazy(() => import('@/pages/LogementEnseignantPage.jsx'));
const LogementRegionPage = lazy(() => import('@/pages/LogementRegionPage.jsx'));

// React Router ne supporte pas un :param collé à un préfixe statique dans le même
// segment (path-to-regexp v6+ exige que les params soient un segment complet précédé
// d'un "/") — "/logement-enseignant-:region" ne matche donc jamais. Routes statiques
// explicites pour préserver le format d'URL existant (sitemap, footer, robots.txt).
const LOGEMENT_REGIONS = [
	'dakar', 'thies', 'diourbel', 'saint-louis', 'kaolack', 'ziguinchor',
	'louga', 'fatick', 'kolda', 'tambacounda', 'matam', 'kaffrine',
	'sedhiou', 'kedougou',
];

// Client Lazy
const ClientDashboardPage = lazy(() => import('@/pages/ClientDashboardPage.jsx'));
const ClientProfilPage = lazy(() => import('@/pages/ClientProfilPage.jsx'));
const ClientCommandePage = lazy(() => import('@/pages/ClientCommandePage.jsx'));
const ClientDocumentsPage = lazy(() => import('@/pages/ClientDocumentsPage.jsx'));
const ClientSuiviPage = lazy(() => import('@/pages/ClientSuiviPage.jsx'));
const ClientMessagesPage = lazy(() => import('@/pages/ClientMessagesPage.jsx'));
const ClientEcheancierPage = lazy(() => import('@/pages/ClientEcheancierPage.jsx'));
const ClientEcheancierRedirectPage = lazy(() => import('@/pages/ClientEcheancierRedirectPage.jsx'));
const ClientPaiementsPage = lazy(() => import('@/pages/ClientPaiementsPage.jsx'));
const NotificationsPage = lazy(() => import('@/pages/NotificationsPage.jsx'));
const ClientParrainagePage = lazy(() => import('@/pages/ClientParrainagePage.jsx'));
const ClientEcheancesPage = lazy(() => import('@/pages/ClientEcheancesPage.jsx'));

// Admin Lazy
const AdminDashboard = lazy(() => import('@/pages/AdminDashboard.jsx'));
const AdminInscriptionsPage = lazy(() => import('@/pages/AdminInscriptionsPage.jsx'));
const RegistrationDetailPage = lazy(() => import('@/pages/RegistrationDetailPage.jsx'));
const ClientDetailPage = lazy(() => import('@/pages/ClientDetailPage.jsx'));
const AdminCommandeDetailPage = lazy(() => import('@/pages/AdminCommandeDetailPage.jsx'));
const AdminClientsPage = lazy(() => import('@/pages/AdminClientsPage.jsx'));
const AdminDossiersPage = lazy(() => import('@/pages/AdminDossiersPage.jsx'));
const AdminDiasporaPage = lazy(() => import('@/pages/AdminDiasporaPage.jsx'));
const AdminProgrammesPage = lazy(() => import('@/pages/AdminProgrammesPage.jsx'));
const AdminSuiviPage = lazy(() => import('@/pages/AdminSuiviPage.jsx'));
const AdminUtilisateursPage = lazy(() => import('@/pages/AdminUtilisateursPage.jsx'));
const AdminParametresPage = lazy(() => import('@/pages/AdminParametresPage.jsx'));
const AdminFluentCRMPage = lazy(() => import('@/pages/AdminFluentCRMPage.jsx'));
const AdminReportsPage = lazy(() => import('@/pages/AdminReportsPage.jsx'));
const AdminPaiementsPage = lazy(() => import('@/pages/AdminPaiementsPage.jsx'));
const AdminRegionsPage = lazy(() => import('@/pages/AdminRegionsPage.jsx'));
const AdminBiensPage = lazy(() => import('@/pages/AdminBiensPage.jsx'));
const AdminCommandesPage = lazy(() => import('@/pages/AdminCommandesPage.jsx'));
const AdminDocumentsPage = lazy(() => import('@/pages/AdminDocumentsPage.jsx'));
const AdminNotificationsPage = lazy(() => import('@/pages/AdminNotificationsPage.jsx'));

const AdminOrdersPage = lazy(() => import('@/pages/AdminOrdersPage.jsx'));

// New Admin Alerts
const AdminDossiersEnAttentePage = lazy(() => import('@/pages/AdminDossiersEnAttentePage.jsx'));
const AdminDocumentsManquantsPage = lazy(() => import('@/pages/AdminDocumentsManquantsPage.jsx'));
const AdminNouvellesInscriptionsPage = lazy(() => import('@/pages/AdminNouvellesInscriptionsPage.jsx'));

// Agent Commercial Lazy
const AgentCommercialDashboard = lazy(() => import('@/pages/AgentCommercialDashboard.jsx'));
const AdminCommercialDashboard = lazy(() => import('@/pages/AdminCommercialDashboard.jsx'));
const AdminTerrainDashboard = lazy(() => import('@/pages/AdminTerrainDashboard.jsx'));

// SuperAdmin New Modules Lazy
const SuperAdminDashboardPage = lazy(() => import('@/pages/SuperAdminDashboardPage.jsx'));
const SuperAdminDossiersBancairesPage = lazy(() => import('@/pages/SuperAdminDossiersBancairesPage.jsx'));
const SuperAdminContratsPage = lazy(() => import('@/pages/SuperAdminContratsPage.jsx'));
const SuperAdminReservationsPage = lazy(() => import('@/pages/SuperAdminReservationsPage.jsx'));
const SuperAdminSupportPage = lazy(() => import('@/pages/SuperAdminSupportPage.jsx'));
const SuperAdminActualitesPage = lazy(() => import('@/pages/SuperAdminActualitesPage.jsx'));
const SuperAdminTemoignagesPage = lazy(() => import('@/pages/SuperAdminTemoignagesPage.jsx'));

// SuperAdmin Lazy
const SuperAdminContentEditorPage = lazy(() => import('@/pages/SuperAdminContentEditorPage.jsx'));
const SuperAdminDataResetPage = lazy(() => import('@/pages/SuperAdminDataResetPage.jsx'));
const SuperAdminDocumentsOfficielPage = lazy(() => import('@/pages/SuperAdminDocumentsOfficielPage.jsx'));
const SuperAdminAuditLogPage = lazy(() => import('@/pages/SuperAdminAuditLogPage.jsx'));
const SuperAdminBroadcastPage = lazy(() => import('@/pages/SuperAdminBroadcastPage.jsx'));
const SuperAdminImportPage = lazy(() => import('@/pages/SuperAdminImportPage.jsx'));
const SuperAdminCalendarPage = lazy(() => import('@/pages/SuperAdminCalendarPage.jsx'));
const SuperAdminAnalyticsPage = lazy(() => import('@/pages/SuperAdminAnalyticsPage.jsx'));
const SuperAdminTrafficPage = lazy(() => import('@/pages/SuperAdminTrafficPage.jsx'));
const SuperAdminCommissionsPage = lazy(() => import('@/pages/SuperAdminCommissionsPage.jsx'));
const SuperAdminSignaturePage = lazy(() => import('@/pages/SuperAdminSignaturePage.jsx'));
const SuperAdminKanbanPage = lazy(() => import('@/pages/SuperAdminKanbanPage.jsx'));
const SuperAdminAutomationPage = lazy(() => import('@/pages/SuperAdminAutomationPage.jsx'));
const SuperAdminPDFGeneratorPage = lazy(() => import('@/pages/SuperAdminPDFGeneratorPage.jsx'));
const SuperAdminTemplatesPage = lazy(() => import('@/pages/SuperAdminTemplatesPage.jsx'));
const SuperAdminExportComptablePage = lazy(() => import('@/pages/SuperAdminExportComptablePage.jsx'));
const SuperAdminLeadsCRMPage = lazy(() => import('@/pages/SuperAdminLeadsCRMPage.jsx'));
const SuperAdminTeamDashboard = lazy(() => import('@/pages/SuperAdminTeamDashboard.jsx'));
const ClientSignaturePage = lazy(() => import('@/pages/ClientSignaturePage.jsx'));
const ClientFamilySharePage = lazy(() => import('@/pages/ClientFamilySharePage.jsx'));

// Guide pages (one per role)
const GuideClientPage = lazy(() => import('@/pages/GuideClientPage.jsx'));
const GuideAdminPage = lazy(() => import('@/pages/GuideAdminPage.jsx'));
const GuideSuperAdminPage = lazy(() => import('@/pages/GuideSuperAdminPage.jsx'));
const GuideAgentCommercialPage = lazy(() => import('@/pages/GuideAgentCommercialPage.jsx'));

// Route-level ErrorBoundary wrapper — resets on each navigation
function RouteErrorBoundary({ children }) {
  return <ErrorBoundary key={typeof window !== 'undefined' ? window.location.pathname : ''}>{children}</ErrorBoundary>;
}

/* ── Global Heartbeat — updates last_seen_at every 2 minutes ── */
function GlobalHeartbeat() {
  const { currentUser } = useAuth ? useAuth() : {};
  const timerRef = useRef(null);

  const ping = () => {
    if (!pb.authStore.isValid || !pb.authStore.token) return;
    fetch('/hcgi/api/auth/heartbeat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${pb.authStore.token}`,
      },
    }).catch(() => {});
  };

  useEffect(() => {
    if (!pb.authStore.isValid) return;
    ping(); // immediate ping on mount
    timerRef.current = setInterval(ping, 2 * 60 * 1000); // every 2 min
    return () => clearInterval(timerRef.current);
  }, [pb.authStore.isValid]);

  return null;
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
      <LanguageProvider>
      <AuthProvider>
        <Router>
          <GlobalHeartbeat />
          <ScrollToTop />
          <SystemVerification />
          <Suspense fallback={<LoadingSpinner fullScreen />}>
            <RouteErrorBoundary>
            <MaintenanceMode>
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<HomePage />} />
              <Route path="/simulateur" element={<SimulateurPage />} />
              <Route path="/programmes" element={<ProgramsCatalogPage />} />
              <Route path="/programmes/:slug" element={<ProgramDetailPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/connexion" element={<LoginPage />} />
              <Route path="/inscription" element={<RegistrationPage />} />
              <Route path="/inscription/confirmation" element={<ConfirmationPage />} />
              <Route path="/en-attente-validation" element={<PendingValidationPage />} />
              <Route path="/inscription-refusee" element={<InscriptionRefuseePage />} />
              
              {/* Auth recovery routes */}
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/reset-password/:token" element={<ResetPasswordPage />} />

              {/* Lazy Public Routes */}
              <Route path="/nos-programmes" element={<Navigate to="/programmes" replace />} />
              <Route path="/parcelle-construction" element={<ParcelleConstructionPage />} />
              <Route path="/villas" element={<VillasPage />} />
              <Route path="/villas/:type" element={<VillaDetailPage />} />
              <Route path="/parcelles" element={<ParcellePage />} />
              <Route path="/comment-ca-marche" element={<CommentCaMarchePage />} />
              <Route path="/financement" element={<FinancementPage />} />
              <Route path="/financing" element={<Navigate to="/financement" replace />} />
              <Route path="/financement-cbao" element={<Navigate to="/financement" replace />} />
              <Route path="/logement-enseignant-senegal" element={<LogementEnseignantPage />} />
              {LOGEMENT_REGIONS.map(r => (
                <Route key={r} path={`/logement-enseignant-${r}`} element={<LogementRegionPage region={r} />} />
              ))}
              <Route path="/about" element={<AboutPage />} />
              <Route path="/actualites" element={<ActualitesPage />} />
              <Route path="/actualites/:slug" element={<ActualiteDetailPage />} />
              <Route path="/faq" element={<FAQPage />} />
              <Route path="/a-propos" element={<Navigate to="/about" replace />} />
              <Route path="/setup-admin" element={<SetupAdminPage />} />
              <Route path="/reserve-parcelle" element={<ReserveParcellePage />} />
              <Route path="/reserve-villa" element={<ReserveVillaPage />} />
              
              {/* Legal Pages */}
              <Route path="/mentions-legales" element={<MentionsLegalesPage />} />
              <Route path="/confidentialite" element={<ConfidentialitePage />} />
              <Route path="/cgu" element={<CguPage />} />

              {/* Client Protected Routes */}
              <Route element={<ProtectedRoute requireUser={true}><ClientDashboardLayout /></ProtectedRoute>}>
                <Route path="/dashboard" element={<ClientDashboardPage />} />
                <Route path="/dashboard/profil" element={<ClientProfilPage />} />
                <Route path="/dashboard/commande" element={<ClientCommandePage />} />
                <Route path="/dashboard/documents" element={<ClientDocumentsPage />} />
                <Route path="/dashboard/suivi" element={<ClientSuiviPage />} />
                <Route path="/dashboard/messages" element={<ClientMessagesPage />} />
                <Route path="/dashboard/echeancier" element={<ClientEcheancierRedirectPage />} />
                <Route path="/dashboard/echeancier/:orderId" element={<ClientEcheancierPage />} />
                <Route path="/dashboard/paiements" element={<ClientPaiementsPage />} />
                <Route path="/dashboard/parrainage" element={<ClientParrainagePage />} />
                <Route path="/dashboard/echeances" element={<ClientEcheancesPage />} />
                <Route path="/dashboard/signature" element={<ClientSignaturePage />} />
                <Route path="/dashboard/famille" element={<ClientFamilySharePage />} />
                <Route path="/notifications" element={<NotificationsPage />} />
                <Route path="/dashboard/guide" element={<GuideClientPage />} />
              </Route>
              
              <Route path="/client/dashboard" element={<Navigate to="/dashboard" replace />} />
              <Route path="/mon-espace" element={<Navigate to="/dashboard" replace />} />
              
              {/* Admin Protected Routes */}
              <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
              
              <Route element={<ProtectedRoute requireAdmin={true}><AdminLayout /></ProtectedRoute>}>
                <Route path="/admin/dashboard" element={<AdminDashboard superAdminMode={false} />} />
                <Route path="/admin/dossiers" element={<AdminDossiersPage />} />
                <Route path="/admin/dossiers-en-attente" element={<AdminDossiersEnAttentePage />} />
                <Route path="/admin/documents-manquants" element={<AdminDocumentsManquantsPage />} />
                <Route path="/admin/nouvelles-inscriptions" element={<AdminNouvellesInscriptionsPage />} />
                <Route path="/admin/diaspora" element={<AdminDiasporaPage />} />
                <Route path="/admin/clients" element={<AdminClientsPage />} />
                <Route path="/admin/clients/:id" element={<ClientDetailPage />} />
                <Route path="/admin/commandes" element={<AdminCommandesPage />} />
                <Route path="/admin/commandes/:id" element={<AdminCommandeDetailPage />} />
                <Route path="/admin/fluentcrm" element={<AdminFluentCRMPage />} />
                <Route path="/admin/regions" element={<AdminRegionsPage />} />
                <Route path="/admin/programmes" element={<AdminProgrammesPage readOnly={true} />} />
                <Route path="/admin/biens" element={<AdminBiensPage readOnly={true} categoryFilter="villa" />} />
                <Route path="/admin/documents" element={<AdminDocumentsPage />} />
                <Route path="/admin/paiements" element={<AdminPaiementsPage />} />
                <Route path="/admin/rapports" element={<AdminReportsPage />} />
                <Route path="/admin/suivi" element={<AdminSuiviPage />} />
                <Route path="/admin/notifications" element={<AdminNotificationsPage />} />
                
                <Route path="/admin/orders-client" element={<AdminOrdersPage />} />
                <Route path="/admin/inscriptions" element={<Navigate to="/admin/dossiers" replace />} />
                <Route path="/admin/inscriptions/:id" element={<RegistrationDetailPage />} />
                <Route path="/admin/guide" element={<GuideAdminPage />} />
              </Route>

              {/* SuperAdmin Protected Routes */}
              <Route path="/superadmin" element={<Navigate to="/superadmin/dashboard" replace />} />
              
              <Route element={<ProtectedRoute requireSuperAdmin={true}><SuperAdminLayout /></ProtectedRoute>}>
                <Route path="/superadmin/dashboard" element={<SuperAdminDashboardPage />} />
                <Route path="/superadmin/reservations" element={<SuperAdminReservationsPage />} />
                <Route path="/superadmin/dossiers-bancaires" element={<SuperAdminDossiersBancairesPage />} />
                <Route path="/superadmin/contrats" element={<SuperAdminContratsPage />} />
                <Route path="/superadmin/support" element={<SuperAdminSupportPage />} />
                <Route path="/superadmin/actualites" element={<SuperAdminActualitesPage />} />
                <Route path="/superadmin/temoignages" element={<SuperAdminTemoignagesPage />} />
                <Route path="/superadmin/inscriptions" element={<AdminInscriptionsPage />} />
                <Route path="/superadmin/inscriptions/:id" element={<RegistrationDetailPage />} />
                <Route path="/superadmin/clients" element={<AdminClientsPage />} />
                <Route path="/superadmin/clients/:id" element={<ClientDetailPage />} />
                <Route path="/superadmin/commandes" element={<AdminCommandesPage />} />
                <Route path="/superadmin/commandes/:id" element={<AdminCommandeDetailPage />} />
                <Route path="/superadmin/diaspora" element={<AdminDiasporaPage />} />
                <Route path="/superadmin/fluentcrm" element={<AdminFluentCRMPage />} />
                <Route path="/superadmin/regions" element={<AdminRegionsPage />} />
                <Route path="/superadmin/programmes" element={<AdminProgrammesPage readOnly={false} />} />
                <Route path="/superadmin/biens" element={<AdminBiensPage readOnly={false} categoryFilter="villa" />} />
                <Route path="/superadmin/parcelles-catalogue" element={<AdminBiensPage readOnly={false} categoryFilter="parcelle" />} />
                <Route path="/superadmin/documents" element={<AdminDocumentsPage />} />
                <Route path="/superadmin/documents-officiels" element={<SuperAdminDocumentsOfficielPage />} />
                <Route path="/superadmin/paiements" element={<AdminPaiementsPage />} />
                <Route path="/superadmin/rapports" element={<AdminReportsPage />} />
                <Route path="/superadmin/suivi" element={<AdminSuiviPage />} />
                <Route path="/superadmin/utilisateurs" element={<AdminUtilisateursPage />} />
                <Route path="/superadmin/parametres" element={<AdminParametresPage />} />
                <Route path="/superadmin/contenu" element={<SuperAdminContentEditorPage />} />
                <Route path="/superadmin/audit" element={<SuperAdminAuditLogPage />} />
                <Route path="/superadmin/broadcast" element={<SuperAdminBroadcastPage />} />
                <Route path="/superadmin/import" element={<SuperAdminImportPage />} />
                <Route path="/superadmin/calendrier" element={<SuperAdminCalendarPage />} />
                <Route path="/superadmin/analytique" element={<SuperAdminAnalyticsPage />} />
                <Route path="/superadmin/trafic" element={<SuperAdminTrafficPage />} />
                <Route path="/superadmin/commissions" element={<SuperAdminCommissionsPage />} />
                <Route path="/superadmin/signatures" element={<SuperAdminSignaturePage />} />
                <Route path="/superadmin/kanban" element={<SuperAdminKanbanPage />} />
                <Route path="/superadmin/automatisations" element={<SuperAdminAutomationPage />} />
                <Route path="/superadmin/pdf" element={<SuperAdminPDFGeneratorPage />} />
                <Route path="/superadmin/modeles" element={<SuperAdminTemplatesPage />} />
                <Route path="/superadmin/export-comptable" element={<SuperAdminExportComptablePage />} />
                <Route path="/superadmin/leads" element={<SuperAdminLeadsCRMPage />} />
                <Route path="/superadmin/equipe" element={<SuperAdminTeamDashboard />} />
                <Route path="/superadmin/guide" element={<GuideSuperAdminPage />} />
                <Route path="/superadmin/reset" element={<SuperAdminDataResetPage />} />
                {/* SuperAdmin-only dashboards (terrain + commercial belong to superadmin) */}
                <Route path="/superadmin/terrain" element={<AdminTerrainDashboard />} />
                <Route path="/superadmin/commercial" element={<AdminCommercialDashboard />} />
                <Route path="/superadmin/documents-manquants" element={<AdminDocumentsManquantsPage />} />
              </Route>

              {/* Agent Commercial + Commercial Protected Routes */}
              <Route path="/agent/dashboard" element={<ProtectedRoute requireRole={['agent_commercial', 'commercial']}><AgentCommercialDashboard /></ProtectedRoute>} />
              <Route path="/agent/guide"     element={<ProtectedRoute requireRole={['agent_commercial', 'commercial']}><GuideAgentCommercialPage /></ProtectedRoute>} />

              {/* Agent Terrain Protected Route */}
              <Route path="/agent/terrain" element={<ProtectedRoute requireRole="agent_terrain"><AdminTerrainDashboard /></ProtectedRoute>} />

              {/* ── PERMANENT RULE: Admin ≠ SuperAdmin ──
                  Fonctionnalités système/config/plateforme réservées au superadmin.
                  Les routes ci-dessous ne sont PAS dans le wrapper admin (pas de doublon). */}
              <Route path="/admin/utilisateurs" element={<Navigate to="/superadmin/utilisateurs" replace />} />
              <Route path="/admin/parametres"   element={<Navigate to="/superadmin/parametres"   replace />} />
              <Route path="/admin/terrain"      element={<Navigate to="/superadmin/terrain"      replace />} />
              <Route path="/admin/commercial"   element={<Navigate to="/superadmin/commercial"   replace />} />
              <Route path="/admin/audit"        element={<Navigate to="/superadmin/audit"        replace />} />
              <Route path="/admin/analytique"   element={<Navigate to="/superadmin/analytique"   replace />} />

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
            </MaintenanceMode>
            </RouteErrorBoundary>
          </Suspense>
          <Toaster position="top-center" />
        </Router>
      </AuthProvider>
      </LanguageProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
