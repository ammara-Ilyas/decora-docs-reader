import React, { useEffect, useRef, useState } from 'react';
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

GlobalWorkerOptions.workerSrc = workerUrl;

function PdfPage({ pdf, pageNumber, onVisible }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    const render = async () => {
      const page = await pdf.getPage(pageNumber);
      const viewport = page.getViewport({ scale: 1.35 });
      const canvas = canvasRef.current;
      if (!canvas || cancelled) return;
      const context = canvas.getContext('2d');
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      await page.render({ canvasContext: context, viewport }).promise;
    };
    render().catch(() => {});
    return () => { cancelled = true; };
  }, [pdf, pageNumber]);

  return (
    <section className="pdf-page" data-page={pageNumber} ref={onVisible}>
      <canvas ref={canvasRef} aria-label={`PDF page ${pageNumber}`} />
    </section>
  );
}

export function PdfScroller({ source, page, onPageChange }) {
  const [pdf, setPdf] = useState(null);
  const [pageCount, setPageCount] = useState(0);
  const [renderedCount, setRenderedCount] = useState(3);
  const scrollRef = useRef(null);
  const pageNodes = useRef(new Map());

  useEffect(() => {
    let cancelled = false;
    setPdf(null);
    setRenderedCount(3);
    getDocument(source).promise.then((document) => {
      if (!cancelled) {
        setPdf(document);
        setPageCount(document.numPages);
      }
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [source]);

  useEffect(() => {
    if (!pdf) return;
    setRenderedCount((count) => Math.max(count, Math.min(pageCount, page + 2)));
    requestAnimationFrame(() => pageNodes.current.get(page)?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
  }, [page, pdf, pageCount]);

  const handleScroll = () => {
    const element = scrollRef.current;
    if (!element) return;
    if (element.scrollTop + element.clientHeight >= element.scrollHeight - 480) {
      setRenderedCount((count) => Math.min(pageCount, count + 3));
    }
    const middle = element.getBoundingClientRect().top + element.clientHeight / 2;
    let nearest = 1;
    let distance = Infinity;
    pageNodes.current.forEach((node, index) => {
      const rect = node.getBoundingClientRect();
      const next = Math.abs(rect.top + rect.height / 2 - middle);
      if (next < distance) { distance = next; nearest = index; }
    });
    onPageChange(nearest);
  };

  if (!pdf) return <div className="pdf-loading"><span />Loading PDF…</div>;

  return (
    <div className="pdf-scroll-area" ref={scrollRef} onScroll={handleScroll}>
      {Array.from({ length: Math.min(pageCount, renderedCount) }, (_, index) => (
        <PdfPage
          key={index + 1}
          pdf={pdf}
          pageNumber={index + 1}
          onVisible={(node) => { if (node) pageNodes.current.set(index + 1, node); }}
        />
      ))}
    </div>
  );
}
