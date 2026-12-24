import React from 'react';
import { useNavigate } from 'react-router-dom';
import { MoreVertical, Star } from 'lucide-react';
import { DocumentIcon } from './DocumentIcon';
import { useDocuments } from '../context/DocumentContext';

const documentTypeTextColors = {
  pdf: 'text-red-700',
  word: 'text-blue-700',
  doc: 'text-blue-700',
  docx: 'text-blue-700',
  excel: 'text-emerald-700',
  xls: 'text-emerald-700',
  xlsx: 'text-emerald-700',
  ppt: 'text-orange-700',
  pptx: 'text-orange-700',
  powerpoint: 'text-orange-700',
  image: 'text-purple-700',
  jpg: 'text-purple-700',
  jpeg: 'text-purple-700',
  png: 'text-purple-700',
  webp: 'text-purple-700',
  gif: 'text-purple-700',
};

export function DocumentCard({ doc, compact = false, layout = 'list' }) {
  const navigate = useNavigate();
  const { toggleFavorite, openActionMenu, markDocumentOpened } = useDocuments();

  const handleCardClick = () => {
    markDocumentOpened(doc.id);
    navigate(`/viewer/${doc.id}`);
  };

  const handleFavoriteClick = (e) => {
    e.stopPropagation();
    toggleFavorite(doc.id);
  };

  const handleMenuClick = (e) => {
    e.stopPropagation();
    openActionMenu(doc);
  };

  const extraMeta = doc.pages
    ? `${doc.pages} pages`
    : doc.sheets
    ? `${doc.sheets} sheets`
    : doc.slides
    ? `${doc.slides} slides`
    : doc.dimensions || null;
  const documentType = (doc.type || '').toLowerCase();

  return (
    <div
      onClick={handleCardClick}
      className={`document-card document-card-${layout} group relative bg-white border border-teal-900/5 rounded-2xl p-3.5 transition-all duration-200 active:scale-[0.99] shadow-sm hover:shadow-card flex items-center gap-3.5 cursor-pointer ${
        compact ? 'py-2.5' : ''
      }`}
    >
      {/* Format Icon */}
      <DocumentIcon type={doc.type} format={doc.format} size="sm" />

      {/* Document Details */}
      <div className="flex-1 min-w-0 pr-1">
        <h3 className="document-card-title text-sm font-semibold text-slate-800 truncate leading-snug group-hover:text-primary transition-colors">
          {doc.name}
        </h3>
        <div className="document-card-meta flex items-center gap-2 mt-1 text-[11px] text-slate-600 font-medium">
          <span className={`uppercase font-semibold ${documentTypeTextColors[documentType] || 'text-slate-700'}`}>
            {doc.format || doc.type || 'FILE'}
          </span>
          <span className="w-1 h-1 rounded-full bg-slate-300" />
          <span>{doc.date}</span>
          <span className="w-1 h-1 rounded-full bg-slate-300" />
          <span>{doc.size}</span>
          {extraMeta && (
            <>
              <span className="w-1 h-1 rounded-full bg-slate-300" />
              <span className="text-teal-700/80 font-normal">{extraMeta}</span>
            </>
          )}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={handleFavoriteClick}
          aria-label={doc.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
          className={`p-2 rounded-full transition-colors active:scale-90 ${
            doc.isFavorite
              ? 'text-amber-500 bg-amber-50/70'
              : 'text-slate-500 hover:text-amber-500 hover:bg-slate-50'
          }`}
        >
          <Star
            size={17}
            className={doc.isFavorite ? 'fill-amber-400 stroke-amber-500' : ''}
          />
        </button>

        <button
          type="button"
          onClick={handleMenuClick}
          aria-label="Document options"
          className="p-2 rounded-full text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors active:scale-90"
        >
          <MoreVertical size={17} />
        </button>
      </div>
    </div>
  );
}
