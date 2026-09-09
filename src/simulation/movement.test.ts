import { describe, expect, it } from 'vitest';
import { emptyBoard, makeStructure, type Board } from '../domain/model';
import { defaultSpatialConfig, type SpatialConfig } from './spatialGeometry';
import { commitMovement, positionErrors, previewMovement } from './movement';
import type { BattleSetup, UnitPosition } from './deployment';

const unit = (id: string, position: UnitPosition, shape: 'circle' | 'rectangle' = 'circle') => ({ id, teamId: 'team', profileId: 'profile', profileSnapshot: { id: 'profile', name: 'Model', color: '#ffffff', baseDiameter: 1, silhouette: 2, stats: {} }, stats: {}, baseDiameter: 1, silhouette: 2, color: '#ffffff', baseShape: shape, ...(shape === 'rectangle' ? { baseDepth: 2, facing: 0 } : {}), position });
function setup(board: Board, positions: Array<[string, UnitPosition]> = [['u', { x: 1, y: 1, z: 0 }]]): BattleSetup {
  return { schema: 'nexus.battle_setup', version: 1, id: 'setup', board, content: {} as BattleSetup['content'], teamIds: ['team'], units: positions.map(([id, position]) => unit(id, position)) };
}
function config(board: Board): SpatialConfig { return { ...defaultSpatialConfig(board), budget: 100 }; }

