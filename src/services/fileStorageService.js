/**
 * Persistent File Blob Storage Service using IndexedDB with in-memory caching.
 * Ensures user-imported documents remain viewable across page refreshes.
 */

const DB_NAME = 'pdf_reader_file_store';
const STORE_NAME = 'blobs';
const memoryCache = new Map();

function openDatabase() {
  return new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      try {
        request.result.createObjectStore(STORE_NAME);
      } catch (e) {}
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
  });
}

export const fileStorageService = {
  async saveFile(id, fileOrBlob) {
    if (!id || !fileOrBlob) return;
    memoryCache.set(id, fileOrBlob);

    try {
      const db = await openDatabase();
      if (!db) return;
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(fileOrBlob, id);
    } catch (e) {
      console.warn('fileStorageService.saveFile error:', e);
    }
  },

  async getFile(id) {
    if (!id) return null;
    if (memoryCache.has(id)) {
      return memoryCache.get(id);
    }

    try {
      const db = await openDatabase();
      if (!db) return null;
      return new Promise((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(id);
        req.onsuccess = () => {
          const result = req.result;
          if (result) {
            memoryCache.set(id, result);
          }
          resolve(result || null);
        };
        req.onerror = () => resolve(null);
      });
    } catch (e) {
      return null;
    }
  },

  async getFileUrl(id) {
    const file = await this.getFile(id);
    if (!file) return null;
    return URL.createObjectURL(file);
  },

  async deleteFile(id) {
    if (!id) return;
    memoryCache.delete(id);
    try {
      const db = await openDatabase();
      if (!db) return;
      await new Promise((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    } catch (e) {
      console.warn('fileStorageService.deleteFile error:', e);
    }
  },
};
