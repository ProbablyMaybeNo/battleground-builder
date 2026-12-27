import {pickTerrain,placementSurfaces} from './terrainPicking';
import SpatialWalls from './SpatialWalls';
import DeploymentLayer from './DeploymentLayer';
import {useBattle} from '../state/battle';
import SelectionGuides from './SelectionGuides';
import OrientationCube from './OrientationCube';
import {CameraNavigation, type NavigationBridge} from './CameraNavigation';
import {TurnFocus} from './TurnFocus';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls, Html, Edges, Line } from '@react-three/drei';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import type { OrbitControls as OrbitImpl } from 'three-stdlib';
import { useEditor, movedBoard } from '../state/editor';
import {rotatedBoard} from '../domain/rotation';
import type {Board} from '../domain/model';
import { type Rect, type Structure, inside, makeStructure, placementError, snapElement, interiorElement, elementFits, elevation, bounds, groundLayer } from '../domain/model';
import { marqueeIds } from './selection';
import { Phosphor } from './Phosphor';
import { gridGeometry, rulerGeometry, RULER_INTERVAL } from './geometry';
import { StructureMesh, ElementMesh, MarkerMesh, BuildingPreview } from './Entities';
import { buildingPresetRectAt, createBuildingPresetPlan, getBuildingPreset, type BuildingPresetId } from '../domain/buildingPresets';
interface Preview { rotation?:Board; rotationTurns?:number; rotationError?:string|null; rect?: Rect; building?: ReturnType<typeof createBuildingPresetPlan>; offset?: [number,number]; invalid?: boolean; marquee?: { x: number; y: number; w: number; h: number }; marqueeIds?: string[]; element?: ReturnType<typeof snapElement> }
interface Drag { pointerId: number; button: number; revision: number; kind: 'rotate' | 'pick' | 'build' | 'move' | 'marquee' | 'place' | 'element'; start: THREE.Vector3; screen: { x: number; y: number }; last: THREE.Vector3; hit: string | null; moved: boolean; shift: boolean; selected: string[] }
const plane = new THREE.Plane(new THREE.Vector3(0,1,0), 0);
export interface PreviewCamera {
  command?: (key: string) => void;
  onZoom: (percent: number) => void;
}
interface SceneProps { previewCamera?: PreviewCamera; previewBoard?: Board; readOnly?: boolean; children?: React.ReactNode }
const noSelection: string[] = [];

function PreviewNavigation({ board, previewCamera }: { board: Board; previewCamera?: PreviewCamera }) {
  const { camera, size, invalidate, gl } = useThree();
  const controls = useRef<OrbitImpl>(null);
  useLayoutEffect(() => {
    const orbit = controls.current;
    if (!orbit) return;
    const span = Math.max(board.width, board.depth);
    const height = Math.max(0, ...board.structures.map(s => elevation(board, s) + s.height));

    // Keep opposing edges left and right, with room above the board for raised terrain.
    const pitch = Math.PI / 5;
    const rise = height * Math.cos(pitch);
    // Include the projected ruler offsets, then leave a fixed gutter for text.
    const paddingX = previewCamera ? (window.matchMedia('(min-width: 1024px)').matches ? 112 : 64) : 40;
    const paddingY = previewCamera ? (size.height < 250 ? 46 : 80) : 32;
    const fit = Math.max(.1, Math.min((size.width - paddingX) / (board.width + 2 * .85),
      (size.height - paddingY) / (board.depth * Math.sin(pitch) + rise)));
    const reset = () => {
      orbit.target.set(board.width / 2, height / 2, board.depth / 2);
      camera.position.copy(orbit.target).add(new THREE.Vector3(0, Math.sin(pitch), Math.cos(pitch)).multiplyScalar(span + height));
      camera.zoom = fit;
      camera.updateProjectionMatrix();
      orbit.update();
      invalidate();
    };
    reset();
    if (!previewCamera) return;
    const sync = () => previewCamera.onZoom(Math.round(camera.zoom / fit * 100));
    sync();
    orbit.addEventListener('change', sync);
    let frame = 0;
    let remaining = 0;
    const rotate = () => {
      const step = Math.abs(remaining) < .005 ? remaining : remaining * .25;
      orbit.setAzimuthalAngle(orbit.getAzimuthalAngle() + step);
      remaining -= step;
      frame = remaining ? requestAnimationFrame(rotate) : 0;
    };
    previewCamera.command = key => {
      if (key === '0') {
        cancelAnimationFrame(frame);
        frame = remaining = 0;
        reset();
      } else if (key === '[' || key === ']' || key === 'r') {
        remaining += (key === '[' ? -1 : 1) * Math.PI / 4;
        if (!frame) rotate();
      } else {
        camera.zoom = THREE.MathUtils.clamp(camera.zoom * (key === '-' ? .8 : 1.25), orbit.minZoom, orbit.maxZoom);
        camera.updateProjectionMatrix();
        invalidate();
      }
      sync();
    };
    return () => {
      cancelAnimationFrame(frame);
      orbit.removeEventListener('change', sync);
      delete previewCamera.command;
    };
  }, [board, camera, size.width, size.height, invalidate, previewCamera]);
  return <OrbitControls ref={controls} makeDefault enableRotate={false} enableDamping={false} minZoom={.1} maxZoom={100}
    domElement={previewCamera ? gl.domElement.closest<HTMLElement>('.board-canvas') ?? undefined : undefined}
    mouseButtons={{ LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.PAN, RIGHT: THREE.MOUSE.PAN }}
    touches={{ ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_PAN }}/>;
}

