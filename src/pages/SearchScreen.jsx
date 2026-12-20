import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Tag, X } from 'lucide-react';
import { DocumentCard } from '../components/DocumentCard';
import { SearchBar } from '../components/SearchBar';
import { EmptyState } from '../components/EmptyState';
import { PageContainer } from '../components/PageContainer';
import { useDocuments } from '../context/DocumentContext';
import { extractDocumentText, findTextMatches } from '../services/documentTextService';

const SUGGESTIONS = ['Report', 'Contract', 'Budget', 'Blueprint', 'Presentation', 'PDF', 'Scan'];

export function SearchScreen() {
  const navigate = useNavigate();
  const { documents } = useDocuments();
  const [query, setQuery] = useState('');
  const [filterFormat, setFilterFormat] = useState('all');
  const [contentResults, setContentResults] = useState({});
  const [searching, setSearching] = useState(false);
  const [unavailable, setUnavailable] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setContentResults({});
    setUnavailable(0);
    if (!query.trim()) { setSearching(false); return () => { cancelled = true; }; }
    setSearching(true);
    const timer = setTimeout(async () => {
      let failures = 0;
      for (const doc of documents) {
        if (cancelled) return;
        try {
          const matches = findTextMatches(await extractDocumentText(doc), query);
          if (!cancelled && matches.length) setContentResults((previous) => ({ ...previous, [doc.id]: matches[0] }));
        } catch (error) { failures++; }
      }
      if (!cancelled) { setUnavailable(failures); setSearching(false); }
    }, 300);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [documents, query]);

  const formats = [
    { id: 'all', label: 'All Formats' },
    { id: 'pdf', label: 'PDF' },
    { id: 'word', label: 'Word' },
    { id: 'excel', label: 'Excel' },
    { id: 'ppt', label: 'PPT' },
    { id: 'image', label: 'Images' },
  ];

  const searchResults = useMemo(() => {
    if (!query.trim() && filterFormat === 'all') {
      return [];
    }
    return documents.filter((doc) => {
      const matchesFormat =
        filterFormat === 'all' || doc.type.toLowerCase() === filterFormat.toLowerCase();
      const matchesQuery =
        !query.trim() ||
        doc.name.toLowerCase().includes(query.toLowerCase()) ||
        doc.format.toLowerCase().includes(query.toLowerCase()) ||
        Boolean(contentResults[doc.id]);
      return matchesFormat && matchesQuery;
    });
  }, [documents, query, filterFormat, contentResults]);

  return (
    <PageContainer hasBottomNav={false} className="reference-page px-4">
      {/* Search Header */}
      <div className="reference-search-header pt-safe sticky top-0 backdrop-blur-md pb-3 z-30">
        <div className="flex items-center gap-2 pt-2">
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="Back"
            className="p-2 rounded-xl text-slate-700 hover:bg-teal-50 active:scale-90 transition-all shrink-0"
          >
            <ArrowLeft size={22} />
          </button>

          <div className="flex-1">
            <SearchBar
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onClear={() => setQuery('')}
              autoFocus={true}
              placeholder="Search filenames and document text..."
            />
          </div>
        </div>

        {/* Format Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-2.5">
          {formats.map((fmt) => {
            const isSelected = filterFormat === fmt.id;
            return (
              <button
                key={fmt.id}
                type="button"
                onClick={() => setFilterFormat(fmt.id)}
                className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap active:scale-95 transition-all ${
                  isSelected
                    ? 'bg-primary text-white shadow-xs'
                    : 'bg-white text-slate-600 border border-teal-900/5 hover:bg-slate-50'
                }`}
              >
                {fmt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Content Area */}
      <div className="mt-3">
        {/* If no search typed and no format picked, show recent / suggested tags */}
        {!query.trim() && filterFormat === 'all' ? (
          <div className="py-6 px-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
              <Tag size={14} className="text-primary" />
              <span>Suggested Searches</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {SUGGESTIONS.map((sug) => (
                <button
                  key={sug}
                  type="button"
                  onClick={() => setQuery(sug)}
                  className="px-3 py-1.5 rounded-xl bg-white border border-teal-900/10 text-xs font-medium text-slate-700 hover:text-primary hover:border-primary active:scale-95 transition-all shadow-2xs"
                >
                  {sug}
                </button>
              ))}
            </div>

            <div className="mt-8 p-4 rounded-2xl bg-white/80 border border-teal-900/5 text-center">
              <p className="text-xs text-slate-500">
                Search filenames and text in PDFs, DOCX, spreadsheets and PPTX. Scanned images are not searchable without OCR.
              </p>
            </div>
          </div>
        ) : searchResults.length === 0 && !searching ? (
          <EmptyState
            type="search"
            title={`No results found for "${query}"`}
            description={unavailable ? `${unavailable} file(s) could not be read. Check for typos or try another search.` : 'Check for typos or try another search. Scanned documents require OCR.'}
            actionLabel="Reset Search"
            onAction={() => {
              setQuery('');
              setFilterFormat('all');
            }}
          />
        ) : (
          <div>
            <div className="flex items-center justify-between px-1 mb-2.5 text-xs text-slate-500 font-medium">
              <span>{searching ? 'Searching document text…' : 'Search Results'}</span>
              <span>{searchResults.length} {searchResults.length === 1 ? 'match' : 'matches'}</span>
            </div>
            <div className="space-y-2.5 pb-6">
              {searchResults.map((doc) => (
                <div key={doc.id}>
                  <DocumentCard doc={doc} />
                  {contentResults[doc.id] && <p className="px-3 pt-1 text-xs text-slate-500">{contentResults[doc.id].page ? `Page ${contentResults[doc.id].page}: ` : ''}…{contentResults[doc.id].snippet}…</p>}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </PageContainer>
  );
}
