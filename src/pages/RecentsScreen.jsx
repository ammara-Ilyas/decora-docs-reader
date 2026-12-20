import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppHeader } from '../components/AppHeader';
import { DocumentCard } from '../components/DocumentCard';
import { DocumentSortBar } from '../components/DocumentSortBar';
import { HeaderQuickActions } from '../components/HeaderQuickActions';
import { EmptyState } from '../components/EmptyState';
import { PageContainer } from '../components/PageContainer';
import { useDocuments } from '../context/DocumentContext';
import { sortDocumentList, useDocumentViewMode } from '../hooks/useDocumentViewMode';

export function RecentsScreen() {
  const navigate = useNavigate();
  const { recentlyOpened, recentlyAdded, importDocuments } = useDocuments();
  const [activeTab, setActiveTab] = useState('opened'); // 'opened' | 'added'
  const [sortBy, setSortBy] = useState('recent');
  const [viewMode, handleViewModeChange] = useDocumentViewMode();

  const currentList = useMemo(() => {
    const baseList = activeTab === 'opened' ? recentlyOpened : recentlyAdded;
    const recentField = activeTab === 'opened' ? 'lastOpenedAt' : 'createdAt';
    return sortDocumentList(baseList, sortBy, recentField);
  }, [activeTab, recentlyOpened, recentlyAdded, sortBy]);

  return (
    <PageContainer hasBottomNav={true} className="reference-page px-4">
      {/* Sticky Header */}
      <AppHeader
        title="Recent Documents"
        subtitle="Quick access to your activity history"
        showBack={true}
        onBack={() => navigate('/home')}
        rightActions={
          <HeaderQuickActions
            onSearch={() =>
              navigate('/search?category=all', {
                state: { category: 'all', from: '/recents' },
              })
            }
            onImport={importDocuments}
            searchLabel="Search recent documents"
          />
        }
      />

      {/* Tabs */}
      <div className="flex bg-white p-1 rounded-2xl border border-teal-900/5 my-3 shadow-xs">
        <button
          type="button"
          onClick={() => setActiveTab('opened')}
          className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'opened'
              ? 'bg-primary text-white shadow-xs'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          Recently Opened ({recentlyOpened.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('added')}
          className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'added'
              ? 'bg-primary text-white shadow-xs'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          Recently Added ({recentlyAdded.length})
        </button>
      </div>

      {/* Sort & Grid/List Controls */}
      <DocumentSortBar
        sortBy={sortBy}
        onSortChange={setSortBy}
        viewMode={viewMode}
        onViewModeChange={handleViewModeChange}
      />

      {/* Document List or Empty State */}
      <div className="mt-1">
        {currentList.length === 0 ? (
          <EmptyState
            type="recents"
            title={
              activeTab === 'opened'
                ? 'No Recently Opened Files'
                : 'No Recently Added Files'
            }
            description={
              activeTab === 'opened'
                ? 'Open any PDF or office document to see it appear in your recent history.'
                : 'Added or imported documents will be listed here.'
            }
            actionLabel="Browse Documents"
            onAction={() => navigate('/categories/all')}
          />
        ) : (
          <div className={`document-list pb-4 ${viewMode === 'grid' ? 'document-grid-view' : 'document-list-view'}`}>
            {currentList.map((doc) => (
              <DocumentCard key={doc.id} doc={doc} layout={viewMode} />
            ))}
          </div>
        )}
      </div>
    </PageContainer>
  );
}
