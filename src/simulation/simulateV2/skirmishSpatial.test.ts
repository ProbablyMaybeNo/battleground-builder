import { describe, expect, it } from 'vitest';
import { emptyBoard, makeStructure } from '../../domain/model';
import { clearPath } from './spatial';
import { deployUnits, distance, findPath, lineOfSight, moveAlongPath, terrainFor } from './skirmishSpatial';
import { defaultTerrainTags, type TeamSetup } from './skirmishTypes';

const start = { x: 1, y: 5 }, goal = { x: 19, y: 5 };

describe('skirmish movement and visibility', () => {
  it('routes around corners with clearance and clamps a multi-leg move to budget', () => {
    const b = emptyBoard(20, 10);
    b.structures.push(makeStructure(b, 'building', { x: 8, y: 3, w: 4, d: 5 }));
    const field = terrainFor(b);
    const path = findPath(start, goal, field);
    expect(path).toHaveLength(4);
    expect(path[1].y).toBeLessThan(2.75);
    expect(path[2].x).toBeGreaterThan(12.25);
    const steps = moveAlongPath(start, goal, field, 10);
    expect(steps).toHaveLength(2);
    expect(distance(start, steps[0]) + distance(steps[0], steps[1])).toBeCloseTo(10);
    for (let i = 1; i < path.length; i++) expect(clearPath(path[i - 1], path[i], field.solids)).toBe(true);
    b.structures.push(makeStructure(b, 'wall', { x: 6, y: 0, w: .1, d: 10 }));
    expect(findPath(start, goal, terrainFor(b))).toEqual([]);
  });

  it('can approach the scoring perimeter of a marker inside a solid footprint', () => {
    const board = emptyBoard(20, 10);
    const marker = { x: 10, y: 5 };
    board.structures.push(makeStructure(board, 'building', { x: 9, y: 4, w: 2, d: 2 }));
    const field = terrainFor(board);
    const endpoint = moveAlongPath(start, marker, field, 10, 3).at(-1)!;
    expect(distance(endpoint, marker)).toBeLessThanOrEqual(3);
    expect(clearPath(start, endpoint, field.solids)).toBe(true);
  });

  it('charges twice for the crossed distance, merging overlapping difficult footprints', () => {
    const b = emptyBoard(20, 10);
    for (const x of [3, 4]) b.structures.push(makeStructure(b, 'water', { x, y: 0, w: 4, d: 10 }));
    expect(moveAlongPath(start, goal, terrainFor(b), 6)).toEqual([{ x: 5, y: 5 }]);
    expect(moveAlongPath(start, goal, terrainFor(b), 13)[0].x).toBeCloseTo(9);
  });

  it('samples center and flank rays and recognizes custom cover tags and solid fallback', () => {
    const b = emptyBoard(20, 10);
    const wall = makeStructure(b, 'scatter', { x: 8, y: 4, w: 2, d: 2 });
    b.structures.push(wall);
    expect(lineOfSight(start, goal, terrainFor(b))).toEqual({ hasLos: false, inCover: false, distance: 18 });
    wall.y = 5;
    expect(lineOfSight(start, goal, terrainFor(b))).toMatchObject({ hasLos: true, inCover: true });
    wall.y = 4;
    wall.rulesLinks = ['Sand Bags'];
    const field = terrainFor(b, { ...defaultTerrainTags(), coverTags: ['sand_bags'] });
    expect(lineOfSight(start, goal, field)).toEqual({ hasLos: true, inCover: true, distance: 18 });
    expect(lineOfSight(start, goal, terrainFor(emptyBoard()))).toMatchObject({ hasLos: true, inCover: false });
  });

  it('swaps deployment zones or configured edges without swapping profiles', () => {
    const b = emptyBoard(20, 10);
    const teams: TeamSetup[] = (['A', 'B'] as const).map(team => ({
      team, name: team, roster: [{ unitTemplateId: team, count: 1 }], spawnEdge: team === 'A' ? 'south' : 'north',
      spawnDepthInches: 4, aiPosture: 'balanced',
    }));
    const units = teams.map(({ team }) => ({ team, id: team, name: team, moveInches: 2, rangeInches: 3, count: 1, hp: 4 }));
    expect(deployUnits(b, teams, units, false).map(u => u.y)).toEqual([8, 2]);
    expect(deployUnits(b, teams, units, true).map(u => u.y)).toEqual([2, 8]);
    b.markers = [1, 15].map(x => ({ name: 'Zone', id: String(x), type: 'deployment', x, y: 2, w: 2, d: 4, color: '', notes: '' }));
    expect(deployUnits(b, teams, units, false).map(u => u.x)).toEqual([2, 16]);
    expect(deployUnits(b, teams, units, true).map(u => [u.profile.id, u.x])).toEqual([['A', 16], ['B', 2]]);
  });
});
