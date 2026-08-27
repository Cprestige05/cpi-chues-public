/**
 * PaginationSimple — composant réutilisable Précédent / Suivant
 *
 * Props:
 *   currentPage  {number}   — page courante (base 1)
 *   totalPages   {number}   — nombre total de pages
 *   onPrev       {function} — appelé au clic Précédent
 *   onNext       {function} — appelé au clic Suivant
 *   label        {string}   — optionnel, texte au centre (défaut "Page X sur Y")
 *   className    {string}   — classe CSS additionnelle sur le wrapper
 *   accentColor  {string}   — couleur hex du bouton Suivant (défaut #1400FF)
 *
 * Règle : aucun numéro cliquable. Uniquement Précédent / Suivant + indicateur textuel.
 */
export default function PaginationSimple({
  currentPage,
  totalPages,
  onPrev,
  onNext,
  label,
  className = '',
  accentColor = '#1400FF',
}) {
  if (!totalPages || totalPages <= 1) return null;

  const isFirst = currentPage <= 1;
  const isLast  = currentPage >= totalPages;

  const centerText = label ?? `Page ${currentPage} sur ${totalPages}`;

  return (
    <div className={`flex items-center justify-between gap-3 mt-8 px-1 ${className}`}>
      {/* ── Précédent ── */}
      <button
        onClick={onPrev}
        disabled={isFirst}
        className="flex items-center gap-2 px-5 py-2.5 rounded-xl border font-bold text-sm transition-all
                   disabled:opacity-40 disabled:cursor-not-allowed
                   hover:border-[#1400FF]/40 hover:text-[#1400FF]"
        style={{ borderColor: `${accentColor}30`, color: isFirst ? '#9ca3af' : accentColor }}
        aria-label="Page précédente"
      >
        ← Précédent
      </button>

      {/* ── Indicateur textuel ── */}
      <span className="text-sm font-medium text-gray-500 select-none whitespace-nowrap">
        {centerText}
      </span>

      {/* ── Suivant ── */}
      <button
        onClick={onNext}
        disabled={isLast}
        className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm text-white transition-all
                   disabled:opacity-40 disabled:cursor-not-allowed"
        style={{ background: isLast ? '#d1d5db' : accentColor }}
        aria-label="Page suivante"
      >
        Suivant →
      </button>
    </div>
  );
}
