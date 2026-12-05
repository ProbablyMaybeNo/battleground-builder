import { create } from 'zustand';
import {
  deploymentReadiness,
  loadBattleSetup,
  placeUnit,
  removeUnitPosition,
  saveBattleSetup,
  setupFromTeams,
  updateUnitStats,
  updateUnitFacing,
  validateBattleSetup,
  type BattleSetup,
} from '../simulation/deployment';
import type { Board } from '../domain/model';
import type { GameLibrary } from '../simulation/content';

export interface BattleState {
  /** A saved setup may exist while the battle remains inactive until Resume is chosen. */
  active: boolean;
  interactionLocked: boolean;
  setup: BattleSetup | null;
  selectedId: string | null;
  placingId: string | null;
  message: string;
  begin: (board: Board, library: GameLibrary, teamIds: string[]) => void;
  select: (unitId: string | null) => void;
  arm: (unitId: string | null) => void;
  place: (x: number, y: number) => void;
  updateStats: (unitId: string, changes: Record<string, number>) => void;
  updateFacing: (unitId: string, degrees: number) => void;
  removePosition: (unitId?: string) => void;
  stop: () => void;
  resume: (setup?: BattleSetup) => void;
  load: (setup: BattleSetup) => void;
  loadSaved: () => boolean;
  save: () => boolean;
}

function unitExists(setup: BattleSetup | null, unitId: string): boolean {
  return !!setup?.units.some(unit => unit.id === unitId);
}

/** One armed sentence for the store, the panel, and the status bar. */
export const PLACEMENT_ARMED_MESSAGE = 'Placement armed. Choose a clear point on the board.';

const READY_CLAIM = /deployment ready|deployment complete|setup ready/i;

export function placementStatusMessage(setup: BattleSetup | null, reason: 'begin' | 'cancel'): string {
  const issues = setup ? deploymentReadiness(setup) : ['Place every model before starting the battle.'];
  if (issues.length === 0) return 'Deployment ready. Review rules to start.';
  return reason === 'cancel'
    ? 'Placement cancelled. Select a unit to place.'
    : 'Select a unit, then arm placement on the board.';
}

/** Banner under the battle name. Ready wording only when readiness is empty. */
export function deploymentSetupHint(issues: readonly string[]): string {
  if (issues.length === 0) return 'Deployment complete. Review rules to start.';
  if (issues.some(issue => issue === 'Place every model before starting the battle.' || issue.includes('place every squad member'))) {
    return 'Select a unit, arm placement, then click the board.';
  }
  return 'Resolve the deployment checks before starting.';
}

/**
 * Panel-local status must not keep an armed prompt after cancel or a rejected
 * click, and must not claim the deployment is ready while readiness issues remain.
 */
export function panelPlacementStatus(local: string, storeMessage: string, issues: readonly string[]): string {
  if (!local || local === storeMessage || /placement armed/i.test(local)) return '';
  if (issues.length > 0 && READY_CLAIM.test(local)) return '';
  return local;
}

const initialSetup = loadBattleSetup();

