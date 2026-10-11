import { describe, expect, it } from 'vitest';
import { emptyBoard, elementFits, exteriorEdges } from './model';
import { buildingPresetRectAt, buildingPresets, createBuildingPresetPlan } from './buildingPresets';

describe('building templates', () => {
  it('creates basic and large buildings with the requested perimeter openings', () => {
    const board = emptyBoard();
    const basic = createBuildingPresetPlan(board, 'basic', { x: 4, y: 4, w: 6, d: 6 });
    expect(basic.elements.filter(e => e.type === 'doorway')).toHaveLength(4);
    expect(basic.elements.filter(e => e.type === 'window')).toHaveLength(8);
    expect(new Set(basic.elements.map(e => e.side))).toEqual(new Set(['north', 'east', 'south', 'west']));
    const large = createBuildingPresetPlan(board, 'large', { x: 4, y: 4, w: 12, d: 12 });
    expect(large.elements.filter(e => e.type === 'doorway')).toHaveLength(8);
    expect(large.elements.filter(e => e.type === 'window')).toHaveLength(16);
  });
  it('keeps the L footprint and all seven openings on exposed perimeter edges', () => {
    const plan = createBuildingPresetPlan(emptyBoard(), 'l-shape', { x: 4, y: 4, w: 8, d: 8 });
    expect(plan.structure.parts).toEqual([{ x: 0, y: 0, w: 8, d: 3 }, { x: 0, y: 3, w: 3, d: 5 }]);
    expect(plan.elements.filter(e => e.type === 'doorway')).toHaveLength(2);
    expect(plan.elements.filter(e => e.type === 'window')).toHaveLength(5);
    const edges = exteriorEdges(plan.structure);
    for (const e of plan.elements) expect(edges.some(edge => edge.side === e.side && (edge.side === 'north' || edge.side === 'south' ? e.y === edge.y && e.x >= edge.x + .5 && e.x <= edge.x + edge.length - .5 : e.x === edge.x && e.y >= edge.y + .5 && e.y <= edge.y + edge.length - .5))).toBe(true);
  });
  it('adds only exterior windows and one access point on each added story', () => {
    const plan = createBuildingPresetPlan(emptyBoard(), 'tall', { x: 4, y: 4, w: 10, d: 10 });
    expect(plan.structure).toMatchObject({ floors: 2, height: 6 });
    expect(plan.elements.filter(e => e.type === 'doorway')).toHaveLength(1);
    expect(plan.elements.filter(e => e.type === 'window' && e.floor === 1)).toHaveLength(2);
    expect(plan.elements.filter(e => e.type === 'window' && e.floor === 2)).toHaveLength(8);
    expect(plan.elements.filter(e => e.type === 'access').map(e => e.floor)).toEqual([1, 2]);
    expect(plan.elements.filter(e => e.type === 'access').every(e => e.placement === 'interior')).toBe(true);
    expect(plan.elements.filter(e => e.type === 'doorway' && e.floor > 1)).toHaveLength(0);
  });
  it('supports multiple stories, validates story counts, and centers/clamps previews', () => {
    const board = emptyBoard(20, 18);
    expect(buildingPresetRectAt(board, 'basic', 10, 9)).toEqual({ x: 7, y: 6, w: 6, d: 6 });
    expect(buildingPresetRectAt(board, 'large', 0, 0)).toEqual({ x: 0, y: 0, w: 12, d: 12 });
    expect(() => buildingPresetRectAt(emptyBoard(8, 8), 'large', 4, 4)).toThrow('at least 12 × 12');
    expect(() => createBuildingPresetPlan(board, 'basic', { x: 1, y: 1, w: 6, d: 6 }, false, 0)).toThrow('between 1 and 12');
    const multiStoryPlans = (['basic', 'large', 'l-shape', 'tall'] as const).map(id => {
      const preset = buildingPresets.find(item => item.id === id)!;
      return createBuildingPresetPlan(board, id, { x: 1, y: 1, w: preset.width, d: preset.depth }, false, 3);
    });
    for (const plan of multiStoryPlans) {
      const access = plan.elements.filter(e => e.type === 'access');
      expect(access.map(e => e.floor)).toEqual([1, 2, 3]);
      expect(access.every(e => e.placement === 'interior' && e.x === access[0].x && e.y === access[0].y)).toBe(true);
      expect(access.every(e => elementFits(plan.structure, e))).toBe(true);
      expect(plan.elements.filter(e => e.type === 'doorway' && e.floor > 1)).toHaveLength(0);
    }
    expect(buildingPresets).toHaveLength(4);
  });
});
