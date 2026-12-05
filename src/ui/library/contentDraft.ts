/** Library writes live outside the panel so leaving it cannot cancel one. They are serialised, latest wins. */
import { saveContent, type ContentDocument } from '../../simulation/contentStorage';

let sessionDraft: ContentDocument | null = null;
let draftRevision = 0;
let persistedRevision = 0;
let draftSavePromise: Promise<void> | null = null;

export const pendingContent = () => sessionDraft && persistedRevision < draftRevision ? structuredClone(sessionDraft) : null;
export const contentRevision = () => draftRevision;
export const contentSince = (revision: number) => sessionDraft && draftRevision > revision ? structuredClone(sessionDraft) : null;

export function queueDraftSave(value: ContentDocument): Promise<void> {
  sessionDraft = structuredClone(value);
  draftRevision += 1;
  if (!draftSavePromise) {
    draftSavePromise = (async () => {
      while (persistedRevision < draftRevision && sessionDraft) {
        const revision = draftRevision;
        const target = structuredClone(sessionDraft);
        try { await saveContent(target); }
        catch (reason) {
          // If a newer edit arrived while this write was failing, try that latest draft once.
          if (revision !== draftRevision) continue;
          // A failed write is reported to the caller and must not shadow the stored library later.
          sessionDraft = null;
          persistedRevision = revision;
          throw reason;
        }
        persistedRevision = revision;
      }
    })().finally(() => { draftSavePromise = null; });
  }
  return draftSavePromise;
}
