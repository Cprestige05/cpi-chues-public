import React from 'react';
import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

/**
 * KPICard — premium version
 *
 * Props:
 *  title       – label
 *  value       – main metric (string | number)
 *  subtitle    – secondary info
 *  icon        – lucide icon component
 *  color       – 'red' | 'gold' | 'green' | 'blue' | 'indigo' | 'purple' | 'default'
 *  trend       – number (% delta, positive = green, negative = red)
 *  trendLabel  – e.g. "vs mois dernier"
 *  delay       – framer motion stagger delay
 *  compact     – smaller variant
 */
const PALETTES = {
  red:     { bg: 'bg-[#8B1A1A]/8',    icon: 'bg-[#8B1A1A]/12 text-[#8B1A1A]',  ring: 'ring-[#8B1A1A]/15' },
  gold:    { bg: 'bg-[#C8A96E]/10',   icon: 'bg-[#C8A96E]/18 text-[#7A5820]',  ring: 'ring-[#C8A96E]/20' },
  green:   { bg: 'bg-emerald-50',     icon: 'bg-emerald-100 text-emerald-700',  ring: 'ring-emerald-100' },
  blue:    { bg: 'bg-blue-50',        icon: 'bg-blue-100 text-blue-700',        ring: 'ring-blue-100' },
  indigo:  { bg: 'bg-indigo-50',      icon: 'bg-indigo-100 text-indigo-700',    ring: 'ring-indigo-100' },
  purple:  { bg: 'bg-purple-50',      icon: 'bg-purple-100 text-purple-700',    ring: 'ring-purple-100' },
  amber:   { bg: 'bg-amber-50',       icon: 'bg-amber-100 text-amber-700',      ring: 'ring-amber-100' },
  default: { bg: 'bg-white',          icon: 'bg-gray-100 text-gray-600',        ring: 'ring-gray-100' },
};

const KPICard = ({
  title, value, subtitle, icon: Icon,
  color = 'default',
  trend,
  trendLabel = 'vs mois dernier',
  delay = 0,
  compact = false,
  bgColorClass, // legacy compat
}) => {
  const palette = PALETTES[color] ?? PALETTES.default;
  const hasTrend = trend !== undefined && trend !== null;
  const isPositive = trend > 0;
  const isNeutral  = trend === 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay, ease: [0.16, 1, 0.3, 1] }}
      className={`relative rounded-2xl border border-white/80 shadow-sm hover:shadow-md transition-shadow duration-200 overflow-hidden ${palette.bg} ${compact ? 'p-4' : 'p-5'}`}
    >
      {/* Subtle corner accent */}
      <div className="absolute top-0 right-0 w-20 h-20 opacity-5 rounded-bl-full bg-current pointer-events-none" />

      <div className="flex items-start justify-between gap-3">
        {/* Icon */}
        {Icon && (
          <div className={`flex-shrink-0 rounded-xl flex items-center justify-center ring-2 ${palette.icon} ${palette.ring} ${compact ? 'w-9 h-9' : 'w-11 h-11'}`}>
            <Icon size={compact ? 16 : 20} strokeWidth={1.8} />
          </div>
        )}

        {/* Trend badge */}
        {hasTrend && (
          <div className={`flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full ${
            isNeutral  ? 'bg-gray-100 text-gray-500' :
            isPositive ? 'bg-emerald-100 text-emerald-700' :
                         'bg-red-100 text-red-600'
          }`}>
            {isNeutral  ? <Minus size={10} /> :
             isPositive ? <TrendingUp size={10} /> :
                          <TrendingDown size={10} />}
            {isNeutral ? '—' : `${isPositive ? '+' : ''}${trend}%`}
          </div>
        )}
      </div>

      {/* Metrics */}
      <div className={compact ? 'mt-3' : 'mt-4'}>
        <p className={`font-sans font-medium text-gray-500 truncate ${compact ? 'text-xs' : 'text-xs uppercase tracking-wide'}`}>
          {title}
        </p>
        <p className={`font-display font-bold text-gray-900 leading-tight mt-0.5 ${compact ? 'text-2xl' : 'text-3xl'}`}>
          {value ?? '—'}
        </p>
        {subtitle && (
          <p className="text-xs text-gray-400 mt-1 line-clamp-1">{subtitle}</p>
        )}
        {hasTrend && trendLabel && (
          <p className="text-[10px] text-gray-400 mt-1">{trendLabel}</p>
        )}
      </div>
    </motion.div>
  );
};

export default KPICard;
