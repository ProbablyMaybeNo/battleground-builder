import { describe, expect, it } from 'vitest';
import { createDefaultLibrary } from './content';
import { CONTENT_LIBRARY_TOO_LARGE, MAX_CONTENT_LIBRARY_BYTES, parseContentJSON, readContentLibraryFile } from './contentStorage';

const libraryJson = JSON.stringify(createDefaultLibrary());

function padded(bytes: number) {
  return libraryJson + ' '.repeat(bytes - libraryJson.length);
}

function trackedFile(size: number, body = libraryJson) {
  let reads = 0;
  const file = {
    size,
    text: async () => { reads += 1; return body; },
  };
  return { file, reads: () => reads };
}

describe('library JSON import size gate', () => {
  it('rejects a 6 MB file before reading it', async () => {
    const body = padded(6_000_000);
    const real = new File([body], 'library.json', { type: 'application/json' });
    const tracked = trackedFile(real.size, body);
    expect(real.size).toBe(6_000_000);
    const started = performance.now();
    await expect(readContentLibraryFile(tracked.file)).rejects.toThrow(CONTENT_LIBRARY_TOO_LARGE);
    expect(performance.now() - started).toBeLessThan(50);
    expect(tracked.reads()).toBe(0);
  });

  it('rejects a 60 MB file before reading it', async () => {
    const real = new File([new Uint8Array(60_000_000)], 'library.json', { type: 'application/json' });
    let reads = 0;
    const file = { size: real.size, text: async () => { reads += 1; return real.text(); } };
    expect(real.size).toBe(60_000_000);
    const started = performance.now();
    await expect(readContentLibraryFile(file)).rejects.toThrow('Choose a library file under 5 MB.');
    expect(performance.now() - started).toBeLessThan(50);
    expect(reads).toBe(0);
  }, 15_000);

  it('imports a valid library just under 5 MB', async () => {
    const body = padded(4_900_000);
    const file = new File([body], 'library.json', { type: 'application/json' });
    expect(file.size).toBe(4_900_000);
    expect(file.size).toBeLessThanOrEqual(MAX_CONTENT_LIBRARY_BYTES);
    await expect(readContentLibraryFile(file)).resolves.toEqual(parseContentJSON(libraryJson));
  }, 15_000);

  it('accepts a file at the 5 MB limit and refuses one byte over before reading', async () => {
    const atLimit = trackedFile(MAX_CONTENT_LIBRARY_BYTES);
    await expect(readContentLibraryFile(atLimit.file)).resolves.toEqual(parseContentJSON(libraryJson));
    expect(atLimit.reads()).toBe(1);
    const over = trackedFile(MAX_CONTENT_LIBRARY_BYTES + 1);
    await expect(readContentLibraryFile(over.file)).rejects.toThrow(CONTENT_LIBRARY_TOO_LARGE);
    expect(over.reads()).toBe(0);
  });
});
