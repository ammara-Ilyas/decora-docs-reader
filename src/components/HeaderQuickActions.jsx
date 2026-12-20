import React from 'react';
import { FolderPlus, Search } from 'lucide-react';

export function HeaderQuickActions({
  onSearch,
  onImport,
  searchLabel = 'Search documents',
  importLabel = 'Import documents',
}) {
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={onSearch}
        aria-label={searchLabel}
        title={searchLabel}
        className="header-search-action"
      >
        <Search size={18} strokeWidth={2.2} />
      </button>
      <button
        type="button"
        onClick={onImport}
        aria-label={importLabel}
        title="Import Documents"
        className="header-icon-action"
      >
        <FolderPlus size={18} strokeWidth={2.1} />
      </button>
    </div>
  );
}
