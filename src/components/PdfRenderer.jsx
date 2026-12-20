import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { Loader2, AlertCircle } from 'lucide-react';

// Configure PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

export function PdfRenderer({
  url,
  page = 1,
  onTotalPagesChange,
  zoom = 100,
  rotation = 0,
}) {
  const canvasRef = useRef(null);
  const [pdfDoc, setPdfDoc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [pageRendering, setPageRendering] = useState(false);
  const renderTaskRef = useRef(null);

  // 1. Load PDF Document from URL
  useEffect(() => {
    let isCancelled = false;
    setLoading(true);
    setError(null);

    const loadingTask = pdfjsLib.getDocument(url);

    loadingTask.promise
      .then((loadedDoc) => {
        if (isCancelled) return;
        setPdfDoc(loadedDoc);
        if (onTotalPagesChange) {
          onTotalPagesChange(loadedDoc.numPages);
        }
        setLoading(false);
      })
      .catch((err) => {
        if (isCancelled) return;
        console.error('PDF.js document loading error:', err);
        setError(err.message || 'Failed to load PDF');
        setLoading(false);
      });

    return () => {
      isCancelled = true;
      try {
        loadingTask.destroy();
      } catch (e) {
        // ignore cleanup error
      }
    };
  }, [url]);

  // 2. Render target page to Canvas
  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;

    let isCancelled = false;
    setPageRendering(true);

    // Cancel existing render task before starting a new one
    if (renderTaskRef.current) {
      renderTaskRef.current.cancel();
      renderTaskRef.current = null;
    }

    const pageNumber = Math.max(1, Math.min(page, pdfDoc.numPages));

    pdfDoc
      .getPage(pageNumber)
      .then((pageObj) => {
        if (isCancelled || !canvasRef.current) return;

        const canvas = canvasRef.current;
        const context = canvas.getContext('2d', { alpha: false });

        // Calculate responsive scale based on viewport width
        const unscaledViewport = pageObj.getViewport({ scale: 1, rotation });
        const screenPadding = 28;
        const availableWidth = Math.min(window.innerWidth - screenPadding, 410);
        const baseScale = availableWidth / unscaledViewport.width;
        const finalScale = baseScale * (zoom / 100);

        const viewport = pageObj.getViewport({ scale: finalScale, rotation });
        const pixelRatio = window.devicePixelRatio || 1;

        canvas.width = Math.floor(viewport.width * pixelRatio);
        canvas.height = Math.floor(viewport.height * pixelRatio);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        context.save();
        context.scale(pixelRatio, pixelRatio);

        const renderContext = {
          canvasContext: context,
          viewport,
        };

        const renderTask = pageObj.render(renderContext);
        renderTaskRef.current = renderTask;

        return renderTask.promise;
      })
      .then(() => {
        if (!isCancelled) {
          setPageRendering(false);
          renderTaskRef.current = null;
        }
      })
      .catch((renderErr) => {
        if (renderErr?.name !== 'RenderingCancelledException') {
          console.error('PDF page render error:', renderErr);
          if (!isCancelled) setPageRendering(false);
        }
      });

    return () => {
      isCancelled = true;
      if (renderTaskRef.current) {
        renderTaskRef.current.cancel();
        renderTaskRef.current = null;
      }
    };
  }, [pdfDoc, page, zoom, rotation]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-slate-500 min-h-[360px]">
        <Loader2 className="animate-spin text-teal-600 mb-3" size={32} />
        <span className="text-xs font-semibold text-slate-600">Rendering real PDF...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center p-8 text-center min-h-[300px]">
        <AlertCircle className="text-red-500 mb-2" size={36} />
        <p className="text-sm font-bold text-slate-800">Could not display PDF</p>
        <p className="text-xs text-slate-500 mt-1 max-w-xs">{error}</p>
      </div>
    );
  }

  return (
    <div className="relative flex flex-col items-center justify-center w-full py-2">
      {pageRendering && (
        <div className="absolute inset-0 bg-white/50 backdrop-blur-[1px] flex items-center justify-center z-10 transition-opacity">
          <Loader2 className="animate-spin text-teal-600" size={24} />
        </div>
      )}
      <div className="shadow-lg rounded-xl overflow-hidden bg-white border border-slate-200">
        <canvas ref={canvasRef} className="block max-w-full" />
      </div>
    </div>
  );
}
