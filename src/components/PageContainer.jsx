import React from 'react';

export function PageContainer({
  children,
  hasBottomNav = true,
  className = '',
}) {
  return (
    <main
      className={`page-container flex-1 w-full max-w-lg mx-auto ${
        hasBottomNav ? 'pb-safe-nav' : 'pb-safe'
      } ${className}`}
    >
      {children}
    </main>
  );
}
