import { registerPlugin } from '@capacitor/core';
import {
  CATEGORY_MIME_ACCEPT,
  buildWebDocumentRecord,
  isSupportedFile,
  validateWebFileSignature,
} from '../utils/documentFileUtils';

class DocumentBridgeWebFallback {
  async getInitialDocument() {
    return { document: null, documents: [], errors: [] };
  }

  async openDocumentPicker({ type = 'all' } = {}) {
    const accept = CATEGORY_MIME_ACCEPT[type];
    if (!accept) {
      throw new Error(`Unsupported document category: ${type}`);
    }

    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.multiple = true;
      input.accept = accept;

      input.onchange = async (e) => {
        const files = Array.from(e.target.files || []);
        if (files.length === 0) {
          resolve({ documents: [], errors: [], cancelled: true });
          return;
        }

        const documents = [];
        const errors = [];

        for (const file of files) {
          if (!isSupportedFile(file)) {
            errors.push(`Unsupported file format: ${file.name}`);
            continue;
          }
          const check = await validateWebFileSignature(file);
          if (!check.valid) {
            errors.push(check.reason);
            continue;
          }
          const record = await buildWebDocumentRecord(file);
          documents.push(record);
        }

        resolve({ documents, errors, cancelled: false });
      };

      input.oncancel = () => {
        resolve({ documents: [], errors: [], cancelled: true });
      };

      input.click();
    });
  }

  async importUri() {
    return { document: null };
  }

  async deleteFile() {
    return { deleted: true };
  }

  async exitApp() {
    console.info('DocumentBridge: exitApp called (web simulation)');
    return { success: true };
  }

  async minimizeApp() {
    console.info('DocumentBridge: minimizeApp called (web simulation)');
    return { success: true };
  }

  addListener() {
    return {
      remove: async () => {},
    };
  }
}

export const DocumentBridge = registerPlugin('DocumentBridge', {
  web: () => new DocumentBridgeWebFallback(),
});
