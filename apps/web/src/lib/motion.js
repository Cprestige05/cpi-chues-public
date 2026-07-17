// ── Shared animation variants for all public pages ──────────────────────────

export const GOLD    = '#C8A96E';
export const BURGUNDY = '#8B1A1A';
export const DARK    = '#1C0A10';
export const CREAM   = '#F7F3EC';

// ── Variants ─────────────────────────────────────────────────────────────────
export const fadeUp = {
  hidden:  { opacity: 0, y: 28 },
  visible: (i = 0) => ({
    opacity: 1, y: 0,
    transition: { delay: i * 0.08, duration: 0.6, ease: [0.22, 1, 0.36, 1] }
  }),
};

export const fadeIn = {
  hidden:  { opacity: 0 },
  visible: (i = 0) => ({
    opacity: 1,
    transition: { delay: i * 0.08, duration: 0.5, ease: 'easeOut' }
  }),
};

export const scaleIn = {
  hidden:  { opacity: 0, scale: 0.92 },
  visible: (i = 0) => ({
    opacity: 1, scale: 1,
    transition: { delay: i * 0.07, duration: 0.5, ease: [0.22, 1, 0.36, 1] }
  }),
};

export const slideLeft = {
  hidden:  { opacity: 0, x: 40 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } },
};

export const slideRight = {
  hidden:  { opacity: 0, x: -40 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } },
};

export const stagger = {
  hidden:  {},
  visible: { transition: { staggerChildren: 0.1, delayChildren: 0.1 } },
};

export const staggerFast = {
  hidden:  {},
  visible: { transition: { staggerChildren: 0.06 } },
};

export const pageTransition = {
  hidden:  { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] } },
  exit:    { opacity: 0, y: -8, transition: { duration: 0.3 } },
};

// ── Card hover ──────────────────────────────────────────────────────────────
export const cardHover = {
  rest:  { y: 0, scale: 1, boxShadow: '0 1px 8px rgba(0,0,0,0.06)' },
  hover: { y: -6, scale: 1.01, boxShadow: '0 16px 40px rgba(139,26,26,0.12)', transition: { duration: 0.25, ease: [0.22,1,0.36,1] } },
};

export const buttonTap = { scale: 0.96, transition: { duration: 0.1 } };

// ── Hero background overlay — dégradé bordeaux CPI premium ───────────────────
// Utilisé sur tous les heroes publics pour teinter l'image de fond.
// Deux gradients composés : opacité calibrée pour que la photo soit visible
// (~25-30 % de luminosité au centre) et les bords restent sombres (texte lisible).
export const HERO_OVERLAY =
  'linear-gradient(180deg,rgba(33,7,13,0.78) 0%,rgba(45,8,16,0.50) 35%,rgba(58,10,18,0.44) 70%,rgba(33,7,13,0.85) 100%),' +
  'linear-gradient(90deg,rgba(33,7,13,0.70) 0%,rgba(90,16,24,0.46) 45%,rgba(120,22,28,0.28) 100%)';
