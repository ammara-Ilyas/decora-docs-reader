import React from 'react';
import { Grid2X2, List } from 'lucide-react';

const SORT_OPTIONS = [
  { id: 'recent', label: 'Recent' },
  { id: 'name', label: 'Name' },
  { id: 'size', label: 'Size' },
];

export function DocumentSortBar({
  sortBy,
  onSortChange,
  viewMode,
  onViewModeChange,
  className = '',
}) {
  return (
    <div className={`category-sort-row ${className}`}>
      <span className="text-slate-500 font-medium">Sort by:</span>
      <div className="category-sort-options">
        {SORT_OPTIONS.map((sort) => (
          <button
            key={sort.id}
            type="button"
            onClick={() => onSortChange(sort.id)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${
              sortBy === sort.id
                ? 'bg-teal-100/80 text-primary'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            {sort.label}
          </button>
        ))}
      </div>
      <div className="document-view-toggle" aria-label="Document view">
        <button
          type="button"
          onClick={() => onViewModeChange('grid')}
          className={viewMode === 'grid' ? 'is-active' : ''}
          aria-label="Grid view"
          aria-pressed={viewMode === 'grid'}
        >
          <Grid2X2 size={15} />
        </button>
        <button
          type="button"
          onClick={() => onViewModeChange('list')}
          className={viewMode === 'list' ? 'is-active' : ''}
          aria-label="List view"
          aria-pressed={viewMode === 'list'}
        >
          <List size={16} />
        </button>
      </div>
    </div>
  );
}
