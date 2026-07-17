import React, { useState, useRef, useCallback, useEffect } from 'react';

/**
 * BeforeAfterSlider
 * Props:
 *   beforeSrc   – URL of the "before" image (left side)
 *   afterSrc    – URL of the "after" image (right side)
 *   beforeLabel – label shown on the left  (default "Avant")
 *   afterLabel  – label shown on the right (default "Après")
 */
const BeforeAfterSlider = ({
  beforeSrc,
  afterSrc,
  beforeLabel = 'Avant',
  afterLabel = 'Après',
}) => {
  const [position, setPosition] = useState(50); // 0–100
  const containerRef = useRef(null);
  const dragging = useRef(false);

  const clamp = (v) => Math.min(100, Math.max(0, v));

  const getPositionFromEvent = useCallback((e) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return 50;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    return clamp(((clientX - rect.left) / rect.width) * 100);
  }, []);

  const onStart = useCallback((e) => {
    e.preventDefault();
    dragging.current = true;
    setPosition(getPositionFromEvent(e));
  }, [getPositionFromEvent]);

  const onMove = useCallback((e) => {
    if (!dragging.current) return;
    setPosition(getPositionFromEvent(e));
  }, [getPositionFromEvent]);

  const onEnd = useCallback(() => {
    dragging.current = false;
  }, []);

  useEffect(() => {
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onEnd);
    window.addEventListener('touchmove', onMove, { passive: false });
    window.addEventListener('touchend', onEnd);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onEnd);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onEnd);
    };
  }, [onMove, onEnd]);

  return (
    <div
      ref={containerRef}
      className="relative w-full overflow-hidden rounded-xl select-none"
      style={{ aspectRatio: '16/9', cursor: 'col-resize', touchAction: 'none' }}
      onMouseDown={onStart}
      onTouchStart={onStart}
    >
      {/* After image — full width, always visible underneath */}
      <img
        src={afterSrc}
        alt={afterLabel}
        className="absolute inset-0 w-full h-full object-cover"
        draggable={false}
      />

      {/* Before image — clipped to the left portion */}
      <div
        className="absolute inset-0 overflow-hidden"
        style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
      >
        <img
          src={beforeSrc}
          alt={beforeLabel}
          className="absolute inset-0 w-full h-full object-cover"
          draggable={false}
        />
      </div>

      {/* Divider line */}
      <div
        className="absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_8px_rgba(0,0,0,0.6)]"
        style={{ left: `${position}%`, transform: 'translateX(-50%)' }}
      >
        {/* Handle circle */}
        <div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2
            w-9 h-9 rounded-full bg-white shadow-lg border border-gray-200
            flex items-center justify-center gap-0.5"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M5 8L2 5M2 5L5 2M2 5H14M11 8L14 5M14 5L11 2M14 5H2" stroke="#555" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M5 11L2 8M11 11L14 8" stroke="#555" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
      </div>

      {/* Labels */}
      <div className="absolute bottom-3 left-3 z-10">
        <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-black/50 text-white backdrop-blur-sm">
          {beforeLabel}
        </span>
      </div>
      <div className="absolute bottom-3 right-3 z-10">
        <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-black/50 text-white backdrop-blur-sm">
          {afterLabel}
        </span>
      </div>
    </div>
  );
};

export default BeforeAfterSlider;
