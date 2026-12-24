import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, useRef } from 'react';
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

  // Drag & Drop and Import Progress / Feedback state
  const [dragState, setDragState] = useState({
    active: false,
    supported: true,
    source: null,
    itemCount: 0,
  });

  const [importState, setImportState] = useState({
    isImporting: false,
    message: '',
    progressCount: 0,
    totalCount: 0,
    feedback: null,
  });

  // Toast notification state
  const [toastMessage, setToastMessage] = useState(null);
  const toastTimerRef = useRef(null);
  const feedbackTimerRef = useRef(null);

  const showToast = useCallback((message) => {
    if (!message) return;
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToastMessage(message);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage((current) => (current === message ? null : current));
    }, 3200);
  }, []);

  const clearImportFeedback = useCallback(() => {
    if (feedbackTimerRef.current) {
      clearTimeout(feedbackTimerRef.current);
    }
    setImportState((prev) => ({ ...prev, feedback: null }));
  }, []);

  const applyImportOutcome = useCallback(
    ({ documents: importedDocs = [], duplicates = [], errors = [] }) => {
      if (importedDocs.length > 0) {
        setDocuments((prev) => {
          const existingIds = new Set(importedDocs.map((d) => d.id));
          const filtered = prev.filter((d) => !existingIds.has(d.id));
          return [...importedDocs, ...filtered];
        });
      }

      let feedback = null;
      const notes = [];
      if (duplicates.length > 0) {
        notes.push(
          duplicates.length === 1
            ? `Skipped duplicate "${duplicates[0]}"`
            : `Skipped ${duplicates.length} duplicate files`
        );
      }
      if (errors.length > 0) {
        notes.push(errors[0]);
      }

      if (importedDocs.length > 0) {
        const title =
          importedDocs.length === 1
            ? `Imported "${importedDocs[0].name}"`
            : `Successfully imported ${importedDocs.length} documents`;
        feedback = {
          type: errors.length > 0 ? 'info' : 'success',
          title,
          detail: notes.join(' · '),
          timestamp: Date.now(),
        };
        showToast(notes.length > 0 ? `${title} (${notes[0]})` : title);
      } else if (errors.length > 0) {
        const title = errors[0];
        const detail =
          errors.length > 1
            ? `${errors.length} files could not be imported.`
            : duplicates.length > 0
            ? notes[0]
            : 'Supported: PDF, Word, Excel, PowerPoint, and images.';
        feedback = {
          type: 'error',
          title,
          detail,
          timestamp: Date.now(),
        };
        showToast(title);
      } else if (duplicates.length > 0) {
        const title =
          duplicates.length === 1
            ? `"${duplicates[0]}" is already in Docora`
            : `All ${duplicates.length} files are already in Docora`;
        feedback = {
          type: 'info',
          title,
          detail: 'Duplicate imports are skipped automatically.',
          timestamp: Date.now(),
        };
        showToast(title);
      }

      setImportState({
        isImporting: false,
        message: '',
        progressCount: 0,
        totalCount: 0,
        feedback,
      });

      if (feedback) {
        if (feedbackTimerRef.current) {
          clearTimeout(feedbackTimerRef.current);
        }
        feedbackTimerRef.current = setTimeout(() => {
          setImportState((prev) =>
            prev.feedback?.timestamp === feedback.timestamp ? { ...prev, feedback: null } : prev
          );
        }, 5500);
      }
    },
    [showToast]
  );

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

  // 2. Cold-start incoming document check (ACTION_VIEW, ACTION_SEND, ACTION_SEND_MULTIPLE)
  useEffect(() => {
    async function checkColdStart() {
      try {
        const outcome = await documentImportService.checkLaunchDocuments();
        if (outcome.documents.length > 0 || outcome.duplicates.length > 0 || outcome.errors.length > 0) {
          applyImportOutcome(outcome);
          if (outcome.documents.length === 1) {
            setPendingViewerDocId(outcome.documents[0].id);
          }
        }
      } catch (err) {
        console.warn('Cold start check failed', err);
      }
    }
    checkColdStart();
  }, [applyImportOutcome]);

  // 3. Native listeners for Incoming Intents & Cross-App Drag-and-Drop
  useEffect(() => {
    const handles = [];

    async function registerNativeListeners() {
      try {
        const incomingHandle = await DocumentBridge.addListener('incomingDocuments', async (payload) => {
          if (!payload) return;
          const rawDocs = Array.isArray(payload.documents) ? payload.documents : [];
          const rawErrors = Array.isArray(payload.errors) ? payload.errors : [];
          const outcome = await documentImportService.processIncomingDocuments(rawDocs, rawErrors);
          applyImportOutcome(outcome);
          if (outcome.documents.length === 1) {
            setPendingViewerDocId(outcome.documents[0].id);
          }
        });
        handles.push(incomingHandle);

        const dragStateHandle = await DocumentBridge.addListener('dragStateChange', (payload) => {
          if (!payload) return;
          const phase = payload.phase;
          if (phase === 'started' || phase === 'entered') {
            setDragState({
              active: true,
              supported: payload.supported !== false,
              source: 'native',
              itemCount: payload.itemCount || 0,
            });
          } else if (phase === 'importing') {
            setDragState({ active: false, supported: true, source: null, itemCount: 0 });
            setImportState((prev) => ({
              ...prev,
              isImporting: true,
              message:
                payload.itemCount > 1
                  ? `Importing ${payload.itemCount} dropped files...`
                  : 'Importing dropped document...',
              progressCount: 0,
              totalCount: payload.itemCount || 1,
            }));
          } else if (phase === 'exited' || phase === 'ended') {
            setDragState((prev) =>
              prev.source === 'native' ? { active: false, supported: true, source: null, itemCount: 0 } : prev
            );
          }
        });
        handles.push(dragStateHandle);

        const dragDropHandle = await DocumentBridge.addListener('dragDropResult', async (payload) => {
          setDragState({ active: false, supported: true, source: null, itemCount: 0 });
          if (!payload) {
            setImportState((prev) => ({ ...prev, isImporting: false }));
            return;
          }
          const rawDocs = Array.isArray(payload.documents) ? payload.documents : [];
          const rawErrors = Array.isArray(payload.errors) ? payload.errors : [];
          const outcome = await documentImportService.processIncomingDocuments(rawDocs, rawErrors);
          applyImportOutcome(outcome);
        });
        handles.push(dragDropHandle);
      } catch {
        console.info('DocumentBridge native listeners skipped (web mode).');
      }
    }

    registerNativeListeners();

    return () => {
      handles.forEach((handle) => {
        if (handle && typeof handle.remove === 'function') {
          handle.remove();
        }
      });
    };
  }, [applyImportOutcome]);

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
  const importDocuments = async (requestedType = 'all') => {
    const type = typeof requestedType === 'string' ? requestedType : 'all';
    const categoryName = {
      all: 'documents',
      pdf: 'PDF files',
      word: 'Word files',
      excel: 'Excel files',
      ppt: 'PowerPoint files',
      image: 'images',
    }[type];

    setImportState((prev) => ({
      ...prev,
      isImporting: true,
      message: `Selecting ${categoryName || 'files'}...`,
      progressCount: 0,
      totalCount: 0,
    }));

    try {
      const result = await documentImportService.importFromNativePicker(type);
      if (result.cancelled) {
        setImportState((prev) => ({ ...prev, isImporting: false, message: '' }));
        return [];
      }
      applyImportOutcome(result);
      return result.documents;
    } catch (err) {
      applyImportOutcome({
        documents: [],
        duplicates: [],
        errors: [err?.message || 'Import cancelled or failed'],
      });
    }
    return [];
  };

  // Import files dropped via HTML5 drag & drop
  const importDroppedFiles = useCallback(
    async (fileList) => {
      const files = Array.from(fileList || []);
      if (files.length === 0) return [];

      setDragState({ active: false, supported: true, source: null, itemCount: 0 });
      setImportState((prev) => ({
        ...prev,
        isImporting: true,
        message: files.length === 1 ? `Importing "${files[0].name}"...` : `Importing ${files.length} files...`,
        progressCount: 0,
        totalCount: files.length,
      }));

      try {
        const result = await documentImportService.importFromWebFiles(files, ({ current, total, fileName }) => {
          setImportState((prev) => ({
            ...prev,
            isImporting: true,
            message: total > 1 ? `Importing ${current} of ${total}: ${fileName}` : `Importing "${fileName}"...`,
            progressCount: current,
            totalCount: total,
          }));
        });
        applyImportOutcome(result);
        return result.documents;
      } catch (err) {
        applyImportOutcome({
          documents: [],
          duplicates: [],
          errors: [err?.message || 'Failed to import dropped files'],
        });
        return [];
      }
    },
    [applyImportOutcome]
  );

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
      setDocuments((prev) => prev.map((doc) => (doc.id === docId ? updated : doc)));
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
    dragState,
    setDragState,
    importState,
    clearImportFeedback,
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
    importDroppedFiles,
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
