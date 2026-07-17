import React, { useEffect, useState } from 'react';
import { Check, X as XIcon, Loader2 } from 'lucide-react';
import pb from '@/lib/pocketbaseClient.js';
import { cn } from '@/lib/utils';

// ─── Score calculation ────────────────────────────────────────────────────────

const STATUS_BONUS_HIGH = ['Commande créée', 'Contrat signé — documents déposés'];
const STATUS_NOT_NEW = ['Nouveau'];

/**
 * Each criterion: { id, label, points, fn(reg, cbaoCount) → boolean }
 */
const CRITERIA = [
  {
    id: 'names',
    label: 'Prénom & nom renseignés',
    points: 10,
    fn: (reg) => !!(reg.firstName?.trim() && reg.lastName?.trim()),
  },
  {
    id: 'email',
    label: 'Adresse e-mail',
    points: 5,
    fn: (reg) => !!reg.email?.trim(),
  },
  {
    id: 'phone',
    label: 'Téléphone',
    points: 5,
    fn: (reg) => !!reg.phone?.trim(),
  },
  {
    id: 'profession',
    label: 'Profession',
    points: 5,
    fn: (reg) => !!reg.profession?.trim(),
  },
  {
    id: 'region',
    label: 'Région',
    points: 5,
    fn: (reg) => !!reg.region?.trim(),
  },
  {
    id: 'program',
    label: 'Programme choisi',
    points: 10,
    fn: (reg) => !!reg.program?.trim(),
  },
  {
    id: 'idDocument',
    label: "Pièce d'identité",
    points: 15,
    fn: (reg) => !!reg.idDocument,
  },
  {
    id: 'salarySlip',
    label: 'Bulletin de salaire',
    points: 15,
    fn: (reg) => !!reg.salarySlip,
  },
  {
    id: 'modeFinancement',
    label: 'Mode de financement',
    points: 5,
    fn: (reg) => !!reg.modeFinancement?.trim(),
  },
  {
    id: 'statusNotNew',
    label: 'Dossier en traitement',
    points: 10,
    fn: (reg) => !STATUS_NOT_NEW.includes(reg.status),
  },
  {
    id: 'statusBonus',
    label: 'Commande / contrat signé (bonus)',
    points: 15,
    fn: (reg) => STATUS_BONUS_HIGH.includes(reg.status),
  },
];

// CBAO criterion is dynamic — handled separately (max 10 pts, +2 per validated doc)

function computeScore(reg, cbaoDocs) {
  const results = CRITERIA.map((c) => ({
    ...c,
    achieved: c.fn(reg),
  }));

  const basePoints = results.reduce(
    (acc, c) => acc + (c.achieved ? c.points : 0),
    0
  );

  // CBAO: +2 per validated doc, capped at 10
  const cbaoPoints = Math.min(cbaoDocs * 2, 10);

  const total = Math.min(basePoints + cbaoPoints, 100);

  return {
    score: total,
    criteria: results,
    cbaoPoints,
    cbaoDocs,
  };
}

// ─── Color helpers ────────────────────────────────────────────────────────────

function scoreColor(score) {
  if (score <= 40) return { stroke: '#ef4444', text: 'text-red-500', bg: 'bg-red-50' };
  if (score <= 70) return { stroke: '#f97316', text: 'text-orange-500', bg: 'bg-orange-50' };
  if (score <= 89) return { stroke: '#eab308', text: 'text-yellow-500', bg: 'bg-yellow-50' };
  return { stroke: '#22c55e', text: 'text-green-500', bg: 'bg-green-50' };
}

function scoreLabel(score) {
  if (score <= 40) return 'Incomplet';
  if (score <= 70) return 'En cours';
  if (score <= 89) return 'Presque complet';
  return 'Complet';
}

// ─── Circular progress (SVG) ─────────────────────────────────────────────────

function CircularProgress({ score, size = 120, strokeWidth = 10 }) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const { stroke, text } = scoreColor(score);
  const cx = size / 2;
  const cy = size / 2;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="block"
      aria-label={`Complétude : ${score}%`}
      role="img"
    >
      {/* Track */}
      <circle
        cx={cx}
        cy={cy}
        r={radius}
        fill="none"
        stroke="#e5e7eb"
        strokeWidth={strokeWidth}
      />
      {/* Progress */}
      <circle
        cx={cx}
        cy={cy}
        r={radius}
        fill="none"
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        transform={`rotate(-90 ${cx} ${cy})`}
        style={{ transition: 'stroke-dashoffset 0.6s ease' }}
      />
      {/* Score text */}
      <text
        x={cx}
        y={cy + 2}
        textAnchor="middle"
        dominantBaseline="middle"
        fill={stroke}
        fontSize={size * 0.22}
        fontWeight="700"
        fontFamily="inherit"
      >
        {score}
      </text>
      {/* Percent sign */}
      <text
        x={cx + size * 0.15}
        y={cy - size * 0.06}
        textAnchor="middle"
        dominantBaseline="middle"
        fill={stroke}
        fontSize={size * 0.11}
        fontWeight="600"
        fontFamily="inherit"
      >
        %
      </text>
    </svg>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

