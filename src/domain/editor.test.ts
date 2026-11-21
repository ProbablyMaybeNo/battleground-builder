import { beforeEach, describe, expect, it, vi } from 'vitest';
import { emptyBoard, makeStructure, snapElement, joinStructures, occupancy, interiorElement, elementFits } from './model';
import { parseBoard } from './persistence';
import { gridGeometry } from '../scene/geometry';

vi.stubGlobal('localStorage', { getItem: () => null, setItem: vi.fn() });
const { useEditor } = await import('../state/editor');
const state = () => useEditor.getState();
beforeEach(() => useEditor.setState({ board: emptyBoard(), selected: [], past: [], future: [], mode: 'select', elementParent: null, elementPlacement: 'edge', elementSide: 'north', elementWidth: 1 }));

describe('board editor regression coverage', () => {
  it('uses exactly one line at each inch boundary on rectangular boards', () => {
    for (const [w,d] of [[36,36],[48,24]]) {
      const minor = gridGeometry(w,d), major = gridGeometry(w,d,true);
      expect((minor.attributes.position.count + major.attributes.position.count) / 2).toBe(w+d+2);
      minor.dispose(); major.dispose();
    }
  });
  it('rejects movement outside the board without changing history', () => {
    state().addStructure({x:2,y:2,w:6,d:8});
    const id = state().board.structures[0].id;
    state().select([id]); state().move(35,0);
    expect(state().board.structures[0].x).toBe(2);
    expect(state().past).toHaveLength(1);
  });
  it('repositions a child while preserving its ID and supports undo and redo', () => {
    state().addStructure({x:2,y:2,w:6,d:8});
    const parent = state().board.structures[0];
    useEditor.setState({elementParent:parent.id, elementType:'doorway', mode:'element'});
    state().addElement(4.5,10);
    const original = state().board.elements[0];
    useEditor.setState({elementParent:parent.id, mode:'element', selected:[original.id]});
    state().addElement(8,5.5);
    expect(state().board.elements).toHaveLength(1);
    expect(state().board.elements[0]).toMatchObject({id:original.id,side:'east'});
    state().undo(); expect(state().board.elements[0]).toEqual(original);
    state().redo(); expect(state().board.elements[0].side).toBe('east');
  });
  it('preserves complete populated board data through serialization and subsequent edits', () => {
    const b = emptyBoard();
    const a = makeStructure(b,'building',{x:2,y:2,w:6,d:8});
    a.floors=3; a.height=9; a.opacity=.55; a.color='#b088cc'; b.structures.push(a);
    for (const type of ['doorway','window','access','wall'] as const) b.elements.push(snapElement(a,3,8,type,2));
    b.markers.push({id:crypto.randomUUID(),type:'deployment',name:'Alpha',x:20,y:20,w:8,d:4,color:'#82c9ab',notes:'Entry area'});
    const loaded = parseBoard(JSON.stringify(b)); expect(loaded).toEqual(b);
    state().load(loaded); state().select([a.id]); state().move(1,1);
    expect(occupancy(state().board,3,3).structures[0].id).toBe(a.id);
    expect(parseBoard(JSON.stringify(state().board))).toEqual(state().board);
  });
  it('keeps attached entities when joining adjacent footprints and duplicating', () => {
    const b=emptyBoard(); const a=makeStructure(b,'building',{x:2,y:2,w:4,d:4}); const c=makeStructure(b,'building',{x:6,y:2,w:2,d:4});
    b.structures=[a,c]; b.elements=[snapElement(c,2,2,'window')];
    const joined=joinStructures(b,[a.id,c.id]); expect(joined.structures).toHaveLength(1);
    expect(joined.elements[0]).toMatchObject({parentId:a.id,x:6});
    state().load(joined); state().select([a.id]); state().duplicate();
    expect(state().board.structures).toHaveLength(2); expect(state().board.elements).toHaveLength(2);
    expect(parseBoard(JSON.stringify(state().board))).toEqual(state().board);
  });
});

