import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext.jsx';
import LoadingSpinner from '@/components/LoadingSpinner.jsx';

/** Renvoie la route d'accueil selon le rôle de l'utilisateur */
const roleDashboard = (role) => {
  if (role === 'admin')                                     return '/admin/dashboard';
  if (role === 'commercial')                                return '/agent/dashboard';
  return '/dashboard'; // user
};

const ProtectedRoute = ({
  children,
  requireUser        = false,
  requireAdmin       = false,
  requireRole        = null,
}) => {
  const { currentUser, isAuthenticated, loading, isDashboardActive, isRefused } = useAuth();
  const location = useLocation();

  if (loading) return <LoadingSpinner fullScreen />;

  if (!isAuthenticated || !currentUser) {
    return <Navigate to="/connexion" state={{ from: location }} replace />;
  }

  if (requireAdmin && currentUser.role !== 'admin') {
    return <Navigate to={roleDashboard(currentUser.role)} replace />;
  }

  if (requireRole) {
    const allowedRoles = Array.isArray(requireRole) ? requireRole : [requireRole];
    if (!allowedRoles.includes(currentUser.role)) {
      return <Navigate to={roleDashboard(currentUser.role)} replace />;
    }
  }

  /* Bloc d'accès au dashboard client */
  if (requireUser) {
    // Les rôles non-client ne doivent pas atterrir sur l'espace client
    if (currentUser.role !== 'user') {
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
