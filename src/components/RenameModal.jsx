import React, { useState, useEffect } from 'react';
import { Edit3 } from 'lucide-react';
import { CustomModal } from './CustomModal';
import { useDocuments } from '../context/DocumentContext';

export function RenameModal() {
  const { activeDocument, isRenameModalOpen, closeAllModals, renameDocument } =
    useDocuments();
  const [name, setName] = useState('');

  useEffect(() => {
    if (activeDocument) {
      // Prepopulate without file extension for easier mobile typing
      const parts = activeDocument.name.split('.');
      const baseName = parts.length > 1 ? parts.slice(0, -1).join('.') : activeDocument.name;
      setName(baseName);
    }
  }, [activeDocument]);

  if (!activeDocument) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    renameDocument(activeDocument.id, name.trim());
  };

  return (
    <CustomModal
      isOpen={isRenameModalOpen}
      onClose={closeAllModals}
      position="center"
      title="Rename Document"
    >
      <form onSubmit={handleSubmit} className="pt-1">
        <div className="mb-4">
          <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wider">
            File Name
          </label>
          <div className="relative flex items-center">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter new filename"
              autoFocus
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-hidden focus:border-primary focus:bg-white transition-all font-medium"
            />
          </div>
          <p className="text-[11px] text-slate-400 mt-1.5">
            Original extension: <span className="font-semibold text-slate-600">.{activeDocument.format.toLowerCase()}</span>
          </p>
        </div>

        <div className="flex items-center gap-2.5 mt-5">
          <button
            type="button"
            onClick={closeAllModals}
            className="flex-1 py-2.5 px-4 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 active:scale-95 transition-all"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!name.trim()}
            className="flex-1 py-2.5 px-4 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-dark disabled:opacity-50 active:scale-95 transition-all shadow-sm"
          >
            Save Changes
          </button>
        </div>
      </form>
    </CustomModal>
  );
}
