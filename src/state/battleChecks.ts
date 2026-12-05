/**
 * The mechanics picked with "Use as attack check…" for the next battle. Battle setup applies them until
 * a battle starts or the user picks something else there. Kept for this tab only.
 */
import { create } from 'zustand';
import type { BattleChecks, CheckSlot } from '../simulation/mechanicInsight';

const KEY = 'bgb:battle-checks';

export function readBattleChecks(raw: string | null): BattleChecks {
  try {
    const value = JSON.parse(raw ?? '{}') as Record<string, unknown>;
    return Object.fromEntries((['attack', 'hacking'] as const).flatMap(slot => typeof value?.[slot] === 'string' ? [[slot, value[slot]]] : []));
  } catch { return {}; }
}

const stored = (): BattleChecks => { try { return readBattleChecks(sessionStorage.getItem(KEY)); } catch { return {}; } };
const keep = (checks: BattleChecks) => { try { sessionStorage.setItem(KEY, JSON.stringify(checks)); } catch { /* the choice still holds until reload */ } };

export const useBattleChecks = create<{ checks: BattleChecks; choose: (slot: CheckSlot, id: string) => void; clear: (slot?: CheckSlot) => void }>((set, get) => ({
  checks: stored(),
  choose: (slot, id) => { const checks = { ...get().checks, [slot]: id }; keep(checks); set({ checks }); },
  clear: slot => { const checks = slot ? { ...get().checks } : {}; if (slot) delete checks[slot]; keep(checks); set({ checks }); },
}));
