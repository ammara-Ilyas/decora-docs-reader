import React, { useEffect, useRef } from 'react';
import {
  AlertTriangle,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Loader2,
  Presentation,
  UploadCloud,
} from 'lucide-react';
import { useDocuments } from '../context/DocumentContext';

function hasDraggedFiles(dataTransfer) {
  if (!dataTransfer || !dataTransfer.types) return false;
  return Array.from(dataTransfer.types).includes('Files');
}

export function GlobalDragOverlay() {
  const { dragState, setDragState, importState, importDroppedFiles } = useDocuments();
  const dragDepthRef = useRef(0);

  useEffect(() => {
    const handleDragEnter = (e) => {
      if (!hasDraggedFiles(e.dataTransfer)) return;
      e.preventDefault();
      dragDepthRef.current += 1;
      const items = e.dataTransfer?.items ? Array.from(e.dataTransfer.items) : [];
      setDragState({
        active: true,
        supported: true,
        source: 'web',
        itemCount: items.length || 0,
      });
    };

    const handleDragOver = (e) => {
      if (!hasDraggedFiles(e.dataTransfer)) return;
      e.preventDefault();
      if (e.dataTransfer) {
        e.dataTransfer.dropEffect = 'copy';
      }
    };

    const handleDragLeave = (e) => {
      if (!hasDraggedFiles(e.dataTransfer)) return;
      e.preventDefault();
      dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
      if (dragDepthRef.current === 0) {
        setDragState((prev) =>
          prev.source === 'web'
            ? { active: false, supported: true, source: null, itemCount: 0 }
            : prev
        );
      }
    };

    const handleDrop = (e) => {
      if (!hasDraggedFiles(e.dataTransfer)) return;
      e.preventDefault();
      e.stopPropagation();
      dragDepthRef.current = 0;
      const files = e.dataTransfer?.files;
      if (files && files.length > 0) {
        importDroppedFiles(files);
      } else {
        setDragState({ active: false, supported: true, source: null, itemCount: 0 });
      }
    };

    window.addEventListener('dragenter', handleDragEnter);
    window.addEventListener('dragover', handleDragOver);
    window.addEventListener('dragleave', handleDragLeave);
    window.addEventListener('drop', handleDrop);

    return () => {
      window.removeEventListener('dragenter', handleDragEnter);
      window.removeEventListener('dragover', handleDragOver);
      window.removeEventListener('dragleave', handleDragLeave);
      window.removeEventListener('drop', handleDrop);
    };
  }, [importDroppedFiles, setDragState]);

  const isUnsupported = dragState.active && dragState.supported === false;

  return (
    <>
      {dragState.active && (
        <div
          className={`global-drop-overlay ${isUnsupported ? 'is-unsupported' : ''}`}
          role="dialog"
          aria-modal="false"
          aria-label="Drop documents to import into Docora"
        >
          <div className="global-drop-card">
            <div className="global-drop-icon-badge">
              {isUnsupported ? (
                <AlertTriangle size={34} strokeWidth={2.1} />
              ) : (
                <UploadCloud size={34} strokeWidth={2.1} />
              )}
            </div>

            <h3>
              {isUnsupported
                ? 'Unsupported File Type'
                : 'Drop Files to Import into Docora'}
            </h3>
            <p>
              {isUnsupported
                ? 'Docora supports PDF, Word, Excel, PowerPoint, and image files.'
                : dragState.itemCount > 1
                ? `Release to import ${dragState.itemCount} files into your library`
                : 'Release anywhere here to save and organize automatically'}
            </p>

            <div className="global-drop-types" aria-hidden="true">
              <span><FileText size={13} /> PDF</span>
              <span><FileText size={13} /> Word</span>
              <span><FileSpreadsheet size={13} /> Excel</span>
              <span><Presentation size={13} /> PPT</span>
              <span><ImageIcon size={13} /> Images</span>
            </div>
          </div>
        </div>
      )}

      {importState.isImporting && (
        <div className="global-import-progress-pill" role="status" aria-live="polite">
          <Loader2 size={16} className="animate-spin shrink-0" />
          <span className="truncate">
            {importState.message || 'Importing documents into Docora...'}
          </span>
        </div>
      )}
    </>
  );
}
