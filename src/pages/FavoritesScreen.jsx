import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppHeader } from '../components/AppHeader';
import { DocumentCard } from '../components/DocumentCard';
import { DocumentSortBar } from '../components/DocumentSortBar';
import { HeaderQuickActions } from '../components/HeaderQuickActions';
import { SearchBar } from '../components/SearchBar';
import { EmptyState } from '../components/EmptyState';
import { PageContainer } from '../components/PageContainer';
import { useDocuments } from '../context/DocumentContext';
import { sortDocumentList, useDocumentViewMode } from '../hooks/useDocumentViewMode';

export function FavoritesScreen() {
  const navigate = useNavigate();
  const { favorites, importDocuments } = useDocuments();
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('recent');
  const [viewMode, handleViewModeChange] = useDocumentViewMode();

  const filteredFavorites = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const matched = query
      ? favorites.filter(
          (doc) =>
            doc.name.toLowerCase().includes(query) ||
            doc.format.toLowerCase().includes(query)
        )
      : favorites;
    return sortDocumentList(matched, sortBy, 'createdAt');
  }, [favorites, searchQuery, sortBy]);

  return (
    <PageContainer hasBottomNav={true} className="reference-page px-4">
      {/* Sticky Header */}
      <AppHeader
        title="Favorite Documents"
        subtitle={`${favorites.length} starred files`}
        showBack={true}
        onBack={() => navigate('/home')}
        rightActions={
          <HeaderQuickActions
            onSearch={() =>
              navigate('/search?category=all', {
                state: { category: 'all', from: '/favorites' },
              })
            }
            onImport={importDocuments}
            searchLabel="Search favorite documents"
          />
        }
      />

      {favorites.length > 0 && (
        <>
          <div className="my-3">
            <SearchBar
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onClear={() => setSearchQuery('')}
              placeholder="Search favorite documents..."
            />
          </div>

          <DocumentSortBar
            sortBy={sortBy}
            onSortChange={setSortBy}
            viewMode={viewMode}
            onViewModeChange={handleViewModeChange}
          />
        </>
      )}

      {/* List / Empty State */}
      <div className={favorites.length > 0 ? 'mt-1' : 'mt-4'}>
        {favorites.length === 0 ? (
          <EmptyState
            type="favorites"
            title="No Favorites Yet"
            description="Tap the star icon next to any document to add it to your personal favorites collection."
            actionLabel="Discover Documents"
            onAction={() => navigate('/categories/all')}
          />
        ) : filteredFavorites.length === 0 ? (
          <EmptyState
            type="search"
            title={`No favorites matching "${searchQuery}"`}
            description="Try searching with a different filename or format."
            actionLabel="Clear Search"
            onAction={() => setSearchQuery('')}
          />
        ) : (
          <div className={`document-list pb-4 ${viewMode === 'grid' ? 'document-grid-view' : 'document-list-view'}`}>
            {filteredFavorites.map((doc) => (
              <DocumentCard key={doc.id} doc={doc} layout={viewMode} />
            ))}
          </div>
        )}
      </div>
    </PageContainer>
  );
}
