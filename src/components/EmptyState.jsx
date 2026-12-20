import React from 'react';
import { FolderSearch, FileQuestion, SearchX, StarOff, Clock } from 'lucide-react';

export function EmptyState({
  type = 'default',
  title,
  description,
  actionLabel,
  onAction,
}) {
  const getEmptyConfig = () => {
    switch (type) {
      case 'search':
        return {
          icon: SearchX,
          defaultTitle: 'No Matching Documents',
          defaultDesc: 'Try checking for typos or searching with different keywords.',
        };
      case 'favorites':
        return {
          icon: StarOff,
          defaultTitle: 'No Favorites Added Yet',
          defaultDesc: 'Tap the star icon on any document to quickly access it from here.',
        };
      case 'recents':
        return {
          icon: Clock,
          defaultTitle: 'No Recent Documents',
          defaultDesc: 'Documents you view or add will appear here automatically.',
        };
      case 'category':
        return {
          icon: FileQuestion,
          defaultTitle: 'No Documents in this Category',
          defaultDesc: 'There are currently no files matching this file extension.',
        };
      default:
        return {
          icon: FolderSearch,
          defaultTitle: 'No Documents Found',
          defaultDesc: 'Start by importing or checking available local storage files.',
        };
    }
  };

  const config = getEmptyConfig();
  const IconComponent = config.icon;

  return (
    <div className="empty-state flex flex-col items-center justify-center p-8 text-center max-w-xs mx-auto">
      <div className="empty-state-icon w-16 h-16 rounded-3xl bg-teal-50 border border-teal-100/60 text-primary flex items-center justify-center mb-4 shadow-xs">
        <IconComponent size={32} strokeWidth={1.8} />
      </div>

      <h3 className="text-base font-bold text-slate-800 tracking-tight">
        {title || config.defaultTitle}
      </h3>

      <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
        {description || config.defaultDesc}
      </p>

      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 px-4 py-2 bg-primary text-white text-xs font-semibold rounded-xl shadow-sm hover:bg-primary-dark active:scale-95 transition-all"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
