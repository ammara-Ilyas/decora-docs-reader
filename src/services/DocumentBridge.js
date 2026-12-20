import { registerPlugin } from '@capacitor/core';
import { fileStorageService } from './fileStorageService';

class DocumentBridgeWebFallback {
  async getInitialDocument() {
    return { document: null };
  }

  async openDocumentPicker() {
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.multiple = true;
      input.accept = '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation,image/jpeg,image/png';

      input.onchange = async (e) => {
        const files = Array.from(e.target.files || []);
        if (files.length === 0) {
          resolve({ documents: [], cancelled: true });
          return;
        }

        const documents = files.map((file) => {
          const name = file.name;
          const ext = name.includes('.') ? name.split('.').pop().toLowerCase() : '';
          let type = 'file';
          let format = ext.toUpperCase() || 'DOC';

          if (ext === 'pdf' || file.type.includes('pdf')) {
            type = 'pdf';
            format = 'PDF';
          } else if (['doc', 'docx'].includes(ext) || file.type.includes('word')) {
            type = 'word';
            format = ext.toUpperCase();
          } else if (['xls', 'xlsx'].includes(ext) || file.type.includes('spreadsheet') || file.type.includes('excel')) {
            type = 'excel';
            format = ext.toUpperCase();
          } else if (['ppt', 'pptx'].includes(ext) || file.type.includes('presentation') || file.type.includes('powerpoint')) {
            type = 'ppt';
            format = ext.toUpperCase();
          } else if (['jpg', 'jpeg', 'png'].includes(ext) || file.type.startsWith('image/')) {
            type = 'image';
            format = ext.toUpperCase();
          }

          const formatSize = (bytes) => {
            if (bytes < 1024) return bytes + ' B';
            const exp = Math.floor(Math.log(bytes) / Math.log(1024));
            const pre = 'KMGTPE'[exp - 1];
            return (bytes / Math.pow(1024, exp)).toFixed(1) + ' ' + pre + 'B';
          };

          const now = new Date();
          const docId = 'doc_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6);
          fileStorageService.saveFile(docId, file);

          return {
            id: docId,
            name: name,
            originalFileName: name,
            type: type,
            format: format,
            mimeType: file.type || 'application/octet-stream',
            size: formatSize(file.size),
            sizeBytes: file.size,
            date: now.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }),
            createdAt: now.toISOString(),
            lastOpenedAt: now.toISOString(),
            isFavorite: false,
            path: '/web_storage/' + name,
            uri: URL.createObjectURL(file),
            isImported: true,
          };
        });

        resolve({ documents, cancelled: false });
      };

      input.oncancel = () => {
        resolve({ documents: [], cancelled: true });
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
