import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { CATEGORIES } from '../utils/mockDocuments';
import { documentDatabaseService } from '../services/documentDatabaseService';
import { documentImportService } from '../services/documentImportService';
import { DocumentBridge } from '../services/DocumentBridge';

const DocumentContext = createContext(null);

const WELCOME_KEY = 'all_docs_welcomed_v1';

export function DocumentProvider({ children }) {
  const [documents, setDocuments] = useState([]);
  const [isDbLoading, setIsDbLoading] = useState(true);

  const [hasCompletedWelcome, setHasCompletedWelcome] = useState(() => {
    try {
      return localStorage.getItem(WELCOME_KEY) === 'true';
    } catch {
      return false;
    }
  });

  // UI state for Modals and Action Menus
  const [activeDocument, setActiveDocument] = useState(null);
  const [isActionMenuOpen, setIsActionMenuOpen] = useState(false);
  const [isInfoModalOpen, setIsInfoModalOpen] = useState(false);
  const [isRenameModalOpen, setIsRenameModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isExitModalOpen, setIsExitModalOpen] = useState(false);

  // Incoming document auto-view trigger
  const [pendingViewerDocId, setPendingViewerDocId] = useState(null);

  // Toast notification state
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = useCallback((message) => {
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage((current) => (current === message ? null : current));
    }, 2800);
  }, []);

  // 1. Initial Database Load
  useEffect(() => {
    async function loadDatabase() {
      try {
        const stored = await documentDatabaseService.getAllDocuments();
        setDocuments(stored);
      } catch (err) {
        console.error('Failed to load database documents', err);
      } finally {
        setIsDbLoading(false);
      }
    }
    loadDatabase();
  }, []);

  // 2. Cold-start incoming document check (e.g. user clicked document in Android File Manager while app was closed)
  useEffect(() => {
    async function checkColdStart() {
      try {
        const launchDoc = await documentImportService.checkLaunchDocument();
        if (launchDoc) {
          setDocuments((prev) => {
            const exists = prev.some((d) => d.id === launchDoc.id);
            return exists ? prev : [launchDoc, ...prev];
          });
          showToast(`Saved in Decora Docs Reader: ${launchDoc.name}`);
          setPendingViewerDocId(launchDoc.id);
        }
      } catch (err) {
        console.warn('Cold start check failed', err);
      }
    }
    checkColdStart();
  }, [showToast]);

  // 3. Background / Warm-start incoming document listener (via onNewIntent from Android)
  useEffect(() => {
    let listenerHandle = null;

    async function registerIncomingListener() {
      try {
        listenerHandle = await DocumentBridge.addListener('incomingDocument', async (docData) => {
          if (!docData) return;
          console.info('Native intent document received:', docData.name);
          const saved = await documentImportService.processIncomingDocument(docData);
          if (saved) {
            setDocuments((prev) => {
              const filtered = prev.filter((d) => d.id !== saved.id);
              return [saved, ...filtered];
            });
            showToast(`Saved in Decora Docs Reader: ${saved.name}`);
            setPendingViewerDocId(saved.id);
          }
        });
      } catch (err) {
        console.info('DocumentBridge incomingDocument listener registration skipped (web mode).');
      }
    }

    registerIncomingListener();

    return () => {
      if (listenerHandle && typeof listenerHandle.remove === 'function') {
        listenerHandle.remove();
      }
    };
  }, [showToast]);

  const completeWelcome = () => {
    setHasCompletedWelcome(true);
    try {
      localStorage.setItem(WELCOME_KEY, 'true');
    } catch (e) {
      console.warn('Failed to save welcome state', e);
    }
  };

  // Dynamic categories with real-time counts
  const categories = useMemo(() => {
    return CATEGORIES.map((cat) => {
      let count = 0;
      if (cat.type === 'all') {
        count = documents.length;
      } else {
        count = documents.filter((doc) => doc.type === cat.type).length;
      }
      return { ...cat, count };
    });
  }, [documents]);

  // Recently opened documents
  const recentlyOpened = useMemo(() => {
    return [...documents]
      .filter((d) => d.lastOpenedAt)
      .sort((a, b) => new Date(b.lastOpenedAt) - new Date(a.lastOpenedAt));
  }, [documents]);

  // Recently added documents
  const recentlyAdded = useMemo(() => {
    return [...documents].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }, [documents]);

  // Favorites
  const favorites = useMemo(() => {
    return documents.filter((d) => d.isFavorite);
  }, [documents]);

  // Import documents via Android Storage Access Framework picker
  const importDocuments = async () => {
    try {
      const result = await documentImportService.importFromNativePicker();
      if (result.success && result.count > 0) {
        setDocuments((prev) => {
          const newDocs = result.documents;
          const existingIds = new Set(newDocs.map((d) => d.id));
          const filtered = prev.filter((d) => !existingIds.has(d.id));
          return [...newDocs, ...filtered];
        });
        showToast(
          result.count === 1
            ? `Imported "${result.documents[0].name}"`
            : `Successfully imported ${result.count} documents`
        );
        return result.documents;
      } else if (!result.cancelled && result.error) {
        showToast('Import error: ' + result.error);
      }
    } catch (err) {
      showToast('Import cancelled or failed');
    }
    return [];
  };

  // Actions
  const toggleFavorite = async (docId) => {
    const nextStatus = await documentDatabaseService.toggleFavorite(docId);
    setDocuments((prev) =>
      prev.map((doc) => (doc.id === docId ? { ...doc, isFavorite: nextStatus } : doc))
    );
    showToast(nextStatus ? 'Added to favorites' : 'Removed from favorites');
  };

  const renameDocument = async (docId, newName) => {
    if (!newName || !newName.trim()) return;
    const updated = await documentDatabaseService.renameDocument(docId, newName);
    if (updated) {
      setDocuments((prev) =>
        prev.map((doc) => (doc.id === docId ? updated : doc))
      );
      showToast('File renamed successfully');
    }
    closeAllModals();
  };

  const deleteDocument = async (docId) => {
    const target = documents.find((d) => d.id === docId);
    if (target) {
      await documentImportService.removeDocument(target);
      setDocuments((prev) => prev.filter((doc) => doc.id !== docId));
      showToast('Document deleted from private storage');
      closeAllModals();
      return true;
    }
    closeAllModals();
    return false;
  };

  const markDocumentOpened = async (docId) => {
    await documentDatabaseService.markOpened(docId);
    setDocuments((prev) =>
      prev.map((doc) => {
        if (doc.id === docId) {
          return { ...doc, lastOpenedAt: new Date().toISOString() };
        }
        return doc;
      })
    );
  };

  const shareDocument = async (doc) => {
    if (!doc) return;
    if (navigator.share) {
      try {
        await navigator.share({
          title: doc.name,
          text: `Check out ${doc.name} (${doc.size})`,
        });
        showToast('Document shared');
      } catch (err) {
        if (err.name !== 'AbortError') {
          showToast('Sharing cancelled or unavailable');
        }
      }
    } else {
      showToast('Sharing link copied to clipboard');
    }
    setIsActionMenuOpen(false);
  };

  // Modal open/close handlers
  const openActionMenu = (doc) => {
    setActiveDocument(doc);
    setIsActionMenuOpen(true);
  };

  const openInfoModal = (doc) => {
    setActiveDocument(doc || activeDocument);
    setIsActionMenuOpen(false);
    setIsInfoModalOpen(true);
  };

  const openRenameModal = (doc) => {
    setActiveDocument(doc || activeDocument);
    setIsActionMenuOpen(false);
    setIsRenameModalOpen(true);
  };

  const openDeleteModal = (doc) => {
    setActiveDocument(doc || activeDocument);
    setIsActionMenuOpen(false);
    setIsDeleteModalOpen(true);
  };

  const closeAllModals = () => {
    setIsActionMenuOpen(false);
    setIsInfoModalOpen(false);
    setIsRenameModalOpen(false);
    setIsDeleteModalOpen(false);
    setIsExitModalOpen(false);
  };

  const clearPendingViewer = () => {
    setPendingViewerDocId(null);
  };

  // Check if any modal is currently visible
  const hasOpenModal =
    isActionMenuOpen ||
    isInfoModalOpen ||
    isRenameModalOpen ||
    isDeleteModalOpen ||
    isExitModalOpen;

  const value = {
    documents,
    categories,
    recentlyOpened,
    recentlyAdded,
    favorites,
    isDbLoading,
    hasCompletedWelcome,
    completeWelcome,
    activeDocument,
    isActionMenuOpen,
    isInfoModalOpen,
    isRenameModalOpen,
    isDeleteModalOpen,
    isExitModalOpen,
    setIsExitModalOpen,
    hasOpenModal,
    toastMessage,
    showToast,
    toggleFavorite,
    renameDocument,
    deleteDocument,
    markDocumentOpened,
    shareDocument,
    openActionMenu,
    openInfoModal,
    openRenameModal,
    openDeleteModal,
    closeAllModals,
    importDocuments,
    pendingViewerDocId,
    clearPendingViewer,
  };

  return <DocumentContext.Provider value={value}>{children}</DocumentContext.Provider>;
}

export function useDocuments() {
  const context = useContext(DocumentContext);
  if (!context) {
    throw new Error('useDocuments must be used within a DocumentProvider');
  }
  return context;
}
