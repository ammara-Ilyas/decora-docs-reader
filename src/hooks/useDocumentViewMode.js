import { useState, useCallback } from 'react';

const VIEW_STORAGE_KEY = 'decora-document-view';
const LEGACY_VIEW_STORAGE_KEY = 'docora-document-view';

export function useDocumentViewMode() {
  const [viewMode, setViewMode] = useState(() => {
    try {
      const savedView =
        localStorage.getItem(VIEW_STORAGE_KEY) ||
        localStorage.getItem(LEGACY_VIEW_STORAGE_KEY);
      return savedView === 'list' ? 'list' : 'grid';
    } catch {
      return 'grid';
    }
  });

  const handleViewModeChange = useCallback((nextMode) => {
    setViewMode(nextMode);
    try {
      localStorage.setItem(VIEW_STORAGE_KEY, nextMode);
      localStorage.removeItem(LEGACY_VIEW_STORAGE_KEY);
    } catch {
      // ignore storage quota / privacy mode errors
    }
  }, []);

  return [viewMode, handleViewModeChange];
}

export function sortDocumentList(docs, sortBy, recentField = 'createdAt') {
  if (!Array.isArray(docs)) return [];
  return [...docs].sort((a, b) => {
    if (sortBy === 'name') {
      return (a.name || '').localeCompare(b.name || '');
    }
    if (sortBy === 'size') {
      const parseSize = (doc) => {
        if (typeof doc.sizeBytes === 'number' && doc.sizeBytes > 0) {
          return doc.sizeBytes;
        }
        const s = String(doc.size || '0');
        const num = parseFloat(s) || 0;
        if (s.includes('GB')) return num * 1024 * 1024 * 1024;
        if (s.includes('MB')) return num * 1024 * 1024;
        if (s.includes('KB')) return num * 1024;
        return num;
      };
      return parseSize(b) - parseSize(a);
    }
    const aDate = new Date(a[recentField] || a.createdAt || 0).getTime();
    const bDate = new Date(b[recentField] || b.createdAt || 0).getTime();
    return bDate - aDate;
  });
}
