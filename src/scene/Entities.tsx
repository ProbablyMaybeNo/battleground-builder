import { terrainSpans } from '../domain/terrainSurface';
import TerrainMarkings from './TerrainMarkings';
import {useDisplay} from '../state/display';
import { memo, useEffect, useMemo } from 'react';
import { Edges, Html } from '@react-three/drei';
import * as THREE from 'three';
import { type Structure, type Element, type Marker, type Board, exteriorEdges, elevation, groundLayer, visibleInteriorWall, visibleInteriorAccess, DEFAULT_STRUCTURE_SYMBOL, DEFAULT_MARKER_SYMBOL } from '../domain/model';
import { useBattle } from '../state/battle';
import { footprintGeometry, terrainGeometry } from './geometry';
import type { BuildingPresetPlan } from '../domain/buildingPresets';
export const StructureMesh = memo(function StructureMesh({ showSymbol, structure: s, board, selected, invalid = false, highlighted = false, cutawayFloor }: { showSymbol?: boolean; structure: Structure; board: Board; selected: boolean; invalid?: boolean; cutawayFloor?: number; highlighted?: boolean }) {
  const xray=useDisplay(s=>s.view==='xray');
  const spans = useMemo(() => s.type === 'road' || s.type === 'water' ? terrainSpans(board,s) : undefined, [board.structures,s]);
  const geometry = useMemo(() => {if(spans) return terrainGeometry(spans,s.x,s.y,s.height); if(s.type==='woods'){const p=s.parts[0];return new THREE.CylinderGeometry(p.w/2,p.w/2,s.height,64).translate(p.x+p.w/2,s.height/2,p.y+p.d/2);}return footprintGeometry(s.parts, cutawayFloor ? 0.06 : s.height, s.type !== 'ruins');}, [s.parts, s.height, cutawayFloor,s.type,spans,s.x,s.y]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const color = s.color ?? board.types[s.type].color;
  const surface = new THREE.Color(color).multiplyScalar(0.018);
  const edgeColor = new THREE.Color(selected || highlighted ? invalid ? '#ff795e' : '#f1d873' : color).multiplyScalar(1.7);
  const edges = useMemo(() => exteriorEdges(s), [s]);
  const floorBase = cutawayFloor ? (cutawayFloor-1)*s.height/s.floors : 0;
  const live = useBattle(state => state.active);
  const symbol = s.symbol?.trim() || DEFAULT_STRUCTURE_SYMBOL;
  const footprint = s.parts[0];
  const floorGrid = useMemo(()=>{
    const points:number[]=[];
    if(cutawayFloor)for(const p of s.parts){for(let x=Math.ceil(p.x);x<=p.x+p.w;x++)points.push(x,.07,p.y,x,.07,p.y+p.d);for(let y=Math.ceil(p.y);y<=p.y+p.d;y++)points.push(p.x,.07,y,p.x+p.w,.07,y);}
    return new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  },[s.parts,cutawayFloor]);
  useEffect(()=>()=>floorGrid.dispose(),[floorGrid]);
  return <group position={[s.x, 0.03+floorBase+(spans ? 0 : elevation(board,s))+(s.type==='road'?.04:s.type==='woods'?.02:0), s.y]}>
    <mesh geometry={geometry} castShadow receiveShadow userData={{ entityId: s.id }}>
      <meshBasicMaterial color={surface} transparent={xray || s.opacity < 1} opacity={xray ? .035 : s.opacity} depthWrite={!xray} side={THREE.DoubleSide} />
      <Edges threshold={15} color={edgeColor} transparent opacity={selected || highlighted ? 1 : 0.95} />
    </mesh>
    {groundLayer(s)&&<TerrainMarkings s={s} board={board} spans={spans}/>}
    {(live||showSymbol&&s.symbol)&&footprint&&<Html position={[footprint.x+footprint.w/2,s.height+.35,footprint.y+footprint.d/2]} center style={{pointerEvents:'none'}} zIndexRange={[2,0]}><span className="token-glyph" data-testid="token-symbol">{symbol}</span></Html>}
    {cutawayFloor&&<lineSegments geometry={floorGrid}><lineBasicMaterial color="#65cbd1" transparent opacity={.4}/></lineSegments>}
    {!cutawayFloor && s.floors > 1 && Array.from({ length: s.floors - 1 }, (_, i) => edges.map((e, j) => <mesh key={`${i}-${j}`} position={[e.x + (e.side === 'north' || e.side === 'south' ? e.length / 2 : 0), (i + 1) * s.height / s.floors, e.y + (e.side === 'east' || e.side === 'west' ? e.length / 2 : 0)]}>
      <boxGeometry args={e.side === 'north' || e.side === 'south' ? [e.length, 0.025, 0.025] : [0.025, 0.025, e.length]} /><meshBasicMaterial color={new THREE.Color(color).multiplyScalar(1.2)} transparent opacity={0.65} />
    </mesh>))}

  </group>;
});
export const BuildingPreview = memo(function BuildingPreview({ plan, board, invalid = false }: { plan: BuildingPresetPlan; board: Board; invalid?: boolean }) {
  const { structure } = plan;
  const geometry = useMemo(() => footprintGeometry(structure.parts, structure.height), [structure.parts, structure.height]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const base = elevation(board, structure);
  return <>
    <group position={[structure.x, 0.04 + base, structure.y]}>
      <mesh geometry={geometry}>
        <meshBasicMaterial color={invalid ? '#ff604e' : '#83e3d4'} transparent opacity={0.13} depthWrite={false} side={THREE.DoubleSide}/>
        <Edges color={invalid ? '#ff735e' : '#b8ffe7'} />
      </mesh>
    </group>
    {plan.elements.map(element=><ElementMesh key={element.id} element={element} parent={structure} base={base} selected={false} preview invalid={invalid}/>)}
  </>;
});
export const ElementMesh = memo(function ElementMesh({ element: e, parent, selected, offset = [0,0], preview = false, invalid = false, openings = [], base=0 }: { base?:number; openings?: Element[]; element: Element; parent: Structure; selected: boolean; offset?: number[]; preview?: boolean; invalid?: boolean }) {
  const wall = visibleInteriorAccess(parent,visibleInteriorWall(parent,e));
  const horizontal = e.side === 'north' || e.side === 'south';
  const floorHeight = parent.height / parent.floors;
  const internalAccess = e.type === 'access' && e.placement === 'interior';
  const h = e.type === 'window' ? Math.min(0.65, floorHeight * 0.3) : e.type === 'wall' ? Math.min(2.7, floorHeight * 0.9) : Math.min(1.6, floorHeight * 0.8);
  const elevation = (e.floor - 1) * floorHeight + (internalAccess ? 0 : e.type === 'window' ? floorHeight * 0.55 : h / 2);
  const outward = e.placement === 'interior' ? 0 : 0.065;
  const color = invalid ? '#ff604e' : selected ? '#ffe5a0' : e.type === 'doorway' ? '#83dde2' : e.type === 'window' ? '#82bfcf' : e.type === 'wall' ? '#bfca99' : '#ff9b70';
  // Split an interior wall around its attached openings rather than hiding them inside a solid cuboid.
  const wallPieces:{along:number;bottom:number;width:number;height:number}[]=[];
  if(e.type==='wall'&&openings.length){
    const spans=openings.map(o=>{const oh=o.type==='window'?Math.min(.65,floorHeight*.3):Math.min(1.6,floorHeight*.8);const bottom=o.type==='window'?floorHeight*.55-oh/2:0;return {start:(horizontal?o.x-wall.x:o.y-wall.y)-o.width/2,end:(horizontal?o.x-wall.x:o.y-wall.y)+o.width/2,bottom,top:Math.min(h,bottom+oh)};}).filter(span=>span.start>=-wall.width/2&&span.end<=wall.width/2).sort((a,b)=>a.start-b.start);
    let end=-wall.width/2;
    for(const span of spans){if(span.start>end)wallPieces.push({along:(end+span.start)/2,bottom:0,width:span.start-end,height:h});if(span.bottom>0)wallPieces.push({along:(span.start+span.end)/2,bottom:0,width:span.end-span.start,height:span.bottom});if(span.top<h)wallPieces.push({along:(span.start+span.end)/2,bottom:span.top,width:span.end-span.start,height:h-span.top});end=span.end;}
    if(end<wall.width/2)wallPieces.push({along:(end+wall.width/2)/2,bottom:0,width:wall.width/2-end,height:h});
  }
  return <group position={[parent.x + wall.x + offset[0] + (e.side === 'east' ? outward : e.side === 'west' ? -outward : 0), elevation + 0.05+base, parent.y + wall.y + offset[1] + (e.side === 'south' ? outward : e.side === 'north' ? -outward : 0)]}>
    {internalAccess ? <>
      <mesh position={[0,0.05,0]} userData={preview ? {} : { entityId: e.id }}><boxGeometry args={[e.width,0.08,e.width]}/><meshStandardMaterial color="#0b1c22" emissive={color} emissiveIntensity={0.12} transparent={preview} opacity={preview ? 0.65 : 1}/><Edges color={color}/></mesh>
      {e.floor < parent.floors && <group>
        {[-0.27,0.27].map(x=><mesh key={`rail-${x}`} position={[x,floorHeight/2,0]} userData={preview ? {} : { entityId: e.id }}><boxGeometry args={[0.055,floorHeight-0.12,0.055]}/><meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.08} transparent={preview} opacity={preview ? 0.65 : 1}/><Edges color={color}/></mesh>)}
        {Array.from({length:Math.max(2,Math.floor(floorHeight/0.35))},(_,i)=>{const y=0.16+i*(floorHeight-0.32)/Math.max(1,Math.floor(floorHeight/0.35)-1);return <mesh key={`rung-${i}`} position={[0,y,0]} userData={preview ? {} : { entityId: e.id }}><boxGeometry args={[0.58,0.045,0.055]}/><meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.08} transparent={preview} opacity={preview ? 0.65 : 1}/><Edges color={color}/></mesh>;})}
      </group>}
    </> : e.type==='wall'&&openings.length?wallPieces.map((p,i)=><mesh key={i} position={[horizontal?p.along:0,p.bottom+p.height/2-h/2,horizontal?0:p.along]} userData={{entityId:e.id}}><boxGeometry args={horizontal?[p.width,p.height,.22]:[.22,p.height,p.width]}/><meshStandardMaterial color={color} emissive={color} emissiveIntensity={.08}/><Edges color={color}/></mesh>):<mesh userData={preview ? {} : { entityId: e.id }}>
      <boxGeometry args={horizontal ? [wall.width, h, e.type === 'wall' ? 0.22 : e.wallId ? 0.30 : 0.14] : [e.type === 'wall' ? 0.22 : e.wallId ? 0.30 : 0.14, h, wall.width]} />
      <meshStandardMaterial transparent={preview} opacity={preview ? .55 : 1} color={e.type === 'doorway'&&!preview ? '#0b1c22' : color} emissive={color} emissiveIntensity={e.type === 'window' ? 0.4 : 0.08} />
      <Edges color={color} />
    </mesh>}
    {e.wallId&&<mesh position={[0,Math.min(2.7,floorHeight*.9)- (e.type==='window'?floorHeight*.55:h/2)+.08,0]} userData={preview?{}:{entityId:e.id}}><boxGeometry args={horizontal?[e.width,.04,.32]:[.32,.04,e.width]}/><meshBasicMaterial color={color}/><Edges color="#d4ffff"/></mesh>}
    {selected && <Html position={[0,h/2 + 0.5,0]} center zIndexRange={[3,0]} style={{ pointerEvents: 'none' }}><div className="scene-label" style={{transform:'translateY(-42px)'}}>{preview?(invalid?'OUTSIDE BUILDING':'CLICK TO PLACE'):e.name}<span>{e.wallId?'SNAPPED TO WALL · ':''}Floor {e.floor}{e.placement==='interior'&&` · ${e.width}″ · ${horizontal?'0°':'90°'}`}</span></div></Html>}
  </group>;
});
const markerGlyph = (marker: Marker) => marker.symbol?.trim() || (marker.type === 'objective' ? DEFAULT_MARKER_SYMBOL : marker.type.slice(0, 1).toUpperCase());
export const MarkerMesh = memo(function MarkerMesh({ showSymbol, marker: m, selected, offset = [0,0] }: { showSymbol?: boolean; marker: Marker; selected: boolean; offset?: number[] }) {
  const color = selected ? '#ffdf9a' : m.color;
  const zone = m.type === 'deployment';
  const live = useBattle(state => state.active);
  return <group position={[m.x + m.w / 2 + offset[0], (m.elevation ?? 0) + 0.08, m.y + m.d / 2 + offset[1]]}>
    {m.type==='objective'?<mesh rotation={[-Math.PI/2,0,0]} userData={{entityId:m.id}}><circleGeometry args={[m.w/2,64]}/><meshBasicMaterial color={color} transparent opacity={.22} side={THREE.DoubleSide}/><Edges color={color}/></mesh>:zone ? <mesh userData={{ entityId: m.id }}><boxGeometry args={[m.w, 0.03, m.d]} /><meshBasicMaterial color={color} transparent opacity={0.15} /><Edges color={color} /></mesh> : <>
      {/* Raycast the whole marker footprint, including the gap between the symbol and rim. */}
      <mesh visible={false} rotation={[-Math.PI / 2,0,0]} userData={{ entityId: m.id }}><circleGeometry args={[0.48,32]} /><meshBasicMaterial side={THREE.DoubleSide} /></mesh>
      <mesh rotation={[-Math.PI / 2,0,0]} userData={{ entityId: m.id }}><ringGeometry args={[0.48,0.53,32]} /><meshBasicMaterial color={color} side={THREE.DoubleSide} /></mesh>
      <mesh position={[0, m.type === 'terminal' ? 0.65 : 0.4, 0]} rotation={[0,Math.PI / 4,0]} userData={{ entityId: m.id }}>
        {m.type === 'poi' ? <coneGeometry args={[0.3,0.85,4]} /> : <boxGeometry args={m.type === 'terminal' ? [0.45,1.1,0.3] : [0.55,0.45,0.55]} />}
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.3} /><Edges color={color} />
      </mesh>

    </>}
    {(selected || zone) && <Html position={[0,zone ? 0.15 : 1.45,0]} center zIndexRange={[2,0]} style={{ pointerEvents: 'none' }}><div className={`marker-label ${selected ? 'chosen' : ''}`}>{m.type === 'objective' && <span className="tiny-diamond" />}{m.name}{zone && <span>{m.w} × {m.d}″</span>}</div></Html>}
    {(live || showSymbol && m.symbol) && <Html position={[0, zone ? 0.45 : 1.05, 0]} center style={{pointerEvents:'none'}} zIndexRange={[2,0]}><span className="token-glyph" data-testid="token-symbol">{markerGlyph(m)}</span></Html>}
  </group>;
});


