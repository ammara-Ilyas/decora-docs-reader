import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export function CustomModal({
  isOpen,
  onClose,
  title,
  children,
  position = 'bottom', // 'bottom' | 'center'
  showClose = true,
}) {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex justify-center bg-slate-900/40 backdrop-blur-xs animate-fade-in"
      onClick={onClose}
    >
      <div
        className={`responsive-modal w-full max-w-lg bg-white shadow-2xl transition-all ${
          position === 'bottom'
            ? 'mt-auto rounded-t-3xl pb-safe animate-slide-up max-h-[85vh] flex flex-col'
            : 'my-auto mx-4 rounded-3xl p-5'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag handle pill for bottom sheet */}
        {position === 'bottom' && (
          <div className="w-12 h-1.5 bg-slate-200 rounded-full mx-auto my-3 shrink-0" />
        )}

        {/* Modal Header */}
        {(title || showClose) && (
          <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100 shrink-0">
            {title ? (
              <h2 className="text-base font-bold text-slate-800 tracking-tight">
                {title}
              </h2>
            ) : <span />}

            {showClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close dialog"
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
              >
                <X size={18} />
              </button>
            )}
          </div>
        )}

        {/* Modal Content */}
        <div className="overflow-y-auto px-5 py-4">{children}</div>
      </div>
    </div>
  );
}
