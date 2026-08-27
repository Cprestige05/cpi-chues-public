/**
 * URL de l'espace client CPI-CHUES (application « Mon espace »).
 *
 * Cette application est séparée du site public : on l'ouvre via un vrai lien
 * externe (<a href>), jamais via le routeur interne.
 *
 * Configuration :
 *   - Développement : http://localhost:5173 (valeur par défaut)
 *   - Production     : définir VITE_CLIENT_SPACE_URL dans l'environnement
 *
 * Voir apps/web/.env.example.
 */
export const CLIENT_SPACE_URL =
  import.meta.env.VITE_CLIENT_SPACE_URL || 'http://localhost:5173';
