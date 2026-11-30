import { beforeEach, describe, expect, it } from 'vitest';
import { emptyBoard, makeStructure } from '../domain/model';
import { createDefaultLibrary, type GameLibrary } from '../simulation/content';
import { deploymentReadiness, setupFromTeams, type BattleSetup } from '../simulation/deployment';
import { defaultBattleRules, startBattle } from '../simulation/battleRuntime';
import type { Board } from '../domain/model';
import {
  PLACEMENT_ARMED_MESSAGE,
  deploymentSetupHint,
  panelPlacementStatus,
  placementStatusMessage,
  useBattle,
} from './battle';

const READY_CLAIM = /deployment ready|deployment complete|setup ready/i;
const ARMED = /placement armed/i;

function fixture(): { board: Board; library: GameLibrary } {
  const board = emptyBoard(32, 32);
  const road = makeStructure(board, 'road', { x: 0, y: 0, w: 16, d: 4 });
  const water = makeStructure(board, 'water', { x: 4, y: 0, w: 8, d: 8 });
  const woods = makeStructure(board, 'woods', { x: 12, y: 0, w: 8, d: 8 });
  const platform = makeStructure(board, 'platform', { x: 20, y: 20, w: 8, d: 8 });
  platform.height = 4;
  const building = makeStructure(board, 'building', { x: 4, y: 20, w: 6, d: 6 });
  board.structures.push(road, water, woods, platform, building);
  const library = createDefaultLibrary();
  library.stats = [{ id: 'move', name: 'Move', min: 0, max: 10 }];
  library.profiles = [{ id: 'scout', name: 'Scout', stats: { move: 4 }, baseDiameter: 2, silhouette: 1, color: '#69d5ff' }];
  library.teams = [{ id: 'blue', name: 'Blue', units: [{ profileId: 'scout', quantity: 2 }] }];
  return { board, library };
}

function beginDeployment(): BattleSetup {
  const { board, library } = fixture();
  useBattle.getState().begin(board, library, ['blue']);
  const setup = useBattle.getState().setup;
  if (!setup) throw new Error('Deployment did not begin.');
  return setup;
}

/** Strings the battle panel and status bar show while a deployment is active. */
function visibleCopy(local = ''): { lines: string[]; issues: string[] } {
  const state = useBattle.getState();
  const issues = state.setup ? deploymentReadiness(state.setup) : ['Place every model before starting the battle.'];
  const summary = issues.length ? `${issues.length} to check` : 'Ready';
  const lines = [
    state.message,
    panelPlacementStatus(local, state.message, issues),
    deploymentSetupHint(issues),
    `Deployment readiness · ${summary}`,
    ...issues,
  ];
  return { lines, issues };
}

function expectUnready(local = ''): void {
  const { lines, issues } = visibleCopy(local);
  expect(issues.length).toBeGreaterThan(0);
  for (const line of lines) expect(line).not.toMatch(READY_CLAIM);
}

