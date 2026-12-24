/**
 * Shared validation, magic-byte inspection, hashing, and deduplication utilities
 * for document imports across SAF, Drag & Drop, and Android Sharesheet.
 */

export const SUPPORTED_EXTENSIONS = new Set([
  'pdf',
  'doc',
  'docx',
  'xls',
  'xlsx',
  'ppt',
  'pptx',
  'jpg',
  'jpeg',
  'png',
  'webp',
  'gif',
]);

export const SUPPORTED_MIME_ACCEPT = [
  '.pdf',
  '.doc',
  '.docx',
  '.xls',
  '.xlsx',
  '.ppt',
  '.pptx',
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.gif',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
].join(',');

export const CATEGORY_MIME_ACCEPT = {
  all: SUPPORTED_MIME_ACCEPT,
  pdf: '.pdf,application/pdf',
  word: '.doc,.docx,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  excel: '.xls,.xlsx,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ppt: '.ppt,.pptx,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation',
  image: 'image/*,.jpg,.jpeg,.png,.webp,.gif',
};

const SUPPORTED_MIME_SET = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
]);

export function getExtension(filename = '') {
  const parts = String(filename).split('.');
  return parts.length > 1 ? parts.pop().toLowerCase().trim() : '';
}

export function isSupportedFile(file) {
  if (!file) return false;
  const ext = getExtension(file.name);
  if (ext && SUPPORTED_EXTENSIONS.has(ext)) {
    return true;
  }
  const mime = (file.type || '').toLowerCase().trim();
  return Boolean(mime && SUPPORTED_MIME_SET.has(mime));
}

