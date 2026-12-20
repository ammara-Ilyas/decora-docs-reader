import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ExternalLink,
  Edit3,
  Share2,
  Star,
  Info,
  Trash2,
} from 'lucide-react';
import { CustomModal } from './CustomModal';
import { DocumentIcon } from './DocumentIcon';
import { useDocuments } from '../context/DocumentContext';

export function ActionMenu() {
  const navigate = useNavigate();
  const {
    activeDocument,
    isActionMenuOpen,
    closeAllModals,
    openRenameModal,
    openDeleteModal,
    openInfoModal,
    toggleFavorite,
    shareDocument,
    markDocumentOpened,
  } = useDocuments();

  if (!activeDocument) return null;

  const handleOpen = () => {
    markDocumentOpened(activeDocument.id);
    closeAllModals();
    navigate(`/viewer/${activeDocument.id}`);
  };

  const handleToggleFavorite = () => {
    toggleFavorite(activeDocument.id);
    closeAllModals();
  };

  const handleShare = () => {
    shareDocument(activeDocument);
  };

  const handleRename = () => {
    openRenameModal(activeDocument);
  };

  const handleInfo = () => {
    openInfoModal(activeDocument);
  };

  const handleDelete = () => {
    openDeleteModal(activeDocument);
  };

  return (
    <CustomModal
      isOpen={isActionMenuOpen}
      onClose={closeAllModals}
      position="bottom"
      showClose={true}
    >
      {/* Document Header in Sheet */}
      <div className="flex items-center gap-3.5 pb-4 mb-3 border-b border-slate-100">
        <DocumentIcon
          type={activeDocument.type}
          format={activeDocument.format}
          size="md"
        />
        <div className="min-w-0 flex-1">
          <h4 className="text-sm font-bold text-slate-800 truncate">
            {activeDocument.name}
          </h4>
          <p className="text-xs text-slate-500 mt-0.5">
            {activeDocument.format} • {activeDocument.size} • {activeDocument.date}
          </p>
        </div>
      </div>

      {/* Action Items List */}
      <div className="space-y-1">
        <button
          type="button"
          onClick={handleOpen}
          className="w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-slate-700 hover:bg-slate-50 active:bg-slate-100 text-sm font-semibold transition-colors text-left"
        >
          <ExternalLink size={18} className="text-primary" />
          <span>Open Document</span>
        </button>

        <button
          type="button"
          onClick={handleRename}
          className="w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-slate-700 hover:bg-slate-50 active:bg-slate-100 text-sm font-semibold transition-colors text-left"
        >
          <Edit3 size={18} className="text-slate-500" />
          <span>Rename</span>
        </button>

        <button
          type="button"
          onClick={handleShare}
          className="w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-slate-700 hover:bg-slate-50 active:bg-slate-100 text-sm font-semibold transition-colors text-left"
        >
          <Share2 size={18} className="text-slate-500" />
          <span>Share</span>
        </button>

        <button
          type="button"
          onClick={handleToggleFavorite}
          className="w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-slate-700 hover:bg-slate-50 active:bg-slate-100 text-sm font-semibold transition-colors text-left"
        >
          <Star
            size={18}
            className={
              activeDocument.isFavorite
                ? 'text-amber-500 fill-amber-400'
                : 'text-slate-500'
            }
          />
          <span>
            {activeDocument.isFavorite ? 'Remove from Favorites' : 'Add to Favorites'}
          </span>
        </button>

        <button
          type="button"
          onClick={handleInfo}
          className="w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-slate-700 hover:bg-slate-50 active:bg-slate-100 text-sm font-semibold transition-colors text-left"
        >
          <Info size={18} className="text-slate-500" />
          <span>File Information</span>
        </button>

        <div className="pt-2">
          <button
            type="button"
            onClick={handleDelete}
            className="w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-red-600 hover:bg-red-50 active:bg-red-100 text-sm font-semibold transition-colors text-left"
          >
            <Trash2 size={18} className="text-red-600" />
            <span>Delete Document</span>
          </button>
        </div>
      </div>
    </CustomModal>
  );
}