/**
 * DossierScoreCard
 *
 * @param {{ registration: object, compact?: boolean }} props
 */
function DossierScoreCard({ registration, compact = false }) {
  const [cbaoCount, setCbaoCount] = useState(0);
  const [loadingCbao, setLoadingCbao] = useState(true);

  useEffect(() => {
    if (!registration?.id) {
      setLoadingCbao(false);
      return;
    }

    let cancelled = false;
    setLoadingCbao(true);

    pb.collection('documents_client')
      .getList(1, 50, {
        filter: `registration_id = "${registration.id}" && statut = "valide"`,
        $autoCancel: false,
      })
      .then((res) => {
        if (!cancelled) {
          setCbaoCount(res.totalItems);
          setLoadingCbao(false);
        }
      })
      .catch(() => {
        if (!cancelled) setLoadingCbao(false);
      });

    return () => {
      cancelled = true;
    };
  }, [registration?.id]);

  if (!registration) return null;

  if (loadingCbao) {
    return (
      <div
        className={cn(
          'flex items-center justify-center rounded-2xl border bg-card',
          compact ? 'p-3 w-24 h-24' : 'p-6 min-h-[160px]'
        )}
      >
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const { score, criteria, cbaoPoints } = computeScore(registration, cbaoCount);
  const { text, bg } = scoreColor(score);
  const label = scoreLabel(score);

  // ── Compact view ──
  if (compact) {
    return (
      <div
        className="inline-flex flex-col items-center gap-1"
        title={`Complétude du dossier : ${score}%`}
      >
        <CircularProgress score={score} size={72} strokeWidth={7} />
        <span className={cn('text-[11px] font-semibold', text)}>{label}</span>
      </div>
    );
  }

  // ── Full view ──
  const cbaoLabel =
    cbaoPoints > 0
      ? `${cbaoCount} document${cbaoCount > 1 ? 's' : ''} CBAO validé${cbaoCount > 1 ? 's' : ''}`
      : 'Documents CBAO (aucun validé)';

  return (
    <div className="bg-card rounded-2xl border shadow-sm p-6 flex flex-col gap-5">

      {/* Circle + headline */}
      <div className="flex flex-col items-center gap-2">
        <CircularProgress score={score} size={120} strokeWidth={10} />
        <div className="text-center">
          <p className="text-sm font-semibold text-muted-foreground">
            Complétude du dossier
          </p>
          <span
            className={cn(
              'inline-block mt-1 px-2.5 py-0.5 rounded-full text-xs font-semibold',
              bg,
              text
            )}
          >
            {label}
          </span>
        </div>
      </div>

      {/* Breakdown list */}
      <div className="divide-y divide-zinc-100 dark:divide-zinc-800 rounded-xl border border-zinc-100 dark:border-zinc-800 overflow-hidden text-sm">
        {criteria.map((c) => (
          <CriterionRow key={c.id} label={c.label} achieved={c.achieved} points={c.points} />
        ))}
        {/* CBAO row */}
        <CriterionRow
          label={cbaoLabel}
          achieved={cbaoPoints > 0}
          points={cbaoPoints}
          maxPoints={10}
          extraBadge={
            cbaoPoints > 0 ? (
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-green-100 text-green-700 font-medium">
                +{cbaoPoints} pts
              </span>
            ) : null
          }
        />
      </div>

      {/* Points summary */}
      <p className="text-xs text-muted-foreground text-right">
        Score total :{' '}
        <strong className={cn('text-sm', text)}>{score} / 100</strong>
      </p>
    </div>
  );
}

// ─── Criterion row ────────────────────────────────────────────────────────────

function CriterionRow({ label, achieved, points, maxPoints, extraBadge }) {
  return (
    <div className="flex items-center gap-3 px-4 py-2.5 bg-white dark:bg-zinc-900">
      <span
        className={cn(
          'flex items-center justify-center w-5 h-5 rounded-full shrink-0',
          achieved
            ? 'bg-green-100 text-green-600'
            : 'bg-red-50 text-red-400'
        )}
      >
        {achieved ? (
          <Check className="w-3 h-3" strokeWidth={3} />
        ) : (
          <XIcon className="w-3 h-3" strokeWidth={3} />
        )}
      </span>
      <span
        className={cn(
          'flex-1 text-sm',
          achieved
            ? 'text-zinc-800 dark:text-zinc-100'
            : 'text-zinc-400 dark:text-zinc-500 line-through decoration-zinc-300'
        )}
      >
        {label}
      </span>
      {extraBadge}
      {!extraBadge && (
        <span
          className={cn(
            'text-xs font-medium shrink-0',
            achieved ? 'text-green-600' : 'text-zinc-300'
          )}
        >
          +{points}{maxPoints ? `/${maxPoints}` : ''} pts
        </span>
      )}
    </div>
  );
}

export default DossierScoreCard;
