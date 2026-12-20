import React from 'react';
import brandLogo from '../assets/decora-brand-mark.png';

export function DecoraLogo({ size = 56, className = '', showBadge = true }) {
  const radius = Math.round(size * 0.25);
  const pad = showBadge ? Math.max(4, Math.round(size * 0.11)) : 0;

  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: showBadge ? radius : 0,
        padding: pad,
        background: showBadge ? '#FFFFFF' : 'transparent',
        boxShadow: showBadge ? 'inset 0 0 0 1px rgba(37, 99, 235, 0.14)' : 'none',
      }}
      className={`inline-flex items-center justify-center overflow-hidden shrink-0 ${className}`}
      aria-hidden="true"
    >
      <img
        src={brandLogo}
        alt=""
        className="w-full h-full object-contain select-none pointer-events-none"
        draggable={false}
      />
    </div>
  );
}
