import React from 'react';

/**
 * CpiLogo — Logo CPI en forme de cercle, réutilisable dans tous les dashboards
 *
 * Props :
 *  size       : taille en px du cercle (défaut : 40)
 *  className  : classes Tailwind supplémentaires
 *  showText   : afficher "CPI Immobilier" à côté (défaut : false)
 *  subtitle   : sous-titre optionnel (ex. "Administration", "Espace client")
 *  light      : true = texte clair (fond sombre)
 */

const LOGO_URL = '/logos/cpi.webp';
const BURGUNDY = '#8B1A1A';
const GOLD     = '#C8A96E';

const CpiLogo = ({
  size = 40,
  className = '',
  showText = false,
  subtitle = '',
  light = false,
}) => {
  const ringSize = size + 4;

  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      {/* Cercle logo */}
      <div
        className="relative flex-shrink-0 rounded-full flex items-center justify-center overflow-hidden"
        style={{
          width: ringSize,
          height: ringSize,
          background: `linear-gradient(135deg, ${BURGUNDY}, #5C0F0F)`,
          boxShadow: `0 0 0 2px ${GOLD}55, 0 2px 8px rgba(0,0,0,0.35)`,
        }}
      >
        <img
          src={LOGO_URL}
          alt="CPI Immobilier"
          style={{ width: size - 6, height: size - 6, objectFit: 'contain' }}
          className="rounded-full bg-white p-0.5"
          onError={e => {
            e.currentTarget.style.display = 'none';
            e.currentTarget.nextSibling.style.display = 'flex';
          }}
        />
        {/* Fallback si image manquante */}
        <div
          style={{
            display: 'none',
            width: size - 6,
            height: size - 6,
            fontSize: Math.max(10, size * 0.35),
            color: '#fff',
            fontWeight: 'bold',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          CPI
        </div>
      </div>

      {/* Texte optionnel */}
      {showText && (
        <div className="flex flex-col leading-tight">
          <span
            className="font-bold leading-tight"
            style={{
              fontSize: Math.max(12, size * 0.35),
              color: light ? '#ffffff' : '#1C0A10',
            }}
          >
            CPI Immobilier
          </span>
          {subtitle && (
            <span
              className="uppercase tracking-widest font-semibold"
              style={{ fontSize: Math.max(9, size * 0.22), color: GOLD }}
            >
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export default CpiLogo;
