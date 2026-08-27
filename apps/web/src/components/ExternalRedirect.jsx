import React, { useEffect } from 'react';
import { CLIENT_SPACE_URL } from '@/lib/clientSpace.js';

/**
 * Redirige (côté navigateur) vers une URL externe — utilisé pour les anciennes
 * routes d'authentification (/connexion, /inscription) désormais gérées par
 * l'application « Mon espace ». Conserve la compatibilité des favoris et des
 * liens déjà indexés au lieu de renvoyer une 404.
 */
export default function ExternalRedirect({ to = CLIENT_SPACE_URL }) {
  useEffect(() => {
    window.location.replace(to);
  }, [to]);

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        minHeight: '60vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        padding: '2rem',
        color: 'rgba(21,14,61,0.7)',
        fontSize: '0.95rem',
      }}
    >
      Redirection vers votre espace client…{' '}
      <a href={to} style={{ marginLeft: 6, color: '#1400FF', fontWeight: 600 }}>
        Cliquez ici si rien ne se passe.
      </a>
    </div>
  );
}
