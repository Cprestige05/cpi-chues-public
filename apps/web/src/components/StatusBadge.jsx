import React from 'react';

/**
 * StatusBadge — unified premium pill
 *
 * Covers all pipeline statuses from PIPELINE_STEPS in AdminInscriptionsPage.
 * No external dependency — pure inline styles + Tailwind.
 */
const STATUS_MAP = {
  // ── Prospect / Initial ───────────────────────────────────────────────────
  'prospect':                              { bg: 'bg-gray-100',   text: 'text-gray-600',   dot: 'bg-gray-400' },
  'nouveau':                               { bg: 'bg-slate-100',  text: 'text-slate-600',  dot: 'bg-slate-400' },
  'réservation initiée':                   { bg: 'bg-slate-100',  text: 'text-slate-700',  dot: 'bg-slate-500' },

  // ── Documents ────────────────────────────────────────────────────────────
  'documents manquants':                   { bg: 'bg-orange-50',  text: 'text-orange-700', dot: 'bg-orange-400' },
  'dossier complet':                       { bg: 'bg-blue-50',    text: 'text-blue-700',   dot: 'bg-blue-400' },
  'dossier vérifié par cpi':               { bg: 'bg-indigo-50',  text: 'text-indigo-700', dot: 'bg-indigo-400' },

  // ── CBAO / Finance ───────────────────────────────────────────────────────
  'dossier déposé à la cbao':              { bg: 'bg-cyan-50',    text: 'text-cyan-700',   dot: 'bg-cyan-400' },
  'en analyse bancaire':                   { bg: 'bg-teal-50',    text: 'text-teal-700',   dot: 'bg-teal-400' },
  'financement validé':                    { bg: 'bg-emerald-50', text: 'text-emerald-700',dot: 'bg-emerald-400' },
  'accord cbao':                           { bg: 'bg-emerald-50', text: 'text-emerald-700',dot: 'bg-emerald-400' },
  'pré-approuvé':                          { bg: 'bg-emerald-50', text: 'text-emerald-600',dot: 'bg-emerald-300' },

  // ── Paiements ────────────────────────────────────────────────────────────
  'premier décaissement reçu':             { bg: 'bg-lime-50',    text: 'text-lime-700',   dot: 'bg-lime-400' },
  'deuxième décaissement reçu':            { bg: 'bg-green-50',   text: 'text-green-700',  dot: 'bg-green-400' },
  'troisième décaissement reçu':           { bg: 'bg-green-100',  text: 'text-green-800',  dot: 'bg-green-500' },
  'paiement complet reçu':                 { bg: 'bg-green-200',  text: 'text-green-900',  dot: 'bg-green-600' },
  'virement reçu — en vérification':       { bg: 'bg-lime-50',    text: 'text-lime-700',   dot: 'bg-lime-400' },
  'contrat signé — documents déposés':     { bg: 'bg-emerald-100',text: 'text-emerald-800',dot: 'bg-emerald-500' },
  'signé':                                 { bg: 'bg-green-50',   text: 'text-green-700',  dot: 'bg-green-400' },
  'commande créée':                        { bg: 'bg-fuchsia-50', text: 'text-fuchsia-700',dot: 'bg-fuchsia-400' },

  // ── Construction ─────────────────────────────────────────────────────────
  'terrain attribué':                      { bg: 'bg-yellow-50',  text: 'text-yellow-700', dot: 'bg-yellow-400' },
  'chantier démarré':                      { bg: 'bg-amber-50',   text: 'text-amber-700',  dot: 'bg-amber-400' },
  'construction en cours':                 { bg: 'bg-amber-50',   text: 'text-amber-700',  dot: 'bg-amber-400' },
  'gros œuvre terminé':                    { bg: 'bg-orange-50',  text: 'text-orange-700', dot: 'bg-orange-400' },
  'second œuvre terminé':                  { bg: 'bg-fuchsia-50', text: 'text-fuchsia-700',dot: 'bg-fuchsia-400' },
  'livraison programmée':                  { bg: 'bg-purple-50',  text: 'text-purple-700', dot: 'bg-purple-400' },
  'livré':                                 { bg: 'bg-violet-100', text: 'text-violet-800', dot: 'bg-violet-500' },

  // ── Leads CRM ────────────────────────────────────────────────────────────
  'en traitement':                         { bg: 'bg-blue-50',    text: 'text-blue-700',   dot: 'bg-blue-400' },
  'contacté':                              { bg: 'bg-sky-50',     text: 'text-sky-700',    dot: 'bg-sky-400' },
  'qualifié':                              { bg: 'bg-indigo-50',  text: 'text-indigo-700', dot: 'bg-indigo-400' },
  'converti':                              { bg: 'bg-emerald-50', text: 'text-emerald-700',dot: 'bg-emerald-400' },

  // ── Terminal ─────────────────────────────────────────────────────────────
  'rejeté':                                { bg: 'bg-red-50',     text: 'text-red-700',    dot: 'bg-red-400' },
  'annulé':                                { bg: 'bg-red-50',     text: 'text-red-600',    dot: 'bg-red-300' },
  'inactif':                               { bg: 'bg-gray-100',   text: 'text-gray-500',   dot: 'bg-gray-300' },

  // ── Biens statuts ────────────────────────────────────────────────────────
  'disponible':                            { bg: 'bg-emerald-50', text: 'text-emerald-700',dot: 'bg-emerald-400' },
  'réservé':                               { bg: 'bg-amber-50',   text: 'text-amber-700',  dot: 'bg-amber-400' },
  'vendu':                                 { bg: 'bg-gray-100',   text: 'text-gray-500',   dot: 'bg-gray-400' },

  // ── Generics ────────────────────────────────────────────────────────────
  'actif':                                 { bg: 'bg-emerald-50', text: 'text-emerald-700',dot: 'bg-emerald-400' },
  'validé':                                { bg: 'bg-emerald-50', text: 'text-emerald-700',dot: 'bg-emerald-400' },
  'approuvé':                              { bg: 'bg-emerald-50', text: 'text-emerald-700',dot: 'bg-emerald-400' },
  'en attente':                            { bg: 'bg-amber-50',   text: 'text-amber-700',  dot: 'bg-amber-400' },
  'payé':                                  { bg: 'bg-emerald-50', text: 'text-emerald-700',dot: 'bg-emerald-400' },
  'impayé':                                { bg: 'bg-red-50',     text: 'text-red-700',    dot: 'bg-red-400' },
  'en retard':                             { bg: 'bg-red-50',     text: 'text-red-700',    dot: 'bg-red-400' },
};

const DEFAULT_STYLE = { bg: 'bg-gray-100', text: 'text-gray-600', dot: 'bg-gray-400' };

const StatusBadge = ({ status, className = '', showDot = false, size = 'sm' }) => {
  if (!status) return null;

  const key = status.toLowerCase().trim();
  const style = STATUS_MAP[key] ?? DEFAULT_STYLE;

  const sizeClasses = size === 'xs'
    ? 'text-[10px] px-2 py-0.5 gap-1'
    : size === 'md'
    ? 'text-xs px-3 py-1 gap-1.5'
    : 'text-[11px] px-2.5 py-0.5 gap-1.5';

  return (
    <span className={`inline-flex items-center font-semibold rounded-full whitespace-nowrap ${style.bg} ${style.text} ${sizeClasses} ${className}`}>
      {showDot && <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${style.dot}`} />}
      {status}
    </span>
  );
};

export default StatusBadge;
