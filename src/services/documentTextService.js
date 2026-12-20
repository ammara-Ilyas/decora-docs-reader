import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.min.mjs';
import pdfWorker from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import * as XLSX from 'xlsx';
import mammoth from 'mammoth';
import JSZip from 'jszip';
import { Capacitor } from '@capacitor/core';
import { fileStorageService } from './fileStorageService';

pdfjs.GlobalWorkerOptions.workerSrc = pdfWorker;

// Return separate sections so PDF results retain their page numbers.
export async function extractDocumentText(doc) {
  const format = (doc.format || doc.type || '').toLowerCase();
  const supported = ['pdf', 'docx', 'xlsx', 'xls', 'csv', 'pptx'];
  if (!supported.includes(format)) return [];
  const blob = doc.isImported ? await fileStorageService.getFile(doc.id) : null;
  let buffer;
  if (blob) buffer = await blob.arrayBuffer();
  else {
    const raw = doc.path || doc.uri;
    if (!raw) return [];
    const url =
      Capacitor.isNativePlatform() || raw.startsWith('file://')
        ? Capacitor.convertFileSrc(raw)
        : raw;
    const response = await fetch(url);
    if (!response.ok) throw new Error('Could not read document');
    buffer = await response.arrayBuffer();
  }
  if (format === 'pdf') {
    const task = pdfjs.getDocument({ data: new Uint8Array(buffer) });
    try {
      const pdf = await task.promise;
      const sections = [];
      for (let page = 1; page <= pdf.numPages; page++) {
        const content = await (await pdf.getPage(page)).getTextContent();
        sections.push({ page, text: content.items.map((item) => item.str || '').join(' ') });
      }
      return sections;
    } finally { await task.destroy(); }
  }
  if (format === 'docx') {
    const result = await mammoth.extractRawText({ arrayBuffer: buffer });
    return [{ text: result.value }];
  }
  if (format === 'pptx') {
    const zip = await JSZip.loadAsync(buffer);
    const names = Object.keys(zip.files).filter((name) => /^ppt\/slides\/slide\d+\.xml$/.test(name))
      .sort((a, b) => Number(a.match(/slide(\d+)/)[1]) - Number(b.match(/slide(\d+)/)[1]));
    return Promise.all(names.map(async (name, index) => {
      const xml = new DOMParser().parseFromString(await zip.files[name].async('text'), 'application/xml');
      return { page: index + 1, text: Array.from(xml.getElementsByTagName('*')).filter((node) => node.localName === 't').map((node) => node.textContent).join(' ') };
    }));
  }
  const workbook = XLSX.read(buffer, { type: 'array' });
  return workbook.SheetNames.map((name, index) => ({ page: index + 1, text: XLSX.utils.sheet_to_json(workbook.Sheets[name], { header: 1, defval: '' }).map((row) => row.join(' ')).join(' ') }));
}

export function findTextMatches(sections, query) {
  const needle = query.trim().toLocaleLowerCase();
  if (!needle) return [];
  const matches = [];
  for (const section of sections) {
    const text = section.text || '';
    const lower = text.toLocaleLowerCase();
    let index = 0;
    while ((index = lower.indexOf(needle, index)) !== -1) {
      matches.push({ page: section.page, offset: index, snippet: text.slice(Math.max(0, index - 45), index + needle.length + 65).replace(/\s+/g, ' ').trim() });
      index += needle.length;
    }
  }
  return matches;
}
