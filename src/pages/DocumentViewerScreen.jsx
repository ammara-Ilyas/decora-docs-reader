import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { ArrowLeft, ChevronLeft, ChevronRight, Info, MoreVertical, RotateCw, Search, Share2, Star, X, ZoomIn, ZoomOut } from 'lucide-react';
import { DocumentIcon } from '../components/DocumentIcon';
import { PdfContinuousViewer } from '../components/PdfContinuousViewer';
import { ExcelRenderer } from '../components/ExcelRenderer';
import { OfficeRenderer } from '../components/OfficeRenderer';
import { useDocuments } from '../context/DocumentContext';
import { fileStorageService } from '../services/fileStorageService';
import { extractDocumentText, findTextMatches } from '../services/documentTextService';

export function DocumentViewerScreen() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { documents, toggleFavorite, shareDocument, openInfoModal, openActionMenu } = useDocuments();
  const doc = documents.find((item) => item.id === id);
  const [zoom, setZoom] = useState(100);
  const [pdfFit, setPdfFit] = useState('width');
  const [rotation, setRotation] = useState(0);
  const [page, setPage] = useState(1);
  const [actualTotalPages, setActualTotalPages] = useState(doc?.pages || doc?.sheets || doc?.slides || 1);
  const [fileUrl, setFileUrl] = useState(doc?.uri || doc?.path || '');
  const [showFind, setShowFind] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [sections, setSections] = useState([]);
  const [findLoading, setFindLoading] = useState(false);
  const [findError, setFindError] = useState(false);
  const [matchIndex, setMatchIndex] = useState(0);

  useEffect(() => {
    if (!showFind || !doc) return;
    let cancelled = false;
    setFindLoading(true);
    setFindError(false);
    extractDocumentText(doc).then((result) => {
      if (!cancelled) setSections(result);
    }).catch(() => { if (!cancelled) setFindError(true); })
      .finally(() => { if (!cancelled) setFindLoading(false); });
    return () => { cancelled = true; };
  }, [showFind, id]);

  useEffect(() => {
    if (!doc) return;
    let active = true;
    let objectUrl = null;

    const resolveFallbackUrl = () => {
      const raw = doc.path || doc.uri || '';
      if (raw && (Capacitor.isNativePlatform() || raw.startsWith('file://'))) {
        return Capacitor.convertFileSrc(raw);
      }
      return doc.uri || doc.path || '';
    };

    if (doc.isImported && doc.id) {
      fileStorageService.getFileUrl(doc.id).then((url) => {
        if (!active) {
          if (url && url.startsWith('blob:')) URL.revokeObjectURL(url);
          return;
        }
        if (url) {
          objectUrl = url;
          setFileUrl(url);
        } else {
          setFileUrl(resolveFallbackUrl());
        }
      });
    } else {
      setFileUrl(resolveFallbackUrl());
    }

    return () => {
      active = false;
      if (objectUrl && objectUrl.startsWith('blob:')) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [doc]);

  if (!doc) return null;

  const totalPages = actualTotalPages;

  const isRealPdf =
    (doc.type === 'pdf' || doc.format?.toLowerCase() === 'pdf') &&
    (fileUrl?.startsWith('/documents/') || fileUrl?.startsWith('blob:') || fileUrl?.startsWith('http'));

  const isRealExcel =
    (doc.type === 'excel' || ['xlsx', 'xls', 'csv'].includes(doc.format?.toLowerCase())) &&
    (fileUrl?.startsWith('/documents/') || fileUrl?.startsWith('blob:') || fileUrl?.startsWith('http'));

  const isRealImage =
    (doc.type === 'image' || ['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(doc.format?.toLowerCase())) &&
    (fileUrl?.startsWith('/documents/') || fileUrl?.startsWith('blob:') || fileUrl?.startsWith('http'));

  const isRealWord =
    (doc.type === 'word' || ['doc', 'docx'].includes(doc.format?.toLowerCase())) &&
    (fileUrl?.startsWith('/documents/') || fileUrl?.startsWith('blob:') || fileUrl?.startsWith('http'));

  const isRealPresentation =
    (doc.type === 'ppt' || ['ppt', 'pptx'].includes(doc.format?.toLowerCase())) &&
    (fileUrl?.startsWith('/documents/') || fileUrl?.startsWith('blob:') || fileUrl?.startsWith('http'));

  const previewLines = doc.previewLines || [
    'Document preview content will appear here.',
    'Open the bundled asset to read its full contents.',
    'Use zoom and page controls to navigate.',
  ];

  const changePage = (amount) => setPage((current) => Math.min(totalPages, Math.max(1, current + amount)));
  const matches = findTextMatches(sections, findQuery);
  const searchable = isRealPdf || isRealExcel || (isRealWord && doc.format?.toLowerCase() === 'docx') || (isRealPresentation && doc.format?.toLowerCase() === 'pptx');
  const moveMatch = (amount) => {
    if (!matches.length) return;
    const next = (matchIndex + amount + matches.length) % matches.length;
    setMatchIndex(next);
    if (matches[next].page) setPage(matches[next].page);
  };

  return (
    <div className="viewer-reference flex flex-col text-slate-800 select-none h-[100dvh] min-h-0">
      <header className="viewer-reference-header sticky top-0 z-40 backdrop-blur-xl pt-safe px-3 pb-2.5">
        <div className="flex items-center justify-between gap-2 min-h-11">
          <button type="button" onClick={() => navigate(-1)} aria-label="Back" className="viewer-round-button"><ArrowLeft size={19} /></button>
          <div className="min-w-0 flex-1 text-center">
            <h1 className="truncate">{doc.name}</h1>
            <p>{doc.format} · {doc.size}</p>
          </div>
          {searchable && <button type="button" onClick={() => setShowFind((value) => !value)} aria-label="Find in document" className="viewer-round-button"><Search size={19} /></button>}
          <button type="button" onClick={() => openActionMenu(doc)} aria-label="More options" className="viewer-round-button"><MoreVertical size={19} /></button>
        </div>
      </header>

      <div className="viewer-reference-toolbar px-4 py-2 flex items-center justify-between">
        {!isRealExcel && !isRealWord && !isRealPresentation ? (
          <div className="flex items-center gap-1">
            <button type="button" onClick={() => changePage(-1)} disabled={page <= 1}><ChevronLeft size={16} /></button>
            <span>{page} / {totalPages}</span>
            <button type="button" onClick={() => changePage(1)} disabled={page >= totalPages}><ChevronRight size={16} /></button>
          </div>
        ) : isRealExcel ? (
          <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
            <span>Spreadsheet View</span>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 text-xs font-semibold text-primary">
            <span>{isRealWord ? 'Word Preview' : 'Presentation Preview'}</span>
          </div>
        )}
        <div className="flex items-center gap-1.5">
          {isRealPdf && <button type="button" className="viewer-fit-button" onClick={() => { setPdfFit((value) => value === 'width' ? 'page' : 'width'); setZoom(100); }} aria-label={pdfFit === 'width' ? 'Fit page' : 'Fit width'} title={pdfFit === 'width' ? 'Fit page' : 'Fit width'}>{pdfFit === 'width' ? 'Fit page' : 'Fit width'}</button>}
          <button type="button" aria-label="Zoom out" onClick={() => setZoom((value) => Math.max(50, value - 25))}><ZoomOut size={15} /></button>
          <span>{zoom}%</span>
          <button type="button" aria-label="Zoom in" onClick={() => setZoom((value) => Math.min(200, value + 25))}><ZoomIn size={15} /></button>
          {(isRealPdf || isRealImage) && <button type="button" aria-label="Rotate clockwise" onClick={() => setRotation((value) => (value + 90) % 360)}><RotateCw size={15} /></button>}
        </div>
      </div>

      {showFind && searchable && <div className="bg-white px-3 py-2 border-b border-slate-200">
        <div className="flex items-center gap-2">
          <input autoFocus value={findQuery} onChange={(event) => { setFindQuery(event.target.value); setMatchIndex(0); }} onKeyDown={(event) => { if (event.key === 'Enter') moveMatch(event.shiftKey ? -1 : 1); }} placeholder="Find in document" aria-label="Find text in document" className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          <span className="text-xs text-slate-500 whitespace-nowrap" aria-live="polite">{findLoading ? 'Searching…' : findQuery.trim() ? `${matches.length ? matchIndex + 1 : 0} / ${matches.length}` : ''}</span>
          <button type="button" aria-label="Previous match" disabled={!matches.length} onClick={() => moveMatch(-1)}><ChevronLeft size={20} /></button>
          <button type="button" aria-label="Next match" disabled={!matches.length} onClick={() => moveMatch(1)}><ChevronRight size={20} /></button>
          <button type="button" aria-label="Close search" onClick={() => setShowFind(false)}><X size={20} /></button>
        </div>
        {findError ? <p className="text-xs text-red-600 mt-1">Could not search this document.</p> : matches.length > 0 && <p className="text-left text-xs text-slate-500 mt-1">{matches[matchIndex].page ? `${isRealExcel ? 'Sheet' : isRealPresentation ? 'Slide' : 'Page'} ${matches[matchIndex].page}: ` : ''}…{matches[matchIndex].snippet}…</p>}
      </div>}

      <main className={`viewer-reference-canvas flex-1 min-h-0 overflow-auto ${isRealExcel ? 'spreadsheet-viewer-canvas' : isRealPdf ? 'pdf-viewer-canvas' : isRealPresentation ? 'presentation-viewer-canvas' : isRealWord ? 'word-viewer-canvas' : isRealImage ? 'image-viewer-canvas' : 'flex items-center justify-center p-4'}`}>
        {isRealPdf ? (
          <PdfContinuousViewer
            url={fileUrl}
            page={page}
            onPageChange={(p) => setPage(p)}
            onTotalPagesChange={(count) => setActualTotalPages(count)}
            zoom={zoom}
            rotation={rotation}
            fit={pdfFit}
            onZoomChange={setZoom}
            searchQuery={showFind ? findQuery : ''}
            selectedMatch={showFind ? matches[matchIndex] : null}
          />
        ) : isRealExcel ? (
          <ExcelRenderer url={fileUrl} zoom={zoom} searchPage={showFind && matches.length ? matches[matchIndex].page : null} searchQuery={showFind ? findQuery : ''} />
        ) : isRealWord ? (
          <OfficeRenderer url={fileUrl} type="word" zoom={zoom} searchQuery={showFind ? findQuery : ''} matchIndex={matchIndex} />
        ) : isRealPresentation ? (
          <OfficeRenderer url={fileUrl} type="ppt" zoom={zoom} searchPage={showFind && matches.length ? matches[matchIndex].page : null} searchQuery={showFind ? findQuery : ''} matchIndex={matchIndex} searchOccurrence={matches.length ? matches.slice(0, matchIndex).filter((match) => match.page === matches[matchIndex].page).length : 0} />
        ) : isRealImage ? (
          <div className="image-preview-scroll">
            <div className="image-preview-content">
            <img
              src={fileUrl}
              alt={doc.name}
              style={{ width: `${zoom}%`, maxWidth: 'none', height: 'auto', transform: `rotate(${rotation}deg)` }}
              className="block shadow-lg border border-slate-200"
            />
            </div>
          </div>
        ) : (
          <article className="viewer-document-paper" style={{ transform: `scale(${zoom / 100}) rotate(${rotation}deg)` }}>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <DocumentIcon type={doc.type} format={doc.format} size="sm" />
              <strong>PAGE {page} OF {totalPages}</strong>
            </div>
            <h2>{doc.previewTitle || doc.name}</h2>
            <p className="document-meta">Format: {doc.format} · Size: {doc.size} · Added: {doc.date}</p>
            <div className="document-lines">
              {previewLines.slice(0, 5).map((line, index) => <p key={index}>{line}</p>)}
            </div>
            <div className="viewer-notice">
              <b>Document Viewer UI Foundation</b>
              <span>Architecture ready for PDF, Canvas and other rendering engines.</span>
            </div>
          </article>
        )}
      </main>

      <footer className="viewer-reference-footer sticky bottom-0 z-40 backdrop-blur-xl pb-safe px-6 py-2.5">
        <div className="flex items-center justify-around">
          <button type="button" onClick={() => shareDocument(doc)}><Share2 size={18} /><span>Share</span></button>
          <button type="button" onClick={() => toggleFavorite(doc.id)}><Star size={18} className={doc.isFavorite ? 'fill-amber-400 text-amber-400' : ''} /><span>Favorite</span></button>
          <button type="button" onClick={() => openInfoModal(doc)}><Info size={18} /><span>Details</span></button>
        </div>
      </footer>
    </div>
  );
}
