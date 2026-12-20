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
  Sparkles,
  Star,
  Trash2,
} from 'lucide-react';
import { DocumentIcon } from '../components/DocumentIcon';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { EmptyState } from '../components/EmptyState';
import { PageContainer } from '../components/PageContainer';
import { HomeDropZone } from '../components/HomeDropZone';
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
        <div className="home-header-brand">
          <p>Your Documents, Organized.</p>
          <h1 className="home-brand-title">Decora Docs Reader</h1>
        </div>
        <div className="home-header-actions" role="toolbar" aria-label="Quick actions">
          <button
            type="button"
            aria-label="Import documents"
            onClick={importDocuments}
            className="home-round-action"
            title="Import Documents"
          >
            <FolderPlus size={18} strokeWidth={2.1} />
          </button>
          <button
            type="button"
            aria-label="Open documents"
            onClick={() => navigate('/categories/all')}
            className="home-round-action"
            title="All Documents"
          >
            <FileText size={18} strokeWidth={2.1} />
          </button>
          <button
            type="button"
            aria-label="Search documents"
            onClick={() =>
              navigate('/search?category=all', {
                state: { category: 'all', from: '/home' },
              })
            }
            className="home-round-action"
            title="Search Documents"
          >
            <Search size={18} strokeWidth={2.1} />
          </button>
        </div>
      </header>

      <button
        type="button"
        onClick={() =>
          navigate('/search?category=all', {
            state: { category: 'all', from: '/home' },
          })
        }
        className="home-search"
        aria-label="Search documents"
      >
        <Search size={17} strokeWidth={2.2} />
        <span>Search your documents...</span>
      </button>

      <section className="home-stats" aria-label="Document statistics">
        <div className="home-stat-card">
          <div className="home-stat-top">
            <strong className="home-stat-value">{categories.find(({ type }) => type === 'all')?.count ?? 0}</strong>
            <span className="home-stat-icon"><FolderOpen size={15} strokeWidth={2.2} /></span>
          </div>
          <small className="home-stat-label">Documents</small>
        </div>
        <div className="home-stat-card">
          <div className="home-stat-top">
            <strong className="home-stat-value">{favorites.length}</strong>
            <span className="home-stat-icon"><Star size={15} strokeWidth={2.2} /></span>
          </div>
          <small className="home-stat-label">Favorites</small>
        </div>
        <div className="home-stat-card">
          <div className="home-stat-top">
            <strong className="home-stat-value">{recentlyOpened.length}</strong>
            <span className="home-stat-icon"><Clock size={15} strokeWidth={2.2} /></span>
          </div>
          <small className="home-stat-label">Opened</small>
        </div>
      </section>

      <HomeDropZone />

      {!owned && (
        <div className="home-upgrade w-full rounded-2xl border border-blue-100 bg-white p-3 shadow-sm">
          <button
            type="button"
            onClick={() => navigate('/settings')}
            className="w-full flex items-center gap-3 rounded-xl text-left transition-colors active:bg-blue-50"
            aria-label="Upgrade to remove ads, open settings"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600"><Sparkles size={18} /></span>
            <span className="min-w-0 flex-1"><strong className="block text-[13px] font-bold text-slate-800 leading-tight">Enjoy Decora Docs Reader without ads</strong><span className="block text-[11px] text-slate-500 mt-0.5">Explore your ad-free options</span></span>
            <span className="text-xs font-bold text-blue-600">Upgrade</span><ChevronRight size={17} className="shrink-0 text-blue-600" />
          </button>
          <button
            type="button"
            onClick={handleReward}
            disabled={!allowed || adFree || rewardBusy}
            className="mt-2.5 w-full flex items-center justify-center gap-2 rounded-xl border border-blue-100 bg-blue-50/70 px-3 py-2 text-xs font-bold text-blue-700 disabled:opacity-50"
          >
            <PlayCircle size={15} />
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
                  <FolderOpen className="home-folder-mark" size={20} strokeWidth={2.2} />
                ) : (
                  <span className={`home-format-mark ${theme.mark}`}>{theme.mark === 'word' ? 'W' : theme.mark === 'excel' ? 'X' : theme.mark === 'ppt' ? 'P' : 'PDF'}</span>
                )}
              </span>
              <span className="home-shortcut-label">{theme.label}</span>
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
            description="Tap below to import documents from your device, or open any file using 'Open with Decora Docs Reader'."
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
