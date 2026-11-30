import { createDefaultLibrary, validateContentDocument as validateDomainContentDocument, type ContentDocument, type StatDefinition, type UnitProfile, type Team } from './content';

export type { ContentDocument, StatDefinition, UnitProfile, Team };

const emptyContent = (): ContentDocument => createDefaultLibrary();
export const createEmptyContent = emptyContent;

export function validateContentDocument(value: unknown): ContentDocument {
  // A missing profile stat stays missing. The library shows that stat's minimum until
  // a designer saves a value. Persisting the minimum here would look like a use and
  // block deleting a stat nobody assigned.
  return validateDomainContentDocument(value);
}

function database(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('nexus.content.v1', 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains('content')) request.result.createObjectStore('content', { keyPath: 'id' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(new Error('Saved content storage could not be opened.'));
  });
}

export async function readContent(): Promise<ContentDocument> {
  const db = await database();
  try {
    return await new Promise<ContentDocument>((resolve, reject) => {
      const request = db.transaction('content').objectStore('content').get('library');
      request.onsuccess = () => {
        try { resolve(request.result ? validateContentDocument(request.result.document) : emptyContent()); }
        catch (error) { reject(error); }
      };
      request.onerror = () => reject(new Error('Saved content could not be read.'));
    });
  } finally { db.close(); }
}

export async function saveContent(document: ContentDocument): Promise<ContentDocument> {
  const validated = validateContentDocument(document);
  const db = await database();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction('content', 'readwrite');
      transaction.objectStore('content').put({ id: 'library', document: validated, savedAt: new Date().toISOString() });
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(new Error('Unable to save content. Export a copy to keep your work.'));
      transaction.onabort = () => reject(new Error('Content save was interrupted.'));
    });
    return validated;
  } finally { db.close(); }
}

export function parseContentJSON(raw: string): ContentDocument {
  let value: unknown;
  try { value = JSON.parse(raw); }
  catch { throw new Error('That file is not valid JSON.'); }
  return validateContentDocument(value);
}

export function downloadContent(value: ContentDocument): void {
  const url = URL.createObjectURL(new Blob([JSON.stringify(validateContentDocument(value), null, 2)], { type: 'application/json' }));
  const anchor = globalThis.document.createElement('a');
  anchor.href = url;
  anchor.download = 'battleground-builder-library.json';
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
