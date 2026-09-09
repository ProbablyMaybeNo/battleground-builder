import { describe, expect, it } from 'vitest';
import { footprintDistance, footprintOverlaps } from './footprint';

describe('deployment footprint geometry', () => {
  it('keeps circle tangency non-colliding at a non-cardinal position', () => {
    const first = { shape: 'circle' as const, width: 2 };
    const angle = Math.PI / 7;
    const secondX = Math.cos(angle) * 2;
    const secondY = Math.sin(angle) * 2;
    expect(footprintOverlaps(first, 0, 0, first, secondX, secondY)).toBe(false);
    expect(footprintDistance(first, 0, 0, first, secondX, secondY)).toBeCloseTo(0);
    expect(footprintOverlaps(first, 0, 0, first, secondX * .99, secondY * .99)).toBe(true);
  });

  it('uses the rotated rectangle edges for circle contact', () => {
    const rectangle = { shape: 'rectangle' as const, width: 4, depth: 2, facing: 37 };
    const theta = (37 * Math.PI) / 180;
    const right = { x: Math.cos(theta), y: -Math.sin(theta) };
    const tangent = { x: right.x * 3, y: right.y * 3 };
    expect(footprintOverlaps({ shape: 'circle', width: 2 }, tangent.x, tangent.y, rectangle, 0, 0)).toBe(false);
    const near = { x: right.x * 2.9, y: right.y * 2.9 };
    expect(footprintOverlaps({ shape: 'circle', width: 2 }, near.x, near.y, rectangle, 0, 0)).toBe(true);
  });
});
