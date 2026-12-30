import {type BoardClipboard,copySelection,pasteSelection} from '../domain/clipboard';
import { create } from 'zustand';
import { readPref, writePref, type Workspace } from './uiPrefs';
import { resolveWorkspace } from './workspaceRouting';
import { recordSavedBoard } from './simulateBoards';
export type { Workspace } from './uiPrefs';
import { FLOOR_HEIGHT, usesStoreys, type Board, type Structure, type Rect, type ElementKind, type StructureKind, type MarkerKind, type Element, type Marker, uid, emptyBoard, sampleBoard, makeStructure, placementError, inside, bounds, joinStructures, joinError, area, markerColors, markerNames, snapElement, interiorElement, elementFits, type Side, reconcileWallAttachments, groundLayer } from '../domain/model';
import { DRAFT_KEY, CHECKPOINT_KEY, parseBoard } from '../domain/persistence';
import {rotatedBoard} from '../domain/rotation';
import { buildingPresetRectAt, createBuildingPresetPlan, type BuildingPresetId } from '../domain/buildingPresets';
import { suggestedStructureElements } from '../domain/structureElements';
export type Mode = 'select' | 'build' | 'place' | 'element';
/** Legacy scene requests for the battle panel redirect to Simulate. */
export type Panel = 'board' | 'structures' | 'objects' | 'camera' | 'battle' | null;
export type CameraView = 'iso' | 'top' | 'bottom' | 'front' | 'back' | 'left' | 'right' | 'corner-ne' | 'corner-nw' | 'corner-se' | 'corner-sw' | 'low';
interface Editor {
  workspace: Workspace; setWorkspace: (workspace: Workspace) => void; helpOpen: boolean; setHelpOpen: (open: boolean) => void;
  clipboard:BoardClipboard|null; copy:()=>void; cut:()=>void; paste:()=>void;
  board: Board; selected: string[]; mode: Mode; panel: Panel; buildType: StructureKind; buildPresetId: BuildingPresetId | null; buildPresetStories: number; markerType: MarkerKind; elementType: ElementKind; elementParent: string | null; elementFloor: number; elementPlacement: 'edge' | 'interior'; elementSide: Side; elementWidth: number; objectiveDiameter:number;
  past: Board[]; future: Board[]; notice: string; revision: number; cameraView: CameraView; cameraOrientation: CameraView | 'custom'; cameraReset: number; cameraFit: number; resetCamera: () => void; cursor: { x: number; y: number } | null; storageOk: boolean;
  commit: (fn: (b: Board) => Board, message?: string) => boolean;
  notify: (message: string) => void; setMode: (mode: Mode) => void; setPanel: (panel: Panel) => void; select: (ids: string[], toggle?: boolean) => void; setCameraView: (view: CameraView) => void;
  addStructure: (r: Rect) => void; addBuildingPreset: (id: BuildingPresetId, x: number, y: number) => void; addMarker: (r: Rect) => void; addElement: (x: number, y: number) => void;
  addSuggestedElements: (structureId: string, floor: number) => void;
  move: (dx: number, dy: number) => void; patchStructure: (id: string, changes: Partial<Structure>) => void; resize: (id: string, w: number, d: number) => void;
  rotateStructure: (id:string,turns:number) => void;
  patchMarker: (id: string, changes: Partial<Marker>) => void; patchElement: (id: string, changes: Partial<Element>) => void;
  deleteSelected: () => void; duplicate: () => void; join: () => void; setFloors: (floors: number) => void;
  undo: () => void; redo: () => void; clearBoard: () => void; newBoard: (width: number, depth: number) => void; load: (board: Board) => void; save: () => void;
}
let storageOk = true;
let draftSnapshot = '';
let draftSnapshotReady = false;
type PersistResult = { ok: boolean; conflict: boolean };
const conflictNotice = 'Another browser tab changed this board. Reload before editing.';
/** The notice shown before anything has happened; phones hide it rather than spend a status row on it. */
export const IDLE_NOTICE = 'Workspace ready. Open Board to start a blank sector.';
function initialBoard() { try { const raw = localStorage.getItem(DRAFT_KEY); draftSnapshot = raw ?? ''; draftSnapshotReady = true; return raw ? parseBoard(raw) : sampleBoard(); } catch { storageOk = false; return sampleBoard(); } }
function persist(board: Board): PersistResult { try { const current = localStorage.getItem(DRAFT_KEY) ?? ''; const browserStorage = typeof window !== 'undefined'; if (browserStorage && draftSnapshotReady && current !== draftSnapshot) return { ok: false, conflict: true }; const serialized = JSON.stringify(board); localStorage.setItem(DRAFT_KEY, serialized); draftSnapshot = serialized; draftSnapshotReady = true; return { ok: true, conflict: false }; } catch { return { ok: false, conflict: false }; } }
function persistFailure(result: PersistResult, message: string) { return result.conflict ? conflictNotice : `${message}. Storage unavailable — export JSON to keep your work.`; }
function changedSelection(b: Board, ids: string[]) { return ids.filter(id => [...b.structures, ...b.elements, ...b.markers].some(e => e.id === id)); }
export function movedBoard(b: Board, ids: string[], dx: number, dy: number): Board {
  const ss = b.structures.filter(s => ids.includes(s.id)).map(s => ({ ...s, x: s.x + dx, y: s.y + dy }));
  const err = placementError(b, ss); if (err) throw Error(err);
  const markers = b.markers.map(m => ids.includes(m.id) ? { ...m, x: m.x + dx, y: m.y + dy } : m);
  if (markers.some(m => !inside(m, b))) throw Error('Keep markers inside the board.');
  return { ...b, structures: b.structures.map(s => ss.find(x => x.id === s.id) ?? s), markers };
}
export const useEditor = create<Editor>((set, get) => ({
  workspace: typeof window === 'undefined' ? 'board' : resolveWorkspace(window.location.hash), helpOpen: readPref('help-open'),
  // A drawer belongs to the board visit that opened it, so changing workspace closes it.
  setWorkspace: workspace => {
    if (get().workspace === workspace) return;
    set({ workspace, panel: null });
  },
  setHelpOpen: helpOpen => { writePref('help-open', helpOpen); set({ helpOpen }); },
  clipboard:null,
  copy:()=>{const s=get(),clipboard=copySelection(s.board,s.selected);if(clipboard)set({clipboard,notice:'Selection copied. Ctrl+V pastes nearby.'});else s.notify('Select structures or board objects to copy.');},
  cut:()=>{const s=get(),clipboard=copySelection(s.board,s.selected,true);if(!clipboard){s.notify('Select structures or board objects to cut.');return;}const ids=[...clipboard.structures,...clipboard.markers].map(o=>o.id);if(s.commit(b=>({...b,structures:b.structures.filter(o=>!ids.includes(o.id)),elements:b.elements.filter(e=>!ids.includes(e.parentId)),markers:b.markers.filter(o=>!ids.includes(o.id))}),'Selection cut. Ctrl+V pastes; Undo restores it.'))set({clipboard,selected:[],mode:'select',elementParent:null});},
  paste:()=>{const s=get();if(!s.clipboard){s.notify('Copy or cut a structure first.');return;}let ids:string[]=[];if(s.commit(b=>{const result=pasteSelection(b,s.clipboard!);ids=result.ids;return result.board;},'Selection pasted. Drag to reposition.'))set({selected:ids,mode:'select',elementParent:null,clipboard:{...s.clipboard,offset:s.clipboard.offset+1}});},
  board: initialBoard(), storageOk, selected: [], mode: 'select', panel: null, buildType: 'building', buildPresetId: null, buildPresetStories: 2, markerType: 'objective', elementType: 'doorway', elementParent: null, elementFloor: 1, elementPlacement: 'edge', elementSide: 'north', elementWidth: 1, objectiveDiameter:3,
  past: [], future: [], revision: 0, notice: storageOk ? IDLE_NOTICE : 'Browser storage unavailable or draft invalid. Use JSON export to keep your work.', cameraView: 'iso', cameraOrientation: 'iso', cameraReset: 0, cameraFit: 0, resetCamera: () => set(s=>({cameraView:'iso',cameraFit:s.cameraFit+1,cameraReset:s.cameraReset+1})), cursor: null,
  notify: notice => set({ notice }), setCameraView: view => set(s => ({ cameraView: view, cameraOrientation: view, cameraReset: s.cameraReset + 1 })),
  commit: (fn, message = 'Board updated') => { try { const s = get(); const board = reconcileWallAttachments(fn(structuredClone(s.board)), s.board); if (JSON.stringify(board) === JSON.stringify(s.board)) return false; const result = persist(board); if (!result.ok) { set({ storageOk: false, notice: persistFailure(result, message) }); return false; } const elementParent = board.structures.some(p => p.id === s.elementParent) ? s.elementParent : null; set({ board, elementParent, mode: s.mode === 'element' && !elementParent ? 'select' : s.mode, past: [...s.past.slice(-79), s.board], future: [], revision: s.revision + 1, selected: changedSelection(board, s.selected), storageOk: true, notice: message }); return true; } catch (e) { set({ notice: e instanceof Error ? e.message : 'Unable to edit board.' }); return false; } },
  setMode: mode => set({ mode, buildPresetId: null, elementParent: null, panel: mode === 'build' ? 'structures' : mode === 'place' ? 'objects' : null, selected: [] }),
  setPanel: panel => set(s => ({ panel: s.panel === panel ? null : panel })),
  select: (ids, toggle) => set(s => ({ selected: toggle ? [...s.selected.filter(id => !ids.includes(id)), ...ids.filter(id => !s.selected.includes(id))] : ids })),
  addStructure: r => { const s = get(); const structure = makeStructure(s.board, s.buildType, r); s.commit(b => { const err = placementError(b, [structure]); if (err) throw Error(err); return { ...b, structures: [...b.structures, structure] }; }, `${structure.name} placed · ${r.w} × ${r.d}″`); },
  addBuildingPreset: (id, x, y) => { const s = get(); try { const preset = buildingPresetRectAt(s.board, id, x, y); const plan = createBuildingPresetPlan(s.board, id, preset, false, s.buildPresetStories); const placed = s.commit(b => { const err = placementError(b, [plan.structure]); if (err) throw Error(err); return { ...b, structures: [...b.structures, plan.structure], elements: [...b.elements, ...plan.elements] }; }, `${plan.structure.name} placed · ${plan.structure.floors} floor${plan.structure.floors === 1 ? '' : 's'} · ${plan.elements.length} attached elements`); if (placed) set({ buildPresetId: null }); } catch (error) { s.notify(error instanceof Error ? error.message : 'Unable to place this building template.'); } },
  addMarker: r => { const { markerType, commit, objectiveDiameter } = get(); const marker: Marker = { ...r, ...(markerType==='objective'?{w:objectiveDiameter,d:objectiveDiameter}:{}), id: uid(), type: markerType, name: markerNames[markerType], color: markerColors[markerType], notes: '' }; commit(b => { if (!inside(marker, b)) throw Error('Keep markers inside the board.'); return { ...b, markers: [...b.markers, marker] }; }, `${marker.name} placed`); },
  addSuggestedElements: (structureId, floor) => { const s = get(), structure = s.board.structures.find(item => item.id === structureId); if (!structure) return; if (structure.type !== 'building' || structure.parts.length !== 1) { s.notify('Suggested elements are available for rectangular buildings. Add elements manually to other shapes.'); return; } const additions = suggestedStructureElements(s.board, structure, floor); if (!additions.length) { s.notify('This floor already has elements at the suggested positions.'); return; } s.commit(board => ({ ...board, elements: [...board.elements, ...additions] }), `${additions.length} suggested door${additions.filter(e=>e.type==='doorway').length===1?'':'s'} and windows added to floor ${floor}`); },
  addElement: (x, y) => { const s = get(), parent = s.board.structures.find(p => p.id === s.elementParent); if (!parent) return; const e = s.elementPlacement === 'interior' ? interiorElement(parent, x-parent.x, y-parent.y, s.elementType, s.elementFloor, s.elementSide, s.elementWidth, s.board.grid.snap, s.board.elements, s.selected[0]) : snapElement(parent, x - parent.x, y - parent.y, s.elementType, s.elementFloor); if (!elementFits(parent,e)) { s.notify('Keep the entire element inside the building.'); return; } const original = s.board.elements.find(a => s.selected.includes(a.id) && a.parentId === parent.id); if (original) { e.id = original.id; e.name = original.name; } const exists = s.board.elements.some(a => a.id !== e.id && a.parentId === e.parentId && a.type === e.type && a.floor === e.floor && a.x === e.x && a.y === e.y && a.side === e.side); if (exists) { s.notify('This element already exists at that position on this floor.'); return; } if (s.commit(b => ({ ...b, elements: original ? b.elements.map(a => a.id === e.id ? e : a) : [...b.elements, e] }), `${e.name} ${original ? "repositioned" : "added"}${original?'':' · click to add another, or finish placing'}`)) { if (original) set({ mode: 'select', elementParent: null, selected: [e.id] }); else set({ selected: [parent.id] }); } },
  move: (dx, dy) => get().commit(b => movedBoard(b, get().selected, dx, dy), 'Selection moved'),
  rotateStructure: (id,turns) => get().commit(b=>{
    const next=rotatedBoard(b,id,turns),structure=next.structures.find(s=>s.id===id);
    if(!structure)return b;
    const error=placementError(b,[structure]);if(error)throw Error(error);
    if(next.elements.some(e=>e.parentId===id&&!elementFits(structure,e)))throw Error('Keep attached elements inside the building.');
    return next;
  },'Structure rotated'),
  patchStructure: (id, changes) => get().commit(b => { const structures = b.structures.map(s => s.id === id ? { ...s, ...changes } : s); structures.forEach(s => { if(groundLayer(s))s.floors=1;if(s.type==='woods'){const d=Math.min(s.parts[0].w,s.parts[0].d);s.parts=[{...s.parts[0],w:d,d}];} if (s.id === id && usesStoreys(s.type) && (changes.floors !== undefined || changes.type !== undefined || changes.height !== undefined)) s.height = s.floors * FLOOR_HEIGHT; }); const err = placementError(b, structures); if (err) throw Error(err); return { ...b, structures, elements: b.elements.map(e => ({ ...e, floor: Math.min(e.floor, structures.find(s => s.id === e.parentId)!.floors) })) }; }),
  resize: (id, w, d) => get().commit(b => { const s = b.structures.find(s => s.id === id)!; if(s.type==='woods')d=w; const r = bounds(s); const minX = r.x - s.x, minY = r.y - s.y;
    const parts = s.parts.map(p => { const x = Math.round((p.x - minX) * w / r.w), y = Math.round((p.y - minY) * d / r.d); return { x, y, w: Math.round((p.x + p.w - minX) * w / r.w) - x, d: Math.round((p.y + p.d - minY) * d / r.d) - y }; });
    if (parts.some(p => p.w < 1 || p.d < 1)) throw Error('This size would collapse a section of the joined footprint.');
    const next = { ...s, x: r.x, y: r.y, parts }; const err = placementError(b, [next]); if (err) throw Error(err);
    return { ...b, structures: b.structures.map(a => a.id === id ? next : a), elements: b.elements.map(e => { if (e.parentId !== id) return e; const snapped = e.placement === 'interior' ? { ...e, x: (e.x-minX)*w/r.w, y: (e.y-minY)*d/r.d } : snapElement(next, (e.x - minX) * w / r.w, (e.y - minY) * d / r.d, e.type, e.floor); if (!elementFits(next,snapped)) throw Error('This resize would push an interior element outside the building.'); return { ...snapped, id: e.id, name: e.name }; }) }; }, 'Footprint resized'),
  patchMarker: (id, changes) => get().commit(b => { const markers = b.markers.map(m => m.id === id ? { ...m, ...changes, ...(m.type==='objective'?{w:changes.w??m.w,d:changes.w??m.w}: {}) } : m); if (markers.some(m => !inside(m, b))) throw Error('Keep markers inside the board.'); return { ...b, markers }; }),
  patchElement: (id, changes) => { const {board,commit}=get(),current=board.elements.find(e=>e.id===id),parent=current&&board.structures.find(s=>s.id===current.parentId);let normalized:Partial<Element>={};if(current?.type==='wall'&&current.placement==='interior'&&parent&&changes.side&&changes.side!==current.side){normalized={...interiorElement(parent,current.x,current.y,'wall',changes.floor??current.floor,changes.side,current.autoLength?0:changes.width??current.width,board.grid.snap,board.elements,id),id:current.id,name:current.name};}if(current?.type==='wall'&&changes.width!==undefined)normalized.autoLength=false;commit(b=>{const elements=b.elements.map(e=>e.id===id?{...e,...normalized,...changes}:e);if(elements.some(e=>!elementFits(b.structures.find(s=>s.id===e.parentId)!,e)))throw Error('Keep the entire element inside the building.');return {...b,elements};});},
  deleteSelected: () => { const ids = get().selected; get().commit(b => ({ ...b, structures: b.structures.filter(s => !ids.includes(s.id)), elements: b.elements.filter(e => !ids.includes(e.id) && !ids.includes(e.parentId)), markers: b.markers.filter(m => !ids.includes(m.id)) }), `${ids.length} selected object${ids.length === 1 ? '' : 's'} deleted`); },
  duplicate: () => { const { board, selected, commit } = get(); const ss = board.structures.filter(s => selected.includes(s.id)), ms = board.markers.filter(m => selected.includes(m.id)); if (!ss.length && !ms.length) { get().notify('Select a structure or board marker to duplicate.'); return; }
    const idMap = new Map(ss.map(s => [s.id, uid()])); const elementIds = new Map(board.elements.filter(e=>idMap.has(e.parentId)).map(e=>[e.id,uid()])); let next: Board | null = null; let newIds: string[] = [];
    outer: for (let radius = 1; radius <= Math.max(board.width, board.depth); radius++) for (const [dx, dy] of [[radius, 0], [0, radius], [-radius, 0], [0, -radius], [radius, radius], [-radius, -radius]]) {
      const copies = ss.map(s => ({ ...s, id: idMap.get(s.id)!, name: `${s.name} copy`, x: s.x + dx, y: s.y + dy })); const mc = ms.map(m => ({ ...m, id: uid(), name: `${m.name} copy`, x: m.x + dx, y: m.y + dy }));
      if (!placementError(board, copies, []) && mc.every(m => inside(m, board))) { newIds = [...copies, ...mc].map(s => s.id); next = { ...board, structures: [...board.structures, ...copies], markers: [...board.markers, ...mc], elements: [...board.elements, ...board.elements.filter(e => idMap.has(e.parentId)).map(e => ({ ...e, id: elementIds.get(e.id)!, wallId:e.wallId?elementIds.get(e.wallId):undefined, parentId: idMap.get(e.parentId)! }))] }; break outer; }
    }
    if (next) { if (commit(() => next!, 'Selection duplicated into free space')) set({ selected: newIds }); } else get().notify('No free space nearby for the duplicate.');
  },
  join: () => { const s = get(); const ss = s.board.structures.filter(a => s.selected.includes(a.id)), err = joinError(ss); if (err) { s.notify(err); return; } const base = [...ss].sort((a, b) => area(b) - area(a))[0]; if (s.commit(b => joinStructures(b, s.selected), 'Buildings joined. Original footprint and attached elements preserved.')) set({ selected: [base.id] }); },
  setFloors: floors => get().commit(b => { const ids = get().selected; return { ...b, structures: b.structures.map(s => ids.includes(s.id)&&!groundLayer(s) ? { ...s, floors, height: floors * FLOOR_HEIGHT } : s), elements: b.elements.map(e => ids.includes(e.parentId) ? { ...e, floor: Math.min(e.floor, floors) } : e) }; }, `Selection set to ${floors} floor${floors === 1 ? '' : 's'} · ${floors * FLOOR_HEIGHT}″`),
  undo: () => { const s = get(); const board = s.past.at(-1); if (board) { const result = persist(board); if (!result.ok) { set({ storageOk: false, notice: persistFailure(result, 'Undo failed') }); return; } set({ board, past: s.past.slice(0, -1), future: [s.board, ...s.future], selected: [], mode: s.mode === 'element' ? 'select' : s.mode, elementParent: null, notice: 'Undone', revision: s.revision + 1, storageOk: true }); } },
  redo: () => { const s = get(); const board = s.future[0]; if (board) { const result = persist(board); if (!result.ok) { set({ storageOk: false, notice: persistFailure(result, 'Redo failed') }); return; } set({ board, past: [...s.past, s.board], future: s.future.slice(1), selected: [], mode: s.mode === 'element' ? 'select' : s.mode, elementParent: null, notice: 'Redone', revision: s.revision + 1, storageOk: true }); } },
  clearBoard:()=>{if(get().commit(b=>({...b,structures:[],elements:[],markers:[]}), 'Board cleared. Undo restores all objects.'))set({selected:[],mode:'select',elementParent:null});},
  newBoard: (width, depth) => { get().commit(() => emptyBoard(width, depth), 'New board created. Undo restores the previous board.'); set(s => ({ selected: [], mode: 'select', cameraView: 'iso', cameraReset: s.cameraReset + 1, cameraFit: s.cameraFit + 1 })); },
  load: board => { get().commit(() => board, 'Board loaded'); set(s => ({ selected: [], mode: 'select', cameraView: 'iso', cameraReset: s.cameraReset + 1, cameraFit: s.cameraFit + 1 })); },
  save: () => {
    const board = get().board;
    const result = persist(board);
    if (!result.ok) {
      set({ storageOk: false, notice: persistFailure(result, 'Save failed') });
      return;
    }
    try {
      // Keep Load browser save and tab backups working without overwriting the legacy seed.
      localStorage.setItem(CHECKPOINT_KEY, JSON.stringify(board));
    } catch {
      set({ storageOk: false, notice: 'Browser save unavailable. Export JSON to keep your board.' });
      return;
    }
    if (!recordSavedBoard(board)) {
      set({ notice: 'Saved in this tab only. Browser storage is full or unavailable for Simulate.', storageOk: false });
      return;
    }
    set({ notice: 'Board saved in this browser. Export JSON for a portable copy.', storageOk: true });
  },
}));

// `setMode`, `setPanel` and direct `setState({panel})` calls keep working from any workspace.
useEditor.subscribe((state, previous) => {
  if (state.panel === previous.panel || !state.panel) return;
  if (state.panel === 'battle') useEditor.setState({ panel: null, workspace: 'simulate' });
  else if (state.workspace !== 'board') useEditor.setState({ workspace: 'board' });
});

if (typeof window !== 'undefined') window.addEventListener('storage', event => {
  if (event.key === DRAFT_KEY && event.newValue !== draftSnapshot) useEditor.setState({ storageOk: false, notice: conflictNotice });
});
