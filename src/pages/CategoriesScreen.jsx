import React, { useState, useMemo, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FolderOpen } from 'lucide-react';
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
  const shortcutMarks = {
    all: 'folder',
    pdf: 'pdf',
    word: 'word',
    excel: 'excel',
    ppt: 'ppt',
    image: 'image',
  };
  const shortcutLabels = {
    all: 'All Docs',
    pdf: 'PDF',
    word: 'Word',
    excel: 'Excel',
    ppt: 'PPT',
    image: 'Images',
  };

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

      {/* Category Shortcuts */}
      <div className="category-shortcut-row" role="group" aria-label="Document categories">
        {categories.map((cat) => {
          const isActive = cat.type === activeType;
          const mark = shortcutMarks[cat.type] || 'folder';
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleTabChange(cat.type)}
              aria-pressed={isActive}
              aria-label={`${shortcutLabels[cat.type] || cat.name}, ${cat.count} documents`}
              className={`home-shortcut category-shortcut${isActive ? ' category-shortcut-active' : ''}`}
            >
              <span className="home-shortcut-icon">
                {mark === 'folder' ? (
                  <FolderOpen className="home-folder-mark" size={20} strokeWidth={2.2} />
                ) : (
                  <span className={`home-format-mark ${mark}`}>
                    {mark === 'word' ? 'W' : mark === 'excel' ? 'X' : mark === 'ppt' ? 'P' : mark === 'image' ? 'IMG' : 'PDF'}
                  </span>
                )}
              </span>
              <span className="home-shortcut-label">{shortcutLabels[cat.type] || cat.name}</span>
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
