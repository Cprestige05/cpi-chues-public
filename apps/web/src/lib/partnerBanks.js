/**
 * partnerBanks — Répertoire des banques partenaires du programme CPI × CHUES.
 *
 * L'espace client affiche les coordonnées de la banque qui finance RÉELLEMENT
 * le dossier (champ `banque_cbao` de la registration). Ajoutez ici chaque
 * nouvelle banque partenaire : la carte de contact côté client s'adapte
 * automatiquement, sans modifier les composants.
 */

export const PARTNER_BANKS = {
  cbao: {
    key: 'cbao',
    name: 'CBAO Groupe Attijariwafa Bank',
    aliases: ['cbao', 'attijariwafa'],
    phone: '+221 33 889 00 00',
    phoneHref: 'tel:+221338890000',
    email: 'contact@cbao.sn',
    site: 'https://www.cbao.sn',
    siteLabel: 'www.cbao.sn',
    address: 'Dakar, Sénégal',
  },
  // Exemple à compléter quand une nouvelle banque partenaire est intégrée :
  // boa: {
  //   key: 'boa',
  //   name: 'Bank Of Africa Sénégal',
  //   aliases: ['boa', 'bank of africa'],
  //   phone: '+221 …', phoneHref: 'tel:+221…',
  //   email: '…', site: 'https://…', siteLabel: '…', address: 'Dakar, Sénégal',
  // },
};

/** Banque affichée par défaut quand le dossier n'a pas encore de banque renseignée. */
export const DEFAULT_BANK_KEY = 'cbao';

/**
 * Résout la banque d'un dossier (texte libre : `banque_cbao`, `financingMode`, …)
 * vers une entrée du répertoire.
 * @returns {object|null} l'entrée banque, ou null si le texte ne correspond à aucune partenaire connue.
 */
export function resolvePartnerBank(...values) {
  const hay = values.filter(Boolean).join(' ').toLowerCase();
  if (!hay.trim()) return null;
  for (const bank of Object.values(PARTNER_BANKS)) {
    if (bank.aliases.some((a) => hay.includes(a))) return bank;
  }
  return null;
}

/**
 * Renvoie la banque à afficher pour un dossier :
 *  - la banque du dossier si elle est connue du répertoire,
 *  - sinon un objet minimal { name, unknown:true } si un nom est saisi mais inconnu,
 *  - sinon la banque partenaire par défaut.
 */
export function bankForDossier({ banque_cbao, financingMode } = {}) {
  const resolved = resolvePartnerBank(banque_cbao, financingMode);
  if (resolved) return resolved;
  const raw = (banque_cbao || '').trim();
  if (raw) return { key: 'unknown', name: raw, unknown: true };
  return PARTNER_BANKS[DEFAULT_BANK_KEY];
}
