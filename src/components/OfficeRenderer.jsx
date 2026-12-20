import React, { useEffect, useRef, useState } from 'react';
import { renderAsync } from 'docx-preview';
import { AlertCircle, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import { extractChartsFromDocx } from '../utils/docxChartExtractor';
import { WordChartRenderer } from './WordChartRenderer';

function LoadingState({ label }) {
  return (
    <div className="office-loading">
      <Loader2 className="animate-spin text-primary" size={32} />
      <span className="font-semibold text-slate-600 mt-2">{label}</span>
    </div>
  );
}

function WordPreview({ url, zoom, searchQuery = '', matchIndex = 0 }) {
  const containerRef = useRef(null);
  const viewportRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [charts, setCharts] = useState([]);
  const [fitScale, setFitScale] = useState(1);

  useEffect(() => {
    let cancelled = false;
    // Render into a detached container so an older asynchronous render cannot
    // overwrite a newer document after navigation.
    const container = document.createElement('div');
    setLoading(true);
    setError('');
    setCharts([]);
    containerRef.current?.replaceChildren();

    async function load() {
      try {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`Unable to read file (HTTP ${response.status})`);
        const buffer = await response.arrayBuffer();
        await renderAsync(buffer, container, null, {
          className: 'docx',
          breakPages: true,
          renderHeaders: true,
          renderFooters: true,
          renderFootnotes: true,
          renderEndnotes: true,
        });
        if (cancelled) return;
        containerRef.current?.replaceChildren(container);
        setLoading(false);

        try {
          const extracted = await extractChartsFromDocx(buffer);
          if (!cancelled) setCharts(extracted);
        } catch (chartErr) {
          console.warn('Failed to extract charts from docx', chartErr);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Could not open this Word document');
          setLoading(false);
        }
      }
    }
    load();
    return () => { cancelled = true; };
  }, [url]);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport || loading || error) return;
    const updateScale = () => {
      const pages = containerRef.current?.querySelectorAll('section.docx');
      if (!pages?.length) return;
      const pageWidth = Math.max(...Array.from(pages, (page) => page.offsetWidth));
      if (pageWidth) setFitScale(Math.min(1, Math.max(1, viewport.clientWidth - 24) / pageWidth));
    };
    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [loading, error, url]);

  useEffect(() => {
    if (!window.Highlight || !window.CSS?.highlights || !containerRef.current) return;
    const needle = searchQuery.trim().toLocaleLowerCase();
    const ranges = [];
    if (needle && !loading) {
      const walker = document.createTreeWalker(containerRef.current, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode;
        const text = node.textContent.toLocaleLowerCase();
        let offset = 0;
        while ((offset = text.indexOf(needle, offset)) !== -1) {
          const range = document.createRange();
          range.setStart(node, offset);
          range.setEnd(node, offset + needle.length);
          ranges.push(range);
          offset += needle.length;
        }
      }
      CSS.highlights.set('word-search', new Highlight(...ranges));
      const active = ranges[matchIndex];
      if (active) {
        CSS.highlights.set('word-search-active', new Highlight(active));
        const element = active.startContainer.parentElement;
        const scroller = element?.closest('.viewer-reference-canvas');
        if (scroller && element) scroller.scrollBy({ top: element.getBoundingClientRect().top - scroller.getBoundingClientRect().top - scroller.clientHeight / 2, behavior: 'smooth' });
      }
    }
    return () => { CSS.highlights.delete('word-search'); CSS.highlights.delete('word-search-active'); };
  }, [searchQuery, matchIndex, loading]);

  return (
    <div className="word-preview-viewport" ref={viewportRef}>
      {loading && <LoadingState label="Opening Word document…" />}
      {error && <div className="office-error"><AlertCircle size={34} /><b>Could not open document</b><span>{error}</span></div>}
      <div className="word-preview-scaled" style={{ zoom: fitScale * zoom / 100 }} ref={containerRef} />
      {charts.length > 0 && (
        <div className="word-chart-fallback">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Document charts &amp; data</div>
          <div className="space-y-6">{charts.map((chart, idx) => <WordChartRenderer key={idx} chart={chart} index={idx} />)}</div>
        </div>
      )}
    </div>
  );
}

