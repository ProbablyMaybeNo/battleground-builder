import {describe, expect, it} from 'vitest';
import {showcaseBattle} from './showcaseBattle';
import {validateBattleRuntime} from './battleRuntime';
import {stepAutomatedPlayer} from './automatedPlayer';
import {placementError} from '../domain/model';
import type {BattleCheckResolver} from './battleRuntimeTypes';

// Exercise the real action/geometry/automation engines with controlled dice.
const resolver = (success: boolean): BattleCheckResolver => async request => ({
  schema:'nexus.check_run', version:1, engine:{name:'test', version:'1', source_hash:'test'},
  seed:request.seed, initial_state:{score:0, successes:0}, commands:[], events:[],
  final_state:{score:success ? 6 : 1, successes:success ? 1 : 0},
  result:{rolls:[success ? 6 : 1], kept:[success ? 6 : 1], score:success ? 6 : 1, success, margin:success ? 2 : -3, audit:{}},
  board_hash:'test', board_counts:{structures:8, elements:0, markers:3},
});

describe('Relay Outpost demo', () => {
  it('uses legal, editable terrain with internal stairs and no upstairs exterior doors', () => {
    const runtime = showcaseBattle();
    const board = runtime.setup.board;
    expect(board.structures).toHaveLength(8);
    for (const structure of board.structures) expect(placementError(board, [structure], [structure.id])).toBeNull();
    expect(board.elements.filter(e => e.type === 'access' && e.placement === 'interior')).toHaveLength(4);
    expect(board.elements.filter(e => e.type === 'doorway' && e.floor > 1)).toHaveLength(0);
    expect(runtime.setup.units).toHaveLength(6);
    expect(runtime.automation?.status).toBe('paused');
    expect(validateBattleRuntime(runtime).setup.board).toEqual(board);
  });
  it.each(['team', 'alternating-unit', 'alternating-squad', 'initiative-unit'] as const)('finishes %s mode with movement and attacks', async mode => {
    let runtime = showcaseBattle(mode);
    const actions = new Set<string>();
    for (let step = 0; step < 200 && runtime.status === 'playing'; step++) {
      runtime = await stepAutomatedPlayer(runtime, resolver(true));
      const action = runtime.automation!.history.at(-1)?.action;
      if (action) actions.add(action.type);
      expect(['failed','stalled','unsupported','capped']).not.toContain(runtime.automation!.status);
    }
    expect(runtime.status).toBe('finished');
    expect(actions.has('move')).toBe(true);
    expect(actions.has('attack')).toBe(true);
    expect(validateBattleRuntime(runtime).status).toBe('finished');
  }, 60000);
  it('ends at the round limit even when every shot misses', async () => {
    let runtime = showcaseBattle();
    for (let step = 0; step < 200 && runtime.status === 'playing'; step++) {
      runtime = await stepAutomatedPlayer(runtime, resolver(false));
      expect(['failed','stalled','unsupported','capped']).not.toContain(runtime.automation!.status);
    }
    expect(runtime.status).toBe('finished');
    expect(runtime.round).toBeLessThanOrEqual(7);
  }, 60000);
});
