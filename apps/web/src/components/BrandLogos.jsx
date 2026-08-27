/**
 * BrandLogos.jsx — Composant centralisé pour les logos officiels des partenaires.
 *
 * ⚠️ IMPORTANT : Les vrais fichiers logo (PNG/SVG) doivent être déposés dans /public/logos/ :
 *   - /public/logos/cpi-logo.svg      (logo officiel CPI Immobilier)
 *   - /public/logos/cbao-logo.svg     (logo officiel CBAO Attijariwafa Bank)
 *   - /public/logos/chues-logo.svg    (logo officiel CHUES)
 *
 * En attendant, ce composant affiche une représentation stylisée avec les couleurs officielles.
 * Dès que les fichiers logo seront disponibles, remplacer le rendu par <img src="/logos/xxx.svg" />.
 */

import React from 'react';

/* ─── CPI Immobilier ─────────────────────────────────────────────────────── */
export const LogoCPI = ({ className = '', size = 'md', withText = true }) => {
  const sizes = { sm: 'w-8 h-8 text-sm', md: 'w-12 h-12 text-lg', lg: 'w-16 h-16 text-2xl', xl: 'w-20 h-20 text-3xl' };
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      {/* Remplacer par : <img src="/logos/cpi-logo.svg" alt="CPI Immobilier" className={sizes[size]} /> */}
      <div className={`${sizes[size]} bg-[#1400FF] rounded-xl flex items-center justify-center text-white font-bold font-display shadow-md flex-shrink-0`}>
        CPI
      </div>
      {withText && (
        <div className="flex flex-col leading-none">
          <span className="font-display font-bold text-[#1400FF] leading-tight">CPI Immobilier</span>
          <span className="text-xs text-[#9A6410] font-medium mt-0.5 tracking-wide">Compagnie Prestige Immobilier</span>
        </div>
      )}
    </div>
  );
};

/* ─── CBAO Attijariwafa Bank ─────────────────────────────────────────────── */
export const LogoCBAO = ({ className = '', size = 'md', withText = true }) => {
  const sizes = { sm: 'w-8 h-8 text-xs', md: 'w-12 h-12 text-sm', lg: 'w-16 h-16 text-base', xl: 'w-20 h-20 text-lg' };
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      {/* Remplacer par : <img src="/logos/cbao-logo.svg" alt="CBAO Attijariwafa Bank" className={sizes[size]} /> */}
      <div className={`${sizes[size]} rounded-xl flex items-center justify-center text-white font-bold flex-shrink-0 shadow-md`}
        style={{ backgroundColor: '#E2231A' }}>
        <span className="leading-none text-center px-1">CBAO</span>
      </div>
      {withText && (
        <div className="flex flex-col leading-none">
          <span className="font-bold text-gray-900 leading-tight">CBAO</span>
          <span className="text-xs text-gray-500 mt-0.5">Groupe Attijariwafa Bank</span>
        </div>
      )}
    </div>
  );
};

/* ─── CHUES ──────────────────────────────────────────────────────────────── */
export const LogoCHUES = ({ className = '', size = 'md', withText = true }) => {
  const sizes = { sm: 'w-8 h-8 text-xs', md: 'w-12 h-12 text-sm', lg: 'w-16 h-16 text-base', xl: 'w-20 h-20 text-lg' };
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      {/* Remplacer par : <img src="/logos/chues-logo.svg" alt="CHUES" className={sizes[size]} /> */}
      <div className={`${sizes[size]} rounded-xl flex items-center justify-center text-white font-bold flex-shrink-0 shadow-md`}
        style={{ backgroundColor: '#1A3A5C' }}>
        <span className="leading-none text-center px-1 text-xs">CHUES</span>
      </div>
      {withText && (
        <div className="flex flex-col leading-none">
          <span className="font-bold text-gray-900 leading-tight">CHUES</span>
          <span className="text-xs text-gray-500 mt-0.5">Coopérative d'Habitat des Enseignants</span>
        </div>
      )}
    </div>
  );
};

/* ─── Badge partenaire compact (pour cartes, footer, etc.) ──────────────── */
export const PartnerBadge = ({ partner, className = '' }) => {
  if (partner === 'cbao') return <LogoCBAO className={className} size="sm" />;
  if (partner === 'chues') return <LogoCHUES className={className} size="sm" />;
  return <LogoCPI className={className} size="sm" />;
};

export default { LogoCPI, LogoCBAO, LogoCHUES, PartnerBadge };
