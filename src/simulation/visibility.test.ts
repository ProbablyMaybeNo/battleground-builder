import { describe, expect, it } from 'vitest';
import { emptyBoard, makeStructure, type Element } from '../domain/model';
import { createDefaultLibrary, type GameLibrary } from './content';
import { setupFromTeams, type BattleSetup } from './deployment';
import { defaultSpatialConfig, type SpatialConfig } from './spatialGeometry';
import { queryVisibility } from './visibility';

function setupForBoard(board = emptyBoard(24, 16)): BattleSetup {
  const library: GameLibrary = createDefaultLibrary();
  library.stats = [{ id: 'move', name: 'Move', min: 0, max: 10 }];
  library.profiles = [{ id: 'scout', name: 'Scout', stats: { move: 4 }, baseDiameter: 1, silhouette: 1, color: '#69d5ff' }];
  library.teams = [{ id: 'blue', name: 'Blue', units: [{ profileId: 'scout', quantity: 2 }] }];
  const setup = setupFromTeams(board, library, ['blue']);
  setup.units[0].position = { x: 2, y: 8, z: 0 };
  setup.units[1].position = { x: 20, y: 8, z: 0 };
  return setup;
}

function config(setup: BattleSetup): SpatialConfig {
  return defaultSpatialConfig(setup.board);
}

function doorway(id: string, parentId: string): Element {
  return { id, name: 'West door', type: 'doorway', parentId, x: 0, y: 3, side: 'west', floor: 1, width: 2, placement: 'edge' };
}