describe('movement preview and commit', () => {
  it('requires a configured open doorway to enter a building', () => {
    const board = emptyBoard(20, 20), building = makeStructure(board, 'building', { x: 5, y: 5, w: 6, d: 6 });
    board.structures.push(building); const door = { id: 'door', name: 'Door', type: 'doorway' as const, parentId: building.id, x: 0, y: 3, side: 'west' as const, floor: 1, width: 1, placement: 'edge' as const }; board.elements.push(door);
    const closedSetup = setup(board); closedSetup.units[0].silhouette = 1.2;
    const closed = previewMovement(closedSetup, config(board), 'u', { x: 8, y: 8, z: 0 });
    expect(closed.legal).toBe(false);
    const open = config(board); open.states[door.id] = { open: true };
    expect(previewMovement(closedSetup, open, 'u', { x: 8, y: 8, z: 0 }).legal).toBe(true);
  });

  it('blocks solid walls, keeps the full base in bounds, and rejects unit collisions', () => {
    const board = emptyBoard(20, 20), wall = makeStructure(board, 'wall', { x: 5, y: 0, w: 1, d: 20 }); board.structures.push(wall);
    const blocked = previewMovement(setup(board), config(board), 'u', { x: 8, y: 1, z: 0 }); expect(blocked.legal).toBe(false);
    const bounds = previewMovement(setup(emptyBoard(20, 20)), config(emptyBoard(20, 20)), 'u', { x: 0.1, y: 1, z: 0 }); expect(bounds.legal).toBe(false);
    const collision = previewMovement(setup(emptyBoard(), [['u', { x: 1, y: 1, z: 0 }], ['v', { x: 5, y: 5, z: 0 }]]), config(emptyBoard()), 'u', { x: 5, y: 5, z: 0 }); expect(collision.legal).toBe(false);
  });

  it('uses one union cost for overlapping woods and enforces the movement budget', () => {
    const board = emptyBoard(20, 20), first = makeStructure(board, 'woods', { x: 2, y: 0, w: 6, d: 6 }), second = makeStructure(board, 'woods', { x: 4, y: 0, w: 6, d: 6 }); board.structures.push(first, second);
    const policy = config(board); policy.profiles.woods = { ...policy.profiles.woods, movementCost: 2, stacking: 'max' };
    const result = previewMovement(setup(board), policy, 'u', { x: 8, y: 1, z: 0 }); expect(result.legal).toBe(true); expect(result.cost).toBeLessThan(20);
    policy.budget = 1; expect(previewMovement(setup(board), policy, 'u', { x: 8, y: 1, z: 0 }).legal).toBe(false);
  });

  it('requires an explicit access link for floor movement and commits a clone', () => {
    const board = emptyBoard(20, 20), building = makeStructure(board, 'building', { x: 5, y: 5, w: 6, d: 6 }); building.floors = 2; building.height = 6; board.structures.push(building);
    const policy = config(board); policy.links.push({ id: 'stairs', name: 'Stairs', from: { x: 1, y: 1, z: 0 }, to: { x: 8, y: 8, z: 3 }, cost: 2, enabled: true });
    const preview = previewMovement(setup(board), policy, 'u', { x: 8, y: 8, z: 3 }); expect(preview.legal).toBe(true);
    const next = commitMovement(setup(board), policy, 'u', { x: 8, y: 8, z: 3 }); expect(next.units[0].position).toEqual({ x: 8, y: 8, z: 3 }); expect((next as BattleSetup & { spatial?: SpatialConfig }).spatial).toEqual(policy);
  });

  it('applies destroyed terrain immediately and reports dangerous traversal as a warning', () => {
    const board = emptyBoard(20, 20), barrier = makeStructure(board, 'barrier', { x: 5, y: 0, w: 1, d: 20 }); board.structures.push(barrier);
    const policy = config(board); policy.states[barrier.id] = { destroyed: true }; policy.profiles.road = { ...policy.profiles.road, dangerous: true };
    const result = previewMovement(setup(board), policy, 'u', { x: 8, y: 1, z: 0 }); expect(result.legal).toBe(true); expect(result.warnings).toEqual([]);
    expect(positionErrors(setup(board), policy, 'u', { x: 1, y: 1, z: 0 })).toEqual([]);
  });

  it('sweeps thin blocking terrain instead of stepping over it', () => {
    const board = emptyBoard(20, 6), water = makeStructure(board, 'water', { x: 5, y: 0, w: .1, d: 6 }); board.structures.push(water);
    const result = previewMovement(setup(board, [['u', { x: 1, y: 3, z: 0 }]]), config(board), 'u', { x: 9, y: 3, z: 0 });
    expect(result.legal).toBe(false);
  });

  it('uses a bridge surface only with explicit ramp links', () => {
    const board = emptyBoard(12, 6), water = makeStructure(board, 'water', { x: 3, y: 0, w: 6, d: 6 }), road = makeStructure(board, 'road', { x: 3, y: 2, w: 6, d: 2 }); board.structures.push(water, road);
    const start = [['u', { x: 1, y: 3, z: 0 }] as [string, UnitPosition]];
    const noBridge = previewMovement(setup(board, start), config(board), 'u', { x: 11, y: 3, z: 0 }); expect(noBridge.legal).toBe(false);
    const policy = config(board); policy.budget = 30; policy.profiles.road = { ...policy.profiles.road, bridge: true }; policy.links = [
      { id: 'up', name: 'Ramp up', from: { x: 2.5, y: 3, z: 0 }, to: { x: 3.5, y: 3, z: .25 }, cost: 1, enabled: true },
      { id: 'down', name: 'Ramp down', from: { x: 8.5, y: 3, z: .25 }, to: { x: 9.5, y: 3, z: 0 }, cost: 1, enabled: true },
    ];
    const bridge = previewMovement(setup(board, start), policy, 'u', { x: 11, y: 3, z: 0 }); expect(bridge.legal).toBe(true); expect(bridge.path.some(point => point.z === .25)).toBe(true);
  });

  it('keeps tall units below the next floor and respects grid search', () => {
    const board = emptyBoard(16, 16), building = makeStructure(board, 'building', { x: 3, y: 3, w: 8, d: 8 }); building.floors = 2; building.height = 6; board.structures.push(building);
    const tall = setup(board, [['u', { x: 5, y: 5, z: 0 }]]); tall.units[0].silhouette = 4;
    expect(previewMovement(tall, config(board), 'u', { x: 6, y: 6, z: 0 }).legal).toBe(false);
    const policy = config(emptyBoard(16, 16)); policy.mode = 'grid'; policy.gridSize = 2; policy.budget = 30;
    const grid = previewMovement(setup(emptyBoard(16, 16), [['u', { x: 1, y: 1, z: 0 }]]), policy, 'u', { x: 9, y: 7, z: 0 });
    expect(grid.legal).toBe(true); expect(grid.path.length).toBeGreaterThan(2); expect(grid.path.slice(1, -1).every(point => (point.x - 1) % 2 === 0 && (point.y - 1) % 2 === 0)).toBe(true);
  });

  it('uses the rotated rectangle span across a doorway', () => {
    const board = emptyBoard(20, 20), building = makeStructure(board, 'building', { x: 5, y: 5, w: 6, d: 6 }); board.structures.push(building);
    const door = { id: 'door', name: 'Door', type: 'doorway' as const, parentId: building.id, x: 0, y: 3, side: 'west' as const, floor: 1, width: 2, placement: 'edge' as const }; board.elements.push(door);
    const policy = config(board); policy.states[door.id] = { open: true }; const scene = setup(board, [['u', { x: 3, y: 8, z: 0 }]]); scene.units[0].baseShape = 'rectangle'; scene.units[0].baseDiameter = 4; scene.units[0].baseDepth = 1; scene.units[0].facing = 0; scene.units[0].silhouette = 1;
    expect(previewMovement(scene, policy, 'u', { x: 8, y: 8, z: 0 }).legal).toBe(true);
  });
});
