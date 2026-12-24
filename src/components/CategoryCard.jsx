import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  FileSpreadsheet,
  Presentation,
  Image as ImageIcon,
  FolderOpen,
} from 'lucide-react';

export function CategoryCard({ category }) {
  const navigate = useNavigate();

  const getCategoryTheme = (type) => {
    switch (type) {
      case 'pdf':
        return {
          icon: FileText,
          bg: 'bg-red-50 text-red-700',
          badge: 'bg-red-50 text-red-700',
          border: 'border-red-100',
        };
      case 'word':
        return {
          icon: FileText,
          bg: 'bg-blue-50 text-blue-700',
          badge: 'bg-blue-50 text-blue-700',
          border: 'border-blue-100',
        };
      case 'excel':
        return {
          icon: FileSpreadsheet,
          bg: 'bg-emerald-50 text-emerald-700',
          badge: 'bg-emerald-50 text-emerald-700',
          border: 'border-emerald-100',
        };
      case 'ppt':
        return {
          icon: Presentation,
          bg: 'bg-orange-50 text-orange-700',
          badge: 'bg-orange-50 text-orange-700',
          border: 'border-orange-100',
        };
      case 'image':
        return {
          icon: ImageIcon,
          bg: 'bg-purple-50 text-purple-700',
          badge: 'bg-purple-50 text-purple-700',
          border: 'border-purple-100',
        };
      default:
        return {
          icon: FolderOpen,
          bg: 'bg-blue-50 text-blue-700',
          badge: 'bg-blue-50 text-blue-700',
          border: 'border-blue-100',
        };
    }
  };

  const theme = getCategoryTheme(category.type);
  const IconComponent = theme.icon;

  const handleClick = () => {
    navigate(`/categories/${category.type}`);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`category-card group flex flex-col items-center justify-center p-3.5 rounded-2xl border ${theme.border} bg-white shadow-xs hover:shadow-sm active:scale-95 transition-all text-center w-full`}
    >
      <div
        className={`category-card-icon w-12 h-12 rounded-2xl flex items-center justify-center mb-2.5 transition-transform group-hover:scale-105 ${theme.bg}`}
      >
        <IconComponent size={24} strokeWidth={2.2} />
      </div>

      <span className="text-xs font-semibold text-slate-800 truncate max-w-full">
        {category.name}
      </span>

      <span
        className={`mt-1 text-[10px] font-medium px-2 py-0.5 rounded-full ${theme.badge}`}
      >
        {category.count} {category.count === 1 ? 'file' : 'files'}
      </span>
    </button>
  );
}
