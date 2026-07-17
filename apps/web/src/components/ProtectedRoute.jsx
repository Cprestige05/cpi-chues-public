import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext.jsx';
import LoadingSpinner from '@/components/LoadingSpinner.jsx';

/** Renvoie la route d'accueil selon le rôle de l'utilisateur */
const roleDashboard = (role) => {
  if (role === 'superadmin')                                return '/superadmin/dashboard';
  if (role === 'admin')                                     return '/admin/dashboard';
  if (role === 'commercial' || role === 'agent_commercial') return '/agent/dashboard';
  if (role === 'agent_terrain')                             return '/agent/terrain';
  return '/dashboard'; // user
};

const ProtectedRoute = ({
  children,
  requireUser        = false,
  requireAdmin       = false,
  requireSuperAdmin  = false,
  requireRole        = null,
}) => {
  const { currentUser, isAuthenticated, loading, isDashboardActive, isRefused } = useAuth();
  const location = useLocation();

  if (loading) return <LoadingSpinner fullScreen />;

  if (!isAuthenticated || !currentUser) {
    return <Navigate to="/connexion" state={{ from: location }} replace />;
  }

  if (requireSuperAdmin && currentUser.role !== 'superadmin') {
    return <Navigate to={roleDashboard(currentUser.role)} replace />;
  }

  // Superadmin arrivant sur une route admin → rediriger vers l'équivalent superadmin
  if (requireAdmin && !requireSuperAdmin && currentUser.role === 'superadmin') {
    const p = location.pathname;
    // Routes dynamiques avec :id (inscriptions/:id, clients/:id, commandes/:id)
    const dynMatch = p.match(/^\/admin\/(inscriptions|clients|commandes)\/(.+)$/);
    if (dynMatch) return <Navigate to={`/superadmin/${dynMatch[1]}/${dynMatch[2]}`} replace />;
    // Correspondances statiques admin path ≠ superadmin path
    const staticMap = {
      '/admin/dossiers':              '/superadmin/inscriptions',
      '/admin/dossiers-en-attente':   '/superadmin/inscriptions',
      '/admin/nouvelles-inscriptions':'/superadmin/inscriptions',
      '/admin/inscriptions':          '/superadmin/inscriptions',
      '/admin/dashboard':             '/superadmin/dashboard',
      '/admin/notifications':         '/superadmin/dashboard',
      '/admin/orders-client':         '/superadmin/commandes',
    };
    const target = staticMap[p] ?? p.replace('/admin/', '/superadmin/');
    return <Navigate to={target} replace />;
  }

  if (requireAdmin && currentUser.role !== 'admin') {
    return <Navigate to={roleDashboard(currentUser.role)} replace />;
  }

  if (requireRole) {
    const allowedRoles = Array.isArray(requireRole) ? requireRole : [requireRole];
    if (!allowedRoles.includes(currentUser.role) && currentUser.role !== 'superadmin') {
      return <Navigate to={roleDashboard(currentUser.role)} replace />;
    }
  }

  /* Bloc d'accès au dashboard client */
  if (requireUser) {
    // Les rôles non-client (hors superadmin) ne doivent pas atterrir sur l'espace client
    if (currentUser.role !== 'user' && currentUser.role !== 'superadmin') {
      return <Navigate to={roleDashboard(currentUser.role)} replace />;
    }
    // Un client doit avoir un dossier validé pour accéder au dashboard
    if (currentUser.role === 'user' && !isDashboardActive) {
      if (isRefused) return <Navigate to="/inscription-refusee" replace />;
      return <Navigate to="/en-attente-validation" replace />;
    }
  }

  return children;
};

export default ProtectedRoute;
