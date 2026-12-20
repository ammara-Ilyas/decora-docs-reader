import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChevronRight,
  Clock,
  Eye,
  FileText,
  FolderOpen,
  FolderPlus,
  MoreVertical,
  PlayCircle,
  Search,
  Settings,
  Sparkles,
  Star,
  Trash2,
} from 'lucide-react';
import { DocumentIcon } from '../components/DocumentIcon';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { EmptyState } from '../components/EmptyState';
import { PageContainer } from '../components/PageContainer';
import { useDocuments } from '../context/DocumentContext';
import { NativeAdSlot } from '../components/NativeAdSlot';
import { useAds } from '../context/AdsContext';

const shortcutTheme = {
  all: { label: 'All', mark: 'folder' },
  pdf: { label: 'PDF', mark: 'pdf' },
  word: { label: 'Word', mark: 'word' },
  excel: { label: 'Excel', mark: 'excel' },
  ppt: { label: 'PPT', mark: 'ppt' },
};

export function HomeScreen() {
  const navigate = useNavigate();
  const { owned, adFree, allowed, watchReward } = useAds();
  const { categories, recentlyAdded, recentlyOpened, favorites, markDocumentOpened, deleteDocument, importDocuments, showToast } = useDocuments();
  const [isLoading, setIsLoading] = useState(true);
  const [openMenuId, setOpenMenuId] = useState(null);
  const [rewardBusy, setRewardBusy] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 350);
    return () => clearTimeout(timer);
  }, []);

  const shortcuts = categories.filter(({ type }) => ['all', 'pdf', 'word', 'excel', 'ppt'].includes(type));
  const documentsToShow = recentlyAdded.slice(0, 4);

  const handleReward = async () => {
    setRewardBusy(true);
    try {
      const earned = await watchReward();
      showToast(earned ? 'You earned 30 minutes without ads.' : 'The ad was not completed; no reward was granted.');
    } catch {
      showToast('The ad is unavailable right now. Please try again later.');
    } finally {
      setRewardBusy(false);
    }
  };

  return (
    <PageContainer hasBottomNav className="home-reference-page px-4 pt-safe">
      <header className="home-reference-header">
        <div>
          <p>Good morning</p>
          <h1>Reader <span aria-hidden="true">👋</span></h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Import documents"
            onClick={importDocuments}
            className="home-round-action text-primary"
            title="Import Documents"
          >
            <FolderPlus size={19} strokeWidth={2} />
          </button>
          <button
            type="button"
            aria-label="Open documents"
            onClick={() => navigate('/categories/all')}
            className="home-round-action text-primary"
            title="All Documents"
          >
            <FileText size={19} strokeWidth={2} />
          </button>
          <button
            type="button"
            aria-label="Open settings"
            onClick={() => navigate('/settings')}
            className="home-round-action text-primary"
            title="Settings"
          >
            <Settings size={19} strokeWidth={2} />
          </button>
        </div>
      </header>

      <button type="button" onClick={() => navigate('/search')} className="home-search" aria-label="Search documents">
        <Search size={17} />
        <span>Search your documents...</span>
      </button>

      <section className="home-stats" aria-label="Document statistics">
        <div className="home-stat-card">
          <span className="home-stat-icon"><FolderOpen size={17} /></span>
          <span><strong>{categories.find(({ type }) => type === 'all')?.count ?? 0}</strong><small>Documents</small></span>
        </div>
        <div className="home-stat-card">
          <span className="home-stat-icon"><Star size={17} /></span>
          <span><strong>{favorites.length}</strong><small>Favorites</small></span>
        </div>
        <div className="home-stat-card">
          <span className="home-stat-icon"><Clock size={17} /></span>
          <span><strong>{recentlyOpened.length}</strong><small>Opened</small></span>
        </div>
      </section>

      {!owned && (
        <div className="home-upgrade mt-3 w-full rounded-2xl border border-teal-200/80 bg-white p-3 shadow-sm">
          <button
            type="button"
            onClick={() => navigate('/settings')}
            className="w-full flex items-center gap-3 rounded-xl text-left transition-colors active:bg-teal-50"
            aria-label="Upgrade to remove ads, open settings"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-primary"><Sparkles size={20} /></span>
            <span className="min-w-0 flex-1"><strong className="block text-sm font-bold text-slate-800">Enjoy All Docs without ads</strong><span className="block text-xs text-slate-500 mt-0.5">Explore your ad-free options</span></span>
            <span className="text-xs font-bold text-primary">Upgrade</span><ChevronRight size={18} className="shrink-0 text-primary" />
          </button>
          <button
            type="button"
            onClick={handleReward}
            disabled={!allowed || adFree || rewardBusy}
            className="mt-3 w-full flex items-center justify-center gap-2 rounded-xl border border-teal-100 bg-teal-50/50 px-3 py-2.5 text-xs font-bold text-primary disabled:opacity-50"
          >
            <PlayCircle size={16} />
            {adFree ? 'Your ad-free time is active' : rewardBusy ? 'Opening ad…' : 'Watch an ad for 30 minutes ad-free'}
          </button>
        </div>
      )}

      <section className="home-shortcuts" aria-label="Document categories">
        {shortcuts.map((category) => {
          const theme = shortcutTheme[category.type] || shortcutTheme.all;
          return (
            <button key={category.id} type="button" onClick={() => navigate(`/categories/${category.type}`)} className="home-shortcut">
              <span className="home-shortcut-icon">
                {theme.mark === 'folder' ? (
                  <FolderOpen className="home-folder-mark" size={22} fill="currentColor" />
                ) : (
                  <span className={`home-format-mark ${theme.mark}`}>{theme.mark === 'word' ? 'W' : theme.mark === 'excel' ? 'X' : theme.mark === 'ppt' ? 'P' : 'PDF'}</span>
                )}
              </span>
              <span>{theme.label}</span>
            </button>
          );
        })}
      </section>

      <button type="button" onClick={() => navigate('/recents')} className="home-recent-banner">
        <span className="home-recent-icon"><FileText size={20} fill="currentColor" /></span>
        <span className="text-left"><strong>Recently Added</strong><small>View your latest files in one place</small></span>
        <ChevronRight size={19} />
      </button>

      <section className="home-documents-section">
        <div className="home-section-title">
          <h2>All Documents</h2>
          <button type="button" onClick={() => navigate('/categories/all')}>See all</button>
        </div>

        {isLoading ? (
          <LoadingSkeleton count={4} />
        ) : documentsToShow.length === 0 ? (
          <EmptyState
            type="default"
            title="No Documents Yet"
            description="Tap below to import documents from your device, or open any file using 'Open with All Docs'."
            actionLabel="Import Documents"
            onAction={importDocuments}
          />
        ) : (
          <div className="home-document-list">
            {documentsToShow.map((doc) => (
              <div
                role="button"
                tabIndex={0}
                key={doc.id}
                onClick={() => { markDocumentOpened(doc.id); navigate(`/viewer/${doc.id}`); }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    markDocumentOpened(doc.id);
                    navigate(`/viewer/${doc.id}`);
                  }
                }}
                className="home-document-row"
              >
                <DocumentIcon type={doc.type} format={doc.format} size="sm" />
                <span className="home-document-copy">
                  <strong>{doc.name}</strong>
                  <small>{doc.date} · {doc.size}</small>
                </span>
                <span className="home-document-actions">
                  <button
                    type="button"
                    className="home-document-menu"
                    aria-label={`Actions for ${doc.name}`}
                    aria-expanded={openMenuId === doc.id}
                    onClick={(event) => {
                      event.stopPropagation();
                      setOpenMenuId((current) => current === doc.id ? null : doc.id);
                    }}
                  >
                    <MoreVertical size={20} />
                  </button>

                  {openMenuId === doc.id && (
                    <span className="document-row-dropdown" onClick={(event) => event.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => {
                          markDocumentOpened(doc.id);
                          setOpenMenuId(null);
                          navigate(`/viewer/${doc.id}`);
                        }}
                      >
                        <Eye size={16} />
                        View
                      </button>
                      <button
                        type="button"
                        className="document-row-delete"
                        onClick={() => {
                          deleteDocument(doc.id);
                          setOpenMenuId(null);
                        }}
                      >
                        <Trash2 size={16} />
                        Delete
                      </button>
                    </span>
                  )}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
      <NativeAdSlot blocked={Boolean(openMenuId)} />
    </PageContainer>
  );
}
