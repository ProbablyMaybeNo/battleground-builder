import type { Board, Element, ElementKind, Rect, Side, Structure } from './model';
import { exteriorEdges, uid } from './model';

export type BuildingPresetId = 'basic' | 'large' | 'l-shape' | 'tall';
export interface BuildingPreset { id: BuildingPresetId; name: string; width: number; depth: number; floors: number; summary: string }
export interface BuildingPresetPlan { structure: Structure; elements: Element[] }

export const buildingPresets: BuildingPreset[] = [
  { id: 'basic', name: 'Building Basic', width: 6, depth: 6, floors: 1, summary: '6 × 6 · 1 door + 2 windows per side' },
  { id: 'large', name: 'Building Large', width: 12, depth: 12, floors: 1, summary: '12 × 12 · 2 doors + 4 windows per side' },
  { id: 'l-shape', name: 'L-Shape', width: 8, depth: 8, floors: 1, summary: '8 × 8 footprint · 2 doors + 5 windows' },
  { id: 'tall', name: 'Tall Building', width: 10, depth: 10, floors: 2, summary: '10 × 10 · 2 stories · internal stair access + windows' },
];

export function getBuildingPreset(id: BuildingPresetId) {
  const preset = buildingPresets.find(item => item.id === id);
  if (!preset) throw new Error('Choose a valid building template.');
  return preset;
}

/** Grid-aligned footprint centered under the pointer, clamped to the board. */
export function buildingPresetRectAt(board: Board, id: BuildingPresetId, x: number, y: number): Rect {
  const preset = getBuildingPreset(id);
  if (preset.width > board.width || preset.depth > board.depth) throw new Error(`${preset.name} needs a board at least ${preset.width} × ${preset.depth} inches.`);
  return { x: Math.max(0, Math.min(board.width - preset.width, Math.round(x - preset.width / 2))), y: Math.max(0, Math.min(board.depth - preset.depth, Math.round(y - preset.depth / 2))), w: preset.width, d: preset.depth };
}

function edgeOpening(structure: Structure, type: ElementKind, side: Side, along: number, floor: number, id: string): Element {
  const edge = exteriorEdges(structure).find(item => {
    if (item.side !== side) return false;
    const start = side === 'north' || side === 'south' ? item.x : item.y;
    return along >= start + 0.5 && along <= start + item.length - 0.5;
  });
  if (!edge) throw new Error(`The ${type} does not fit on the ${side} wall of this template.`);
  const horizontal = side === 'north' || side === 'south';
  return { id, name: type === 'access' ? 'Access point' : type[0].toUpperCase() + type.slice(1), type, parentId: structure.id, x: horizontal ? along : edge.x, y: horizontal ? edge.y : along, side, floor, width: 1 };
}

export function createBuildingPresetPlan(board: Board, id: BuildingPresetId, rect: Rect, preview = false, stories = getBuildingPreset(id).floors): BuildingPresetPlan {
  const preset = getBuildingPreset(id);
  if (!Number.isInteger(stories) || stories < 1 || stories > 12) throw new Error('Choose between 1 and 12 stories for this building.');
  const structure: Structure = {
    id: preview ? `preview-${id}` : uid(),
    name: `${preset.name} ${String(board.structures.filter(item => item.name.startsWith(preset.name)).length + 1).padStart(2, '0')}`,
    type: 'building', x: rect.x, y: rect.y,
    parts: id === 'l-shape' ? [{ x: 0, y: 0, w: 8, d: 3 }, { x: 0, y: 3, w: 3, d: 5 }] : [{ x: 0, y: 0, w: preset.width, d: preset.depth }],
    floors: stories, height: stories * 3, opacity: 1,
  };
  const elements: Element[] = [];
  const add = (type: ElementKind, side: Side, along: number, floor = 1) => {
    const index = elements.length;
    elements.push(edgeOpening(structure, type, side, along, floor, preview ? `preview-${id}-${index}` : uid()));
  };
  if (id === 'basic') {
    for (const side of ['north', 'east', 'south', 'west'] as const) { add('window', side, 1.5); add('doorway', side, 3); add('window', side, 4.5); }
  } else if (id === 'large') {
    for (const side of ['north', 'east', 'south', 'west'] as const) { for (const along of [1, 5, 7, 11]) add('window', side, along); add('doorway', side, 3); add('doorway', side, 9); }
  } else if (id === 'l-shape') {
    add('doorway', 'north', 2.5); add('doorway', 'west', 6.5);
    add('window', 'north', 6.5); add('window', 'east', 1.5); add('window', 'west', 1.5); add('window', 'west', 3.5); add('window', 'south', 1.5);
  } else {
    add('doorway', 'south', 5); add('window', 'north', 2.5); add('window', 'north', 7.5);
  }
  // Upper stories get exterior windows only; none should have doors opening outside.
  for (let floor = 2; floor <= stories; floor += 1) {
    if (id === 'large') {
      for (const side of ['north', 'east', 'south', 'west'] as const) for (const along of [1, 5, 7, 11]) add('window', side, along, floor);
    } else if (id === 'l-shape') {
      add('window', 'north', 6.5, floor); add('window', 'east', 1.5, floor); add('window', 'west', 1.5, floor); add('window', 'west', 3.5, floor); add('window', 'south', 1.5, floor);
    } else if (id === 'basic') {
      for (const side of ['north', 'east', 'south', 'west'] as const) { add('window', side, 1.5, floor); add('window', side, 4.5, floor); }
    } else {
      for (const side of ['north', 'east', 'south', 'west'] as const) { add('window', side, 2.5, floor); add('window', side, 7.5, floor); }
    }
  }
  // A vertically aligned interior access marker on every story connects the
  // floors without creating doors or ladders on the building's exterior.
  if (stories > 1) {
    const [x, y] = id === 'l-shape' ? [1.5, 5.5] : id === 'large' ? [6, 6] : id === 'tall' ? [5, 5] : [3, 3];
    for (let floor = 1; floor <= stories; floor += 1) {
      const index = elements.length;
      elements.push({ id: preview ? `preview-${id}-${index}` : uid(), name: 'Internal access point', type: 'access', parentId: structure.id, x, y, side: 'north', floor, width: 0.75, placement: 'interior' });
    }
  }
  return { structure, elements };
}
