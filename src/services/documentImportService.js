import { DocumentBridge } from './DocumentBridge';
import { documentDatabaseService } from './documentDatabaseService';
import { fileStorageService } from './fileStorageService';
import {
  buildWebDocumentRecord,
  isDuplicateDocument,
  isSupportedFile,
  validateWebFileSignature,
} from '../utils/documentFileUtils';

/**
 * Service to orchestrate document imports across native Android Storage,
 * cross-app Drag & Drop, Android Sharesheet, and web file drops.
 */
class DocumentImportService {
  /**
   * Filters duplicates against existing records, cleans up redundant native copies,
   * persists web blobs if present, and saves metadata batch.
   */
  async persistWithDeduplication(rawDocs = []) {
    const existingDocs = await documentDatabaseService.getAllDocuments();
    const accepted = [];
    const duplicates = [];

    for (const raw of rawDocs) {
      if (!raw) continue;
      if (isDuplicateDocument(raw, [...existingDocs, ...accepted])) {
        duplicates.push(raw.originalFileName || raw.name || 'Document');
        if (raw.path && !raw._fileBlob) {
          DocumentBridge.deleteFile({ path: raw.path }).catch(() => {});
        }
        if (raw.uri && raw.uri.startsWith('blob:')) {
          try {
            URL.revokeObjectURL(raw.uri);
          } catch {
            // ignore
          }
        }
        continue;
      }

      const { _fileBlob, ...cleanRecord } = raw;
      if (_fileBlob) {
        await fileStorageService.saveFile(cleanRecord.id, _fileBlob);
      }
      accepted.push(cleanRecord);
    }

    if (accepted.length > 0) {
      await documentDatabaseService.insertBatch(accepted);
    }

    return {
      documents: accepted,
      duplicates,
    };
  }

  /**
   * Opens Android native document picker using Storage Access Framework (or browser file picker on web).
   */
  async importFromNativePicker(type = 'all') {
    try {
      const result = await DocumentBridge.openDocumentPicker({ type });
      if (!result || result.cancelled) {
        return { success: false, cancelled: true, count: 0, documents: [], duplicates: [], errors: [] };
      }

      const rawDocs = Array.isArray(result.documents) ? result.documents : [];
      const errors = Array.isArray(result.errors) ? result.errors : [];
      const matchingDocs = rawDocs.filter((doc) => type === 'all' || doc.type === type);
      const mismatchedDocs = rawDocs.filter((doc) => type !== 'all' && doc.type !== type);
      if (mismatchedDocs.length > 0) {
        errors.push(`Only ${type} files can be imported from this category.`);
        mismatchedDocs.forEach((doc) => {
          if (doc.path && !doc.path.startsWith('/web_storage/')) {
            DocumentBridge.deleteFile({ path: doc.path }).catch((error) => {
              console.error('DocumentImportService: Could not remove a file rejected by category filter', error);
            });
          }
          if (doc.uri?.startsWith('blob:')) {
            try {
              URL.revokeObjectURL(doc.uri);
            } catch (error) {
              console.warn('DocumentImportService: Could not release a rejected file preview URL', error);
            }
          }
        });
      }

      const { documents, duplicates } = await this.persistWithDeduplication(matchingDocs);

      return {
        success: documents.length > 0,
        cancelled: false,
        count: documents.length,
        documents,
        duplicates,
        errors,
      };
    } catch (err) {
      console.error('DocumentImportService: Error during picker import', err);
      return {
        success: false,
        cancelled: false,
        error: err.message || 'Failed to pick documents',
        count: 0,
        documents: [],
        duplicates: [],
        errors: [err.message || 'Failed to pick documents'],
      };
    }
  }

  /**
   * Imports files dropped via HTML5 drag & drop (browser / desktop / Chromebook).
   */
  async importFromWebFiles(fileList, onProgress) {
    const files = Array.from(fileList || []);
    if (files.length === 0) {
      return { success: false, count: 0, documents: [], duplicates: [], errors: [] };
    }

    const rawDocs = [];
    const errors = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (typeof onProgress === 'function') {
        onProgress({ current: i + 1, total: files.length, fileName: file.name });
      }

      if (!isSupportedFile(file)) {
        errors.push(`Unsupported file format: ${file.name}`);
        continue;
      }

      const validation = await validateWebFileSignature(file);
      if (!validation.valid) {
        errors.push(validation.reason);
        continue;
      }

      const record = await buildWebDocumentRecord(file);
      rawDocs.push(record);
    }

    const { documents, duplicates } = await this.persistWithDeduplication(rawDocs);
    return {
      success: documents.length > 0,
      count: documents.length,
      documents,
      duplicates,
      errors,
    };
  }

  /**
   * Processes incoming documents received via ACTION_VIEW, ACTION_SEND,
   * ACTION_SEND_MULTIPLE, or native Android Drag & Drop.
   */
  async processIncomingDocuments(rawDocs = [], rawErrors = []) {
    const { documents, duplicates } = await this.persistWithDeduplication(rawDocs);
    return {
      documents,
      duplicates,
      errors: Array.isArray(rawErrors) ? rawErrors : [],
    };
  }

  /**
   * Checks if the app was launched with files via Android File Manager or Sharesheet.
   */
  async checkLaunchDocuments() {
    try {
      const result = await DocumentBridge.getInitialDocument();
      const rawDocs = Array.isArray(result?.documents) && result.documents.length > 0
        ? result.documents
        : result?.document
        ? [result.document]
        : [];
      const rawErrors = Array.isArray(result?.errors) ? result.errors : [];

      if (rawDocs.length === 0 && rawErrors.length === 0) {
        return { documents: [], duplicates: [], errors: [] };
      }

      return await this.processIncomingDocuments(rawDocs, rawErrors);
    } catch (err) {
      console.warn('DocumentImportService: Could not retrieve initial launch documents', err);
      return { documents: [], duplicates: [], errors: [] };
    }
  }

  /**
   * Completely removes a document from app-private storage, IndexedDB, and local DB.
   */
  async removeDocument(doc) {
    if (!doc) return;
    try {
      if (doc.path && !doc.path.startsWith('/web_storage/')) {
        await DocumentBridge.deleteFile({ path: doc.path });
      }
    } catch (err) {
      console.warn('DocumentImportService: Native file deletion failed or not needed', err);
    }
    try {
      if (doc.id) {
        await fileStorageService.deleteFile(doc.id);
      }
    } catch (err) {
      console.warn('DocumentImportService: Blob cache cleanup failed', err);
    }
    await documentDatabaseService.deleteDocument(doc.id);
  }
}

export const documentImportService = new DocumentImportService();
