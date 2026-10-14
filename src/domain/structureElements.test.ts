import { describe, expect, it } from 'vitest';
import { emptyBoard, makeStructure, type Structure } from './model';
import { suggestedStructureElements } from './structureElements';

function building(size: number, floors = 1) {
  const board = emptyBoard();
  const structure = makeStructure(board, 'building', { x: 2, y: 2, w: size, d: size });
  structure.floors = floors;
  structure.height = floors * 3;
  board.structures.push(structure);
  return { board, structure };
}

describe('suggested structure elements', () => {
  it.each([[4, 1, 5], [6, 1, 8], [10, 2, 14]])('makes a sensible %i inch layout', (size, doors, total) => {
    const { board, structure } = building(size);
    const elements = suggestedStructureElements(board, structure, 1);
    expect(elements).toHaveLength(total);
    expect(elements.filter(e => e.type === 'doorway')).toHaveLength(doors);
    expect(new Set(elements.map(e => e.side)).size).toBe(4);
  });

  it('puts windows but no outside doors on upper floors', () => {
    const { board, structure } = building(10, 3);
    const elements = suggestedStructureElements(board, structure, 2);
    expect(elements).toHaveLength(12);
    expect(elements.every(e => e.type === 'window' && e.floor === 2)).toBe(true);
  });

  it('does not duplicate or overwrite openings already occupying a slot', () => {
    const { board, structure } = building(6);
    const first = suggestedStructureElements(board, structure, 1);
    board.elements.push(...first);
    expect(suggestedStructureElements(board, structure, 1)).toEqual([]);
  });

  it('leaves irregular footprints for manual placement', () => {
    const { board, structure } = building(6);
    (structure as Structure).parts.push({ x: 6, y: 0, w: 2, d: 2 });
    expect(suggestedStructureElements(board, structure, 1)).toEqual([]);
  });
});
