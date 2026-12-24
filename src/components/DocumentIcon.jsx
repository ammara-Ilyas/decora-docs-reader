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
          bg: 'bg-red-50 text-red-700 border border-red-100',
          badge: 'bg-red-600 text-white',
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
          bg: 'bg-emerald-50 text-emerald-700 border border-emerald-100',
          badge: 'bg-emerald-600 text-white',
          Icon: FileSpreadsheet,
          label: format || 'XLS',
        };
      case 'ppt':
      case 'pptx':
      case 'powerpoint':
        return {
          bg: 'bg-orange-50 text-orange-700 border border-orange-100',
          badge: 'bg-orange-600 text-white',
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
          bg: 'bg-purple-50 text-purple-700 border border-purple-100',
          badge: 'bg-purple-600 text-white',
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

  const toneByType = {
    pdf: 'pdf',
    word: 'word',
    doc: 'word',
    docx: 'word',
    excel: 'excel',
    xls: 'excel',
    xlsx: 'excel',
    ppt: 'ppt',
    pptx: 'ppt',
    powerpoint: 'ppt',
    image: 'image',
    jpg: 'image',
    jpeg: 'image',
    png: 'image',
    webp: 'image',
    gif: 'image',
  };
  const tone = toneByType[normType] || 'default';

  const compactBadgeClasses = {
    pdf: 'bg-red-700',
    word: 'bg-blue-600',
    doc: 'bg-blue-600',
    docx: 'bg-blue-600',
    excel: 'bg-emerald-600',
    xls: 'bg-emerald-600',
    xlsx: 'bg-emerald-600',
    ppt: 'bg-orange-600',
    pptx: 'bg-orange-600',
    powerpoint: 'bg-orange-600',
    image: 'bg-purple-600',
    jpg: 'bg-purple-600',
    jpeg: 'bg-purple-600',
    png: 'bg-purple-600',
    webp: 'bg-purple-600',
    gif: 'bg-purple-600',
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
          className={`document-format-badge tone-${tone} ${compactBadgeClasses[normType] || 'bg-slate-600'}`}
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
