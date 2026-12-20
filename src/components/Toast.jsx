import React from 'react';
import { useDocuments } from '../context/DocumentContext';

export function Toast() {
  const { toastMessage } = useDocuments();

  if (!toastMessage) return null;

  return (
    <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 pointer-events-none px-4 w-full max-w-xs flex justify-center animate-fade-in">
      <div className="bg-slate-900/90 text-white text-xs font-semibold px-4 py-2.5 rounded-full shadow-lg backdrop-blur-xs text-center border border-white/10">
        {toastMessage}
      </div>
    </div>
  );
}
