/** How the Battle workspace shares the screen with the board, and where it goes when a setup opens or closes. */
import { create } from 'zustand';
import { suggestedStep } from '../simulation/battleSetupFlow';
import { readGameSystem } from '../simulation/gameSystem';
import { useBattle } from './battle';
import { BATTLE_HOME, useBattleNav } from './battleNav';

/** `advanced`: the Rules step's terrain checks, which need the board beside them. */
export const useBattleAdvanced = create<{ advanced: boolean; setAdvanced: (value: boolean) => void }>(set => ({ advanced: false, setAdvanced: advanced => set({ advanced }) }));

/** `live` is the in-battle drawer; `board` is Deploy; `split` is Rules with Advanced on; `page` covers the board. */
export type BattleLayout = 'live' | 'board' | 'split' | 'page';

export function useBattleLayout(): BattleLayout {
  const live = useBattle(s => s.active && s.interactionLocked), setup = useBattle(s => s.active && !s.interactionLocked && !!s.setup);
  const location = useBattleNav(s => s.location), advanced = useBattleAdvanced(s => s.advanced);
  if (live && location.view !== 'load') return 'live';
  if (!setup || location.view !== 'setup') return 'page';
  return location.step === 'deploy' ? 'board' : location.step === 'rules' && advanced ? 'split' : 'page';
}

// A setup that opens (resumed, restored, deployed from a rules pack or the Library) shows its step; one that closes returns home.
useBattle.subscribe((state, previous) => {
  const open = state.active && !state.interactionLocked && state.setup;
  const was = previous.active && !previous.interactionLocked && previous.setup;
  const nav = useBattleNav.getState();
  if (open && (!was || was.id !== open.id)) nav.show({ view: 'setup', step: suggestedStep(open, readGameSystem()) });
  else if (!state.active && previous.active && nav.location.view === 'setup') nav.show(BATTLE_HOME);
});
