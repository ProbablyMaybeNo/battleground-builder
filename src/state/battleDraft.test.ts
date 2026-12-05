import { describe, expect, it } from 'vitest';
import { emptyDraft, readDraft, useBattleDraft } from './battleDraft';

describe('battle setup draft', () => {
  it('reads defensively', () => {
    for (const raw of [null, '', 'nope', '5', 'null']) expect(readDraft(raw)).toEqual(emptyDraft());
    expect(readDraft(JSON.stringify({ seed: 'x', overrides: [], teamIds: [1, 'a'] }))).toEqual({ ...emptyDraft(), teamIds: ['a'] });
  });
  it('clears rule choices for another setup and keeps them for the same one', () => {
    const draft = useBattleDraft.getState();
    draft.bind('one', 'First');
    draft.override('damage', 3);
    useBattleDraft.getState().patch({ seed: 9, autoAdvance: false });
    useBattleDraft.getState().bind('one');
    expect(useBattleDraft.getState()).toMatchObject({ overrides: { damage: 3 }, seed: 9, name: 'First' });
    useBattleDraft.getState().override('damage', undefined);
    expect(useBattleDraft.getState().overrides).toEqual({});
    useBattleDraft.getState().bind('two');
    expect(useBattleDraft.getState()).toMatchObject({ seed: 1, overrides: {}, autoAdvance: false });
  });
});
