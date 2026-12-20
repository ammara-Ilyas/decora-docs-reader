const DB_KEY = 'all_docs_database_records_v6';

/**
 * Local Document Metadata Database Service
 * Provides persistent offline document storage and indexing.
 * Pure dynamic storage: Only stores documents explicitly imported or opened
 * by the user. Zero hardcoded or dummy files.
 */
class DocumentDatabaseService {
  constructor() {
    this.storageKey = DB_KEY;
  }

  /**
   * Retrieves all document records from the local database.
   * If empty, returns an empty array.
   */
  async getAllDocuments() {
    try {
      // Purge legacy storage keys that had old dummy/mock records
      localStorage.removeItem('all_docs_database_records');
      localStorage.removeItem('all_docs_database_records_v2');
      localStorage.removeItem('all_docs_database_records_v3');
      localStorage.removeItem('all_docs_database_records_v4');
      localStorage.removeItem('all_docs_database_records_v5');

      const data = localStorage.getItem(this.storageKey);
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed) && parsed.length > 0) {
          // Filter out any legacy dummy/mock documents
          const userOnlyDocs = parsed.filter(
            (d) =>
              !d.id.startsWith('asset-') &&
              !d.id.startsWith('sample-') &&
              !d.id.startsWith('doc-sample') &&
              d.name !== 'Portfolio.pdf' &&
              d.name !== 'quick-start-guide.pdf' &&
              !d.name.includes('RESULT GAZETTE') &&
              !d.name.includes('Noventex-CRM-ERP')
          );

          // Strict deduplication by normalized id or path
          const seen = new Set();
          const finalDocs = [];
          for (const doc of userOnlyDocs) {
            const key = (doc.id || doc.path || doc.name).toLowerCase().trim();
            if (!seen.has(key)) {
              seen.add(key);
              finalDocs.push(doc);
            }
          }

          this.saveAll(finalDocs);
          return finalDocs;
        }
      }
    } catch (e) {
      console.warn('DocumentDatabaseService: Error reading from storage', e);
    }

    // Default initialization is completely empty - zero hardcoded documents
    this.saveAll([]);
    return [];
  }

  /**
   * Internal helper to persist the array.
   */
  saveAll(documents) {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(documents));
    } catch (e) {
      console.error('DocumentDatabaseService: Failed to persist records', e);
    }
  }

  /**
   * Inserts or updates a document record.
   * Handles duplicate detection and safe indexing.
   */
  async insertDocument(document) {
    const list = await this.getAllDocuments();
    
    // Check if duplicate ID exists
    const existingIndex = list.findIndex((d) => d.id === document.id);
    if (existingIndex !== -1) {
      list[existingIndex] = { ...list[existingIndex], ...document };
    } else {
      list.unshift(document); // Insert at beginning of list (recently added)
    }

    this.saveAll(list);
    return document;
  }

  /**
   * Inserts multiple documents in a single batch.
   */
  async insertBatch(documents) {
    if (!documents || documents.length === 0) return [];
    const list = await this.getAllDocuments();

    for (const doc of documents) {
      const existingIdx = list.findIndex((d) => d.id === doc.id || (d.path && d.path === doc.path));
      if (existingIdx !== -1) {
        list[existingIdx] = { ...list[existingIdx], ...doc };
      } else {
        list.unshift(doc);
      }
    }

    this.saveAll(list);
    return list;
  }

  /**
   * Renames a document record by ID.
   */
  async renameDocument(id, newName) {
    const list = await this.getAllDocuments();
    const updated = list.map((doc) => {
      if (doc.id === id) {
        const parts = doc.name.split('.');
        const ext = parts.length > 1 ? '.' + parts.pop() : '';
        const cleanedName = newName.endsWith(ext) ? newName : `${newName}${ext}`;
        return { ...doc, name: cleanedName };
      }
      return doc;
    });

    this.saveAll(updated);
    return updated.find((d) => d.id === id);
  }

  /**
   * Deletes a document record by ID.
   */
  async deleteDocument(id) {
    const list = await this.getAllDocuments();
    const target = list.find((d) => d.id === id);
    const filtered = list.filter((doc) => doc.id !== id);
    this.saveAll(filtered);
    return target;
  }

  /**
   * Toggles the favorite status for a document.
   */
  async toggleFavorite(id) {
    const list = await this.getAllDocuments();
    let nextStatus = false;
    const updated = list.map((doc) => {
      if (doc.id === id) {
        nextStatus = !doc.isFavorite;
        return { ...doc, isFavorite: nextStatus };
      }
      return doc;
    });

    this.saveAll(updated);
    return nextStatus;
  }

  /**
   * Marks a document as opened and updates lastOpenedAt timestamp.
   */
  async markOpened(id) {
    const list = await this.getAllDocuments();
    const updated = list.map((doc) => {
      if (doc.id === id) {
        return { ...doc, lastOpenedAt: new Date().toISOString() };
      }
      return doc;
    });

    this.saveAll(updated);
  }
}

export const documentDatabaseService = new DocumentDatabaseService();