it('rejects inherited object keys as marker types in imported files', () => {
  const b=emptyBoard();
  b.markers.push({id:'bad',name:'Bad marker',type:'toString' as never,x:1,y:1,w:1,d:1,color:'#ffffff',notes:''});
  expect(()=>parseBoard(JSON.stringify(b))).toThrow('marker properties');
});
it('undo cancels an attachment tool whose parent disappears', () => {
  state().addStructure({x:2,y:2,w:6,d:8});
  useEditor.setState({mode:'element',elementParent:state().board.structures[0].id});
  state().undo();
  expect(state().mode).toBe('select'); expect(state().elementParent).toBeNull();
});
it('deleting the parent exits attachment placement',()=>{
 state().addStructure({x:2,y:2,w:6,d:8});const id=state().board.structures[0].id;
 useEditor.setState({selected:[id],mode:'element',elementParent:id});state().deleteSelected();
 expect(state().mode).toBe('select');expect(state().elementParent).toBeNull();
});
it('undo and redo restore exact snapshots for each primary editing operation',()=>{
 const check=(edit:()=>void)=>{const before=structuredClone(state().board);edit();const after=structuredClone(state().board);expect(after).not.toEqual(before);state().undo();expect(state().board).toEqual(before);state().redo();expect(state().board).toEqual(after);};
 check(()=>state().addStructure({x:2,y:2,w:4,d:4}));const id=state().board.structures[0].id;
 check(()=>{state().select([id]);state().move(1,1);});
 check(()=>state().resize(id,5,6));
 check(()=>state().patchStructure(id,{floors:3,color:'#ff6611',opacity:.5}));
 check(()=>{state().select([id]);state().duplicate();});
 check(()=>{state().select([id]);state().deleteSelected();});
 for(const type of ['objective','terminal','poi','loot','deployment'] as const){
  useEditor.setState({markerType:type});check(()=>state().addMarker({x:20,y:20,w:type==='deployment'?5:1,d:2}));
  const marker=state().board.markers.at(-1)!;check(()=>state().patchMarker(marker.id,{name:'Updated',notes:'Tactical note',color:'#33aaff',x:21}));
  check(()=>{state().select([marker.id]);state().deleteSelected();});
 }
});
it('loads earlier boards with new terrain defaults while preserving existing terrain',()=>{
 const b=emptyBoard();const s=makeStructure(b,'container',{x:2,y:2,w:3,d:4});b.structures=[s];b.types.building.color='#123456';
 const old=JSON.parse(JSON.stringify(b));for(const kind of ['ruins','scatter','obstacle','road','water','woods'])delete old.types[kind];
 const loaded=parseBoard(JSON.stringify(old));expect(loaded).toEqual(b);
});
it('roundtrips every new terrain category and preserves customized type styles',()=>{
 const b=emptyBoard();
 for(const [i,kind] of (['ruins','scatter','obstacle','road','water','woods'] as const).entries())b.structures.push(makeStructure(b,kind,{x:i*5,y:2,w:3,d:4}));
 b.types.water.color='#2266ff';expect(parseBoard(JSON.stringify(b))).toEqual(b);
});

it('places a complete pre-built building and its openings as one undoable edit, then clears the active preview',()=>{
 state().load(emptyBoard());useEditor.setState({buildPresetStories:1,buildPresetId:'basic'});state().addBuildingPreset('basic',18,18);
 expect(state().board.structures).toHaveLength(1);expect(state().board.elements).toHaveLength(12);expect(state().past).toHaveLength(1);
 expect(state().buildPresetId).toBeNull();
 state().undo();expect(state().board.structures).toHaveLength(0);expect(state().board.elements).toHaveLength(0);
 state().redo();expect(state().board.structures).toHaveLength(1);expect(state().board.elements).toHaveLength(12);
});

it('rejects a colliding template without partially adding any attached elements',()=>{
 state().load(emptyBoard());useEditor.setState({buildPresetStories:1});state().addBuildingPreset('basic',18,18);const before=structuredClone(state().board),history=state().past.length;
 state().addBuildingPreset('basic',18,18);
 expect(state().board).toEqual(before);expect(state().past).toHaveLength(history);expect(state().notice).toContain('cannot overlap');
});