export function OfficeRenderer({ url, type, zoom = 100, searchPage, searchQuery, matchIndex, searchOccurrence }) {
  if (type === 'word') return <WordPreview url={url} zoom={zoom} searchQuery={searchQuery} matchIndex={matchIndex} />;
  return <PresentationPreview url={url} zoom={zoom} searchPage={searchPage} searchQuery={searchQuery} matchIndex={matchIndex} searchOccurrence={searchOccurrence} />;
}

function PresentationSlide({ renderer, index, height, scale, onVisible, searchQuery, searchPage, searchOccurrence }) {
  const ref = useRef(null);
  const [rendered, setRendered] = useState(false);
  const visibleRef = useRef(onVisible);
  visibleRef.current = onVisible;

  useEffect(() => {
    const host = ref.current;
    if (!host) return;
    let rendered = false;
    const observer = new IntersectionObserver((entries) => {
      if (!entries[0].isIntersecting) return;
      if (!rendered) {
        try {
          renderer.htmlRender.renderSlide(index);
          host.appendChild(renderer.wrapper.lastElementChild);
          rendered = true;
          setRendered(true);
        } catch (err) {
          console.error('Slide rendering failed', err);
          host.textContent = `Could not render slide ${index + 1}.`;
          rendered = true;
        }
      }
      visibleRef.current?.(index);
    }, { rootMargin: '200px 0px' });
    observer.observe(host);
    return () => observer.disconnect();
  }, [renderer, index]);

  useEffect(() => {
    const host = ref.current;
    if (!host || !rendered) return;
    const needle = (searchQuery || '').trim().toLocaleLowerCase();
    if (!needle) return;
    const walker = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
    const nodes = [];
    let text = '';
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (node.parentElement?.closest('style, script')) continue;
      nodes.push({ node, start: text.length, end: text.length + node.data.length });
      text += node.data;
    }
    const lower = text.toLocaleLowerCase();
    const ranges = [];
    let position = 0;
    while ((position = lower.indexOf(needle, position)) !== -1) {
      ranges.push({ start: position, end: position + needle.length, selected: searchPage === index + 1 && ranges.length === searchOccurrence });
      position += needle.length;
    }
    const marks = [];
    // Process each node backwards to keep offsets stable when a text node is split.
    for (const { node, start, end } of nodes) {
      for (const range of [...ranges].reverse()) {
        const from = Math.max(start, range.start);
        const to = Math.min(end, range.end);
        if (from >= to) continue;
        const part = node.splitText(from - start);
        part.splitText(to - from);
        const mark = document.createElement('mark');
        mark.style.backgroundColor = range.selected ? '#ff9800' : '#ffeb3b';
        mark.style.color = '#111';
        part.replaceWith(mark);
        mark.appendChild(part);
        marks.push(mark);
      }
    }
    return () => {
      const parents = new Set();
      marks.forEach((mark) => { if (mark.parentNode) { parents.add(mark.parentNode); mark.replaceWith(...mark.childNodes); } });
      parents.forEach((parent) => parent.normalize());
    };
  }, [rendered, searchQuery, searchPage, searchOccurrence, index]);

  return <div className="ppt-slide-frame" data-slide-number={index + 1} style={{ width: 960 * scale, height: height * scale }}>
    <div ref={ref} aria-label={`Slide ${index + 1}`} style={{ width: 960, height, transform: `scale(${scale})`, transformOrigin: 'top left' }} />
  </div>;
}

