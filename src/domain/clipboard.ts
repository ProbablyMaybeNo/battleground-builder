import {type Board,type Structure,type Element,type Marker,uid,placementError,inside,bounds} from './model';

export interface BoardClipboard {
 structures:Structure[];
 elements:Element[];
 markers:Marker[];
 offset:number;
}

export function copySelection(board:Board,ids:string[],cut=false):BoardClipboard|null {
 const structures=board.structures.filter(s=>ids.includes(s.id));
 const markers=board.markers.filter(m=>ids.includes(m.id));
 if(!structures.length&&!markers.length)return null;
 return structuredClone({structures:structures.map(s=>({...s,color:s.color??board.types[s.type].color})),markers,
  elements:board.elements.filter(e=>structures.some(s=>s.id===e.parentId)),offset:cut?0:1});
}

export function pasteSelection(board:Board,clipboard:BoardClipboard):{board:Board;ids:string[]} {
 const parentIds=new Map(clipboard.structures.map(s=>[s.id,uid()]));
 const childIds=new Map(clipboard.elements.map(e=>[e.id,uid()]));
 const markerIds=new Map(clipboard.markers.map(m=>[m.id,uid()]));
 const remap=(links?:string[])=>links?{rulesLinks:links.flatMap(id=>{
  const copy=parentIds.get(id)??childIds.get(id)??markerIds.get(id);return copy?[copy]:[];
 })}:{};
 const structures=clipboard.structures.map(s=>({...s,id:parentIds.get(s.id)!,...remap(s.rulesLinks)}));
 const markers=clipboard.markers.map(m=>({...m,id:markerIds.get(m.id)!,...remap(m.rulesLinks)}));
 const elements=clipboard.elements.map(e=>({...e,id:childIds.get(e.id)!,parentId:parentIds.get(e.parentId)!,wallId:e.wallId?childIds.get(e.wallId):undefined}));
 const boxes=[...structures.map(bounds),...markers];
 const minDx=Math.ceil(-Math.min(...boxes.map(r=>r.x))),maxDx=Math.floor(board.width-Math.max(...boxes.map(r=>r.x+r.w)));
 const minDy=Math.ceil(-Math.min(...boxes.map(r=>r.y))),maxDy=Math.floor(board.depth-Math.max(...boxes.map(r=>r.y+r.d)));
 function attempt(dx:number,dy:number) {
  if(dx<minDx||dx>maxDx||dy<minDy||dy>maxDy)return null;
  const ss=structures.map(s=>({...s,x:s.x+dx,y:s.y+dy}));
  const ms=markers.map(m=>({...m,x:m.x+dx,y:m.y+dy}));
  if(placementError(board,ss,[])||ms.some(m=>!inside(m,board)))return null;
  return {board:{...board,structures:[...board.structures,...ss],elements:[...board.elements,...elements],markers:[...board.markers,...ms]},ids:[...ss,...ms].map(s=>s.id)};
 }
 // Prefer a small offset, then search nearby board space without changing the copied arrangement.
 const preferred=attempt(clipboard.offset,clipboard.offset);if(preferred)return preferred;
 const limit=Math.max(Math.abs(minDx),Math.abs(maxDx),Math.abs(minDy),Math.abs(maxDy));
 for(let r=0;r<=limit;r++){
  for(let x=-r;x<=r;x++)for(const y of r===0?[0]:[-r,r]){const result=attempt(x,y);if(result)return result;}
  for(let y=-r+1;y<r;y++)for(const x of [-r,r]){const result=attempt(x,y);if(result)return result;}
 }
 throw Error('No room to paste this selection. Free some space or use a larger board.');
}
