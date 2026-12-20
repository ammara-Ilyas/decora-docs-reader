import React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  Info,
  Loader2,
  Presentation,
  UploadCloud,
  X,
} from 'lucide-react';
import { useDocuments } from '../context/DocumentContext';

const SUPPORTED_BADGES = [
  { key: 'pdf', label: 'PDF', ext: '.pdf', Icon: FileText, tone: 'pdf' },
  { key: 'word', label: 'Word', ext: '.doc / .docx', Icon: FileText, tone: 'word' },
  { key: 'excel', label: 'Excel', ext: '.xls / .xlsx', Icon: FileSpreadsheet, tone: 'excel' },
  { key: 'ppt', label: 'PPT', ext: '.ppt / .pptx', Icon: Presentation, tone: 'ppt' },
  { key: 'image', label: 'Image', ext: '.jpg / .png', Icon: ImageIcon, tone: 'image' },
];

export function HomeDropZone() {
  const {
    dragState,
    importState,
    importDocuments,
    clearImportFeedback,
  } = useDocuments();

  const isDragOver = dragState.active;
  const isUnsupportedDrag = isDragOver && dragState.supported === false;
  const { isImporting, message, progressCount, totalCount, feedback } = importState;

  const progressPercent =
    totalCount > 0 ? Math.min(100, Math.round((progressCount / totalCount) * 100)) : 45;

  return (
    <section
      className={`home-dropzone ${isDragOver ? 'is-drag-over' : ''} ${
        isUnsupportedDrag ? 'is-unsupported' : ''
      } ${isImporting ? 'is-importing' : ''}`}
      aria-label="Drag and drop document import"
    >
      <div className="home-dropzone-border-glow" aria-hidden="true" />

      <div className="home-dropzone-inner">
        <div className="home-dropzone-top">
          <div className="home-dropzone-icon-wrap" aria-hidden="true">
            {isImporting ? (
              <Loader2 size={24} strokeWidth={2.2} className="animate-spin" />
            ) : (
              <UploadCloud size={25} strokeWidth={2.1} />
            )}
          </div>

          <div className="home-dropzone-copy">
            <h2>
              {isImporting
                ? 'Importing Documents...'
                : isUnsupportedDrag
                ? 'Unsupported File Format'
                : isDragOver
                ? 'Release to Import into Docora'
                : 'Drag & Drop Your Documents'}
            </h2>
            <p>
              {isImporting
                ? message || 'Saving files securely into Docora...'
                : isUnsupportedDrag
                ? 'Only PDF, Word, Excel, PowerPoint, and image files are supported.'
                : 'Drop files here to import them into Docora'}
            </p>
          </div>
        </div>

        {/* Supported Format Icons */}
        <div className="home-dropzone-formats" aria-label="Supported document formats">
          {SUPPORTED_BADGES.map(({ key, label, ext, Icon, tone }) => (
            <span key={key} className={`home-dropzone-format-chip tone-${tone}`} title={`${label} (${ext})`}>
              <Icon size={12} strokeWidth={2.3} />
              <span>{label}</span>
            </span>
          ))}
        </div>

        {/* Import Progress Indicator */}
        {isImporting && (
          <div className="home-dropzone-progress" role="status" aria-live="polite">
            <div className="home-dropzone-progress-track">
              <div
                className={`home-dropzone-progress-fill ${totalCount === 0 ? 'is-indeterminate' : ''}`}
                style={totalCount > 0 ? { width: `${Math.max(18, progressPercent)}%` } : undefined}
              />
            </div>
            <span className="home-dropzone-progress-meta">
              {totalCount > 1 && progressCount > 0
                ? `${progressCount} of ${totalCount} processed`
                : 'Validating and saving offline copy...'}
            </span>
          </div>
        )}

        {/* Import Feedback Message */}
        {!isImporting && feedback && (
          <div
            className={`home-dropzone-feedback is-${feedback.type}`}
            role="status"
            aria-live="polite"
          >
            <span className="home-dropzone-feedback-icon" aria-hidden="true">
              {feedback.type === 'success' ? (
                <CheckCircle2 size={16} />
              ) : feedback.type === 'error' ? (
                <AlertCircle size={16} />
              ) : (
                <Info size={16} />
              )}
            </span>
            <div className="home-dropzone-feedback-text">
              <strong>{feedback.title}</strong>
              {feedback.detail ? <small>{feedback.detail}</small> : null}
            </div>
            <button
              type="button"
              onClick={clearImportFeedback}
              aria-label="Dismiss import message"
              className="home-dropzone-feedback-close"
            >
              <X size={14} />
            </button>
          </div>
        )}

        {/* Secondary Action Row */}
        <div className="home-dropzone-actions">
          <button
            type="button"
            onClick={importDocuments}
            disabled={isImporting}
            className="home-dropzone-browse-btn"
          >
            <FolderOpen size={15} strokeWidth={2.2} />
            <span>Browse Files</span>
          </button>
          <span className="home-dropzone-hint">
            PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX &amp; Images
          </span>
        </div>
      </div>
    </section>
  );
}