describe('deployment placement copy', () => {
  beforeEach(() => {
    useBattle.setState({
      active: false,
      interactionLocked: false,
      setup: null,
      selectedId: null,
      placingId: null,
      message: 'No active battle.',
    });
  });

  it('does not claim the deployment is ready while models are still in reserve', () => {
    const setup = beginDeployment();
    expect(setup.units.some(unit => unit.position === null)).toBe(true);
    expect(useBattle.getState().message).toBe('Select a unit, then arm placement on the board.');
    expect(deploymentSetupHint(deploymentReadiness(setup))).toBe('Select a unit, arm placement, then click the board.');
    expectUnready('Setup ready. Select a unit, then arm placement on the board.');
    expect(panelPlacementStatus('Deployment complete. Review rules to start.', useBattle.getState().message, deploymentReadiness(setup))).toBe('');
    expect(() => startBattle(setup, defaultBattleRules(setup), 1)).toThrow(/Place every model before starting the battle/);
  });

  it('clears the armed sentence from the store and the panel when placement is cancelled', () => {
    const setup = beginDeployment();
    const unitId = setup.units[0].id;
    useBattle.getState().arm(unitId);
    expect(useBattle.getState().placingId).toBe(unitId);
    expect(useBattle.getState().message).toBe(PLACEMENT_ARMED_MESSAGE);
    expect(useBattle.getState().message).not.toBe('Placement armed. Click the board to place this unit.');

    useBattle.getState().arm(null);
    const state = useBattle.getState();
    expect(state.placingId).toBeNull();
    expect(state.message).toBe('Placement cancelled. Select a unit to place.');
    expect(state.message).not.toMatch(ARMED);
    const staleArmed = panelPlacementStatus('Placement armed. Click the board to place this unit.', state.message, deploymentReadiness(setup));
    expect(staleArmed).toBe('');
    expectUnready('Placement armed. Click the board to place this unit.');
  });

  it('leaves an existing status alone when Escape fires with nothing armed', () => {
    beginDeployment();
    const message = useBattle.getState().message;
    useBattle.getState().arm(null);
    expect(useBattle.getState().message).toBe(message);
    expect(useBattle.getState().placingId).toBeNull();
  });

  it('replaces the armed prompt with the geometry or board-edge reason', () => {
    const setup = beginDeployment();
    const unitId = setup.units[0].id;
    useBattle.getState().arm(unitId);

    useBattle.getState().place(6, 3);
    let state = useBattle.getState();
    expect(state.placingId).toBe(unitId);
    expect(state.message).toMatch(/overlaps blocked geometry/);
    expect(state.message).not.toMatch(ARMED);
    expect(panelPlacementStatus(PLACEMENT_ARMED_MESSAGE, state.message, deploymentReadiness(state.setup!))).toBe('');
    expectUnready(PLACEMENT_ARMED_MESSAGE);

    useBattle.getState().place(0.99, 16);
    state = useBattle.getState();
    expect(state.placingId).toBe(unitId);
    expect(state.message).toMatch(/inside the board/);
    expect(state.message).not.toMatch(ARMED);
    expect(deploymentSetupHint(deploymentReadiness(state.setup!))).not.toMatch(READY_CLAIM);
  });

  it('does not claim ready when every model is placed but another readiness issue remains', () => {
    const { board, library } = fixture();
    library.teams[0] = {
      ...library.teams[0],
      squads: [{ id: 'alpha', name: 'Alpha', coherency: 1.5 }],
      units: [{ profileId: 'scout', quantity: 2, squadId: 'alpha' }],
    };
    const drafted = setupFromTeams(board, library, ['blue']);
    useBattle.setState({ active: true, setup: drafted, placingId: null, selectedId: null, message: placementStatusMessage(drafted, 'begin') });
    useBattle.getState().arm(drafted.units[0].id);
    useBattle.getState().place(18.5, 18.5);
    useBattle.getState().arm(drafted.units[1].id);
    useBattle.getState().place(22.5, 18.5);
    const placed = useBattle.getState().setup!;
    expect(placed.units.every(unit => unit.position)).toBe(true);
    const issues = deploymentReadiness(placed);
    expect(issues.some(issue => issue.startsWith('Alpha:'))).toBe(true);
    expect(deploymentSetupHint(issues)).toBe('Resolve the deployment checks before starting.');
    expectUnready('Deployment ready. Select a unit to place.');
    useBattle.getState().arm(placed.units[0].id);
    useBattle.getState().arm(null);
    expect(useBattle.getState().message).toBe('Placement cancelled. Select a unit to place.');
    expect(useBattle.getState().message).not.toMatch(READY_CLAIM);
    expect(() => startBattle(placed, defaultBattleRules(placed), 1)).toThrow(/Alpha:/);
  });

  it('may say the deployment is ready only after readiness is clear', () => {
    const setup = beginDeployment();
    useBattle.getState().arm(setup.units[0].id);
    useBattle.getState().place(1, 16);
    expect(useBattle.getState().message).toBe('Unit placed.');
    expectUnready();
    useBattle.getState().arm(setup.units[1].id);
    useBattle.getState().place(16, 16);
    const ready = useBattle.getState().setup!;
    expect(deploymentReadiness(ready)).toEqual([]);
    expect(deploymentSetupHint([])).toBe('Deployment complete. Review rules to start.');
    expect(useBattle.getState().message).toBe('Unit placed.');
    useBattle.getState().arm(ready.units[0].id);
    useBattle.getState().arm(null);
    expect(useBattle.getState().placingId).toBeNull();
    expect(useBattle.getState().message).toBe('Deployment ready. Review rules to start.');
    expect(panelPlacementStatus('Deployment complete. Review rules to start.', useBattle.getState().message, [])).toBe('Deployment complete. Review rules to start.');
  });

  it('keeps live-battle Escape on the battle-action message', () => {
    beginDeployment();
    useBattle.setState({ interactionLocked: true, placingId: 'live-unit', message: 'Battle ready.' });
    useBattle.getState().arm(null);
    expect(useBattle.getState().placingId).toBe('live-unit');
    expect(useBattle.getState().message).toBe('Use battle actions while a battle is active.');
  });
});
