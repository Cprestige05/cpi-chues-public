import { createContext, useContext, useState, useCallback } from "react";

/* ─── translations ───────────────────────────────────────────── */
const translations = {
  fr: {
    // Navigation
    dashboard: "Tableau de bord",
    myDocuments: "Mes Documents",
    myWorksite: "Mon Chantier",
    myPayments: "Mes Paiements",
    myProfile: "Mon Profil",
    myMessages: "Mes Messages",
    mySchedule: "Mon Échéancier",
    registrations: "Inscriptions",
    programmes: "Programmes",
    clients: "Clients",
    users: "Utilisateurs",
    settings: "Paramètres",
    reports: "Rapports",
    orders: "Commandes",
    analytics: "Analytiques",
    leads: "Leads",
    notifications: "Notifications",
    logout: "Déconnexion",
    login: "Connexion",
    home: "Accueil",
    about: "À propos",
    contact: "Contact",

    // Actions
    save: "Enregistrer",
    cancel: "Annuler",
    delete: "Supprimer",
    edit: "Modifier",
    send: "Envoyer",
    add: "Ajouter",
    create: "Créer",
    update: "Mettre à jour",
    confirm: "Confirmer",
    close: "Fermer",
    back: "Retour",
    next: "Suivant",
    previous: "Précédent",
    search: "Rechercher",
    filter: "Filtrer",
    export: "Exporter",
    import: "Importer",
    download: "Télécharger",
    upload: "Téléverser",
    view: "Voir",
    preview: "Aperçu",
    share: "Partager",
    copy: "Copier",
    print: "Imprimer",
    refresh: "Actualiser",

    // Status
    pending: "En attente",
    validated: "Validé",
    rejected: "Rejeté",
    inProgress: "En cours",
    completed: "Terminé",
    cancelled: "Annulé",
    active: "Actif",
    inactive: "Inactif",
    new: "Nouveau",
    archived: "Archivé",
    draft: "Brouillon",

    // Messages / Feedback
    loading: "Chargement…",
    error: "Erreur",
    success: "Succès",
    noResults: "Aucun résultat",
    noData: "Aucune donnée",
    required: "Champ requis",
    saved: "Enregistré avec succès",
    deleted: "Supprimé avec succès",
    updated: "Mis à jour avec succès",
    confirmDelete: "Êtes-vous sûr de vouloir supprimer ?",
    networkError: "Erreur réseau, veuillez réessayer",
    unauthorized: "Accès non autorisé",
    forbidden: "Action non autorisée",
    notFound: "Introuvable",

    // Dashboard
    overview: "Vue d'ensemble",
    totalClients: "Total clients",
    totalRegistrations: "Total inscriptions",
    totalRevenue: "Revenus totaux",
    recentActivity: "Activité récente",
    quickStats: "Statistiques rapides",
    thisMonth: "Ce mois",
    lastMonth: "Mois dernier",
    thisYear: "Cette année",
    evolution: "Évolution",
    conversion: "Conversion",
    performance: "Performance",

    // Documents
    document: "Document",
    documents: "Documents",
    uploadDocument: "Téléverser un document",
    documentType: "Type de document",
    documentStatus: "Statut du document",
    identityCard: "Carte d'identité",
    passport: "Passeport",
    proofOfAddress: "Justificatif de domicile",
    paymentProof: "Preuve de paiement",
    contract: "Contrat",

    // Forms
    firstName: "Prénom",
    lastName: "Nom",
    email: "Email",
    phone: "Téléphone",
    address: "Adresse",
    city: "Ville",
    country: "Pays",
    password: "Mot de passe",
    confirmPassword: "Confirmer le mot de passe",
    message: "Message",
    subject: "Objet",
    date: "Date",
    amount: "Montant",
    notes: "Notes",
    description: "Description",

    // Misc
    yes: "Oui",
    no: "Non",
    or: "ou",
    and: "et",
    of: "de",
    by: "par",
    for: "pour",
    all: "Tous",
    none: "Aucun",
    other: "Autre",
    more: "Plus",
    less: "Moins",
    total: "Total",
    welcome: "Bienvenue",
    hello: "Bonjour",
    language: "Langue",
    theme: "Thème",
  },

  en: {
    // Navigation
    dashboard: "Dashboard",
    myDocuments: "My Documents",
    myWorksite: "My Worksite",
    myPayments: "My Payments",
    myProfile: "My Profile",
    myMessages: "My Messages",
    mySchedule: "My Schedule",
    registrations: "Registrations",
    programmes: "Programmes",
    clients: "Clients",
    users: "Users",
    settings: "Settings",
    reports: "Reports",
    orders: "Orders",
    analytics: "Analytics",
    leads: "Leads",
    notifications: "Notifications",
    logout: "Logout",
    login: "Login",
    home: "Home",
    about: "About",
    contact: "Contact",

    // Actions
    save: "Save",
    cancel: "Cancel",
    delete: "Delete",
    edit: "Edit",
    send: "Send",
    add: "Add",
    create: "Create",
    update: "Update",
    confirm: "Confirm",
    close: "Close",
    back: "Back",
    next: "Next",
    previous: "Previous",
    search: "Search",
    filter: "Filter",
    export: "Export",
    import: "Import",
    download: "Download",
    upload: "Upload",
    view: "View",
    preview: "Preview",
    share: "Share",
    copy: "Copy",
    print: "Print",
    refresh: "Refresh",

    // Status
    pending: "Pending",
    validated: "Validated",
    rejected: "Rejected",
    inProgress: "In Progress",
    completed: "Completed",
    cancelled: "Cancelled",
    active: "Active",
    inactive: "Inactive",
    new: "New",
    archived: "Archived",
    draft: "Draft",

    // Messages / Feedback
    loading: "Loading…",
    error: "Error",
    success: "Success",
    noResults: "No results",
    noData: "No data",
    required: "Required field",
    saved: "Saved successfully",
    deleted: "Deleted successfully",
    updated: "Updated successfully",
    confirmDelete: "Are you sure you want to delete?",
    networkError: "Network error, please try again",
    unauthorized: "Unauthorized access",
    forbidden: "Action not allowed",
    notFound: "Not found",

    // Dashboard
    overview: "Overview",
    totalClients: "Total clients",
    totalRegistrations: "Total registrations",
    totalRevenue: "Total revenue",
    recentActivity: "Recent activity",
    quickStats: "Quick stats",
    thisMonth: "This month",
    lastMonth: "Last month",
    thisYear: "This year",
    evolution: "Evolution",
    conversion: "Conversion",
    performance: "Performance",

    // Documents
    document: "Document",
    documents: "Documents",
    uploadDocument: "Upload document",
    documentType: "Document type",
    documentStatus: "Document status",
    identityCard: "Identity card",
    passport: "Passport",
    proofOfAddress: "Proof of address",
    paymentProof: "Payment proof",
    contract: "Contract",

    // Forms
    firstName: "First name",
    lastName: "Last name",
    email: "Email",
    phone: "Phone",
    address: "Address",
    city: "City",
    country: "Country",
    password: "Password",
    confirmPassword: "Confirm password",
    message: "Message",
    subject: "Subject",
    date: "Date",
    amount: "Amount",
    notes: "Notes",
    description: "Description",

    // Misc
    yes: "Yes",
    no: "No",
    or: "or",
    and: "and",
    of: "of",
    by: "by",
    for: "for",
    all: "All",
    none: "None",
    other: "Other",
    more: "More",
    less: "Less",
    total: "Total",
    welcome: "Welcome",
    hello: "Hello",
    language: "Language",
    theme: "Theme",
  },

  wo: {
    // 20+ most common Wolof translations (rest fall back to French)
    dashboard: "Bunt yu dëkk",
    myDocuments: "Sën Papiye yi",
    myWorksite: "Sën Bànneex",
    myPayments: "Sën Fay",
    myProfile: "Sën Dossier",
    myMessages: "Sën Xabaar yi",
    login: "Dugg",
    logout: "Génn",
    save: "Bëkk",
    cancel: "Dëggël",
    delete: "Fey",
    edit: "Sëtu",
    send: "Yónni",
    loading: "Dafay yóbbu…",
    error: "Njëkk bu dul baax",
    success: "Dafa mujj ak jàmm",
    noResults: "Dara do am",
    search: "Wut",
    close: "Tëj",
    notifications: "Xabaar yi",
    welcome: "Dalal ak jàmm",
    hello: "Salaam aleekum",
    language: "Làkk",
    yes: "Waaw",
    no: "Déedéet",
  },
};

/* ─── context ────────────────────────────────────────────────── */
const LanguageContext = createContext(null);

const STORAGE_KEY = "cpi_lang";
const SUPPORTED = ["fr", "en", "wo"];

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    return SUPPORTED.includes(stored) ? stored : "fr";
  });

  const setLang = useCallback((newLang) => {
    if (!SUPPORTED.includes(newLang)) return;
    localStorage.setItem(STORAGE_KEY, newLang);
    setLangState(newLang);
  }, []);

  /**
   * t(key) — returns translated string.
   * Falls back to French if the key is missing in the target language.
   * Falls back to the key itself if not found anywhere.
   */
  const t = useCallback(
    (key) => {
      return (
        translations[lang]?.[key] ||
        (lang !== "fr" ? translations.fr?.[key] : undefined) ||
        key
      );
    },
    [lang]
  );

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return ctx;
}

export default LanguageContext;
