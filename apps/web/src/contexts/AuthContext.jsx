import React, { createContext, useState, useEffect, useContext } from 'react';
import pb from '@/lib/pocketbaseClient.js';
import { subscribeToPush } from '@/hooks/usePushNotifications.js';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

/* Statuses that mean the account has been accepted by the admin */
const VALIDATED_STATUSES = [
  // ─── Pipeline courant ─────────────────────────────────────────────────────
  'Prospect',
  'Réservation initiée',
  'Documents manquants',
  'Dossier complet',
  'Dossier vérifié par CPI',
  'Dossier déposé à la CBAO',
  'En analyse bancaire',
  'Financement validé',
  'Premier décaissement reçu',
  'Deuxième décaissement reçu',
  'Troisième décaissement reçu',
  'Paiement complet reçu',
  'Terrain attribué',
  'Chantier démarré',
  'Gros œuvre terminé',
  'Second œuvre terminé',
  'Livraison programmée',
  'Livré',
  // ─── Statuts héritage (rétrocompatibilité) ────────────────────────────────
  'En traitement',
  'Validé CPI',
  'Pré-approuvé',
  'Transmis à la CBAO',
  'Approuvé CBAO',
  'Accord CBAO',
  'Virement reçu — en vérification',
  'Contrat signé — documents déposés',
  'Commande créée',
  'Signé',
  'Construction en cours',
];

const REFUSED_STATUS = 'Rejeté';

async function fetchRegistrationStatus(userId) {
  try {
    const records = await pb.collection('registrations').getList(1, 1, {
      filter: `userId = "${userId}"`,
      sort: '-created',
      $autoCancel: false,
    });
    if (records.items.length === 0) return { status: null, registrationId: null };
    const r = records.items[0];
    return { status: r.status, registrationId: r.id };
  } catch {
    return { status: null, registrationId: null };
  }
}

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser]               = useState(pb.authStore.model);
  const [isAuthenticated, setIsAuthenticated]       = useState(pb.authStore.isValid);
  const [registrationStatus, setRegistrationStatus] = useState(null);
  const [registrationId, setRegistrationId]         = useState(null);
  const [loading, setLoading]                       = useState(true);

  /* Load registration status whenever the authenticated user changes */
  const loadRegistrationStatus = async (user) => {
    if (!user || user.role !== 'user') {
      setRegistrationStatus(null);
      setRegistrationId(null);
      return;
    }
    const { status, registrationId: rid } = await fetchRegistrationStatus(user.id);
    setRegistrationStatus(status);
    setRegistrationId(rid);
  };

  useEffect(() => {
    const unsubscribe = pb.authStore.onChange((token, model) => {
      setCurrentUser(model);
      setIsAuthenticated(!!model);
      loadRegistrationStatus(model);
    });

    // Initial load
    loadRegistrationStatus(pb.authStore.model).finally(() => setLoading(false));

    return () => unsubscribe();
  }, []);

  const login = async (email, password) => {
    const authData = await pb.collection('users').authWithPassword(email, password, { $autoCancel: false });
    subscribeToPush(authData.record.id).catch(() => {});
    await loadRegistrationStatus(authData.record);
    return authData;
  };

  const logout = () => {
    pb.authStore.clear();
    setRegistrationStatus(null);
    setRegistrationId(null);
  };

  const signup = async (data) => {
    const record = await pb.collection('users').create({ ...data, role: 'user' }, { $autoCancel: false });
    await login(data.email, data.password);
    return record;
  };

  /* true when a 'user' role account can access the full dashboard */
  const isDashboardActive =
    !currentUser
      ? false
      : currentUser.role !== 'user'
        ? true
        : VALIDATED_STATUSES.includes(registrationStatus);

  const isRefused = registrationStatus === REFUSED_STATUS;

  const isSuperAdmin        = currentUser?.role === 'superadmin';
  const isAdmin             = currentUser?.role === 'admin';
  const isUser              = currentUser?.role === 'user';
  const isCommercial        = currentUser?.role === 'commercial' || currentUser?.role === 'agent_commercial';
  const isAgentTerrain      = currentUser?.role === 'agent_terrain';
  const isAdminOrSuperAdmin = isAdmin || isSuperAdmin;

  const value = {
    currentUser,
    isAuthenticated,
    userRole: currentUser?.role || 'user',
    isSuperAdmin,
    isAdmin,
    isUser,
    isCommercial,
    isAgentTerrain,
    isAdminOrSuperAdmin,
    registrationStatus,
    registrationId,
    isDashboardActive,
    isRefused,
    refreshRegistrationStatus: () => loadRegistrationStatus(currentUser),
    login,
    logout,
    signup,
    loading,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
