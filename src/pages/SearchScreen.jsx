import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Loader2, Search, SearchX, Sparkles, X } from 'lucide-react';
import { DocumentCard } from '../components/DocumentCard';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { PageContainer } from '../components/PageContainer';
import { useDocuments } from '../context/DocumentContext';
import { CATEGORIES } from '../utils/mockDocuments';
import { extractDocumentText, findTextMatches } from '../services/documentTextService';

const SEARCH_CATEGORIES = [
  { id: 'all', label: 'All Docs' },
  { id: 'pdf', label: 'PDF' },
  { id: 'word', label: 'Word' },
  { id: 'excel', label: 'Excel' },
  { id: 'ppt', label: 'PPT' },
  { id: 'image', label: 'Images' },
];

const VALID_CATEGORY_IDS = new Set(SEARCH_CATEGORIES.map((c) => c.id));

const CATEGORY_ALIASES = {
  pdf: ['pdf', 'acrobat', 'portable document'],
  word: ['word', 'doc', 'docx', 'document', 'documents'],
  excel: ['excel', 'xls', 'xlsx', 'csv', 'spreadsheet', 'sheet', 'workbook'],
  ppt: ['ppt', 'pptx', 'powerpoint', 'presentation', 'slides', 'deck'],
  image: ['image', 'images', 'img', 'jpg', 'jpeg', 'png', 'photo', 'picture'],
};

const EXTRACTABLE_FORMATS = new Set(['pdf', 'docx', 'xlsx', 'xls', 'csv', 'pptx']);

const QUICK_FILTERS = ['PDF', 'Word', 'Excel', 'PPT', '.pdf', '.docx'];

function normalizeCategory(value) {
  const normalized = (value || 'all').toLowerCase();
  return VALID_CATEGORY_IDS.has(normalized) ? normalized : 'all';
}

function getFileExtension(doc) {
  const name = (doc.name || '').trim();
  if (name.includes('.')) {
    return name.split('.').pop().toLowerCase();
  }
  const orig = (doc.originalFileName || '').trim();
  if (orig.includes('.')) {
    return orig.split('.').pop().toLowerCase();
  }
  return (doc.format || '').toLowerCase();
}

function matchesDocumentMetadata(doc, rawQuery) {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return false;

  const qNoDot = q.startsWith('.') ? q.slice(1) : q;
  const name = (doc.name || '').toLowerCase();
  const originalName = (doc.originalFileName || '').toLowerCase();
  const format = (doc.format || '').toLowerCase();
  const type = (doc.type || '').toLowerCase();
  const ext = getFileExtension(doc);
  const categoryName =
    CATEGORIES.find((c) => c.type.toLowerCase() === type)?.name.toLowerCase() || '';
  const aliases = CATEGORY_ALIASES[type] || [];

  if (name.includes(q) || originalName.includes(q)) {
    return true;
  }

  if (!qNoDot) {
    return false;
  }

  return (
    ext.includes(qNoDot) ||
    format.includes(qNoDot) ||
    type.includes(qNoDot) ||
    categoryName.includes(qNoDot) ||
    aliases.some((alias) => alias.includes(qNoDot))
  );
}

