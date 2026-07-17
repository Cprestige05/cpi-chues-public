
import React from 'react';
import { FolderCheck, CreditCard, Heart, User } from 'lucide-react';

const BADGE_STYLES = `
@keyframes badgeGlow {
  0%, 100% { box-shadow: 0 0 8px 2px rgba(200, 169, 110, 0.4); }
  50%       { box-shadow: 0 0 18px 6px rgba(200, 169, 110, 0.7); }
}
.badge-earned {
  animation: badgeGlow 2.5s ease-in-out infinite;
}
`;

function Badge({ icon: Icon, title, description, earned, color }) {
  return (
    <div
      className={`flex flex-col items-center gap-2 p-4 rounded-2xl border transition-all duration-300 ${
        earned
          ? 'border-amber-300 bg-amber-50 badge-earned'
          : 'border-border bg-muted/30 opacity-50 grayscale'
      }`}
    >
      <div
        className={`w-14 h-14 rounded-full flex items-center justify-center ${
          earned ? color + ' text-white' : 'bg-muted text-muted-foreground'
        }`}
      >
        <Icon size={26} />
      </div>
      <p className={`text-sm font-bold text-center leading-tight ${earned ? 'text-foreground' : 'text-muted-foreground'}`}>
        {title}
      </p>
      <p className="text-xs text-muted-foreground text-center leading-snug">{description}</p>
      {earned && (
        <span className="text-[10px] font-bold text-amber-600 bg-amber-100 px-2 py-0.5 rounded-full uppercase tracking-wider">
          Obtenu
        </span>
      )}
    </div>
  );
}

const AchievementBadges = ({ registration, payments = [], profile }) => {
  const now = new Date();

  // "Dossier complet" — 5 docs uploaded (we check docs count from registration or pass it in)
  const hasAllDocs = (registration?.docs_count ?? 0) >= 5 || registration?.docs_complete === true;

  // "Premier paiement"
  const hasFirstPayment = payments.length > 0;

  // "6 mois de fidélité"
  const createdAt = registration?.created ? new Date(registration.created) : null;
  const monthsAgo = createdAt ? (now - createdAt) / (1000 * 60 * 60 * 24 * 30) : 0;
  const isSixMonths = monthsAgo >= 6;

  // "Profil complété" — check key profile fields
  const profileFields = profile
    ? ['name', 'email', 'phone', 'address']
    : [];
  const hasFullProfile = profile
    ? profileFields.every(f => profile[f] && String(profile[f]).trim().length > 0)
    : false;

  const badges = [
    {
      icon: FolderCheck,
      title: 'Dossier complet',
      description: 'Tous les documents requis ont été envoyés',
      earned: hasAllDocs,
      color: 'bg-emerald-500',
    },
    {
      icon: CreditCard,
      title: 'Premier paiement',
      description: 'Au moins un paiement a été effectué',
      earned: hasFirstPayment,
      color: 'bg-blue-500',
    },
    {
      icon: Heart,
      title: '6 mois de fidélité',
      description: 'Client fidèle depuis plus de 6 mois',
      earned: isSixMonths,
      color: 'bg-rose-500',
    },
    {
      icon: User,
      title: 'Profil complété',
      description: 'Toutes les informations de profil sont renseignées',
      earned: hasFullProfile,
      color: 'bg-purple-500',
    },
  ];

  const earnedCount = badges.filter(b => b.earned).length;

  return (
    <>
      <style>{BADGE_STYLES}</style>
      <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-bold text-foreground text-lg">Mes badges</h3>
            <p className="text-xs text-muted-foreground">
              {earnedCount} / {badges.length} obtenus
            </p>
          </div>
          <div className="text-2xl font-bold text-amber-500">
            {earnedCount > 0 ? '🏅' : '🎯'}
          </div>
        </div>

        {/* Progress bar */}
        <div className="mb-5">
          <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-amber-400 to-amber-600 rounded-full transition-all duration-700"
              style={{ width: `${(earnedCount / badges.length) * 100}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {badges.map((b, i) => (
            <Badge key={i} {...b} />
          ))}
        </div>
      </div>
    </>
  );
};

export default AchievementBadges;
