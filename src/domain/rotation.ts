import {bounds, type Board, type Side} from './model';

/** Quarter turns keep footprints in the existing axis-aligned board format. */
export function rotatedBoard(board:Board,id:string,turns:number):Board {
  const original=board.structures.find(s=>s.id===id);
  const steps=((Math.trunc(turns)%4)+4)%4;
  if(!original||!steps)return board;
  let structure=original,elements=board.elements.filter(e=>e.parentId===id);
  const sides:Record<Side,Side>={north:'east',east:'south',south:'west',west:'north'};
  for(let i=0;i<steps;i++){
    const r=bounds(structure),minX=r.x-structure.x,minY=r.y-structure.y;
    // Preserve the centre where grid parity allows it. With odd/even sides,
    // choose the nearest whole-cell shift without accumulating rounding drift.
    const shift=board.grid.snap?Math.trunc((r.w-r.d)/2):(r.w-r.d)/2;
    structure={...structure,x:r.x+shift,y:r.y-shift,parts:structure.parts.map(p=>({x:r.d-(p.y-minY)-p.d,y:p.x-minX,w:p.d,d:p.w}))};
    elements=elements.map(e=>({...e,x:r.d-(e.y-minY),y:e.x-minX,side:sides[e.side]}));
  }
  return {...board,structures:board.structures.map(s=>s.id===id?structure:s),elements:board.elements.map(e=>elements.find(a=>a.id===e.id)??e)};
}
