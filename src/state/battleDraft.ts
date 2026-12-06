/**
 * Choices made in the Battle setup steps that are not part of the stored setup: team selection, battle
 * name, per-battle overrides, checks, objective and seed. Kept for this tab only.
 */
import { create } from 'zustand';
import type { BattleChoices, BattleOverrides, OverrideKey } from '../simulation/battleSetupFlow';

const KEY = 'bgb:battle-setup';

export interface BattleDraft extends BattleChoices {
  /** The setup the rule choices belong to. */
  setupId: string;
  name: string;
  /** Null until the user picks teams. */
  teamIds: string[] | null;
  seed: number;
  autoAdvance: boolean;
}

const rules = (): BattleChoices & { seed: number } => ({ overrides: {}, attackId: '', hackId: '', objectiveId: null, objectivePoints: null, seed: 1 });
export const emptyDraft = (): BattleDraft => ({ setupId: '', name: 'Untitled battle', teamIds: null, autoAdvance: true, ...rules() });

export function readDraft(raw: string | null): BattleDraft {
  const empty = emptyDraft();
  try {
    const value = JSON.parse(raw ?? 'null') as Partial<BattleDraft> | null;
    if (!value || typeof value !== 'object') return empty;
    const text = (entry: unknown, fallback: string) => typeof entry === 'string' ? entry : fallback;
    return {
      setupId: text(value.setupId, ''),
      name: text(value.name, empty.name),
      teamIds: Array.isArray(value.teamIds) ? value.teamIds.filter(id => typeof id === 'string') : null,
      autoAdvance: value.autoAdvance !== false,
      overrides: value.overrides && typeof value.overrides === 'object' && !Array.isArray(value.overrides) ? value.overrides : {},
      attackId: text(value.attackId, ''),
      hackId: text(value.hackId, ''),
      objectiveId: typeof value.objectiveId === 'string' ? value.objectiveId : null,
      objectivePoints: typeof value.objectivePoints === 'number' ? value.objectivePoints : null,
      seed: typeof value.seed === 'number' && Number.isFinite(value.seed) ? value.seed : 1,
    };
  } catch { return empty; }
}

const stored = () => { try { return readDraft(sessionStorage.getItem(KEY)); } catch { return emptyDraft(); } };

interface DraftState extends BattleDraft {
  patch: (value: Partial<BattleDraft>) => void;
  override: <K extends OverrideKey>(key: K, value: BattleOverrides[K] | undefined) => void;
  /** Attach the rule choices to a setup, clearing those made for another one. */
  bind: (setupId: string, name?: string) => void;
}

export const useBattleDraft = create<DraftState>((set, get) => {
  const keep = (value: Partial<BattleDraft>) => {
    set(value);
    const { patch, override, bind, ...draft } = get();
    try { sessionStorage.setItem(KEY, JSON.stringify(draft)); } catch { /* the choices still hold until reload */ }
  };
  return {
    ...stored(),
    patch: keep,
    override: (key, value) => {
      const overrides = { ...get().overrides } as Record<string, unknown>;
      if (value === undefined) delete overrides[key]; else overrides[key] = value;
      keep({ overrides: overrides as BattleOverrides });
    },
    bind: (setupId, name) => {
      if (get().setupId === setupId) { if (name !== undefined) keep({ name }); return; }
      keep({ setupId, ...rules(), ...(name === undefined ? {} : { name }) });
    },
  };
});
