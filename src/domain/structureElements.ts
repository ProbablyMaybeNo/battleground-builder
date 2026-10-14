import type { Board, Element, ElementKind, Side, Structure } from './model';
import { bounds, uid } from './model';

const sides: Side[] = ['north', 'east', 'south', 'west'];
const horizontal = (side: Side) => side === 'north' || side === 'south';

/** A conservative starter layout for a single floor of a rectangular building. */
export function suggestedStructureElements(board: Board, structure: Structure, floor: number): Element[] {
  if (structure.type !== 'building' || structure.parts.length !== 1) return [];
  const { w, d } = bounds(structure);
  const added: Element[] = [];
  for (const side of sides) {
    const length = horizontal(side) ? w : d;
    const count = length <= 4 ? 1 : length < 9 ? 2 : 3;
    const withDoor = floor === 1 && (side === 'south' || (Math.min(w, d) >= 9 && side === 'north'));
    const slots = withDoor && ((count === 1 && length >= 3) || count === 3) ? count + 1 : count;
    for (let i = 0; i < slots; i++) {
      const type: ElementKind = withDoor && i === Math.floor(slots / 2) ? 'doorway' : 'window';
      const along = Number(((i + 1) * length / (slots + 1)).toFixed(6));
      const edge = structure.parts[0];
      const x = horizontal(side) ? edge.x + along : edge.x + (side === 'east' ? edge.w : 0);
      const y = horizontal(side) ? edge.y + (side === 'south' ? edge.d : 0) : edge.y + along;
      const candidate: Element = { id: uid(), name: type === 'doorway' ? 'Doorway' : 'Window', type, parentId: structure.id, x, y, side, floor, width: 1 };
      const conflicts = [...board.elements, ...added].some(other =>
        other.parentId === structure.id && other.floor === floor && other.side === side && other.placement !== 'interior' &&
        Math.abs((horizontal(side) ? other.y : other.x) - (horizontal(side) ? y : x)) < 0.01 &&
        Math.abs((horizontal(side) ? other.x : other.y) - (horizontal(side) ? x : y)) < (other.width + candidate.width) / 2 + 0.01,
      );
      if (!conflicts) added.push(candidate);
    }
  }
  return added;
}
