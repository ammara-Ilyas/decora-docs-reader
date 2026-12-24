import React, { useState, useMemo, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AppHeader } from '../components/AppHeader';
import { DocumentCard } from '../components/DocumentCard';
import { DocumentSortBar } from '../components/DocumentSortBar';
import { HeaderQuickActions } from '../components/HeaderQuickActions';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { EmptyState } from '../components/EmptyState';
import { PageContainer } from '../components/PageContainer';
import { useDocuments } from '../context/DocumentContext';
import { sortDocumentList, useDocumentViewMode } from '../hooks/useDocumentViewMode';

export function CategoriesScreen() {
  const { type } = useParams();
  const navigate = useNavigate();
  const { documents, categories, importDocuments } = useDocuments();

  const [activeType, setActiveType] = useState(type || 'all');
  const [sortBy, setSortBy] = useState('recent'); // 'recent' | 'name' | 'size'
  const [isLoading, setIsLoading] = useState(false);
  const [viewMode, handleViewModeChange] = useDocumentViewMode();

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

  const handleImport = () => importDocuments(activeType);

  const currentCategory = categories.find((c) => c.type === activeType) || categories[0];

  // Filtered and sorted documents
  const filteredDocuments = useMemo(() => {
    const filtered = documents.filter(
      (doc) => activeType === 'all' || doc.type.toLowerCase() === activeType.toLowerCase()
    );
    return sortDocumentList(filtered, sortBy, 'createdAt');
  }, [documents, activeType, sortBy]);

  return (
    <PageContainer hasBottomNav={true} className="reference-page px-4">
      {/* Sticky Header */}
      <AppHeader
        title={activeType === 'all' ? 'All Docs' : currentCategory.name}
        subtitle={`${currentCategory.name} • ${filteredDocuments.length} ${
          filteredDocuments.length === 1 ? 'document' : 'documents'
        }`}
        showBack={true}
        onBack={() => navigate('/home')}
        rightActions={
          <HeaderQuickActions
            onSearch={handleOpenSearch}
            onImport={handleImport}
            searchLabel={`Search ${currentCategory.name}`}
          />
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
      <DocumentSortBar
        sortBy={sortBy}
        onSortChange={setSortBy}
        viewMode={viewMode}
        onViewModeChange={handleViewModeChange}
      />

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
            onAction={handleImport}
          />
        ) : (
          <div className={`document-list pb-4 ${viewMode === 'grid' ? 'document-grid-view' : 'document-list-view'}`}>
            {filteredDocuments.map((doc) => (
              <DocumentCard key={doc.id} doc={doc} layout={viewMode} />
            ))}
          </div>
        )}
      </div>
    </PageContainer>
  );
}