describe('visibility queries', () => {
  it('reports a clear in-range 3D sight line and rejects an invalid range', () => {
    const setup = setupForBoard();
    const result = queryVisibility(setup, config(setup), setup.units[0].id, setup.units[1].id, { range: 20, origin: 'center', target: 'center' });
    expect(result.visible).toBe(true);
    expect(result.inRange).toBe(true);
    expect(result.distance).toBeCloseTo(18);
    expect(result.rays).toHaveLength(1);
    expect(result.rays[0].clear).toBe(true);
    const baseRange = queryVisibility(setup, config(setup), setup.units[0].id, setup.units[1].id, { range: 20, origin: 'base', target: 'center' });
    expect(baseRange.rays[0].from.z).toBe(result.rays[0].from.z);
    expect(baseRange.distance).toBeLessThan(result.distance);
    expect(() => queryVisibility(setup, config(setup), setup.units[0].id, setup.units[1].id, { range: Number.NaN, origin: 'center', target: 'center' })).toThrow(/finite/);
    setup.units[1].position = null;
    expect(() => queryVisibility(setup, config(setup), setup.units[0].id, setup.units[1].id, { range: 20, origin: 'center', target: 'center' })).toThrow(/positioned/);
  });

  it('blocks a solid wall, then updates when that wall is destroyed', () => {
    const setup = setupForBoard();
    const wall = makeStructure(setup.board, 'wall', { x: 10, y: 5, w: 1, d: 6 });
    setup.board.structures.push(wall);
    const blocked = queryVisibility(setup, config(setup), setup.units[0].id, setup.units[1].id, { range: 30, origin: 'center', target: 'center' });
    expect(blocked.visible).toBe(false);
    expect(blocked.blockedBy.join(' ')).toMatch(/wall/i);
    const changed = config(setup);
    changed.states[wall.id] = { destroyed: true };
    const clear = queryVisibility(setup, changed, setup.units[0].id, setup.units[1].id, { range: 30, origin: 'center', target: 'center' });
    expect(clear.visible).toBe(true);
    expect(clear.blockedBy).toEqual([]);
  });

  it('treats an open doorway and a window as sight apertures while a closed door blocks', () => {
    const setup = setupForBoard();
    const building = makeStructure(setup.board, 'building', { x: 9, y: 5, w: 6, d: 6 });
    const door = doorway('door-1', building.id);
    const window: Element = { ...door, id: 'window-1', name: 'West window', type: 'window', y: 1 };
    setup.board.structures.push(building);
    setup.board.elements.push(door, window);
    setup.units[0].position = { x: 2, y: 8, z: 0 };
    setup.units[1].position = { x: 12, y: 8, z: 0 };
    const closed = config(setup);
    closed.states[door.id] = { open: false };
    const blocked = queryVisibility(setup, closed, setup.units[0].id, setup.units[1].id, { range: 30, origin: 'center', target: 'center' });
    expect(blocked.visible).toBe(false);
    const open = config(setup);
    open.states[door.id] = { open: true };
    const throughDoor = queryVisibility(setup, open, setup.units[0].id, setup.units[1].id, { range: 30, origin: 'center', target: 'center' });
    expect(throughDoor.visible).toBe(true);
    expect(throughDoor.explanation.join(' ')).toMatch(/clear|range/i);
  });

  it('uses silhouette samples for partial obstruction and reports cover', () => {
    const setup = setupForBoard();
    setup.units[1] = { ...setup.units[1], baseDiameter: 4 };
    const barrier = makeStructure(setup.board, 'barrier', { x: 10, y: 7.5, w: 1, d: 1 });
    setup.board.structures.push(barrier);
    const result = queryVisibility(setup, config(setup), setup.units[0].id, setup.units[1].id, { range: 30, origin: 'base', target: 'silhouette' });
    expect(result.visible).toBe(true);
    expect(result.rays.some(ray => ray.clear)).toBe(true);
    expect(result.rays.some(ray => !ray.clear)).toBe(true);
    expect(result.cover).toBeGreaterThan(0);
    expect(result.cover).toBeLessThan(1);
  });

  it('measures elevation through full height and keeps overlapping woods from doubling cover', () => {
    const setup = setupForBoard();
    setup.units[0].position = { x: 2, y: 8, z: 4 };
    setup.units[1].position = { x: 20, y: 8, z: 4 };
    const building = makeStructure(setup.board, 'building', { x: 10, y: 5, w: 1, d: 6 });
    setup.board.structures.push(building);
    const high = queryVisibility(setup, config(setup), setup.units[0].id, setup.units[1].id, { range: 30, origin: 'center', target: 'center' });
    expect(high.visible).toBe(true);
    setup.units[0].position = { x: 2, y: 8, z: 0 };
    setup.units[1].position = { x: 20, y: 8, z: 0 };
    const low = queryVisibility(setup, config(setup), setup.units[0].id, setup.units[1].id, { range: 30, origin: 'center', target: 'center' });
    expect(low.visible).toBe(false);
    const woodsSetup = setupForBoard();
    const one = makeStructure(woodsSetup.board, 'woods', { x: 8, y: 4, w: 8, d: 8 });
    woodsSetup.board.structures.push(one);
    const oneCover = queryVisibility(woodsSetup, config(woodsSetup), woodsSetup.units[0].id, woodsSetup.units[1].id, { range: 30, origin: 'center', target: 'center' }).cover;
    const overlap = makeStructure(woodsSetup.board, 'woods', { x: 8, y: 4, w: 8, d: 8 });
    woodsSetup.board.structures.push(overlap);
    const twoCover = queryVisibility(woodsSetup, config(woodsSetup), woodsSetup.units[0].id, woodsSetup.units[1].id, { range: 30, origin: 'center', target: 'center' }).cover;
    expect(twoCover).toBeCloseTo(oneCover);
  });

  it('uses woods optical depth for blocking while preserving canopy cover when sight blocking is disabled', () => {
    const setup = setupForBoard();
    const woods = makeStructure(setup.board, 'woods', { x: 8, y: 4, w: 8, d: 8 });
    setup.board.structures.push(woods);
    const dense = config(setup);
    dense.profiles[woods.id] = { ...dense.profiles.woods, blocksSight: true, density: 1, cover: .5 };
    const blocked = queryVisibility(setup, dense, setup.units[0].id, setup.units[1].id, { range: 30, origin: 'center', target: 'center' });
    expect(blocked.visible).toBe(false);
    expect(blocked.blockedBy.join(' ')).toMatch(/woods/i);
    expect(blocked.explanation.join(' ')).toMatch(/optical depth|density/i);
    const canopy = config(setup);
    canopy.profiles[woods.id] = { ...dense.profiles[woods.id], blocksSight: false };
    const throughCanopy = queryVisibility(setup, canopy, setup.units[0].id, setup.units[1].id, { range: 30, origin: 'center', target: 'center' });
    expect(throughCanopy.visible).toBe(true);
    expect(throughCanopy.cover).toBeGreaterThan(0);
  });

  it('uses authored blocksSight profiles for ground terrain volumes', () => {
    const setup = setupForBoard();
    const water = makeStructure(setup.board, 'water', { x: 8, y: 4, w: 8, d: 8 });
    water.name = 'Water barrier';
    water.height = 3;
    setup.board.structures.push(water);
    const spatial = config(setup);
    spatial.profiles[water.id] = { ...spatial.profiles.water, blocksSight: true, density: 1 };
    const result = queryVisibility(setup, spatial, setup.units[0].id, setup.units[1].id, { range: 30, origin: 'center', target: 'center' });
    expect(result.visible).toBe(false);
    expect(result.blockedBy.join(' ')).toMatch(/water/i);
  });

  it('reports a named roof surface when a rising sight line crosses a floor volume', () => {
    const setup = setupForBoard();
    const building = makeStructure(setup.board, 'building', { x: 9, y: 5, w: 6, d: 6 });
    setup.board.structures.push(building);
    setup.units[0].position = { x: 12, y: 8, z: 0 };
    setup.units[1].position = { x: 20, y: 8, z: 10 };
    const result = queryVisibility(setup, config(setup), setup.units[0].id, setup.units[1].id, { range: 30, origin: 'center', target: 'center' });
    expect(result.visible).toBe(false);
    expect(result.blockedBy.join(' ')).toMatch(/roof/i);
  });
});