it('stores, rotates, moves and reloads interior elements with their building',()=>{
 state().addStructure({x:2,y:2,w:10,d:10});const parent=state().board.structures[0];state().patchStructure(parent.id,{floors:3});
 for(const [i,type] of (['wall','doorway','window','access'] as const).entries()){
  useEditor.setState({selected:[parent.id],mode:'element',elementParent:parent.id,elementPlacement:'interior',elementType:type,elementFloor:2,elementSide:'north',elementWidth:type==='wall'?3:1});state().addElement(5+i,7);
 }
 expect(state().board.elements).toHaveLength(4);expect(state().board.elements.every(e=>e.placement==='interior'&&e.floor===2)).toBe(true);
 const wall=state().board.elements[0];state().patchElement(wall.id,{side:'east'});expect(state().board.elements[0].side).toBe('east');state().undo();expect(state().board.elements[0].side).toBe('north');state().redo();
 const children=structuredClone(state().board.elements);state().select([parent.id]);state().move(2,2);expect(state().board.elements).toEqual(children);
 expect(parseBoard(JSON.stringify(state().board))).toEqual(state().board);
});
it('keeps new element placement active until finished while relocation remains one-off',()=>{
 state().addStructure({x:2,y:2,w:8,d:8});const parent=state().board.structures[0];
 useEditor.setState({selected:[parent.id],mode:'element',elementParent:parent.id,elementType:'window',elementPlacement:'edge'});
 state().addElement(4,2);state().addElement(6,2);
 expect(state().board.elements).toHaveLength(2);
 expect(state().mode).toBe('element');expect(state().selected).toEqual([parent.id]);
 const first=state().board.elements[0];
 useEditor.setState({selected:[first.id]});state().addElement(8,2);
 expect(state().board.elements).toHaveLength(2);
 expect(state().mode).toBe('select');
});
it('defaults walls to the available span but accepts shorter walls at the clicked position',()=>{
 const b=emptyBoard(),s=makeStructure(b,'building',{x:2,y:2,w:10,d:10});
 const full=interiorElement(s,5,5,'wall',1,'north',0,true);
 const short=interiorElement(s,5,5,'wall',1,'north',3,true);
 expect(full.autoLength).toBe(true);expect(full.width).toBeGreaterThan(9);
 expect(short.autoLength).toBe(false);expect(short.width).toBe(3);
 expect(short.x).toBe(5);expect(elementFits(s,short)).toBe(true);
 expect(elementFits(s,interiorElement(s,20,20,'wall',1,'north',0,true))).toBe(false);
});
it('adds a starter layout in one undoable action and leaves existing openings alone',()=>{
 state().addStructure({x:2,y:2,w:6,d:6});const parent=state().board.structures[0];
 const existing=snapElement(parent,3,0,'window');
 state().commit(b=>({...b,elements:[existing]}));
 const before=state().past.length;
 state().addSuggestedElements(parent.id,1);
 expect(state().board.elements.some(e=>e.id===existing.id)).toBe(true);
 expect(state().past).toHaveLength(before+1);
 state().undo();expect(state().board.elements).toEqual([existing]);
});
it('rejects interior elements and rotations extending outside a joined footprint',()=>{
 const b=emptyBoard(),s=makeStructure(b,'building',{x:0,y:0,w:8,d:8});s.parts=[{x:0,y:0,w:8,d:2},{x:0,y:2,w:2,d:6}];
 const e=interiorElement(s,4,1,'wall',1,'north',3,true);expect(elementFits(s,e)).toBe(true);expect(elementFits(s,{...e,side:'east'})).toBe(false);
 b.structures=[s];b.elements=[{...e,side:'east'}];expect(()=>parseBoard(JSON.stringify(b))).toThrow('interior element outside');
});
it('uses building storey heights for new ruins and repairs legacy spacing when floors are edited',()=>{
  const b=emptyBoard();
  const ruin=makeStructure(b,'ruins',{x:3,y:3,w:4,d:4});
  expect(ruin.height).toBe(3);
  ruin.height=2;b.structures.push(ruin);
  useEditor.setState({board:parseBoard(JSON.stringify(b)),selected:[ruin.id]});
  state().patchStructure(ruin.id,{name:'Old tower'});
  expect(state().board.structures[0].height).toBe(2);
  state().patchStructure(ruin.id,{floors:2});
  expect(state().board.structures[0].height).toBe(6);
  state().setFloors(3);
  expect(parseBoard(JSON.stringify(state().board)).structures[0].height).toBe(9);
  state().patchStructure(ruin.id,{floors:2});
  expect(state().board.structures[0].height).toBe(6);
});
