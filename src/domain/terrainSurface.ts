import { rects, type Board, type Rect, type Structure } from './model';

/** A rectangular piece of one drawn footprint, in board coordinates. */
export interface TerrainSpan extends Rect {
  axis: 'x' | 'y';
  startHeight: number;
  endHeight: number;
  kind: 'surface' | 'ramp' | 'bridge';
}

export function onSpan(span: Rect, x: number, y: number) {
  return x >= span.x-1e-6 && x <= span.x+span.w+1e-6 && y >= span.y-1e-6 && y <= span.y+span.d+1e-6;
}

/** Fractions where a line enters or leaves a piece, in travel order. */
export function spanCuts(spans: TerrainSpan[], start: {x:number;y:number}, end: {x:number;y:number}) {
  const cuts = new Set([0,1]);
  const dx = end.x-start.x, dy = end.y-start.y;
  for (const p of spans) {
    for (const t of [(p.x-start.x)/dx,(p.x+p.w-start.x)/dx,(p.y-start.y)/dy,(p.y+p.d-start.y)/dy]) {
      if (t>0 && t<1 && onSpan(p,start.x+t*dx,start.y+t*dy)) cuts.add(t);
    }
  }
  return [...cuts].sort((a,b)=>a-b);
}

export function spanHeight(span: TerrainSpan, x: number, y: number) {
  const t = span.axis === 'x' ? (x - span.x) / span.w : (y - span.y) / span.d;
  return span.startHeight + (span.endHeight - span.startHeight) * Math.max(0, Math.min(1, t));
}

/** Slice across the width only where the platform coverage changes. Each strip
 * then has a simple ordered sequence of landings, approaches and open gaps. */
export function terrainSpans(board: Board, s: Structure): TerrainSpan[] {
  const platforms = board.structures.filter(p => p.type === 'platform')
    .flatMap(p => rects(p).map(rect => ({ ...rect, height: p.height })));
  return rects(s).flatMap(part => {
    const horizontal = part.w >= part.d;
    const along = horizontal ? 'x' : 'y', across = horizontal ? 'y' : 'x';
    const length = horizontal ? 'w' : 'd', width = horizontal ? 'd' : 'w';
    const start = part[along], end = start + part[length];
    const left = part[across], right = left + part[width];
    const supports = platforms.filter(p => p[along] <= end && p[along] + p[length] >= start && p[across] < right && p[across] + p[width] > left);
    const cuts = [...new Set([left, right, ...supports.flatMap(p => [Math.max(left, p[across]), Math.min(right, p[across] + p[width])])])].sort((a,b) => a-b);
    const spans: TerrainSpan[] = [];
    for (let i = 1; i < cuts.length; i++) {
      const low = cuts[i-1], high = cuts[i];
      const landings = supports.filter(p => p[across] < high && p[across] + p[width] > low).sort((a,b) => a[along] - b[along]);
      const add = (a: number, b: number, z1: number, z2 = z1, kind: TerrainSpan['kind'] = 'surface') => {
        if (b <= a) return;
        const rect = horizontal ? {x:a, y:low, w:b-a, d:high-low} : {x:low, y:a, w:high-low, d:b-a};
        spans.push({...rect, axis:along, startHeight:z1, endHeight:z2, kind});
      };
      const gap = (a: number, b: number, from: number, to: number) => {
        if (s.type !== 'road' || (!from && !to)) return add(a,b,0);
        if (from && to) return add(a,b,from,to,'bridge');
        // Two inches of approach per inch of rise, capped by the drawn length.
        if (to) {
          const foot = Math.max(a, b - 2 * to);
          add(a,foot,0); add(foot,b,0,to,'ramp');
        } else {
          const foot = Math.min(b, a + 2 * from);
          add(a,foot,from,0,'ramp'); add(foot,b,0);
        }
      };
      let cursor = start, height = 0;
      for (const p of landings) {
        const a = Math.max(start,p[along]), b = Math.min(end,p[along]+p[length]);
        if (a > cursor) gap(cursor,a,height,p.height);
        add(a,b,p.height);
        cursor = b;
        height = p.height;
      }
      if (cursor < end) gap(cursor,end,height,0);
    }
    return spans;
  });
}
