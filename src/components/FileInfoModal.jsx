import React from 'react';
import { CustomModal } from './CustomModal';
import { DocumentIcon } from './DocumentIcon';
import { useDocuments } from '../context/DocumentContext';

export function FileInfoModal() {
  const { activeDocument, isInfoModalOpen, closeAllModals } = useDocuments();

  if (!activeDocument) return null;

  const infoRows = [
    { label: 'File Name', value: activeDocument.name },
    { label: 'Format Type', value: `${activeDocument.format} (${activeDocument.type})` },
    { label: 'File Size', value: activeDocument.size },
    {
      label: 'Document Pages / Dimensions',
      value: activeDocument.pages
        ? `${activeDocument.pages} pages`
        : activeDocument.sheets
        ? `${activeDocument.sheets} sheets`
        : activeDocument.slides
        ? `${activeDocument.slides} slides`
        : activeDocument.dimensions || 'N/A',
    },
    { label: 'Created / Added', value: activeDocument.date },
    {
      label: 'Last Opened',
      value: activeDocument.lastOpenedAt
        ? new Date(activeDocument.lastOpenedAt).toLocaleString()
        : 'Not yet opened',
    },
    { label: 'Storage Path', value: activeDocument.path || 'Internal App Storage' },
  ];

  return (
    <CustomModal
      isOpen={isInfoModalOpen}
      onClose={closeAllModals}
      position="bottom"
      title="File Details"
    >
      <div className="flex flex-col items-center pb-4 mb-4 border-b border-slate-100 text-center">
        <DocumentIcon
          type={activeDocument.type}
          format={activeDocument.format}
          size="lg"
        />
        <h4 className="text-sm font-bold text-slate-800 mt-2.5 max-w-full px-2 break-all">
          {activeDocument.name}
        </h4>
        <span className="text-xs text-primary font-semibold mt-0.5">
          {activeDocument.size}
        </span>
      </div>

      <div className="space-y-3 pb-2 text-xs">
        {infoRows.map((row, idx) => (
          <div key={idx} className="flex flex-col sm:flex-row justify-between py-1.5 border-b border-slate-50 gap-1">
            <span className="text-slate-500 font-medium shrink-0">{row.label}</span>
            <span className="text-slate-800 font-semibold text-right break-all">
              {row.value}
            </span>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={closeAllModals}
        className="w-full mt-4 py-2.5 bg-slate-100 text-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-200 active:scale-95 transition-all"
      >
        Close
      </button>
    </CustomModal>
  );
}
