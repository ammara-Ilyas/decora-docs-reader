import React, { useId } from 'react';

export function DocoraLogo({ size = 56, className = '', showBadge = true }) {
  const uid = useId().replace(/:/g, '');
  const bgId = `docora-badge-bg-${uid}`;
  const linesId = `docora-accent-lines-${uid}`;
  const foldId = `docora-fold-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bgId} x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#101B33" />
          <stop offset="55%" stopColor="#1E3A8A" />
          <stop offset="100%" stopColor="#2563EB" />
        </linearGradient>
        <linearGradient id={linesId} x1="23" y1="30" x2="41" y2="46" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#60A5FA" />
        </linearGradient>
        <linearGradient id={foldId} x1="37" y1="14" x2="47" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#93C5FD" />
          <stop offset="100%" stopColor="#DBEAFE" />
        </linearGradient>
      </defs>
      {showBadge && (
        <rect x="2" y="2" width="60" height="60" rx="16" fill={`url(#${bgId})`} />
      )}
      <path
        d="M20 14C18.3431 14 17 15.3431 17 17V47C17 48.6569 18.3431 50 20 50H44C45.6569 50 47 48.6569 47 47V24L37 14H20Z"
        fill="#FFFFFF"
      />
      <path d="M37 14V21C37 22.6569 38.3431 24 40 24H47L37 14Z" fill={`url(#${foldId})`} />
      <rect x="23" y="30" width="18" height="3.2" rx="1.6" fill={`url(#${linesId})`} />
      <rect x="23" y="36.5" width="18" height="3.2" rx="1.6" fill={`url(#${linesId})`} />
      <rect x="23" y="43" width="12.5" height="3.2" rx="1.6" fill={`url(#${linesId})`} />
    </svg>
  );
}
