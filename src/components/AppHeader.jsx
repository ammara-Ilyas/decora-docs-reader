import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export function AppHeader({
  title,
  subtitle,
  showBack = false,
  onBack,
  rightActions,
  sticky = true,
  className = '',
}) {
  const navigate = useNavigate();

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      navigate(-1);
    }
  };

  return (
    <header
      className={`reference-app-header ${
        sticky ? 'sticky top-0 z-30 bg-gradient-to-b from-[#e2f8f7]/95 via-[#f5fbfa]/93 to-[#f7fbfa]/85 backdrop-blur-xl border-b border-[#0b5258]/10 shadow-[0_5px_18px_rgba(6,56,62,0.05)]' : ''
      } pt-safe px-4 pb-3 transition-all duration-200 ${className}`}
    >
      <div className="flex items-center justify-between min-h-11 gap-3">
        {/* Left Section: Back Button or Brand Logo */}
        <div className="flex items-center gap-3 min-w-0">
          {showBack ? (
            <button
              type="button"
              onClick={handleBack}
              aria-label="Go back"
              className="p-2 -ml-1 rounded-xl text-slate-700 hover:bg-teal-50 active:scale-90 transition-all shrink-0"
            >
              <ArrowLeft size={22} className="stroke-slate-800" />
            </button>
          ) : null}

          <div className="min-w-0">
            {typeof title === 'string' ? (
              <h1 className="text-lg font-bold text-slate-900 truncate tracking-tight">
                {title}
              </h1>
            ) : (
              title
            )}
            {subtitle && (
              <p className="text-xs text-slate-600 truncate font-medium">{subtitle}</p>
            )}
          </div>
        </div>

        {/* Right Section: Actions */}
        {rightActions && (
          <div className="flex items-center gap-1 shrink-0">{rightActions}</div>
        )}
      </div>
    </header>
  );
}
