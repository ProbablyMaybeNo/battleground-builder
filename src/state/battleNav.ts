/** Which Battle page is showing: `#battle`, `#battle/setup/<step>` or `#battle/load/<tab>`. */
import { create } from 'zustand';

export const SETUP_STEPS = ['teams', 'deploy', 'rules', 'review'] as const;
export type SetupStep = typeof SETUP_STEPS[number];
export const LOAD_TABS = ['demos', 'saved', 'files', 'batches', 'experiments'] as const;
export type LoadTab = typeof LOAD_TABS[number];
export type BattleLocation = { view: 'home' } | { view: 'setup'; step: SetupStep } | { view: 'load'; tab: LoadTab };

export const BATTLE_HOME: BattleLocation = { view: 'home' };

/** Unknown paths fall back: a bad step or tab to the first one, anything else to Battle home. */
export function parseBattleHash(hash: string): BattleLocation {
  const [workspace, page, part] = hash.replace(/^#/, '').split('/');
  if (workspace !== 'battle') return BATTLE_HOME;
  if (page === 'setup') return { view: 'setup', step: SETUP_STEPS.find(step => step === part) ?? 'teams' };
  if (page === 'load') return { view: 'load', tab: LOAD_TABS.find(tab => tab === part) ?? 'demos' };
  return BATTLE_HOME;
}

export const battlePath = (location: BattleLocation): string =>
  location.view === 'setup' ? `battle/setup/${location.step}` : location.view === 'load' ? `battle/load/${location.tab}` : 'battle';

export interface BattleNav {
  location: BattleLocation;
  /** Set when a correction (a step with nothing to show) should replace the history entry, not add one. */
  replace: boolean;
  show: (location: BattleLocation, replace?: boolean) => void;
}

export const useBattleNav = create<BattleNav>(set => ({
  location: typeof window === 'undefined' ? BATTLE_HOME : parseBattleHash(window.location.hash),
  replace: false,
  show: (location, replace = false) => set({ location, replace }),
}));
