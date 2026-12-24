import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChevronRight,
  Clock,
  Eye,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  FolderPlus,
  Image as ImageIcon,
  MoreVertical,
  Presentation,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import { DocumentIcon } from '../components/DocumentIcon';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { EmptyState } from '../components/EmptyState';
import { PageContainer } from '../components/PageContainer';
import { HomeDropZone } from '../components/HomeDropZone';
import { useDocuments } from '../context/DocumentContext';

const shortcutTheme = {
  all: { label: 'All', mark: 'folder' },
  pdf: { label: 'PDF', mark: 'pdf' },
  word: { label: 'Word', mark: 'word' },
  excel: { label: 'Excel', mark: 'excel' },
  ppt: { label: 'PPT', mark: 'ppt' },
};

const fileTypeTiles = [
  { type: 'pdf', label: 'PDF', Icon: FileText },
  { type: 'word', label: 'Word', Icon: FileText },
  { type: 'excel', label: 'Excel', Icon: FileSpreadsheet },
  { type: 'ppt', label: 'PPT', Icon: Presentation },
  { type: 'image', label: 'Image', Icon: ImageIcon },
];

export function HomeScreen() {
  const navigate = useNavigate();
  const { categories, recentlyAdded, recentlyOpened, favorites, markDocumentOpened, deleteDocument, importDocuments } = useDocuments();
  const [isLoading, setIsLoading] = useState(true);
  const [openMenuId, setOpenMenuId] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 350);
    return () => clearTimeout(timer);
  }, []);

  const shortcuts = categories.filter(({ type }) => ['all', 'pdf', 'word', 'excel', 'ppt'].includes(type));
  const documentsToShow = recentlyAdded.slice(0, 4);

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

      <section className="home-format-browser" aria-label="Browse documents by file type">
        {fileTypeTiles.map(({ type, label, Icon }) => {
          const category = categories.find((item) => item.type === type);
          return (
            <button
              key={type}
              type="button"
              className={`home-format-tile tone-${type}`}
              aria-label={`Browse ${label} files`}
              onClick={() => navigate(`/categories/${type}`)}
            >
              <span className="home-format-tile-icon"><Icon size={18} strokeWidth={2.1} /></span>
              <span className="home-format-tile-label">{label}</span>
              <span className="home-format-tile-count">{category?.count ?? 0}</span>
            </button>
          );
        })}
      </section>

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
    </PageContainer>
  );
}
