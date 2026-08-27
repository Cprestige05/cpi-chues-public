import React from 'react';

/**
 * LoadingSpinner — premium variant with CPI brand colors
 *
 * Props:
 *  fullScreen  – covers entire viewport
 *  size        – 'sm' | 'md' | 'lg'
 *  text        – optional loading message
 *  overlay     – semi-transparent overlay (default for fullScreen)
 */
const LoadingSpinner = ({
  fullScreen = false,
  size = 'md',
  text,
  overlay = true,
}) => {
  const sizes = {
    sm: { outer: 'w-8 h-8',  inner: 'w-5 h-5',  dot: 'w-1.5 h-1.5' },
    md: { outer: 'w-12 h-12', inner: 'w-7 h-7',  dot: 'w-2 h-2' },
    lg: { outer: 'w-16 h-16', inner: 'w-10 h-10', dot: 'w-2.5 h-2.5' },
  };
  const s = sizes[size] || sizes.md;

  const Spinner = () => (
    <div className="flex flex-col items-center gap-4">
      <div className={`relative ${s.outer} flex items-center justify-center`}>
        {/* Outer ring */}
        <div className={`absolute inset-0 rounded-full border-2 border-[#D38918]/20`} />
        {/* Spinning arc */}
        <div
          className={`absolute inset-0 rounded-full border-2 border-transparent border-t-[#1400FF] border-r-[#D38918]/60`}
          style={{ animation: 'spin 0.8s linear infinite', willChange: 'transform' }}
        />
        {/* Center dot */}
        <div className={`${s.dot} rounded-full bg-[#1400FF]`} />
      </div>
      {text && (
        <p className="text-sm font-medium text-gray-500 animate-pulse">{text}</p>
      )}
    </div>
  );

  if (fullScreen) {
    return (
      <div className={`fixed inset-0 z-[200] flex items-center justify-center ${overlay ? 'bg-white/85 backdrop-blur-sm' : ''}`}>
        <Spinner />
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center p-10 w-full min-h-[200px]">
      <Spinner />
    </div>
  );
};

/**
 * SkeletonCard — placeholder shimmer for card lists
 */
export const SkeletonCard = ({ lines = 3, hasImage = false, className = '' }) => (
  <div className={`bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm ${className}`}>
    {hasImage && <div className="skeleton h-48 w-full rounded-none" />}
    <div className="p-5 space-y-3">
      <div className="skeleton h-5 w-3/4 rounded" />
      {Array.from({ length: lines }).map((_, i) => (
        <div key={i} className={`skeleton h-3 rounded ${i === lines - 1 ? 'w-1/2' : 'w-full'}`} />
      ))}
    </div>
  </div>
);

/**
 * SkeletonRow — for table rows
 */
export const SkeletonRow = ({ cols = 4 }) => (
  <tr>
    {Array.from({ length: cols }).map((_, i) => (
      <td key={i} className="px-4 py-3">
        <div className={`skeleton h-4 rounded ${i === 0 ? 'w-24' : i === cols - 1 ? 'w-16' : 'w-full'}`} />
      </td>
    ))}
  </tr>
);

/**
 * SkeletonKPI — for KPI card grids
 */
export const SkeletonKPI = ({ count = 4 }) => (
  <>
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
        <div className="flex items-start justify-between mb-4">
          <div className="skeleton w-11 h-11 rounded-xl" />
        </div>
        <div className="skeleton h-3 w-24 rounded mb-2" />
        <div className="skeleton h-8 w-20 rounded" />
      </div>
    ))}
  </>
);

export default LoadingSpinner;