function PresentationPreview({ url, zoom, searchPage, searchQuery, matchIndex, searchOccurrence }) {
  const viewportRef = useRef(null);
  const rendererRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [slideCount, setSlideCount] = useState(0);
  const [activeSlide, setActiveSlide] = useState(0);
  const [fitScale, setFitScale] = useState(1);
  const [slideHeight, setSlideHeight] = useState(540);
  const [viewMode, setViewMode] = useState('continuous');

  useEffect(() => {
    if (!searchPage || searchPage > slideCount) return;
    if (viewMode === 'single') setActiveSlide(searchPage - 1);
    else {
      const scroller = viewportRef.current?.querySelector('.ppt-scroll-area');
      const slide = scroller?.querySelector(`[data-slide-number="${searchPage}"]`);
      if (scroller && slide) scroller.scrollBy({ top: slide.getBoundingClientRect().top - scroller.getBoundingClientRect().top - (scroller.clientHeight - slide.getBoundingClientRect().height) / 2, behavior: 'smooth' });
    }
  }, [searchPage, slideCount, matchIndex, viewMode]);

  useEffect(() => {
    let cancelled = false;
    const host = document.createElement('div');
    let renderer;
    setLoading(true);
    setError('');
    setSlideCount(0);
    setActiveSlide(0);

    async function load() {
      try {
        const [response, { init }] = await Promise.all([fetch(url), import('pptx-preview')]);
        if (!response.ok) throw new Error(`Unable to read file (HTTP ${response.status})`);
        const buffer = await response.arrayBuffer();
        if (cancelled) return;
        renderer = init(host, { width: 960, mode: 'list' });
        const presentation = await renderer.load(buffer);
        if (cancelled) { renderer.destroy(); return; }
        if (!renderer.slideCount) throw new Error('This presentation contains no slides.');
        rendererRef.current = renderer;
        setSlideHeight(960 * presentation.height / presentation.width);
        setSlideCount(renderer.slideCount);
        setLoading(false);
      } catch (err) {
        if (!cancelled) {
          setError('Could not render this presentation. Make sure it is a valid PPTX file; older PPT files are not supported.');
          setLoading(false);
          console.error('Presentation preview failed', err);
        }
      }
    }
    load();
    return () => {
      cancelled = true;
      rendererRef.current = null;
      renderer?.destroy();
    };
  }, [url]);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const updateScale = () => setFitScale(Math.min(1, Math.max(1, viewport.clientWidth - 16) / 960));
    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, []);

  const scale = fitScale * zoom / 100;

  return (
    <div className="ppt-viewport" ref={viewportRef}>
      {loading && <LoadingState label="Opening presentation…" />}
      {error && <div className="office-error"><AlertCircle size={34} /><b>Could not open presentation</b><span>{error}</span></div>}
      <section hidden={loading || !!error}>
        <div className="ppt-view-options" aria-label="Presentation view">
          <button type="button" aria-pressed={viewMode === 'continuous'} onClick={() => setViewMode('continuous')}>Continuous</button>
          <button type="button" aria-pressed={viewMode === 'single'} onClick={() => setViewMode('single')}>Single slide</button>
        </div>
        <div className="ppt-scroll-area"><div className="ppt-preview">
        {!loading && !error && rendererRef.current && (viewMode === 'continuous'
          ? Array.from({ length: slideCount }, (_, index) => <PresentationSlide key={index} renderer={rendererRef.current} index={index} height={slideHeight} scale={scale} onVisible={setActiveSlide} searchQuery={searchQuery} searchPage={searchPage} searchOccurrence={searchOccurrence} />)
          : <PresentationSlide key={activeSlide} renderer={rendererRef.current} index={activeSlide} height={slideHeight} scale={scale} searchQuery={searchQuery} searchPage={searchPage} searchOccurrence={searchOccurrence} />)}
        </div></div>
        {viewMode === 'single' && <div className="ppt-controls">
          <button type="button" disabled={activeSlide === 0} onClick={() => setActiveSlide(activeSlide - 1)}><ChevronLeft size={18} />Previous</button>
          <span aria-live="polite">{activeSlide + 1} / {slideCount}</span>
          <button type="button" disabled={activeSlide >= slideCount - 1} onClick={() => setActiveSlide(activeSlide + 1)}>Next<ChevronRight size={18} /></button>
        </div>}
      </section>
    </div>
  );
}
