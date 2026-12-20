import { DocumentBridge } from './DocumentBridge';
import { documentDatabaseService } from './documentDatabaseService';

/**
 * Service to orchestrate document imports between native Android Storage
 * and the local offline database.
 */
class DocumentImportService {
  /**
   * Opens Android native document picker using Storage Access Framework.
   * Copies selected files to app-private storage and saves their metadata.
   */
  async importFromNativePicker() {
    try {
      const result = await DocumentBridge.openDocumentPicker();
      if (result && !result.cancelled && result.documents && result.documents.length > 0) {
        await documentDatabaseService.insertBatch(result.documents);
        return {
          success: true,
          count: result.documents.length,
          documents: result.documents,
        };
      }
      return { success: false, cancelled: true, count: 0, documents: [] };
    } catch (err) {
      console.error('DocumentImportService: Error during picker import', err);
      return { success: false, error: err.message, count: 0, documents: [] };
    }
  }

  /**
   * Processes an incoming document received via ACTION_VIEW or ACTION_SEND.
   * Saves it to the local database and returns the enriched document.
   */
  async processIncomingDocument(docData) {
    if (!docData) return null;
    try {
      await documentDatabaseService.insertDocument(docData);
      return docData;
    } catch (err) {
      console.error('DocumentImportService: Failed to process incoming document', err);
      return null;
    }
  }

  /**
   * Checks if the app was launched by tapping a file from Android's File Manager
   * while the app was closed.
   */
  async checkLaunchDocument() {
    try {
      const result = await DocumentBridge.getInitialDocument();
      if (result && result.document) {
        await documentDatabaseService.insertDocument(result.document);
        return result.document;
      }
      return null;
    } catch (err) {
      console.warn('DocumentImportService: Could not retrieve initial launch document', err);
      return null;
    }
  }

  /**
   * Completely removes a document:
   * 1. Deletes the physical file in app-private storage.
   * 2. Deletes the metadata record from the local database.
   */
  async removeDocument(doc) {
    if (!doc) return;
    try {
      if (doc.path) {
        await DocumentBridge.deleteFile({ path: doc.path });
      }
    } catch (err) {
      console.warn('DocumentImportService: Native file deletion failed or not needed', err);
    }
    await documentDatabaseService.deleteDocument(doc.id);
  }
}

export const documentImportService = new DocumentImportService();