export function resolveCategoryAndFormat(filename, mimeType = '') {
  const ext = getExtension(filename);
  const mime = (mimeType || '').toLowerCase();

  let type = 'file';
  let format = ext ? ext.toUpperCase() : 'DOC';

  if (ext === 'pdf' || mime.includes('pdf')) {
    type = 'pdf';
    format = 'PDF';
  } else if (['doc', 'docx'].includes(ext) || mime.includes('word')) {
    type = 'word';
    format = ext ? ext.toUpperCase() : mime.includes('openxmlformats') ? 'DOCX' : 'DOC';
  } else if (['xls', 'xlsx'].includes(ext) || mime.includes('spreadsheet') || mime.includes('excel')) {
    type = 'excel';
    format = ext ? ext.toUpperCase() : mime.includes('openxmlformats') ? 'XLSX' : 'XLS';
  } else if (['ppt', 'pptx'].includes(ext) || mime.includes('presentation') || mime.includes('powerpoint')) {
    type = 'ppt';
    format = ext ? ext.toUpperCase() : mime.includes('openxmlformats') ? 'PPTX' : 'PPT';
  } else if (['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(ext) || mime.startsWith('image/')) {
    type = 'image';
    format = ext ? ext.toUpperCase() : (mime.split('/')[1] || 'IMG').toUpperCase();
  }

  return { ext, type, format };
}

export function formatFileSize(bytes) {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const exp = Math.floor(Math.log(bytes) / Math.log(1024));
  const pre = 'KMGTPE'[exp - 1];
  return `${(bytes / Math.pow(1024, exp)).toFixed(1)} ${pre}B`;
}

export async function validateWebFileSignature(file) {
  if (!file || typeof file.size !== 'number' || file.size <= 0) {
    return { valid: false, reason: `File is empty or corrupted: ${file?.name || 'Unknown'}` };
  }

  const ext = getExtension(file.name);
  try {
    const slice = file.slice(0, 1024);
    const buffer = await slice.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    if (bytes.length === 0) {
      return { valid: false, reason: `File is empty or unreadable: ${file.name}` };
    }

    if (ext === 'pdf') {
      const text = new TextDecoder('ascii', { fatal: false }).decode(bytes);
      if (!text.includes('%PDF-')) {
        return { valid: false, reason: `File appears corrupted or not a valid PDF: ${file.name}` };
      }
    } else if (ext === 'docx' || ext === 'xlsx' || ext === 'pptx') {
      const isZip = bytes.length >= 2 && bytes[0] === 0x50 && bytes[1] === 0x4b;
      const isOle2 =
        bytes.length >= 4 &&
        bytes[0] === 0xd0 &&
        bytes[1] === 0xcf &&
        bytes[2] === 0x11 &&
        bytes[3] === 0xe0;
      if (!isZip && !isOle2) {
        return { valid: false, reason: `File appears corrupted or invalid: ${file.name}` };
      }
    } else if (ext === 'png') {
      const ok =
        bytes.length >= 8 &&
        bytes[0] === 0x89 &&
        bytes[1] === 0x50 &&
        bytes[2] === 0x4e &&
        bytes[3] === 0x47;
      if (!ok) {
        return { valid: false, reason: `Image appears corrupted: ${file.name}` };
      }
    } else if (ext === 'jpg' || ext === 'jpeg') {
      const ok = bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
      if (!ok) {
        return { valid: false, reason: `Image appears corrupted: ${file.name}` };
      }
    } else if (ext === 'webp') {
      const ok =
        bytes.length >= 12 &&
        bytes[0] === 0x52 &&
        bytes[1] === 0x49 &&
        bytes[2] === 0x46 &&
        bytes[3] === 0x46 &&
        bytes[8] === 0x57 &&
        bytes[9] === 0x45 &&
        bytes[10] === 0x42 &&
        bytes[11] === 0x50;
      if (!ok) {
        return { valid: false, reason: `Image appears corrupted: ${file.name}` };
      }
    } else if (ext === 'gif') {
      const sig = new TextDecoder('ascii', { fatal: false }).decode(bytes.subarray(0, 6));
      if (sig !== 'GIF87a' && sig !== 'GIF89a') {
        return { valid: false, reason: `Image appears corrupted: ${file.name}` };
      }
    }

    return { valid: true };
  } catch {
    return { valid: false, reason: `Could not read file: ${file.name}` };
  }
}

export async function computeFileHash(file) {
  try {
    if (!file || typeof crypto === 'undefined' || !crypto.subtle) {
      return null;
    }
    const buffer = await file.arrayBuffer();
    const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  } catch {
    return null;
  }
}

export async function buildWebDocumentRecord(file) {
  const { type, format } = resolveCategoryAndFormat(file.name, file.type);
  const contentHash = await computeFileHash(file);
  const now = new Date();
  const docId = `doc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  return {
    id: docId,
    name: file.name,
    originalFileName: file.name,
    type,
    format,
    mimeType: file.type || 'application/octet-stream',
    size: formatFileSize(file.size),
    sizeBytes: file.size,
    ...(contentHash ? { contentHash } : {}),
    date: now.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }),
    createdAt: now.toISOString(),
    lastOpenedAt: now.toISOString(),
    isFavorite: false,
    path: `/web_storage/${docId}/${file.name}`,
    uri: URL.createObjectURL(file),
    isImported: true,
    _fileBlob: file,
  };
}

export function isDuplicateDocument(candidate, existingDocs = []) {
  if (!candidate || !Array.isArray(existingDocs) || existingDocs.length === 0) {
    return false;
  }

  const candidateHash = candidate.contentHash || null;
  const candidateName = (candidate.originalFileName || candidate.name || '').trim().toLowerCase();
  const candidateSize = Number(candidate.sizeBytes || 0);

  return existingDocs.some((existing) => {
    if (!existing) return false;
    if (candidateHash && existing.contentHash && candidateHash === existing.contentHash) {
      return true;
    }
    const existingName = (existing.originalFileName || existing.name || '').trim().toLowerCase();
    const existingSize = Number(existing.sizeBytes || 0);
    return (
      candidateName &&
      existingName &&
      candidateName === existingName &&
      candidateSize > 0 &&
      existingSize === candidateSize
    );
  });
}
