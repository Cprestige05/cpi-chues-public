import React, { useState } from 'react';

/**
 * DossierRiskScore
 *
 * Props:
 *   registration — PocketBase registration record
 *
 * Risk scoring rubric (max 100 pts):
 *   +30 — overdue payments    (montant_en_retard > 0 || payment_status === 'retard')
 *   +25 — missing documents   (documents_manquants > 0 || has_missing_docs === true)
 *   +20 — no activity 14+ days (updated timestamp older than 14 days)
 *   +25 — status blocked      (status is one of the blocked statuses)
 */

const BLOCKED_STATUSES = ['Rejeté', 'Bloqué', 'bloque', 'rejete', 'En attente', 'en_attente'];

function computeRiskScore(registration) {
  if (!registration) return { score: 0, breakdown: [] };

  const breakdown = [];
  let score = 0;

  // +30 — overdue payments
  const hasOverdue =
    (registration.montant_en_retard && Number(registration.montant_en_retard) > 0) ||
    registration.payment_status === 'retard' ||
    registration.paiement_status === 'retard' ||
    registration.has_overdue_payment === true;
  if (hasOverdue) {
    score += 30;
    breakdown.push({ label: 'Paiements en retard', points: 30 });
  }

  // +25 — missing documents
  const hasMissingDocs =
    (registration.documents_manquants && Number(registration.documents_manquants) > 0) ||
    registration.has_missing_docs === true ||
    registration.missing_documents === true ||
    (Array.isArray(registration.missing_docs) && registration.missing_docs.length > 0);
  if (hasMissingDocs) {
    score += 25;
    breakdown.push({ label: 'Documents manquants', points: 25 });
  }

  // +20 — no activity in 14+ days
  const updatedAt = registration.updated ? new Date(registration.updated) : null;
  const daysSinceUpdate = updatedAt
    ? Math.floor((Date.now() - updatedAt.getTime()) / (1000 * 60 * 60 * 24))
    : null;
  const isInactive = daysSinceUpdate !== null && daysSinceUpdate >= 14;
  if (isInactive) {
    score += 20;
    breakdown.push({ label: `Inactif depuis ${daysSinceUpdate} jours`, points: 20 });
  }

  // +25 — status blocked
  const isBlocked = BLOCKED_STATUSES.some(
    s => (registration.status || '').toLowerCase() === s.toLowerCase()
  );
  if (isBlocked) {
    score += 25;
    breakdown.push({ label: `Statut bloqué (${registration.status})`, points: 25 });
  }

  return { score: Math.min(score, 100), breakdown };
}

function RiskBadge({ score, onClick }) {
  let label, colorClass;

  if (score <= 30) {
    label = 'Faible';
    colorClass = 'bg-emerald-100 text-emerald-700 border border-emerald-200 hover:bg-emerald-200';
  } else if (score <= 60) {
    label = 'Modéré';
    colorClass = 'bg-orange-100 text-orange-700 border border-orange-200 hover:bg-orange-200';
  } else {
    label = 'Élevé';
    colorClass = 'bg-red-100 text-red-700 border border-red-200 hover:bg-red-200';
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors cursor-pointer ${colorClass}`}
      title="Cliquer pour voir le détail du risque"
    >
      <span className="font-bold">{score}</span>
      <span>{label}</span>
    </button>
  );
}

function RiskTooltip({ breakdown, score, onClose }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl border border-border p-5 w-full max-w-xs space-y-3"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-sm text-foreground">Score de risque : {score}/100</h3>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-lg leading-none">&times;</button>
        </div>
        <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${score <= 30 ? 'bg-emerald-500' : score <= 60 ? 'bg-orange-500' : 'bg-red-500'}`}
            style={{ width: `${score}%` }}
          />
        </div>
        {breakdown.length === 0 ? (
          <p className="text-xs text-muted-foreground">Aucun facteur de risque détecté.</p>
        ) : (
          <ul className="space-y-1.5">
            {breakdown.map((item, i) => (
              <li key={i} className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">{item.label}</span>
                <span className="font-bold text-red-600">+{item.points} pts</span>
              </li>
            ))}
          </ul>
        )}
        <p className="text-[10px] text-muted-foreground border-t pt-2">
          0–30 = Faible &nbsp;|&nbsp; 31–60 = Modéré &nbsp;|&nbsp; 61+ = Élevé
        </p>
      </div>
    </div>
  );
}

const DossierRiskScore = ({ registration }) => {
  const [showTooltip, setShowTooltip] = useState(false);
  const { score, breakdown } = computeRiskScore(registration);

  return (
    <>
      <RiskBadge score={score} onClick={() => setShowTooltip(true)} />
      {showTooltip && (
        <RiskTooltip
          breakdown={breakdown}
          score={score}
          onClose={() => setShowTooltip(false)}
        />
      )}
    </>
  );
};

export default DossierRiskScore;
