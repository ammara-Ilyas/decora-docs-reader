import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.min.mjs';
import pdfWorker from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import { Loader2, AlertCircle } from 'lucide-react';

// Configure PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

/**
 * Single PDF Page component with instant preload and lazy loading
 */
function PdfPageItem({ pdfDoc, pageNumber, zoom, rotation, onPageVisible, searchQuery, selectedMatch, targetWidth }) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const [isInView, setIsInView] = useState(pageNumber <= 3); // Preload first 3 pages immediately
  const [status, setStatus] = useState('loading'); // 'loading' | 'ready' | 'error'
  const [dimensions, setDimensions] = useState({ width: 360, height: 500 });
  const renderTaskRef = useRef(null);
  const [highlights, setHighlights] = useState([]);

  useEffect(() => {
    let cancelled = false;
    const needle = (searchQuery || '').trim().toLocaleLowerCase();
    if (!needle || !isInView) { setHighlights([]); return () => { cancelled = true; }; }
    async function findHighlights() {
      try {
        const pdfPage = await pdfDoc.getPage(pageNumber);
        const unscaled = pdfPage.getViewport({ scale: 1, rotation });
        const scale = (targetWidth / unscaled.width) * (zoom / 100);
        const viewport = pdfPage.getViewport({ scale, rotation });
        const content = await pdfPage.getTextContent();
        const items = content.items;
        const text = items.map((item) => item.str || '').join(' ');
        const lower = text.toLocaleLowerCase();
        const ranges = [];
        let found = 0;
        while ((found = lower.indexOf(needle, found)) !== -1) {
          ranges.push({ start: found, end: found + needle.length });
          found += needle.length;
        }
        const rectangles = [];
        let offset = 0;
        items.forEach((item) => {
          const str = item.str || '';
          if (str && item.transform) {
            const matrix = pdfjsLib.Util.transform(viewport.transform, item.transform);
            const height = Math.hypot(matrix[2], matrix[3]);
            const angle = Math.atan2(matrix[1], matrix[0]) * 180 / Math.PI;
            const width = item.width * scale;
            for (const range of ranges) {
              const start = Math.max(range.start, offset);
              const end = Math.min(range.end, offset + str.length);
              if (start < end) rectangles.push({
                x: matrix[4], y: matrix[5], angle, height,
                left: width * (start - offset) / str.length,
                width: width * (end - start) / str.length,
                selected: selectedMatch?.page === pageNumber && selectedMatch.offset === range.start,
              });
            }
          }
          offset += str.length + 1;
        });
        if (!cancelled) setHighlights(rectangles);
      } catch (error) {
        if (!cancelled) setHighlights([]);
      }
    }
    findHighlights();
    return () => { cancelled = true; };
  }, [pdfDoc, pageNumber, zoom, rotation, isInView, searchQuery, selectedMatch?.page, selectedMatch?.offset, targetWidth]);

  // 1. Calculate page dimensions based on viewport width
  useEffect(() => {
    let active = true;
    pdfDoc.getPage(pageNumber).then((pageObj) => {
      if (!active) return;
      const unscaled = pageObj.getViewport({ scale: 1, rotation });
      const scale = (targetWidth / unscaled.width) * (zoom / 100);
      const vp = pageObj.getViewport({ scale, rotation });
      setDimensions({ width: Math.floor(vp.width), height: Math.floor(vp.height) });
    });
    return () => {
      active = false;
    };
  }, [pdfDoc, pageNumber, zoom, rotation, targetWidth]);

  // 2. Preload observer for pages 4 and beyond
  useEffect(() => {
    if (isInView) return;
    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setIsInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: '600px 0px 600px 0px', threshold: 0 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [isInView]);

  // 3. Track active page for header toolbar indicator
  useEffect(() => {
    const el = containerRef.current;
    if (!el || !onPageVisible) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          onPageVisible(pageNumber);
        }
      },
      { rootMargin: '-20% 0px -60% 0px', threshold: 0 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [onPageVisible, pageNumber]);

  // 4. Render to canvas when page is in view
  useEffect(() => {
    if (!isInView || !pdfDoc) return;
    let isCancelled = false;

    setStatus('loading');

    if (renderTaskRef.current) {
      renderTaskRef.current.cancel();
      renderTaskRef.current = null;
    }

    pdfDoc
      .getPage(pageNumber)
      .then((pageObj) => {
        if (isCancelled || !canvasRef.current) return;

        const canvas = canvasRef.current;
        const context = canvas.getContext('2d', { alpha: false });

        const unscaled = pageObj.getViewport({ scale: 1, rotation });
        const scale = (targetWidth / unscaled.width) * (zoom / 100);
        const viewport = pageObj.getViewport({ scale, rotation });
        const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

        canvas.width = Math.floor(viewport.width * pixelRatio);
        canvas.height = Math.floor(viewport.height * pixelRatio);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        context.save();
        context.scale(pixelRatio, pixelRatio);

        const task = pageObj.render({
          canvasContext: context,
          viewport,
        });
        renderTaskRef.current = task;

        return task.promise;
      })
      .then(() => {
        if (!isCancelled) {
          setStatus('ready');
          renderTaskRef.current = null;
        }
      })
      .catch((err) => {
        if (err?.name !== 'RenderingCancelledException') {
          console.error(`Page ${pageNumber} render error:`, err);
          if (!isCancelled) setStatus('error');
        }
      });

    return () => {
      isCancelled = true;
      if (renderTaskRef.current) {
        renderTaskRef.current.cancel();
        renderTaskRef.current = null;
      }
    };
  }, [isInView, pdfDoc, pageNumber, zoom, rotation, targetWidth]);

  return (
    <div
      id={`pdf-page-${pageNumber}`}
      ref={containerRef}
      className="relative flex flex-col items-center bg-white shadow-md rounded-lg overflow-hidden border border-slate-200 my-2 shrink-0 transition-all"
      style={{ width: dimensions.width, minHeight: dimensions.height }}
    >
      <canvas
        ref={canvasRef}
        className={`block ${status === 'ready' ? 'opacity-100' : 'opacity-0'} transition-opacity duration-200`}
      />
      {status === 'ready' && highlights.length > 0 && (
        <svg aria-hidden="true" className="absolute inset-0 pointer-events-none" width={dimensions.width} height={dimensions.height}>
          {highlights.map((highlight, index) => (
            <rect key={index} x={highlight.left} y={-highlight.height} width={highlight.width} height={highlight.height * 1.15}
              transform={`translate(${highlight.x} ${highlight.y}) rotate(${highlight.angle})`}
              fill={highlight.selected ? '#ff9800' : '#ffeb3b'} fillOpacity={highlight.selected ? 0.55 : 0.4} />
          ))}
        </svg>
      )}

      {status === 'loading' && (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center bg-slate-50 text-slate-400"
          style={{ width: dimensions.width, height: dimensions.height }}
        >
          <Loader2 className="animate-spin text-teal-600 mb-2" size={24} />
          <span className="text-[11px] font-semibold text-slate-500">Page {pageNumber}</span>
        </div>
      )}

      {status === 'error' && (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center bg-red-50 text-red-500 p-4 text-center"
          style={{ width: dimensions.width, height: dimensions.height }}
        >
          <AlertCircle size={22} className="mb-1" />
          <span className="text-[11px] font-semibold">Error rendering Page {pageNumber}</span>
        </div>
      )}

      <span className="absolute bottom-1 right-2 text-[9px] font-bold bg-slate-800/60 text-white px-1.5 py-0.5 rounded backdrop-blur-xs select-none">
        {pageNumber}
      </span>
    </div>
  );
}

