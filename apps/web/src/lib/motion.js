// ── Shared animation variants + brand color tokens for all public pages ──────
//
// SOURCE UNIQUE des couleurs de marque (JS). Ces valeurs DOIVENT rester alignées
// avec les tokens CSS de index.css (:root) :
//   BURGUNDY = --primary   (#1400FF)   · GOLD  = --secondary (#D38918)
//   CREAM    = --accent    (#F4F6FB)    · DARK  = navy de marque (#150E3D)
// Utilisées en inline `style={{ ... }}` (dont le pattern d'opacité `${BURGUNDY}20`).
// N'importez ces constantes que d'ici — ne les redéfinissez jamais localement.
export const GOLD     = '#D38918';  // or / accent (fond sombre)
export const GOLD_DARK = '#9A6410';  // or accessible pour TEXTE sur fond clair (≥ 4.5:1 AA)
export const BURGUNDY = '#1400FF';  // bleu CHUES (primaire)
export const DARK     = '#150E3D';  // navy
export const CREAM    = '#F4F6FB';  // fond crème
export const BORDEAUX = '#5D1615';  // bordeaux (secondaire de marque)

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
  hover: { y: -6, scale: 1.01, boxShadow: '0 16px 40px rgba(20,0,255,0.12)', transition: { duration: 0.25, ease: [0.22,1,0.36,1] } },
};

export const buttonTap = { scale: 0.96, transition: { duration: 0.1 } };

// ── Hero background overlay — dégradé bordeaux CPI premium ───────────────────
// Utilisé sur tous les heroes publics pour teinter l'image de fond.
// Deux gradients composés : opacité calibrée pour que la photo soit visible
// (~25-30 % de luminosité au centre) et les bords restent sombres (texte lisible).
export const HERO_OVERLAY =
  'linear-gradient(180deg,rgba(13,7,33,0.78) 0%,rgba(16,8,45,0.50) 35%,rgba(18,10,58,0.44) 70%,rgba(13,7,33,0.85) 100%),' +
  'linear-gradient(90deg,rgba(13,7,33,0.70) 0%,rgba(24,16,90,0.46) 45%,rgba(28,22,120,0.28) 100%)';