export const useBattle = create<BattleState>((set, get) => ({
  active: false,
  interactionLocked: false,
  setup: initialSetup,
  selectedId: null,
  placingId: null,
  message: initialSetup ? 'Saved deployment ready. Resume to continue.' : 'No active battle.',

  begin: (board, library, teamIds) => {
    if(get().interactionLocked){set({message:"Use battle actions while a battle is active."});return;}
    try {
      const setup = setupFromTeams(board, library, teamIds);
      set({ active: true, setup, selectedId: null, placingId: null, message: placementStatusMessage(setup, 'begin') });
    } catch (error) {
      set({ active: false, selectedId: null, placingId: null, message: error instanceof Error ? error.message : 'Unable to begin deployment.' });
    }
  },

  select: unitId => {
    const setup = get().setup;
    if (unitId === null) { set({ selectedId: null }); return; }
    if (!unitExists(setup, unitId)) { set({ message: `Unit "${unitId}" was not found.` }); return; }
    set({ selectedId: unitId });
  },

  arm: unitId => {
    if(get().interactionLocked){set({message:"Use battle actions while a battle is active."});return;}
    const setup = get().setup;
    if (unitId === null) {
      if (!get().placingId) return;
      set({ placingId: null, message: placementStatusMessage(setup, 'cancel') });
      return;
    }
    if (!unitExists(setup, unitId)) { set({ message: `Unit "${unitId}" was not found.` }); return; }
    set({ placingId: unitId, selectedId: unitId, message: PLACEMENT_ARMED_MESSAGE });
  },

  place: (x, y) => {
    if(get().interactionLocked){set({message:"Use battle actions while a battle is active."});return;}
    const state = get();
    if (!state.active || !state.setup) { set({ message: 'Resume or begin a deployment before placing units.' }); return; }
    if (!state.placingId) { set({ message: 'Select a unit and arm placement first.' }); return; }
    try {
      const setup = placeUnit(state.setup, state.placingId, x, y);
      set({ setup, selectedId: state.placingId, placingId: null, message: 'Unit placed.' });
    } catch (error) {
      set({ message: error instanceof Error ? error.message : 'Unable to place unit.' });
    }
  },

  updateStats: (unitId, changes) => {
    if(get().interactionLocked){set({message:"Use battle actions while a battle is active."});return;}
    const setup = get().setup;
    if (!setup) { set({ message: 'Begin or load a deployment before editing unit state.' }); return; }
    try {
      set({ setup: updateUnitStats(setup, unitId, changes), message: 'Live unit stats updated.' });
    } catch (error) {
      set({ message: error instanceof Error ? error.message : 'Unable to update unit stats.' });
    }
  },

  updateFacing: (unitId, degrees) => {
    if(get().interactionLocked){set({message:"Use battle actions while a battle is active."});return;}
    const state = get();
    if (!state.active || !state.setup) { set({ message: 'Resume deployment before rotating a unit.' }); return; }
    try { set({ setup: updateUnitFacing(state.setup, unitId, degrees), message: 'Live unit facing updated.' }); }
    catch (error) { set({ message: error instanceof Error ? error.message : 'Unable to rotate unit.' }); }
  },

  removePosition: unitId => {
    if(get().interactionLocked){set({message:"Use battle actions while a battle is active."});return;}
    const state = get();
    const target = unitId ?? state.selectedId;
    if (!state.setup) { set({ message: 'Begin or load a deployment before removing a unit.' }); return; }
    if (!target) { set({ message: 'Select a placed unit first.' }); return; }
    try {
    try{
      set({ setup: removeUnitPosition(state.setup, target), placingId: state.placingId === target ? null : state.placingId, message: 'Unit removed from the board.' });
    }catch(error){set({message:(error as Error).message});}
    } catch (error) {
      set({ message: error instanceof Error ? error.message : 'Unable to remove unit.' });
    }
  },

  stop: () => {if(get().interactionLocked){set({message:'Pause and leave through battle controls.'});return;}set({ active: false, placingId: null, selectedId: null, message: 'Battle paused. Resume to continue deployment.' });},

  resume: setup => {
    if(get().interactionLocked){set({message:"Use battle actions while a battle is active."});return;}
    try {
      const next = setup ? validateBattleSetup(setup) : get().setup;
      if (!next) { set({ active: false, message: 'No saved deployment is available to resume.' }); return; }
      set({ active: true, setup: next, selectedId: null, placingId: null, message: 'Deployment resumed.' });
    } catch (error) {
      set({ active: false, message: error instanceof Error ? error.message : 'Unable to resume deployment.' });
    }
  },

  load: setup => {
    if(get().interactionLocked){set({message:"Use battle actions while a battle is active."});return;}
    try {
      const next = validateBattleSetup(setup);
      set({ active: false, setup: next, selectedId: null, placingId: null, message: 'Saved deployment loaded. Resume when ready.' });
    } catch (error) {
      set({ active: false, selectedId: null, placingId: null, message: error instanceof Error ? error.message : 'Unable to load deployment.' });
    }
  },

  loadSaved: () => {
    if(get().interactionLocked)return false;
    const setup = loadBattleSetup();
    if (!setup) { set({ active: false, setup: null, selectedId: null, placingId: null, message: 'No valid saved deployment was found.' }); return false; }
    set({ active: false, setup, selectedId: null, placingId: null, message: 'Saved deployment loaded. Resume when ready.' });
    return true;
  },

  save: () => {
    const setup = get().setup;
    if (!setup) { set({ message: 'There is no deployment to save.' }); return false; }
    try {
      saveBattleSetup(setup);
      set({ message: 'Deployment kept for this session.' });
      return true;
    } catch (error) {
      set({ message: error instanceof Error ? error.message : 'Unable to save deployment.' });
      return false;
    }
  },
}));
