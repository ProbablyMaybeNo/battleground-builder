import type { Heatmap } from '../../simulation/simulateV2/types';

export function normalizedCells({ cells, cellInches }: Heatmap, width: number, depth: number) {
  const peak = cells.reduce((max, cell) => Math.max(max, cell.count), 0);
  if (!peak) return [];
  return cells.map(({ x, y, count }) => ({
    left: x * cellInches, right: Math.min(width, (x + 1) * cellInches),
    top: y * cellInches, bottom: Math.min(depth, (y + 1) * cellInches),
    intensity: count / peak,
  }));
}
