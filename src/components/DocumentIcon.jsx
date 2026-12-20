import React from 'react';
import {
  FileText,
  FileSpreadsheet,
  Presentation,
  Image as ImageIcon,
  File,
} from 'lucide-react';

export function DocumentIcon({ type, format, size = 'md', className = '' }) {
  const normType = (type || '').toLowerCase();

  const compactMark = () => {
    switch (normType) {
      case 'pdf': return 'PDF';
      case 'word':
      case 'doc':
      case 'docx': return 'W';
      case 'excel':
      case 'xls':
      case 'xlsx': return 'X';
      case 'ppt':
      case 'pptx':
      case 'powerpoint': return 'P';
      case 'image':
      case 'jpg':
      case 'jpeg':
      case 'png':
      case 'webp':
      case 'gif': return 'IMG';
      default: return 'FILE';
    }
  };

  const getStyle = () => {
    switch (normType) {
      case 'pdf':
        return {
          bg: 'bg-blue-50 text-blue-700 border border-blue-100',
          badge: 'bg-blue-600 text-white',
          Icon: FileText,
          label: format || 'PDF',
        };
      case 'word':
      case 'doc':
      case 'docx':
        return {
          bg: 'bg-blue-50 text-blue-600 border border-blue-100',
          badge: 'bg-blue-600 text-white',
          Icon: FileText,
          label: format || 'DOC',
        };
      case 'excel':
      case 'xls':
      case 'xlsx':
        return {
          bg: 'bg-blue-50 text-blue-700 border border-blue-100',
          badge: 'bg-blue-600 text-white',
          Icon: FileSpreadsheet,
          label: format || 'XLS',
        };
      case 'ppt':
      case 'pptx':
      case 'powerpoint':
        return {
          bg: 'bg-blue-50 text-blue-700 border border-blue-100',
          badge: 'bg-blue-600 text-white',
          Icon: Presentation,
          label: format || 'PPT',
        };
      case 'image':
      case 'jpg':
      case 'jpeg':
      case 'png':
      case 'webp':
      case 'gif':
        return {
          bg: 'bg-blue-50 text-blue-700 border border-blue-100',
          badge: 'bg-blue-600 text-white',
          Icon: ImageIcon,
          label: format || 'IMG',
        };
      default:
        return {
          bg: 'bg-slate-100 text-slate-600 border border-slate-200',
          badge: 'bg-slate-600 text-white',
          Icon: File,
          label: format || 'FILE',
        };
    }
  };

  const style = getStyle();
  const IconComponent = style.Icon;

  const compactBadgeClasses = {
    pdf: 'bg-blue-700',
    word: 'bg-blue-600',
    doc: 'bg-blue-600',
    docx: 'bg-blue-600',
    excel: 'bg-blue-600',
    xls: 'bg-blue-600',
    xlsx: 'bg-blue-600',
    ppt: 'bg-blue-500',
    pptx: 'bg-blue-500',
    powerpoint: 'bg-blue-500',
    image: 'bg-blue-400',
    jpg: 'bg-blue-400',
    jpeg: 'bg-blue-400',
    png: 'bg-blue-400',
    webp: 'bg-blue-400',
    gif: 'bg-blue-400',
  };

  const sizeClasses = {
    sm: 'w-8 h-8 rounded-lg',
    md: 'w-11 h-11 rounded-xl',
    lg: 'w-14 h-14 rounded-2xl',
    xl: 'w-20 h-20 rounded-3xl',
  };

  const iconSizes = {
    sm: 16,
    md: 22,
    lg: 28,
    xl: 38,
  };

  return (
    <div
      className={`relative flex items-center justify-center shrink-0 ${sizeClasses[size] || sizeClasses.md} ${style.bg} ${className}`}
      aria-label={style.label}
    >
      {size === 'sm' ? (
        <span
          className={`document-format-badge ${compactBadgeClasses[normType] || 'bg-slate-600'}`}
          aria-hidden="true"
        >
          {compactMark()}
        </span>
      ) : (
        <IconComponent size={iconSizes[size] || 22} strokeWidth={2.2} />
      )}
      {size !== 'sm' && (
        <span
          className={`absolute -bottom-1 -right-1 px-1 py-0.2 text-[9px] font-bold tracking-wider rounded uppercase leading-tight shadow-xs ${style.badge}`}
        >
          {style.label}
        </span>
      )}
    </div>
  );
}
