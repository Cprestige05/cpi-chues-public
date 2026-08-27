import { useEffect } from 'react';

/**
 * Ferme une modale/overlay à la touche Échap.
 * @param {boolean} active - true quand la modale est ouverte
 * @param {() => void} onClose - callback de fermeture
 */
export default function useEscapeKey(active, onClose) {
  useEffect(() => {
    if (!active) return;
    const handler = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [active, onClose]);
}
