export type StructureKind = 'building' | 'wall' | 'barrier' | 'platform' | 'container' | 'ruins' | 'scatter' | 'obstacle' | 'road' | 'water' | 'woods';
export type MarkerKind = 'objective' | 'terminal' | 'poi' | 'loot' | 'deployment';
export type ElementKind = 'access' | 'doorway' | 'window' | 'wall';
export type Side = 'north' | 'east' | 'south' | 'west';
export interface Rect { x: number; y: number; w: number; d: number }
export interface RulesBinding { systemId: string; cardId: string; parameters?: Record<string, string | number | boolean> }
export interface Structure { id: string; name: string; type: StructureKind; x: number; y: number; parts: Rect[]; floors: number; height: number; color?: string; opacity: number; rules?: RulesBinding; rulesLinks?: string[]; symbol?: string }
export interface Element { id: string; name: string; type: ElementKind; parentId: string; x: number; y: number; side: Side; floor: number; width: number; placement?: 'edge' | 'interior'; wallId?: string; autoLength?: boolean; rules?: RulesBinding }
export interface Marker extends Rect { id: string; name: string; type: MarkerKind; color: string; notes: string; rules?: RulesBinding; rulesLinks?: string[]; elevation?: number; symbol?: string }
export interface TypeStyle { name: string; color: string; height: number }
export interface Board { version: 1; name: string; width: number; depth: number; grid: { visible: boolean; snap: boolean }; appearance: 'teal' | 'slate'; types: Record<StructureKind, TypeStyle>; structures: Structure[]; elements: Element[]; markers: Marker[] }
export const FLOOR_HEIGHT = 3;
/** Letters shown for non-unit things that have no symbol of their own. */
export const DEFAULT_STRUCTURE_SYMBOL = 'S';
export const DEFAULT_MARKER_SYMBOL = 'O';
export const MAX_SYMBOL_LENGTH = 2;
/** Trimmed to at most two characters; empty means "use the default". */
export const normalizeSymbol = (value: string): string | undefined => Array.from(value.trim()).slice(0, MAX_SYMBOL_LENGTH).join('') || undefined;
export const usesStoreys = (type: StructureKind) => type === 'building' || type === 'ruins';
export const uid = () => crypto.randomUUID();
export const kinds: StructureKind[] = ['building', 'ruins', 'scatter', 'obstacle', 'road', 'water', 'woods', 'platform', 'wall', 'barrier', 'container'];
export const markerNames: Record<MarkerKind, string> = { objective: 'Objective', terminal: 'Terminal', poi: 'Point of interest', loot: 'Loot cache', deployment: 'Deployment zone' };
export const markerColors: Record<MarkerKind, string> = { objective: '#ff9867', terminal: '#61ddd9', poi: '#c9b6fa', loot: '#d4dc83', deployment: '#82c9ab' };
export function emptyBoard(width = 36, depth = 36): Board {
  return { version: 1, name: 'Untitled sector', width, depth, grid: { visible: true, snap: true }, appearance: 'teal', types: {
    ruins: { name: 'Ruins', color: '#b69c89', height: FLOOR_HEIGHT }, scatter: { name: 'Scatter', color: '#c4b785', height: 0.75 }, obstacle: { name: 'Obstacles', color: '#de9875', height: 1.5 }, road: { name: 'Roads', color: '#a3acb9', height: 0.25 }, water: { name: 'Rivers / lakes', color: '#49bde9', height: 0.25 }, woods: { name: 'Woods', color: '#72b77a', height: 0.5 },
    building: { name: 'Building', color: '#65cbd1', height: 3 }, wall: { name: 'Wall', color: '#b4c791', height: 3 }, barrier: { name: 'Barrier', color: '#d5c080', height: 1 }, platform: { name: 'Platform', color: '#93a8c7', height: 1 }, container: { name: 'Container', color: '#d89371', height: 2 },
  }, structures: [], elements: [], markers: [] };
}
export const rects = (s: Structure): Rect[] => s.parts.map(p => ({ ...p, x: p.x + s.x, y: p.y + s.y }));
export function bounds(s: Structure): Rect { const ps = rects(s); const x = Math.min(...ps.map(p => p.x)), y = Math.min(...ps.map(p => p.y)); return { x, y, w: Math.max(...ps.map(p => p.x + p.w)) - x, d: Math.max(...ps.map(p => p.y + p.d)) - y }; }
const EPS = 0.00001;
export const intersects = (a: Rect, b: Rect) => a.x < b.x + b.w - EPS && a.x + a.w > b.x + EPS && a.y < b.y + b.d - EPS && a.y + a.d > b.y + EPS;
export const contains = (a: Rect, x: number, y: number) => x >= a.x && y >= a.y && x < a.x + a.w && y < a.y + a.d;
export const inside = (r: Rect, b: Board) => r.x >= -EPS && r.y >= -EPS && r.x + r.w <= b.width + EPS && r.y + r.d <= b.depth + EPS;
export const area = (s: Structure) => s.parts.reduce((n, p) => n + p.w * p.d, 0);
export const groundLayer = (s: Structure | StructureKind) => ['woods','water','road'].includes(typeof s==='string'?s:s.type);
export function supportedBy(s:Structure,p:Structure):boolean {
  return rects(s).every(r=>rects(p).some(q=>r.x>=q.x-EPS&&r.y>=q.y-EPS&&r.x+r.w<=q.x+q.w+EPS&&r.y+r.d<=q.y+q.d+EPS));
}
export function elevation(board:Board,s:Structure):number {
  if(s.type==='platform')return 0;
  return Math.max(0,...board.structures.filter(p=>p.type==='platform'&&p.id!==s.id&&supportedBy(s,p)).map(p=>p.height));
}
export function placementError(board: Board, candidates: Structure[], ignored: string[] = candidates.map(s => s.id)): string | null {
  const rest = board.structures.filter(s => !ignored.includes(s.id));
  for (let i = 0; i < candidates.length; i++) {
    const a = candidates[i];
    if (rects(a).some(r => !inside(r, board))) return 'Keep the entire footprint inside the board.';
    for(const b of [...rest,...candidates.slice(i+1)]){
      if(groundLayer(a)||groundLayer(b)||!rects(a).some(ar=>rects(b).some(br=>intersects(ar,br))))continue;
      if(a.type==='platform'||b.type==='platform'){
        const p=a.type==='platform'?a:b,top=p===a?b:a;
        if(top.type==='platform')return 'Platforms cannot overlap other platforms.';
        const oldPlatform=board.structures.find(s=>s.id===p.id);
        const oldTop=board.structures.find(s=>s.id===top.id);
        const platformChanged=candidates.some(s=>s.id===p.id)&&(!oldPlatform||oldPlatform.type!=='platform'||oldPlatform.x!==p.x||oldPlatform.y!==p.y||JSON.stringify(oldPlatform.parts)!==JSON.stringify(p.parts));
        if(platformChanged&&oldTop&&(!oldPlatform||oldPlatform.type!=='platform'||!supportedBy(oldTop,oldPlatform)))return 'Place the platform first, then place structures on top.';
        if(supportedBy(top,p))continue;
        return 'A structure must fit entirely on its platform.';
      }
      return 'Structures cannot overlap. Place them edge to edge to join.';
    }
  }
  return null;
}
export function makeStructure(board: Board, type: StructureKind, r: Rect): Structure { const diameter=Math.min(r.w,r.d);return { id: uid(), name: `${board.types[type].name} ${String(board.structures.filter(s => s.type === type).length + 1).padStart(2, '0')}`, type, x: r.x, y: r.y, parts: [{ x: 0, y: 0, w:type==='woods'?diameter:r.w, d:type==='woods'?diameter:r.d }], floors: 1, height: usesStoreys(type) ? FLOOR_HEIGHT : board.types[type].height, opacity: 1 }; }
export const touches = (a: Structure, b: Structure) => rects(a).some(r => rects(b).some(q => ((Math.abs(r.x + r.w - q.x) < EPS || Math.abs(q.x + q.w - r.x) < EPS) && Math.min(r.y + r.d, q.y + q.d) > Math.max(r.y, q.y) + EPS) || ((Math.abs(r.y + r.d - q.y) < EPS || Math.abs(q.y + q.d - r.y) < EPS) && Math.min(r.x + r.w, q.x + q.w) > Math.max(r.x, q.x) + EPS)));
export function joinError(ss: Structure[]): string | null {
  if (ss.length < 2) return 'Select at least two buildings.';
  if (ss.some(s => s.type !== 'building')) return 'Join is available for buildings.';
  if (ss.some(s => s.floors !== ss[0].floors)) return 'Set the same floor count before joining.';
  const visited = new Set([ss[0].id]);
  for (let pass = 0; pass < ss.length; pass++) for (const a of ss) if (visited.has(a.id)) for (const b of ss) if (touches(a, b)) visited.add(b.id);
  return visited.size === ss.length ? null : 'Buildings must share an edge; touching corners do not count.';
}
export function joinStructures(board: Board, ids: string[]): Board {
  const ss = board.structures.filter(s => ids.includes(s.id)); const err = joinError(ss); if (err) throw Error(err);
  const base = [...ss].sort((a, b) => area(b) - area(a))[0];
  const joined = { ...base, parts: ss.flatMap(s => rects(s).map(p => ({ ...p, x: p.x - base.x, y: p.y - base.y }))) };
  return { ...board, structures: [...board.structures.filter(s => !ids.includes(s.id)), joined], elements: board.elements.map(e => { const parent = ss.find(s => s.id === e.parentId); return parent ? { ...e, parentId: base.id, x: e.x + parent.x - base.x, y: e.y + parent.y - base.y } : e; }) };
}
export interface Edge { x: number; y: number; length: number; side: Side }
// Coordinate compression produces the true union boundary, including concave joins.
export function footprintTiles(parts: Rect[]) {
  const xs = [...new Set(parts.flatMap(p => [p.x, p.x + p.w]))].sort((a, b) => a - b);
  const ys = [...new Set(parts.flatMap(p => [p.y, p.y + p.d]))].sort((a, b) => a - b);
  const has = (i: number, j: number) => i >= 0 && j >= 0 && i < xs.length - 1 && j < ys.length - 1 && parts.some(p => contains(p, (xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2));
  const tiles: (Rect & { n: boolean; e: boolean; s: boolean; west: boolean })[] = [];
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) if (has(i, j)) tiles.push({ x: xs[i], y: ys[j], w: xs[i + 1] - xs[i], d: ys[j + 1] - ys[j], n: !has(i, j - 1), e: !has(i + 1, j), s: !has(i, j + 1), west: !has(i - 1, j) });
  return tiles;
}
export function exteriorEdges(s: Structure): Edge[] {
  return footprintTiles(s.parts).flatMap(p => [p.n && { x: p.x, y: p.y, length: p.w, side: 'north' }, p.e && { x: p.x + p.w, y: p.y, length: p.d, side: 'east' }, p.s && { x: p.x, y: p.y + p.d, length: p.w, side: 'south' }, p.west && { x: p.x, y: p.y, length: p.d, side: 'west' }].filter(Boolean) as Edge[]);
}
export function snapElement(s: Structure, x: number, y: number, type: ElementKind, floor = 1): Element {
  let best = { x: 0, y: 0, side: 'north' as Side, distance: Infinity, width: 1 };
  for (const edge of exteriorEdges(s)) {
    const horizontal = edge.side === 'north' || edge.side === 'south';
    const width = Math.min(1, edge.length);
    const offset = Math.max(width / 2, Math.min(edge.length - width / 2, Math.round((horizontal ? x - edge.x : y - edge.y) - 0.5) + 0.5));
    const ex = edge.x + (horizontal ? offset : 0), ey = edge.y + (horizontal ? 0 : offset), distance = Math.hypot(ex - x, ey - y);
    if (distance < best.distance) best = { x: ex, y: ey, side: edge.side, distance, width };
  }
  return { id: uid(), name: type === 'access' ? 'Access point' : type[0].toUpperCase() + type.slice(1), type, parentId: s.id, x: best.x, y: best.y, side: best.side, floor: Math.min(s.floors, Math.max(1, floor)), width: best.width };
}
const INTERIOR_WALL_HALF_THICKNESS = .11;
const INTERIOR_WALL_END_INSET = .3;
function floorSpans(s:Structure,horizontal:boolean,cross:number,halfThickness:number):{start:number;end:number}[]{
 const spans=s.parts.flatMap(part=>{
  const crossStart=horizontal?part.y:part.x,crossEnd=crossStart+(horizontal?part.d:part.w);
  if(cross<crossStart+halfThickness-1e-6||cross>crossEnd-halfThickness+1e-6)return [];
  const start=(horizontal?part.x:part.y)+INTERIOR_WALL_END_INSET,end=(horizontal?part.x+part.w:part.y+part.d)-INTERIOR_WALL_END_INSET;
  return end-start>=.25?[{start,end}]:[];
 }).sort((a,b)=>a.start-b.start);
 return spans.reduce<{start:number;end:number}[]>((merged,span)=>{
  const previous=merged.at(-1);
  if(previous&&span.start<=previous.end+1e-6)previous.end=Math.max(previous.end,span.end);
  else merged.push({...span});
  return merged;
 },[]);
}
/** Keep even older saved partitions behind the building's exterior face. */
export function visibleInteriorWall(s:Structure,wall:Element):Element{
 if(wall.type!=='wall'||wall.placement!=='interior')return wall;
 const horizontal=wall.side==='north'||wall.side==='south';
 const spans=floorSpans(s,horizontal,horizontal?wall.y:wall.x,INTERIOR_WALL_HALF_THICKNESS);
 const axis=horizontal?wall.x:wall.y;
 const span=spans.find(part=>axis>=part.start-1e-6&&axis<=part.end+1e-6);
 if(!span)return wall;
 const start=Math.max(span.start,axis-wall.width/2),end=Math.min(span.end,axis+wall.width/2);
 if(end-start<.25)return wall;
 return {...wall,x:horizontal?(start+end)/2:wall.x,y:horizontal?wall.y:(start+end)/2,width:end-start};
}
/** Keep floor hatches (including those in older saves) inside the footprint. */
export function visibleInteriorAccess(s:Structure,access:Element):Element{
 if(access.type!=='access'||access.placement!=='interior')return access;
 const inset=access.width/2+.15;
 const part=s.parts.find(p=>access.x>=p.x&&access.x<=p.x+p.w&&access.y>=p.y&&access.y<=p.y+p.d&&p.w>=inset*2&&p.d>=inset*2);
 if(!part)return access;
 return {...access,x:Math.max(part.x+inset,Math.min(part.x+part.w-inset,access.x)),y:Math.max(part.y+inset,Math.min(part.y+part.d-inset,access.y))};
}
function splitSpans(spans:{start:number;end:number}[],blockStart:number,blockEnd:number){
 return spans.flatMap(span=>{
  if(blockEnd<=span.start+1e-6||blockStart>=span.end-1e-6)return [span];
  return [{start:span.start,end:Math.min(span.end,blockStart)},{start:Math.max(span.start,blockEnd),end:span.end}].filter(piece=>piece.end-piece.start>=.25);
 });
}
function stretchInteriorWall(s:Structure,result:Element,side:Side,elements:Element[],ignoreId?:string):Element{
 const requestedLength=result.width;
 const horizontal=side==='north'||side==='south',half=INTERIOR_WALL_HALF_THICKNESS,axis=horizontal?result.x:result.y;
 let cross=horizontal?result.y:result.x;
 // Snap only the wall's cross-floor coordinate to a nearby perimeter. Its
 // endpoints are computed from the floor footprint below, not exterior walls.
 const boundaryCandidates=exteriorEdges(s).flatMap(edge=>{
  if(horizontal&&(edge.side==='north'||edge.side==='south')&&axis>=edge.x-.5&&axis<=edge.x+edge.length+.5){
   const value=edge.y+(edge.side==='north'?half:-half);
   return [{value,distance:Math.abs(cross-value)}];
  }
  if(!horizontal&&(edge.side==='west'||edge.side==='east')&&axis>=edge.y-.5&&axis<=edge.y+edge.length+.5){
   const value=edge.x+(edge.side==='west'?half:-half);
   return [{value,distance:Math.abs(cross-value)}];
  }
  return [];
 }).filter(candidate=>candidate.distance<=.65).sort((a,b)=>a.distance-b.distance);
 if(boundaryCandidates[0])cross=boundaryCandidates[0].value;
 const spans=floorSpans(s,horizontal,cross,half);
 const original=spans.find(span=>axis>=span.start-1e-6&&axis<=span.end+1e-6)
  ??spans.map(span=>({...span,distance:axis<span.start?span.start-axis:axis>span.end?axis-span.end:0})).filter(span=>span.distance<=.65).sort((a,b)=>a.distance-b.distance)[0];
 if(!original)return result;
 let available=[original];
 for(const wall of elements.filter(element=>element.id!==ignoreId&&element.id!==result.id&&element.type==='wall'&&element.placement==='interior'&&element.parentId===s.id&&element.floor===result.floor)){
  const otherHorizontal=wall.side==='north'||wall.side==='south';
  const otherCross=otherHorizontal?wall.y:wall.x;
  if(otherHorizontal===horizontal){
   if(Math.abs(cross-otherCross)<half*2){
    const center=otherHorizontal?wall.x:wall.y;
    available=splitSpans(available,center-wall.width/2-half,center+wall.width/2+half);
   }
  }else{
   const otherStart=(otherHorizontal?wall.x:wall.y)-wall.width/2-half;
   const otherEnd=(otherHorizontal?wall.x:wall.y)+wall.width/2+half;
   if(cross>=otherStart-1e-6&&cross<=otherEnd+1e-6){
    const center=otherHorizontal?wall.y:wall.x;
    available=splitSpans(available,center-half,center+half);
   }
  }
 }
 if(!available.length)return result;
 const target=horizontal?result.x:result.y;
 const chosen=available.find(span=>target>=span.start-1e-6&&target<=span.end+1e-6)
  ??available.map(span=>({...span,distance:target<span.start?span.start-target:target>span.end?target-span.end:0})).sort((a,b)=>a.distance-b.distance)[0];
 if(!chosen)return result;
 const availableLength=chosen.end-chosen.start;
 const length=requestedLength>0?Math.min(requestedLength,availableLength):availableLength;
 const start=requestedLength>0?Math.max(chosen.start,Math.min(chosen.end-length,target-length/2)):chosen.start;
 result.x=horizontal?start+length/2:cross;
 result.y=horizontal?cross:start+length/2;
 result.width=length;
 result.autoLength=requestedLength<=0;
 return result;
}
export function interiorElement(s: Structure, x: number, y: number, type: ElementKind, floor: number, side: Side, width: number, snap: boolean, elements: Element[] = [], ignoreId?: string): Element {
  const step = snap ? 1 : 0.25;
  const result: Element = { id: uid(), name: type === 'access' ? 'Access point' : type[0].toUpperCase() + type.slice(1), type, parentId: s.id, x: Math.round(x / step) * step, y: Math.round(y / step) * step, side, floor: Math.min(s.floors, Math.max(1, floor)), width, placement: 'interior' };
  if(type==='wall')return stretchInteriorWall(s,result,side,elements,ignoreId);
  // Openings align to the nearest wall on this floor; the stored link survives later edits.
  let best = .85;
  for(const wall of elements.filter(e=>e.id!==ignoreId&&e.type==='wall'&&e.placement==='interior'&&e.parentId===s.id&&e.floor===result.floor&&e.width>=width)) {
    const horizontal=wall.side==='north'||wall.side==='south';
    const along=Number(Math.max(-(wall.width-width)/2,Math.min((wall.width-width)/2,Math.round(((horizontal?x-wall.x:y-wall.y))/step)*step)).toFixed(6));
    const candidate={...result,x:Number((wall.x+(horizontal?along:0)).toFixed(6)),y:Number((wall.y+(horizontal?0:along)).toFixed(6)),side:wall.side,wallId:wall.id};
    const distance=Math.hypot(candidate.x-x,candidate.y-y);
    if(distance<best&&elementFits(s,candidate)){Object.assign(result,candidate);best=distance;}
  }
  if(result.wallId)return result;
  // Snap ends and the inner face to the building boundary, retaining the chosen orientation.
  const horizontal=side==='north'||side==='south', halfX=type==='access'?width/2+.15:horizontal?width/2:.11, halfY=type==='access'?width/2+.15:horizontal?.11:width/2;
  const xs=[result.x],ys=[result.y];
  for(const edge of exteriorEdges(s)) {
    if(edge.side==='west'&&Math.abs(x-(edge.x+halfX))<=.65)xs.push(edge.x+halfX);
    if(edge.side==='east'&&Math.abs(x-(edge.x-halfX))<=.65)xs.push(edge.x-halfX);
    if(edge.side==='north'&&Math.abs(y-(edge.y+halfY))<=.65)ys.push(edge.y+halfY);
    if(edge.side==='south'&&Math.abs(y-(edge.y-halfY))<=.65)ys.push(edge.y-halfY);
  }
  // Prefer a valid boundary snap over the grid candidate, including concave footprints.
  for(const sx of [...xs].reverse())for(const sy of [...ys].reverse()) {
    const candidate={...result,x:sx,y:sy};if(elementFits(s,candidate))return candidate;
  }
  return type==='access'?visibleInteriorAccess(s,result):result;
}
export function elementFits(s: Structure, e: Element): boolean {
  if (!Number.isFinite(e.width) || e.width < 0.25) return false;
  if (e.placement !== 'interior') return true;
  const horizontal = e.side === 'north' || e.side === 'south';
  const access=e.type==='access';
  const halfX=access?e.width/2+.15:horizontal?e.width/2:(e.wallId ? .15 : .11);
  const halfY=access?e.width/2+.15:horizontal?(e.wallId ? .15 : .11):e.width/2;
  const r = { x:e.x-halfX,y:e.y-halfY,w:halfX*2,d:halfY*2 };
  const xs = [...new Set([r.x, r.x+r.w, ...s.parts.flatMap(p=>[p.x,p.x+p.w]).filter(x=>x>r.x&&x<r.x+r.w)])].sort((a,b)=>a-b);
  const ys = [...new Set([r.y, r.y+r.d, ...s.parts.flatMap(p=>[p.y,p.y+p.d]).filter(y=>y>r.y&&y<r.y+r.d)])].sort((a,b)=>a-b);
  return xs.slice(1).every((x,i)=>ys.slice(1).every((y,j)=>s.parts.some(p=>(xs[i]+x)/2>=p.x-1e-6&&(xs[i]+x)/2<=p.x+p.w+1e-6&&(ys[j]+y)/2>=p.y-1e-6&&(ys[j]+y)/2<=p.y+p.d+1e-6)));
}
export const circleContains=(r:Rect,x:number,y:number)=>Math.hypot(x-r.x-r.w/2,y-r.y-r.d/2)<=r.w/2;
export function occupancy(board: Board, x: number, y: number) { return { structures: board.structures.filter(s => s.type==='woods'?circleContains(bounds(s),x,y):rects(s).some(r => contains(r, x, y))), markers: board.markers.filter(m => m.type==='objective'?circleContains(m,x,y):contains(m, x, y)) }; }
export function sampleBoard(): Board {
  const b = emptyBoard(); b.name = 'Outpost / Sector 07';
  const add = (type: StructureKind, x: number, y: number, w: number, d: number, floors = 1) => { const s = makeStructure(b, type, { x, y, w, d }); s.floors = floors; if (usesStoreys(type)) s.height = floors * FLOOR_HEIGHT; b.structures.push(s); return s; };
  const a = add('building', 7, 7, 6, 7, 2); a.name = 'Relay station';
  const c = add('building', 21, 11, 7, 6, 1); c.name = 'Operations';
  const d = add('building', 12, 24, 6, 5, 1); d.name = 'Supply depot'; d.color = '#d99b76';
  add('barrier', 5, 19, 5, 1); add('barrier', 24, 23, 1, 5); add('wall', 19, 5, 5, 1); add('container', 7, 26, 2, 4); add('platform', 26, 28, 4, 3);
  for (const s of [a, c, d]) { b.elements.push(snapElement(s, 2.5, s.parts[0].d, 'doorway')); b.elements.push(snapElement(s, s.parts[0].w, 2.5, 'window')); }
  b.markers.push({ id: uid(), name: 'Uplink', type: 'objective', x: 17, y: 18, w: 3, d: 3, color: markerColors.objective, notes: '' });
  return b;
}