/**
 * Continuous scroll multi-page PDF viewer
 */
export function PdfContinuousViewer({
  url,
  page = 1,
  onPageChange,
  onTotalPagesChange,
  zoom = 100,
  rotation = 0,
  fit = 'width',
  onZoomChange,
  searchQuery,
  selectedMatch,
}) {
  const containerRef = useRef(null);
  const [pdfDoc, setPdfDoc] = useState(null);
  const [numPages, setNumPages] = useState(0);
  const [renderedCount, setRenderedCount] = useState(3);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [targetWidth, setTargetWidth] = useState(360);
  const [pageAspect, setPageAspect] = useState(1);
  const pinchRef = useRef({ distance: 0, zoom: 100 });

  useEffect(() => {
    const container = containerRef.current;
    if (!container || loading || error) return;
    const update = () => {
      const width = Math.max(1, container.clientWidth - 32);
      const pageWidth = Math.max(1, container.clientHeight - 32) * pageAspect;
      setTargetWidth(fit === 'page' ? Math.min(width, pageWidth) : width);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(container);
    return () => observer.disconnect();
  }, [loading, error, fit, pageAspect]);

  useEffect(() => {
    if (!pdfDoc) return;
    let cancelled = false;
    pdfDoc.getPage(Math.min(Math.max(page, 1), pdfDoc.numPages)).then((pdfPage) => {
      const viewport = pdfPage.getViewport({ scale: 1, rotation });
      if (!cancelled) setPageAspect(viewport.width / viewport.height);
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [pdfDoc, page, rotation]);

  // Load document using binary fetch -> ArrayBuffer -> Uint8Array
  useEffect(() => {
    let isCancelled = false;
    setLoading(true);
    setError(null);

    async function loadPdf() {
      try {
        const task = pdfjsLib.getDocument({
          url,
          rangeChunkSize: 262144,
          disableRange: false,
          disableStream: false,
        });

        const loadedDoc = await task.promise;
        if (isCancelled) return;

        setPdfDoc(loadedDoc);
        setNumPages(loadedDoc.numPages);
        setRenderedCount(Math.min(3, loadedDoc.numPages));
        if (onTotalPagesChange) {
          onTotalPagesChange(loadedDoc.numPages);
        }
        setLoading(false);
      } catch (err) {
        if (isCancelled) return;
        console.error('PdfContinuousViewer error:', err);
        setError(err.message || 'Error opening PDF document');
        setLoading(false);
      }
    }

    loadPdf();

    return () => {
      isCancelled = true;
    };
  }, [url]);

  // Jump to page when page changes from external toolbar buttons
  const isSelfPageChange = useRef(false);
  useEffect(() => {
    if (isSelfPageChange.current) {
      isSelfPageChange.current = false;
      return;
    }
    const target = document.getElementById(`pdf-page-${page}`);
    if (target && containerRef.current) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [page, renderedCount]);

  // Page buttons can jump ahead without constructing every page in the document.
  useEffect(() => {
    if (page > renderedCount) {
      setRenderedCount(Math.min(numPages, page + 2));
    }
  }, [page, renderedCount, numPages]);

  const handleScroll = (event) => {
    const element = event.currentTarget;
    if (element.scrollTop + element.clientHeight >= element.scrollHeight - 500) {
      setRenderedCount((count) => Math.min(numPages, count + 3));
    }
  };

  const getTouchDistance = (touches) => {
    const x = touches[0].clientX - touches[1].clientX;
    const y = touches[0].clientY - touches[1].clientY;
    return Math.hypot(x, y);
  };

  const handleTouchStart = (event) => {
    if (event.touches.length === 2) {
      pinchRef.current = { distance: getTouchDistance(event.touches), zoom };
    }
  };

  const handleTouchMove = (event) => {
    if (event.touches.length !== 2 || !onZoomChange || !pinchRef.current.distance) return;
    event.preventDefault();
    const scale = getTouchDistance(event.touches) / pinchRef.current.distance;
    const nextZoom = Math.round(Math.min(200, Math.max(50, pinchRef.current.zoom * scale)));
    onZoomChange(nextZoom);
  };

  const handleTouchEnd = () => {
    pinchRef.current.distance = 0;
  };

  const handleVisiblePage = useCallback(
    (pageNum) => {
      if (onPageChange && pageNum !== page) {
        isSelfPageChange.current = true;
        onPageChange(pageNum);
      }
    },
    [onPageChange, page]
  );

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-slate-500 min-h-[380px] w-full">
        <Loader2 className="animate-spin text-teal-600 mb-3" size={32} />
        <span className="text-xs font-semibold text-slate-700">Loading document...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center p-8 text-center min-h-[300px] w-full">
        <AlertCircle className="text-red-500 mb-2" size={36} />
        <p className="text-sm font-bold text-slate-800">Could not display PDF</p>
        <p className="text-xs text-slate-500 mt-1 max-w-xs">{error}</p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      onScroll={handleScroll}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className="pdf-continuous-scroll w-full h-full overflow-auto px-2 py-2 no-scrollbar"
    >
      <div className="pdf-pages">
      {Array.from({ length: Math.min(numPages, renderedCount) }).map((_, idx) => (
        <PdfPageItem
          key={idx + 1}
          pdfDoc={pdfDoc}
          pageNumber={idx + 1}
          zoom={zoom}
          rotation={rotation}
          targetWidth={targetWidth}
          onPageVisible={handleVisiblePage}
          searchQuery={searchQuery}
          selectedMatch={selectedMatch}
        />
      ))}
      </div>
    </div>
  );
}