function Scene({bridge, previewCamera, previewBoard, readOnly, children}:{bridge:NavigationBridge} & SceneProps) {
  const battleActive=useBattle(s=>s.active);
  const battleSetup=useBattle(s=>!readOnly&&s.active?s.setup:null),battleSelected=useBattle(s=>s.selectedId);
  const terrainStates=battleSetup?.spatial?.states??{};
  const inactive=(id:string)=>terrainStates[id]?.destroyed||terrainStates[id]?.enabled===false;
  const editorBoard = useEditor(s => s.board), selected = useEditor(s => readOnly ? noSelection : s.selected), mode = useEditor(s => readOnly ? 'select' : s.mode);
  const board = previewBoard ?? battleSetup?.board ?? editorBoard;
  const { camera, gl, scene, size, invalidate } = useThree();
  const controls = useRef<OrbitImpl>(null);
  const drag = useRef<Drag | null>(null);
  const [hover,setHover]=useState<{id:string;x:number;y:number}|null>(null);
  const [preview, setPreview] = useState<Preview>({});
  const previewRef = useRef<Preview>({});
  const viewBoard=useMemo(()=>{
    if(preview.rotation)return preview.rotation;
    if(!preview.offset)return board;
    const [dx,dy]=preview.offset;
    return {...board,structures:board.structures.map(s=>selected.includes(s.id)?{...s,x:s.x+dx,y:s.y+dy}:s)};
  },[board,preview.rotation,preview.offset,selected]);
  const platformSurfaces=useMemo(()=>placementSurfaces(board),[board.structures]);
  const previewSet = useCallback((p: Preview) => { previewRef.current = p; setPreview(p); }, []);
  const minor = useMemo(() => gridGeometry(board.width, board.depth), [board.width, board.depth]);
  const major = useMemo(() => gridGeometry(board.width, board.depth, true), [board.width, board.depth]);
  const majorPoints = useMemo(() => { const positions = major.getAttribute('position'); return Array.from({length: positions.count}, (_, i) => new THREE.Vector3().fromBufferAttribute(positions, i)); }, [major]);
  const wallOpenings=useMemo(()=>{const groups=new Map<string,typeof board.elements>();for(const e of viewBoard.elements)if(e.wallId)groups.set(e.wallId,[...(groups.get(e.wallId)??[]),e]);return groups;},[viewBoard.elements]);
  const ruler=useMemo(()=>rulerGeometry(board.width,board.depth),[board.width,board.depth]);
  useEffect(() => () => { minor.dispose(); major.dispose(); ruler.dispose(); }, [minor, major,ruler]);
  useEffect(() => {
    if (readOnly) return;
    const canvas=gl.domElement,cam=camera as THREE.OrthographicCamera;
    let pan:{id:number;x:number;y:number;offsetX:number;offsetY:number}|null=null;
    const start=(e:PointerEvent)=>{
      if(e.button!==1||drag.current||pan)return;
      e.preventDefault();e.stopImmediatePropagation();setHover(null);
      pan={id:e.pointerId,x:e.clientX,y:e.clientY,offsetX:cam.view?.enabled?cam.view.offsetX:0,offsetY:cam.view?.enabled?cam.view.offsetY:0};
      canvas.setPointerCapture(e.pointerId);if(controls.current)controls.current.enabled=false;
    };
    const move=(e:PointerEvent)=>{
      if(!pan||pan.id!==e.pointerId)return;
      // Pan the projection, never the orbit pivot: the board center stays at the same screen position while rotating.
      cam.setViewOffset(size.width,size.height,pan.offsetX-(e.clientX-pan.x),pan.offsetY-(e.clientY-pan.y),size.width,size.height);invalidate();
    };
    const stop=()=>{
      if(!pan)return;const id=pan.id;pan=null;
      if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
      if(controls.current)controls.current.enabled=true;
    };
    canvas.addEventListener('pointerdown',start,true);canvas.addEventListener('pointermove',move);
    canvas.addEventListener('pointerup',stop);canvas.addEventListener('pointercancel',stop);canvas.addEventListener('lostpointercapture',stop);window.addEventListener('blur',stop);
    return()=>{stop();canvas.removeEventListener('pointerdown',start,true);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',stop);canvas.removeEventListener('pointercancel',stop);canvas.removeEventListener('lostpointercapture',stop);window.removeEventListener('blur',stop);};
  },[camera,gl,size.width,size.height,invalidate,readOnly]);
  useEffect(() => {
    if(readOnly || battleActive)return;
    const canvas = gl.domElement, ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
    const point = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); mouse.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(mouse, camera); if(Math.abs(ray.ray.direction.y)<1e-5)return null; const st=useEditor.getState(), parent=st.mode==='element'&&st.elementPlacement==='interior'?st.board.structures.find(s=>s.id===st.elementParent):undefined; if(st.mode==='build' && groundLayer(st.buildType) && !st.buildPresetId)return pickTerrain(ray.ray,platformSurfaces).point; const floorY=parent?elevation(st.board,parent)+(Math.min(parent.floors,st.elementFloor)-1)*parent.height/parent.floors+.1:0; return ray.ray.intersectPlane(new THREE.Plane(plane.normal,-floorY), new THREE.Vector3()); };
    let lastPointer: PointerEvent | null = null;
    const elementPreview = (e: PointerEvent) => {
      const state = useEditor.getState(), p = point(e), parent = state.board.structures.find(s=>s.id===state.elementParent);
      if(!p || !parent) return;
      const element = state.elementPlacement==='interior' ? interiorElement(parent,p.x-parent.x,p.z-parent.y,state.elementType,state.elementFloor,state.elementSide,state.elementWidth,state.board.grid.snap,state.board.elements,state.selected[0]) : snapElement(parent,p.x-parent.x,p.z-parent.y,state.elementType,state.elementFloor);
      previewSet({element,invalid:!elementFits(parent,element)});
    };
    const buildingPreview = (id: BuildingPresetId, x: number, y: number) => {
      const state = useEditor.getState(), preset = getBuildingPreset(id);
      let rect: Rect, invalid = false;
      try { rect = buildingPresetRectAt(state.board, id, x, y); }
      catch { rect = { x: 0, y: 0, w: preset.width, d: preset.depth }; invalid = true; }
      const plan = createBuildingPresetPlan(state.board, id, rect, true, state.buildPresetStories);
      previewSet({ building: plan, invalid: invalid || !!placementError(state.board, [plan.structure]) });
    };
    const hitId = () => { scene.updateMatrixWorld(true); const hits = ray.intersectObjects(scene.children, true); for (const hit of hits) { let obj: THREE.Object3D | null = hit.object; while (obj) { if (obj.userData.entityId) return obj.userData.entityId as string; obj = obj.parent; } } return null; };
    const rect = (a: THREE.Vector3, b: THREE.Vector3): Rect => { const state = useEditor.getState(), snap = state.board.grid.snap;
      const ax = Math.max(0, Math.min(state.board.width - 1, snap ? Math.floor(a.x) : Math.round(a.x * 4) / 4));
      const ay = Math.max(0, Math.min(state.board.depth - 1, snap ? Math.floor(a.z) : Math.round(a.z * 4) / 4));
      const bx = Math.max(0, Math.min(state.board.width - 1, snap ? Math.floor(b.x) : Math.round(b.x * 4) / 4));
      const by = Math.max(0, Math.min(state.board.depth - 1, snap ? Math.floor(b.z) : Math.round(b.z * 4) / 4));
      return { x: Math.min(ax,bx), y: Math.min(ay,by), w: Math.abs(bx-ax) + 1, d: Math.abs(by-ay) + 1 }; };
    const down = (e: PointerEvent) => {
      setHover(null);if (drag.current) return;
      const state = useEditor.getState(), p = point(e);
      if(state.mode==='select'&&e.button===2&&e.shiftKey&&state.selected.length===1&&state.board.structures.some(s=>s.id===state.selected[0])){
        e.preventDefault();e.stopImmediatePropagation();canvas.setPointerCapture(e.pointerId);if(controls.current)controls.current.enabled=false;
        drag.current={pointerId:e.pointerId,button:e.button,revision:state.revision,kind:'rotate',start:p??new THREE.Vector3(),last:p??new THREE.Vector3(),screen:{x:e.clientX,y:e.clientY},hit:state.selected[0],moved:false,shift:true,selected:state.selected};
        previewSet({rotation:state.board,rotationTurns:0});return;
      }
      if (!p) {
        // At an exact side view the ground plane is parallel to the ray, but
        // a visible wall can still be selected. Ground-plane dragging cannot.
        if(e.button===0&&(state.mode==='select'||state.mode==='build')) {
          const hit=hitId();if(hit){if(state.mode==='build')state.setMode('select');useEditor.getState().select([hit],e.shiftKey);}
        }
        return;
      }
      let kind: Drag['kind'] | null = null;
      if (state.mode === 'build' && e.button === 2) kind = 'build';
      if (state.mode === 'build' && e.button === 0) kind = 'pick';
      if (state.mode === 'select' && e.button === 0) kind = 'marquee';
      if (state.mode === 'place' && e.button === 0) kind = 'place';
      if (state.mode === 'element' && e.button === 0) kind = 'element';
      if (!kind) return;
      const hit = hitId();
      if (kind === 'pick') {
        if (hit) drag.current = { pointerId: e.pointerId, button: e.button, revision: state.revision, kind, start: p.clone(), last: p.clone(), screen: { x: e.clientX, y: e.clientY }, moved: false, hit, shift: e.shiftKey, selected: state.selected };
        return;
      }
      if ((kind === 'build' || kind === 'place') && (p.x < 0 || p.z < 0 || p.x >= state.board.width || p.z >= state.board.depth)) return;
      e.preventDefault(); e.stopImmediatePropagation(); canvas.setPointerCapture(e.pointerId); if (controls.current) controls.current.enabled = false;
      if (state.mode === 'select' && hit) {
        const movable = state.board.structures.some(s => s.id === hit) || state.board.markers.some(m => m.id === hit);
        if (!e.shiftKey && !state.selected.includes(hit)) state.select([hit]);
        kind = movable && !e.shiftKey ? 'move' : 'marquee';
      }
      drag.current = { pointerId: e.pointerId, button: e.button, revision: state.revision, kind, start: p.clone(), last: p.clone(), screen: { x: e.clientX, y: e.clientY }, moved: false, hit, shift: e.shiftKey, selected: useEditor.getState().selected };
      if (kind === 'build') { if(state.buildPresetId) buildingPreview(state.buildPresetId,p.x,p.z);else { const r = rect(p,p); const s = makeStructure(state.board,state.buildType,r); previewSet({ rect: r, invalid: !!placementError(state.board,[s]) }); } }
    };
    const move = (e: PointerEvent) => {
      lastPointer = e;
      // Camera gestures do not need cursor updates, hover raycasts or React work.
      if(e.buttons && !drag.current){setHover(null);return;}
      const rotation=drag.current;
      if(rotation?.kind==='rotate'){
        if(e.pointerId!==rotation.pointerId)return;
        const dx=e.clientX-rotation.screen.x,turns=Math.sign(dx)*Math.floor(Math.abs(dx)/45);
        if(turns!==previewRef.current.rotationTurns){
          const st=useEditor.getState(),next=rotatedBoard(st.board,rotation.hit!,turns),structure=next.structures.find(s=>s.id===rotation.hit)!;
          const error=placementError(st.board,[structure]);
          previewSet({rotation:next,rotationTurns:turns,rotationError:error,invalid:!!error});
        }
        return;
      }
      const p = point(e); if (!p) return; const state = useEditor.getState();
      const cursor = p.x >= 0 && p.z >= 0 && p.x < state.board.width && p.z < state.board.depth ? { x: Math.floor(p.x), y: Math.floor(p.z) } : null;
      const old = state.cursor; if (cursor?.x !== old?.x || cursor?.y !== old?.y) useEditor.setState({ cursor });
      const d = drag.current;
      if (!d) { if(e.buttons){setHover(null);return;} if (state.mode === 'element'){setHover(null);elementPreview(e);}else if(state.mode==='build'&&state.buildPresetId){setHover(null);buildingPreview(state.buildPresetId,p.x,p.z);}else{previewSet({});const id=hitId(),r=canvas.getBoundingClientRect();setHover(id&&state.board.structures.some(s=>s.id===id)&&!state.selected.includes(id)?{id,x:e.clientX-r.left,y:e.clientY-r.top}:null);} return; }
      if (e.pointerId !== d.pointerId) return;
      d.last = p; d.moved ||= Math.hypot(e.clientX - d.screen.x,e.clientY - d.screen.y) > 4;
      if (d.kind === 'build' && state.buildPresetId) buildingPreview(state.buildPresetId,p.x,p.z);
      else if (d.kind === 'build' || d.kind === 'place') { const r = d.kind === 'place' && state.markerType !== 'deployment' ? {...rect(p,p),...(state.markerType==='objective'?{w:state.objectiveDiameter,d:state.objectiveDiameter}:{})} : rect(d.start,p); previewSet({ rect: r, invalid: d.kind === 'build' ? !!placementError(state.board,[makeStructure(state.board,state.buildType,r)]) : !inside(r,state.board) }); }
      if (d.kind === 'move' && d.moved) {
        const step = state.board.grid.snap ? 1 : 0.25; const dx = Math.round((p.x - d.start.x) / step) * step, dy = Math.round((p.z - d.start.z) / step) * step;
        let invalid = false; try { movedBoard(state.board,d.selected,dx,dy); } catch { invalid = true; } previewSet({ offset: [dx,dy], invalid });
      }
      if (d.kind === 'marquee' && (!d.hit || d.shift) && d.moved) {
        const cr=canvas.getBoundingClientRect();
        const m={x:Math.max(0,Math.min(e.clientX,d.screen.x)-cr.left),y:Math.max(0,Math.min(e.clientY,d.screen.y)-cr.top),w:0,h:0};
        m.w=Math.min(cr.width,Math.max(e.clientX,d.screen.x)-cr.left)-m.x;m.h=Math.min(cr.height,Math.max(e.clientY,d.screen.y)-cr.top)-m.y;
        const project=(x:number,y:number,z:number)=>{const v=new THREE.Vector3(x,y,z).project(camera);return {x:(v.x+1)/2*cr.width,y:(1-v.y)/2*cr.height};};
        const child=state.board.elements.find(e=>state.selected.includes(e.id));
        const id=child?.placement==='interior'?child.parentId:state.elementPlacement==='interior'?state.board.structures.find(s=>state.selected.includes(s.id))?.id:undefined;
        const ids=marqueeIds(state.board,{x:m.x,y:m.y,w:m.w,d:m.h},project,id?{id,floor:child?.floor??state.elementFloor}:undefined);
        previewSet({marquee:m,marqueeIds:d.shift?[...new Set([...d.selected,...ids])]:ids});
      }
    };
    const up = (e: PointerEvent) => {
      const d = drag.current; if (!d || e.pointerId !== d.pointerId || e.button !== d.button) return;
      const state = useEditor.getState(); if (state.revision !== d.revision) { cancel(); return; }
      const bounds = canvas.getBoundingClientRect();
      const outside = e.clientX < bounds.left || e.clientX > bounds.right || e.clientY < bounds.top || e.clientY > bounds.bottom;
      // Pointer capture keeps the release event routed to the canvas, even when
      // the pointer is outside it. Treat that as an interrupted gesture so a
      // partial footprint can never be committed by a release on the chrome.
      if (outside) { cancel(); return; }
      const p = point(e) ?? d.last; const pv = previewRef.current;
      drag.current = null;
      if(d.kind==='rotate'&&pv.rotationTurns)state.rotateStructure(d.hit!,pv.rotationTurns);
      if (d.kind === 'pick' && !d.moved && d.hit) { state.setMode('select'); state.select([d.hit]); }
      if (d.kind === 'build') { if(state.buildPresetId)state.addBuildingPreset(state.buildPresetId,p.x,p.z);else state.addStructure(rect(d.start,p)); }
      if (d.kind === 'place') state.addMarker(state.markerType === 'deployment' ? rect(d.start,p) : rect(p,p));
      if (d.kind === 'element') state.addElement(p.x,p.z);
      if (d.kind === 'move' && d.moved && pv.offset) state.move(...pv.offset);
      if (d.kind === 'move' && !d.moved && d.hit && !d.shift) state.select([d.hit]);
      if (d.kind === 'marquee' && (!d.hit || d.shift)) {
        const m = pv.marquee;
        if (m) {
          state.select(pv.marqueeIds??[]);
        } else if (d.shift && d.hit) state.select([d.hit],true); else if (!d.shift) state.select([]);
      }
      drag.current = null; previewSet({}); if (controls.current) controls.current.enabled = true; if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
    };
    const cancel = () => { const d = drag.current; drag.current = null; previewSet({}); if (controls.current) controls.current.enabled = true; if (d && canvas.hasPointerCapture(d.pointerId)) canvas.releasePointerCapture(d.pointerId); };
    const unsubscribe = useEditor.subscribe((state, previous) => { if (state.revision !== previous.revision || state.mode !== previous.mode || drag.current?.kind==='rotate'&&state.selected!==previous.selected) cancel(); if(state.mode==='element'&&lastPointer&&(state.elementSide!==previous.elementSide||state.elementWidth!==previous.elementWidth||state.elementFloor!==previous.elementFloor||state.elementPlacement!==previous.elementPlacement)) elementPreview(lastPointer); });
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { if(drag.current?.kind==='marquee'||drag.current?.kind==='rotate'){e.preventDefault();e.stopImmediatePropagation();} cancel(); } };
    const leave=()=>setHover(null);canvas.addEventListener('pointerleave',leave);
    const menu = (e: Event) => e.preventDefault();
    canvas.addEventListener('pointerdown',down,true); canvas.addEventListener('pointermove',move); canvas.addEventListener('pointerup',up); canvas.addEventListener('pointercancel',cancel); canvas.addEventListener('lostpointercapture',cancel); canvas.addEventListener('contextmenu',menu); window.addEventListener('keydown',key,true); window.addEventListener('blur',cancel);
    return () => {canvas.removeEventListener('pointerleave',leave); unsubscribe(); canvas.removeEventListener('pointerdown',down,true); canvas.removeEventListener('pointermove',move); canvas.removeEventListener('pointerup',up); canvas.removeEventListener('pointercancel',cancel); canvas.removeEventListener('lostpointercapture',cancel); canvas.removeEventListener('contextmenu',menu); window.removeEventListener('keydown',key,true); window.removeEventListener('blur',cancel); cancel(); };
  }, [camera, gl, scene, previewSet,battleActive,platformSurfaces,readOnly]);
  useEffect(() => { drag.current = null; previewSet({}); if (controls.current) controls.current.enabled = true; }, [mode,previewSet]);
  const elementParent = useEditor(s => s.elementParent);
  const placement = useEditor(s=>s.elementPlacement), activeFloor = useEditor(s=>s.elementFloor);
  const selectedChild = board.elements.find(e=>selected.includes(e.id));
  const spatialUnit=battleSetup?.units.find(u=>u.id===battleSelected);
  const spatialBuilding=spatialUnit?.position?board.structures.find(s=>(s.type==='building'||s.type==='ruins')&&spatialUnit.position!.z>=elevation(board,s)&&spatialUnit.position!.z<=elevation(board,s)+s.height&&s.parts.some(p=>spatialUnit.position!.x>=s.x+p.x&&spatialUnit.position!.x<=s.x+p.x+p.w&&spatialUnit.position!.y>=s.y+p.y&&spatialUnit.position!.y<=s.y+p.y+p.d)):undefined;
  const cutawayId = spatialBuilding?.id ?? (mode==='element'&&placement==='interior' ? elementParent : selectedChild?.placement==='interior' ? selectedChild.parentId : placement==='interior' ? board.structures.find(s=>selected.includes(s.id))?.id : undefined);
  const cutawayParent=viewBoard.structures.find(s=>s.id===cutawayId&&!groundLayer(s));
  const cutawayFloor=spatialBuilding&&spatialUnit?.position?Math.floor((spatialUnit.position.z-elevation(board,spatialBuilding))/(spatialBuilding.height/spatialBuilding.floors))+1:cutawayParent?Math.min(cutawayParent.floors,mode==='element'?activeFloor:selectedChild?.floor??activeFloor):1;
  const offset = (id: string) => selected.includes(id) && preview.offset ? preview.offset : [0,0];
  const previewParent = board.structures.find(s=>s.id===elementParent);
  const buildPreset=preview.building&&mode==='build'?preview.building:undefined;
  const buildPreview=!buildPreset&&preview.rect&&mode==='build'?makeStructure(board,useEditor.getState().buildType,preview.rect):undefined;
  const overlayPreview=buildPreview && groundLayer(buildPreview) ? buildPreview : undefined;
  const previewRect=buildPreview?bounds(buildPreview):preview.rect;
  const previewBase=buildPreview?elevation(board,buildPreview):0;
  useEffect(()=>{gl.shadowMap.autoUpdate=false;gl.shadowMap.needsUpdate=true;invalidate();},[gl,invalidate,board,preview,cutawayId,cutawayFloor,battleSetup]);
  return <>
    <color attach="background" args={['#020607']} />
    <ambientLight intensity={0.65} />
    <hemisphereLight args={['#c5eef2','#13232c',1.2]} />
    <directionalLight position={[12,38,18]} intensity={2.3} castShadow shadow-mapSize={[2048,2048]} shadow-camera-left={-70} shadow-camera-right={70} shadow-camera-top={70} shadow-camera-bottom={-70} shadow-camera-far={150} shadow-bias={-0.001} shadow-normalBias={0.04} />
    <group>
      <mesh position={[board.width/2,-0.22,board.depth/2]} receiveShadow><boxGeometry args={[board.width,0.4,board.depth]} /><meshStandardMaterial color={board.appearance === 'teal' ? '#030b0e' : '#090c12'} roughness={0.94} /><Edges color={new THREE.Color('#55dee8').multiplyScalar(1.5)} /></mesh>
      {board.grid.visible && <><lineSegments geometry={minor}><lineBasicMaterial color="#28646c" transparent opacity={0.45} /></lineSegments><Line points={majorPoints} segments lineWidth={2} color="#459ca5" transparent opacity={0.7} /></>}
      <lineSegments geometry={ruler}><lineBasicMaterial color="#83cbbd" transparent opacity={.8}/></lineSegments>
      {Array.from({length:Math.floor((board.width-1)/RULER_INTERVAL)},(_,i)=>(i+1)*RULER_INTERVAL).map(x=><Html key={`x${x}`} position={[x,.03,board.depth+.85]} center zIndexRange={[1,0]} style={{pointerEvents:'none'}}><span className="ruler-label">{x.toString().padStart(2,'0')}</span></Html>)}
      {Array.from({length:Math.floor((board.depth-1)/RULER_INTERVAL)},(_,i)=>(i+1)*RULER_INTERVAL).map(z=><Html key={`y${z}`} position={[-.85,.03,z]} center zIndexRange={[1,0]} style={{pointerEvents:'none'}}><span className="ruler-label vertical">{z.toString().padStart(2,'0')}</span></Html>)}
      <Html position={[board.width/2,0,board.depth+(readOnly ? 1 : 5.5)]} center zIndexRange={[1,0]} style={{ pointerEvents:'none' }}><div className="axis-label">{board.width} IN / X</div></Html>
      <Html position={[readOnly ? -1 : -5.5,0,board.depth/2]} center zIndexRange={[1,0]} style={{ pointerEvents:'none' }}><div className="axis-label vertical">{board.depth} IN / Y</div></Html>
      {viewBoard.structures.filter(s=>!inactive(s.id)).map(s => <StructureMesh showSymbol={readOnly} key={s.id} structure={s} board={viewBoard} cutawayFloor={battleSetup?.spatial&&(s.type==='building'||s.type==='ruins')?(s.id===cutawayId?cutawayFloor:1):cutawayParent&&s.id===cutawayId?cutawayFloor:undefined} selected={!preview.marquee&&selected.includes(s.id)} highlighted={preview.marqueeIds?.includes(s.id)} invalid={preview.invalid} />)}
      {battleSetup?.spatial&&<SpatialWalls board={board} config={battleSetup.spatial} floors={cutawayId?{[cutawayId]:cutawayFloor}:{}}/>}
      {viewBoard.elements.filter(e=>!(battleSetup?.spatial&&e.type==='wall'&&['building','ruins'].includes(board.structures.find(s=>s.id===e.parentId)?.type??''))&&!inactive(e.id)&&!inactive(e.parentId)&&!(e.wallId&&inactive(e.wallId))&&!(e.type==='doorway'&&terrainStates[e.id]?.open)).map(e => { const p = viewBoard.structures.find(s=>s.id===e.parentId); return p && (!battleSetup?.spatial||!['building','ruins'].includes(p.type)||e.floor===(p.id===cutawayId?cutawayFloor:1)) && (p.id!==cutawayId||e.floor===cutawayFloor) && <ElementMesh key={e.id} element={e} openings={wallOpenings.get(e.id)} parent={p} base={elevation(viewBoard,p)} selected={selected.includes(e.id)} />; })}
      {board.markers.filter(m=>!inactive(m.id)).map(m => <MarkerMesh showSymbol={readOnly} key={m.id} marker={m} selected={preview.marqueeIds?preview.marqueeIds.includes(m.id):selected.includes(m.id)} offset={offset(m.id)} />)}
      {preview.element && previewParent && <ElementMesh element={preview.element} parent={previewParent} base={elevation(board,previewParent)} selected preview invalid={preview.invalid} />}
      {buildPreset&&<BuildingPreview plan={buildPreset} board={board} invalid={preview.invalid}/>}
      {overlayPreview && <StructureMesh structure={{...overlayPreview,opacity:.4}} board={board} selected invalid={preview.invalid}/>}
      {previewRect && <group position={[previewRect.x+previewRect.w/2,0.09+previewBase,previewRect.y+previewRect.d/2]}>{!overlayPreview&&<mesh>{(mode==='place'&&useEditor.getState().markerType==='objective'||mode==='build'&&useEditor.getState().buildType==='woods')?<cylinderGeometry args={[Math.min(previewRect.w,previewRect.d)/2,Math.min(previewRect.w,previewRect.d)/2,.04,64]}/>:<boxGeometry args={[previewRect.w,0.04,previewRect.d]} />}<meshBasicMaterial color={preview.invalid ? '#ff735e' : '#83e3d4'} transparent opacity={0.35} /><Edges color={preview.invalid ? '#ff735e' : '#b8ffe7'} /></mesh>}<Html position={[0,0.8,0]} center zIndexRange={[4,0]} style={{ pointerEvents:'none' }}><div style={{transform:'translateY(-42px)'}} className={`dimension-label ${preview.invalid ? 'invalid' : ''}`}>{previewRect.w} × {previewRect.d}″<span>{preview.invalid ? 'OVERLAP / OUTSIDE BOARD' : 'RELEASE TO PLACE'}</span></div></Html></group>}
    </group>
    {preview.marquee && <Html fullscreen calculatePosition={(_object,_camera,viewport)=>[viewport.width/2,viewport.height/2]} zIndexRange={[5,0]} style={{ pointerEvents:'none' }}><div className="marquee" role="region" aria-label="Selection box" style={{ left: preview.marquee.x, top: preview.marquee.y, width: preview.marquee.w, height: preview.marquee.h }}><span className="marquee-count">{preview.marqueeIds?.length??0} selected{drag.current?.shift?' · ADD':''}</span></div></Html>}
    {hover&&!selected.includes(hover.id)&&!drag.current&&mode!=='element'&&<Html fullscreen calculatePosition={(_o,_c,v)=>[v.width/2,v.height/2]} style={{pointerEvents:'none'}} zIndexRange={[3,0]}><div className="scene-label hover-label" style={{position:'absolute',left:Math.min(hover.x+18,size.width-230),top:Math.max(0,hover.y-65)}}>{board.structures.find(s=>s.id===hover.id)?.name}<span>{(()=>{const s=board.structures.find(s=>s.id===hover.id);if(!s)return '';const b=bounds(s);return `${b.w} × ${b.d}″ · ${s.height}″ H`;})()}</span></div></Html>}
    {preview.rotation&&<Html fullscreen calculatePosition={(_o,_c,v)=>[v.width/2,v.height/2]} zIndexRange={[5,0]} style={{pointerEvents:'none'}}><div className={`dimension-label ${preview.invalid?'invalid':''}`} role="status" style={{position:'absolute',left:'50%',top:36,transform:'translateX(-50%)'}}>Rotate {(preview.rotationTurns??0)*90}°<span>{preview.rotationError??'RELEASE TO ROTATE · ESC TO CANCEL'}</span></div></Html>}
    {!readOnly&&!battleActive&&!preview.rotation&&<SelectionGuides/>}
    {readOnly ? children : <DeploymentLayer/>}
    <Phosphor/>
    {readOnly ? <PreviewNavigation board={board} previewCamera={previewCamera}/> : <>
    <OrbitControls ref={controls} makeDefault enablePan={false} enableDamping={false} minZoom={.1} maxZoom={100} maxPolarAngle={Math.PI} minPolarAngle={0} mouseButtons={{ LEFT: mode === 'build' ? THREE.MOUSE.ROTATE : -1 as THREE.MOUSE, MIDDLE: -1 as THREE.MOUSE, RIGHT: mode === 'build' ? -1 as THREE.MOUSE : THREE.MOUSE.ROTATE }} />
    <CameraNavigation controls={controls} bridge={bridge}/>
    <TurnFocus controls={controls}/>
    </>}
  </>;
}
export default function BoardScene({previewBoard, previewCamera, readOnly = false, children}: SceneProps) {
  const preview = readOnly || !!previewBoard;
  const bridge=useMemo<NavigationBridge>(()=>({}),[]);
  const gesture = useRef<{ x: number; y: number; dragged: boolean }>(null);
  return <div className="board-canvas" data-testid={preview ? 'board-preview' : 'board-canvas'} role="region" aria-label={preview ? 'Read-only board preview' : '3D board workspace'} tabIndex={0} onKeyDown={event => {
    if (!previewCamera || event.ctrlKey || event.altKey || event.metaKey || !['=', '+', '-', '0', '[', ']', 'r'].includes(event.key)) return;
    event.preventDefault();
    previewCamera.command?.(event.key);
  }} onPointerDownCapture={event => {
    if (event.target instanceof HTMLCanvasElement) event.currentTarget.focus({ preventScroll: true });
    if (previewCamera) gesture.current = { x: event.clientX, y: event.clientY, dragged: !event.isPrimary };
  }} onPointerMoveCapture={event => {
    const start = gesture.current;
    if (!start || !event.buttons || start.dragged) return;
    if (Math.hypot(event.clientX - start.x, event.clientY - start.y) < 5) event.stopPropagation();
    else start.dragged = true;
  }} onClickCapture={event => {
    if (event.detail && gesture.current?.dragged) event.stopPropagation();
  }}><Canvas orthographic frameloop="demand" shadows={{ type: THREE.PCFShadowMap }} camera={{ position:[48,44,48], zoom:16, near:0.1, far:600 }} dpr={[1,1.5]} gl={{ antialias:true }}><Scene bridge={bridge} previewCamera={previewCamera} previewBoard={previewBoard} readOnly={preview}>{children}</Scene></Canvas>{!preview&&<OrientationCube bridge={bridge}/>}</div>;
}
// Kept outside the render model: diagnostics can query the editor data without inspecting meshes.
export type { Structure };