/** Keep doors/windows attached when their interior wall moves, rotates or changes length. */
export function reconcileWallAttachments(board: Board, previous: Board): Board {
 const elements=board.elements.filter(e=>!e.wallId||board.elements.some(w=>w.id===e.wallId&&w.type==='wall')).map(e=>{
  if(!e.wallId)return e;
  const wall=board.elements.find(w=>w.id===e.wallId)!,oldWall=previous.elements.find(w=>w.id===e.wallId),old=previous.elements.find(a=>a.id===e.id);
  let next={...e};
  const alreadyTransformed=old&&(e.x!==old.x||e.y!==old.y||e.side!==old.side)&&wallAttachmentFits(e,wall);
  if(oldWall&&old&&!alreadyTransformed&&(wall.x!==oldWall.x||wall.y!==oldWall.y||wall.side!==oldWall.side||wall.width!==oldWall.width||wall.floor!==oldWall.floor)) {
    const oldHorizontal=oldWall.side==='north'||oldWall.side==='south',horizontal=wall.side==='north'||wall.side==='south';
    const offset=oldHorizontal?old.x-oldWall.x:old.y-oldWall.y;
    const along=Math.max(-(wall.width-e.width)/2,Math.min((wall.width-e.width)/2,offset));
    next={...next,x:Number((wall.x+(horizontal?along:0)).toFixed(6)),y:Number((wall.y+(horizontal?0:along)).toFixed(6)),side:wall.side,floor:wall.floor};
  }
  if(!wallAttachmentFits(next,wall))throw Error('The wall must contain its attached door or window. Move the opening or increase the wall length.');
  return next;
 });
 for(const e of elements.filter(e=>e.wallId)) {
   const horizontal=e.side==='north'||e.side==='south';
   if(elements.some(a=>a.id!==e.id&&a.wallId===e.wallId&&Math.abs(horizontal?a.x-e.x:a.y-e.y)<(a.width+e.width)/2-1e-6))throw Error('Openings on the same wall must not overlap.');
 }
 return {...board,elements};
}
export function wallAttachmentFits(e:Element,wall:Element):boolean {
 const horizontal=wall.side==='north'||wall.side==='south';
 return e.type!=='wall'&&wall.type==='wall'&&wall.placement==='interior'&&e.placement==='interior'&&e.parentId===wall.parentId&&e.floor===wall.floor&&e.side===wall.side&&e.width<=wall.width&&Math.abs(horizontal?e.y-wall.y:e.x-wall.x)<.001&&Math.abs(horizontal?e.x-wall.x:e.y-wall.y)+(e.width/2)<=wall.width/2+.001;
}
