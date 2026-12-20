import React, { useState, useMemo, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FolderPlus, Search } from 'lucide-react';
import { AppHeader } from '../components/AppHeader';
import { DocumentCard } from '../components/DocumentCard';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { EmptyState } from '../components/EmptyState';
import { PageContainer } from '../components/PageContainer';
import { useDocuments } from '../context/DocumentContext';

export function CategoriesScreen() {
  const { type } = useParams();
  const navigate = useNavigate();
  const { documents, categories, importDocuments } = useDocuments();

  const [activeType, setActiveType] = useState(type || 'all');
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

  const handleOpenSearch = () => {
    navigate(`/search?category=${encodeURIComponent(activeType)}`, {
      state: {
        category: activeType,
        from: `/categories/${activeType}`,
      },
    });
  };

  const currentCategory = categories.find((c) => c.type === activeType) || categories[0];

  // Filtered and sorted documents
  const filteredDocuments = useMemo(() => {
    return documents
      .filter((doc) => {
        return activeType === 'all' || doc.type.toLowerCase() === activeType.toLowerCase();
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
  }, [documents, activeType, sortBy]);

  return (
    <PageContainer hasBottomNav={true} className="reference-page px-4">
      {/* Sticky Header */}
      <AppHeader
        title="Decora"
        subtitle={`${currentCategory.name} • ${filteredDocuments.length} ${
          filteredDocuments.length === 1 ? 'document' : 'documents'
        }`}
        showBack={true}
        onBack={() => navigate('/home')}
        rightActions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleOpenSearch}
              aria-label={`Search ${currentCategory.name}`}
              title={`Search in ${currentCategory.name}`}
              className="header-search-action"
            >
              <Search size={18} strokeWidth={2.2} />
            </button>
            <button
              type="button"
              onClick={importDocuments}
              aria-label="Import documents"
              title="Import Documents"
              className="header-icon-action"
            >
              <FolderPlus size={18} strokeWidth={2.1} />
            </button>
          </div>
        }
      />

      {/* Category Pills Navigation */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-3 pb-2">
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

      {/* Sort Controls */}
      <div className="flex items-center justify-between text-xs px-1 py-1.5 mb-2">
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

      {/* Document List / States */}
      <div className="mt-1">
        {isLoading ? (
          <LoadingSkeleton count={5} />
        ) : filteredDocuments.length === 0 ? (
          <EmptyState
            type="category"
            title={`No ${currentCategory.name} Files`}
            description={`No documents found matching ${currentCategory.name} format.`}
            actionLabel={activeType === 'all' ? 'Import Documents' : 'Import Document'}
            onAction={importDocuments}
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
