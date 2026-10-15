import {beforeEach,it,expect,vi} from 'vitest';
import {emptyBoard,makeStructure,interiorElement,elementFits,visibleInteriorWall,visibleInteriorAccess} from './model';
import {parseBoard} from './persistence';
vi.stubGlobal('localStorage',{getItem:()=>null,setItem:vi.fn()});
const {useEditor}=await import('../state/editor');
function setup(){const b=emptyBoard();const s=makeStructure(b,'building',{x:2,y:2,w:10,d:10});b.structures=[s];return {b,s};}
beforeEach(()=>useEditor.setState({selected:[],past:[],future:[],mode:'select'}));
it('stretches interior walls across the floor and snaps only their cross-floor position',()=>{
 const {s}=setup();for(const [x,y,side] of [[1.7,5,'north'],[5,.2,'north'],[5,1.7,'east'],[9.9,5,'east']] as const){const e=interiorElement(s,x,y,'wall',1,side,0,true);expect(elementFits(s,e)).toBe(true);expect(e.width).toBeCloseTo(9.4);if(side==='north')expect(e.y).toBeCloseTo(y<1?.11:5);else expect(e.x).toBeCloseTo(x>9?9.89:5);}
});
it('cuts a partition at an existing perpendicular wall and fills each connected room span',()=>{
 const {s}=setup();const cross=interiorElement(s,6,5,'wall',1,'east',0,true);const left=interiorElement(s,3,5,'wall',1,'north',0,true,[cross]);const right=interiorElement(s,8,5,'wall',1,'north',0,true,[cross,left]);
 expect(cross.width).toBeCloseTo(9.4);expect(left.x).toBeCloseTo((.3+5.89)/2);expect(left.width).toBeCloseTo(5.59);expect(right.x).toBeCloseTo((6.11+9.7)/2);expect(right.width).toBeCloseTo(3.59);expect(elementFits(s,left)&&elementFits(s,right)).toBe(true);
});
it('keeps the visible ends of older saved walls behind exterior walls',()=>{
 const {s}=setup();const old={...interiorElement(s,5,5,'wall',1,'north',0,true),x:5,width:9.78};
 const visible=visibleInteriorWall(s,old);
 expect(visible.width).toBeCloseTo(9.4);
 expect(visible.x-visible.width/2).toBeCloseTo(.3);
 expect(visible.x+visible.width/2).toBeCloseTo(9.7);
});
it('keeps new and older interior access hatches behind the exterior walls',()=>{
 const {s}=setup();
 const hatch=interiorElement(s,.1,.1,'access',1,'north',1,false);
 expect(hatch.x).toBeGreaterThanOrEqual(.65);
 expect(hatch.y).toBeGreaterThanOrEqual(.65);
 expect(elementFits(s,hatch)).toBe(true);
 const older={...hatch,x:.11,y:.11};
 expect(visibleInteriorAccess(s,older)).toMatchObject({x:.65,y:.65});
});
it('does not snap a wall across a gap in an irregular footprint',()=>{
 const {s}=setup();s.parts=[{x:0,y:0,w:8,d:3},{x:0,y:3,w:3,d:5}];const wall=interiorElement(s,6,5,'wall',1,'north',3,true);expect(elementFits(s,wall)).toBe(false);
});
it('snaps openings on their floor, then carries them through rotate, resize, copy, delete and undo',()=>{
 const {b,s}=setup();const wall=interiorElement(s,5,5,'wall',1,'north',6,true);b.elements=[wall];
 const door=interiorElement(s,6,5.3,'doorway',1,'east',1,true,b.elements);expect(door).toMatchObject({wallId:wall.id,x:6,y:5,side:'north'});b.elements.push(door);
 const wrongFloor={...wall,floor:2};expect(interiorElement(s,6,5.3,'window',1,'east',1,true,[wrongFloor]).wallId).toBeUndefined();
 useEditor.setState({board:b,selected:[wall.id]});useEditor.getState().patchElement(wall.id,{side:'east',x:4});let current=useEditor.getState().board;expect(current.elements[1]).toMatchObject({x:4,y:6,side:'east'});
 useEditor.getState().patchElement(wall.id,{width:.5});expect(useEditor.getState().board).toEqual(current);
 expect(parseBoard(JSON.stringify(current))).toEqual(current);
 useEditor.setState({selected:[s.id]});useEditor.getState().duplicate();current=useEditor.getState().board;const copies=current.elements.filter(e=>e.parentId!==s.id);expect(copies).toHaveLength(2);expect(copies.find(e=>e.type==='doorway')!.wallId).toBe(copies.find(e=>e.type==='wall')!.id);expect(parseBoard(JSON.stringify(current))).toEqual(current);
 useEditor.setState({selected:[wall.id]});useEditor.getState().deleteSelected();expect(useEditor.getState().board.elements.some(e=>e.wallId===wall.id)).toBe(false);useEditor.getState().undo();expect(useEditor.getState().board).toEqual(current);
});
it('rejects broken imported wall links',()=>{const {b,s}=setup();b.elements=[{...interiorElement(s,5,5,'doorway',1,'north',1,true),wallId:'missing'}];expect(()=>parseBoard(JSON.stringify(b))).toThrow('interior wall attachment');});
