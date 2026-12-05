import { createDefaultLibrary, validateContentDocument as validateDomainContentDocument, type ContentDocument, type StatDefinition, type UnitProfile, type Team } from './content';

export type { ContentDocument, StatDefinition, UnitProfile, Team };

const emptyContent = (): ContentDocument => createDefaultLibrary();
export const createEmptyContent = emptyContent;

export function validateContentDocument(value: unknown): ContentDocument {
  const checked = validateDomainContentDocument(value);
  // Keep every profile complete when a stat is added in an older or hand-authored file.
  // The value is persisted on the next save, so the editor never displays an untracked fallback.
  return {
    ...checked,
    profiles: checked.profiles.map(profile => ({
      ...profile,
      stats: Object.fromEntries(checked.stats.map(stat => [stat.id, profile.stats[stat.id] ?? stat.min])),
    })),
  };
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

/** Same 5 MB ceiling as board files, battle setups, and game-system packages. */
export const MAX_CONTENT_LIBRARY_BYTES = 5_000_000;
export const CONTENT_LIBRARY_TOO_LARGE = 'Choose a library file under 5 MB.';

export function parseContentJSON(raw: string): ContentDocument {
  let value: unknown;
  try { value = JSON.parse(raw); }
  catch { throw new Error('That file is not valid JSON.'); }
  return validateContentDocument(value);
}

/** Read a library file, refusing anything over the 5 MB gate before the bytes are read or parsed. */
export async function readContentLibraryFile(file: { size: number; text(): Promise<string> }): Promise<ContentDocument> {
  if (file.size > MAX_CONTENT_LIBRARY_BYTES) throw new Error(CONTENT_LIBRARY_TOO_LARGE);
  return parseContentJSON(await file.text());
}

export function downloadContent(value: ContentDocument): void {
  const url = URL.createObjectURL(new Blob([JSON.stringify(validateContentDocument(value), null, 2)], { type: 'application/json' }));
  const anchor = globalThis.document.createElement('a');
  anchor.href = url;
  anchor.download = 'battleground-builder-library.json';
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
