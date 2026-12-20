import React from 'react';
import { Search, X } from 'lucide-react';

export function SearchBar({
  value = '',
  onChange,
  onClear,
  onFocus,
  onClick,
  readOnly = false,
  placeholder = 'Search by filename or format...',
  autoFocus = false,
  className = '',
}) {
  return (
    <div
      onClick={onClick}
      className={`relative flex items-center w-full bg-white border border-teal-900/10 rounded-2xl px-3.5 py-2.5 shadow-xs focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/10 transition-all ${className}`}
    >
      <Search size={18} className="text-slate-400 shrink-0 mr-2.5" />

      <input
        type="text"
        value={value}
        onChange={onChange}
        onFocus={onFocus}
        readOnly={readOnly}
        placeholder={placeholder}
        autoFocus={autoFocus}
        className="w-full bg-transparent text-sm text-slate-800 placeholder-slate-400 focus:outline-none font-normal"
      />

      {value && onClear && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onClear();
          }}
          className="p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors ml-1"
          aria-label="Clear search"
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
}