export function SearchScreen() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { documents, isDbLoading } = useDocuments();

  const initialCategory = normalizeCategory(
    searchParams.get('category') || location.state?.category || 'all'
  );

  const [query, setQuery] = useState('');
  const [filterFormat, setFilterFormat] = useState(initialCategory);
  const [contentResults, setContentResults] = useState({});
  const [isIndexing, setIsIndexing] = useState(false);
  const [unavailable, setUnavailable] = useState(0);

  const inputRef = useRef(null);
  const textCacheRef = useRef(new Map());

  // Sync initial category if route query/state changes
  useEffect(() => {
    setFilterFormat(initialCategory);
  }, [initialCategory]);

  const categoryDocuments = useMemo(() => {
    if (filterFormat === 'all') return documents;
    return documents.filter(
      (doc) => (doc.type || '').toLowerCase() === filterFormat.toLowerCase()
    );
  }, [documents, filterFormat]);

  // Real-time document text search with in-memory indexing cache
  useEffect(() => {
    let cancelled = false;
    const trimmed = query.trim();

    if (!trimmed) {
      setContentResults({});
      setUnavailable(0);
      setIsIndexing(false);
      return () => {
        cancelled = true;
      };
    }

    const indexableDocs = categoryDocuments.filter((doc) =>
      EXTRACTABLE_FORMATS.has((doc.format || doc.type || '').toLowerCase())
    );

    if (indexableDocs.length === 0) {
      setContentResults({});
      setUnavailable(0);
      setIsIndexing(false);
      return () => {
        cancelled = true;
      };
    }

    // Separate already-indexed documents from documents needing extraction
    const immediateMatches = {};
    const uncachedDocs = [];

    for (const doc of indexableDocs) {
      const cacheKey = `${doc.id}:${doc.sizeBytes || ''}:${doc.createdAt || ''}`;
      if (textCacheRef.current.has(cacheKey)) {
        const cachedSections = textCacheRef.current.get(cacheKey);
        const matches = findTextMatches(cachedSections, trimmed);
        if (matches.length > 0) {
          immediateMatches[doc.id] = matches[0];
        }
      } else {
        uncachedDocs.push({ doc, cacheKey });
      }
    }

    setContentResults(immediateMatches);
    setUnavailable(0);

    if (uncachedDocs.length === 0) {
      setIsIndexing(false);
      return () => {
        cancelled = true;
      };
    }

    setIsIndexing(true);
    const timer = setTimeout(async () => {
      let failures = 0;
      for (const { doc, cacheKey } of uncachedDocs) {
        if (cancelled) return;
        try {
          const sections = await extractDocumentText(doc);
          textCacheRef.current.set(cacheKey, sections);
          const matches = findTextMatches(sections, trimmed);
          if (!cancelled && matches.length > 0) {
            setContentResults((prev) => ({ ...prev, [doc.id]: matches[0] }));
          }
        } catch {
          failures++;
        }
      }
      if (!cancelled) {
        setUnavailable(failures);
        setIsIndexing(false);
      }
    }, 180);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [categoryDocuments, query]);

  const searchResults = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      return [];
    }
    return categoryDocuments.filter(
      (doc) => matchesDocumentMetadata(doc, trimmed) || Boolean(contentResults[doc.id])
    );
  }, [categoryDocuments, query, contentResults]);

  const activeCategoryObj =
    SEARCH_CATEGORIES.find((c) => c.id === filterFormat) || SEARCH_CATEGORIES[0];

  const categoryCounts = useMemo(() => {
    const counts = { all: documents.length };
    for (const cat of SEARCH_CATEGORIES) {
      if (cat.id !== 'all') {
        counts[cat.id] = documents.filter(
          (d) => (d.type || '').toLowerCase() === cat.id
        ).length;
      }
    }
    return counts;
  }, [documents]);

  const handleBack = () => {
    if (location.key !== 'default') {
      navigate(-1);
      return;
    }
    if (location.state?.from) {
      navigate(location.state.from);
      return;
    }
    navigate(`/categories/${initialCategory}`);
  };

  const handleClear = () => {
    setQuery('');
    setContentResults({});
    setUnavailable(0);
    setIsIndexing(false);
    inputRef.current?.focus();
  };

  const getPlaceholder = () => {
    switch (filterFormat) {
      case 'pdf':
        return 'Search PDF files, extensions, or text...';
      case 'word':
        return 'Search Word documents (.doc, .docx)...';
      case 'excel':
        return 'Search Excel spreadsheets (.xls, .xlsx)...';
      case 'ppt':
        return 'Search PowerPoint slides (.ppt, .pptx)...';
      case 'image':
        return 'Search images (.jpg, .png)...';
      default:
        return 'Search filename, extension, or document type...';
    }
  };

  const hasQuery = query.trim().length > 0;
  const showFullLoading = isDbLoading || (hasQuery && isIndexing && searchResults.length === 0);

  return (
    <PageContainer hasBottomNav={false} className="reference-page search-screen-enter px-4">
      {/* Midnight Pro Search Header */}
      <header className="search-pro-header pt-safe sticky top-0 z-30 pb-3.5">
        {/* Top Row: Back Button + Heading */}
        <div className="flex items-center justify-between gap-3 pt-2 pb-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={handleBack}
              aria-label="Go back"
              className="search-back-button"
            >
              <ArrowLeft size={19} strokeWidth={2.2} />
            </button>
            <div className="min-w-0">
              <h1 className="search-screen-title truncate">Search Documents</h1>
              <p className="search-screen-subtitle truncate">
                {filterFormat === 'all'
                  ? `Searching all ${documents.length} local documents`
                  : `Filtered by ${activeCategoryObj.label} (${categoryCounts[filterFormat] ?? 0})`}
              </p>
            </div>
          </div>

          {filterFormat !== 'all' && (
            <span className="search-active-pill shrink-0">
              {activeCategoryObj.label}
            </span>
          )}
        </div>

        {/* Prominent Rounded Search Input */}
        <div className="search-input-box">
          <Search size={18} strokeWidth={2.2} className="search-input-icon shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={getPlaceholder()}
            autoFocus
            aria-label="Search documents"
            className="search-input-field"
          />
          {query && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear search"
              className="search-clear-button"
            >
              <X size={15} strokeWidth={2.4} />
            </button>
          )}
        </div>

        {/* Category Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-3">
          {SEARCH_CATEGORIES.map((cat) => {
            const isSelected = filterFormat === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setFilterFormat(cat.id)}
                className={`search-filter-chip ${isSelected ? 'is-selected' : ''}`}
              >
                <span>{cat.label}</span>
                <span className={`search-chip-count ${isSelected ? 'is-selected' : ''}`}>
                  {categoryCounts[cat.id] ?? 0}
                </span>
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content Area */}
      <div className="mt-4 pb-8">
        {showFullLoading ? (
          <div className="space-y-4">
            <div className="search-loading-banner">
              <Loader2 size={18} className="animate-spin text-blue-600 shrink-0" />
              <span>
                {isDbLoading
                  ? 'Loading your local documents...'
                  : 'Indexing and searching document contents...'}
              </span>
            </div>
            <LoadingSkeleton count={4} />
          </div>
        ) : !hasQuery ? (
          /* Initial / Empty Search State */
          <div className="search-empty-card">
            <div className="search-empty-halo">
              <Search size={30} strokeWidth={2} />
            </div>
            <h2>Search your documents</h2>
            <p>
              {filterFormat === 'all'
                ? 'Find files instantly by filename, extension (.pdf, .docx), document type, or content.'
                : `Searching within ${activeCategoryObj.label} documents. Type a filename, extension, or keyword to begin.`}
            </p>

            {/* Quick Suggestion Chips */}
            <div className="search-suggestions-block">
              <div className="search-suggestions-label">
                <Sparkles size={13} className="text-blue-600" />
                <span>Quick Searches</span>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                {QUICK_FILTERS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => {
                      setQuery(tag);
                      inputRef.current?.focus();
                    }}
                    className="search-suggestion-chip"
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : searchResults.length === 0 ? (
          /* No Results State */
          <div className="search-empty-card">
            <div className="search-empty-halo is-muted">
              <SearchX size={30} strokeWidth={1.9} />
            </div>
            <h2>No documents found</h2>
            <p>
              {filterFormat === 'all'
                ? `No documents matched "${query.trim()}". Try a different filename, extension, or category.`
                : `No ${activeCategoryObj.label} documents matched "${query.trim()}".`}
              {unavailable > 0 ? ` (${unavailable} file(s) could not be indexed.)` : ''}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5 mt-5">
              <button
                type="button"
                onClick={handleClear}
                className="search-primary-action"
              >
                Clear Search
              </button>
              {filterFormat !== 'all' && (
                <button
                  type="button"
                  onClick={() => setFilterFormat('all')}
                  className="search-secondary-action"
                >
                  Search All Docs
                </button>
              )}
            </div>
          </div>
        ) : (
          /* Typing / Results State */
          <div className="search-results-enter">
            <div className="flex items-center justify-between px-1 mb-3 text-xs font-semibold text-slate-500">
              <span className="flex items-center gap-1.5">
                {isIndexing ? (
                  <>
                    <Loader2 size={13} className="animate-spin text-blue-600" />
                    <span className="text-blue-700">Indexing document text...</span>
                  </>
                ) : (
                  <span>
                    {filterFormat === 'all'
                      ? 'Search Results'
                      : `${activeCategoryObj.label} Results`}
                  </span>
                )}
              </span>
              <span className="text-slate-700">
                {searchResults.length} {searchResults.length === 1 ? 'match' : 'matches'}
              </span>
            </div>

            <div className="document-list space-y-2.5">
              {searchResults.map((doc) => (
                <div key={doc.id} className="search-result-item">
                  <DocumentCard doc={doc} />
                  {contentResults[doc.id] && (
                    <p className="search-content-snippet">
                      {contentResults[doc.id].page
                        ? `Page ${contentResults[doc.id].page}: `
                        : ''}
                      …{contentResults[doc.id].snippet}…
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </PageContainer>
  );
}
