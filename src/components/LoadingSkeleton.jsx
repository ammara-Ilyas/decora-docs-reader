import React from 'react';

export function LoadingSkeleton({ count = 4, type = 'card' }) {
  if (type === 'category') {
    return (
      <div className="grid grid-cols-3 gap-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="flex flex-col items-center justify-center p-3.5 rounded-2xl bg-white/80 border border-slate-100 shadow-xs skeleton-card"
          >
            <div className="w-12 h-12 rounded-2xl skeleton-shimmer mb-2.5" />
            <div className="w-14 h-3 skeleton-shimmer rounded-md mb-1.5" />
            <div className="w-8 h-2.5 skeleton-shimmer rounded-full" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="bg-white/80 border border-teal-900/5 rounded-2xl p-3.5 shadow-xs flex items-center gap-3.5 skeleton-card"
        >
          {/* Skeleton Icon */}
          <div className="w-11 h-11 rounded-xl skeleton-shimmer shrink-0" />

          {/* Skeleton Details */}
          <div className="flex-1 space-y-2 py-1">
            <div className="w-3/4 h-3.5 skeleton-shimmer rounded-md" />
            <div className="w-1/2 h-2.5 skeleton-shimmer rounded-md" />
          </div>

          {/* Skeleton Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="w-7 h-7 rounded-full skeleton-shimmer" />
            <div className="w-7 h-7 rounded-full skeleton-shimmer" />
          </div>
        </div>
      ))}
    </div>
  );
}
