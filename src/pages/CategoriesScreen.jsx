import React, { useState, useMemo, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowUpDown, Filter, FolderPlus } from 'lucide-react';
import { AppHeader } from '../components/AppHeader';
import { DocumentCard } from '../components/DocumentCard';
import { SearchBar } from '../components/SearchBar';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { EmptyState } from '../components/EmptyState';
import { PageContainer } from '../components/PageContainer';
import { useDocuments } from '../context/DocumentContext';

export function CategoriesScreen() {
  const { type } = useParams();
  const navigate = useNavigate();
  const { documents, categories, importDocuments } = useDocuments();

  const [activeType, setActiveType] = useState(type || 'all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('recent'); // 'recent' | 'name' | 'size'
  const [isLoading, setIsLoading] = useState(false);

  // Sync route param with state
  useEffect(() => {
    if (type) {
      setActiveType(type);
    }
  }, [type]);

  const handleTabChange = (newType) => {
    setActiveType(newType);
    setIsLoading(true);
    setTimeout(() => setIsLoading(false), 200);
    navigate(`/categories/${newType}`, { replace: true });
  };

  const currentCategory = categories.find((c) => c.type === activeType) || categories[0];

  // Filtered and sorted documents
  const filteredDocuments = useMemo(() => {
    return documents
      .filter((doc) => {
        const matchesCategory =
          activeType === 'all' || doc.type.toLowerCase() === activeType.toLowerCase();
        const matchesQuery =
          !searchQuery.trim() ||
          doc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          doc.format.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesCategory && matchesQuery;
      })
      .sort((a, b) => {
        if (sortBy === 'name') {
          return a.name.localeCompare(b.name);
        }
        if (sortBy === 'size') {
          const parseSize = (s) => parseFloat(s) * (s.includes('MB') ? 1024 : 1);
          return parseSize(b.size) - parseSize(a.size);
        }
        // default recent
        return new Date(b.createdAt) - new Date(a.createdAt);
      });
  }, [documents, activeType, searchQuery, sortBy]);

  return (
    <PageContainer hasBottomNav={true} className="reference-page px-4">
      {/* Sticky Header */}
      <AppHeader
        title={currentCategory.name}
        subtitle={`${filteredDocuments.length} ${
          filteredDocuments.length === 1 ? 'document' : 'documents'
        }`}
        showBack={true}
        onBack={() => navigate('/home')}
        rightActions={
          <button
            type="button"
            onClick={importDocuments}
            aria-label="Import documents"
            title="Import Documents"
            className="p-2 rounded-xl text-primary bg-teal-50 hover:bg-teal-100 active:scale-95 transition-all shadow-2xs"
          >
            <FolderPlus size={19} />
          </button>
        }
      />

      {/* Category Pills Navigation */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-2 my-1">
        {categories.map((cat) => {
          const isActive = cat.type === activeType;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleTabChange(cat.type)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all shrink-0 active:scale-95 ${
                isActive
                  ? 'bg-primary text-white shadow-xs'
                  : 'bg-white text-slate-600 border border-teal-900/5 hover:bg-slate-50'
              }`}
            >
              {cat.name} ({cat.count})
            </button>
          );
        })}
      </div>

      {/* Search & Sort Controls */}
      <div className="my-3 space-y-2.5">
        <SearchBar
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onClear={() => setSearchQuery('')}
          placeholder={`Search in ${currentCategory.name}...`}
        />

        <div className="flex items-center justify-between text-xs px-1">
          <span className="text-slate-500 font-medium">Sort by:</span>
          <div className="flex items-center gap-1.5">
            {[
              { id: 'recent', label: 'Recent' },
              { id: 'name', label: 'Name' },
              { id: 'size', label: 'Size' },
            ].map((sort) => (
              <button
                key={sort.id}
                type="button"
                onClick={() => setSortBy(sort.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${
                  sortBy === sort.id
                    ? 'bg-teal-100/80 text-primary'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {sort.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Document List / States */}
      <div className="mt-4">
        {isLoading ? (
          <LoadingSkeleton count={5} />
        ) : filteredDocuments.length === 0 ? (
          <EmptyState
            type={searchQuery ? 'search' : 'category'}
            title={
              searchQuery
                ? `No results for "${searchQuery}"`
                : `No ${currentCategory.name} Files`
            }
            description={
              searchQuery
                ? 'Check for spelling mistakes or clear your search keyword.'
                : `No documents found matching ${currentCategory.name} format.`
            }
            actionLabel={searchQuery ? 'Clear Filter' : activeType === 'all' ? 'Import Documents' : 'Import Document'}
            onAction={() => {
              if (searchQuery) setSearchQuery('');
              else importDocuments();
            }}
          />
        ) : (
          <div className="document-list space-y-2.5 pb-4">
            {filteredDocuments.map((doc) => (
              <DocumentCard key={doc.id} doc={doc} />
            ))}
          </div>
        )}
      </div>
    </PageContainer>
  );
}
