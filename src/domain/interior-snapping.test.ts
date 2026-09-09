import {beforeEach,it,expect,vi} from 'vitest';
import {emptyBoard,makeStructure,interiorElement,elementFits} from './model';
import {parseBoard} from './persistence';
vi.stubGlobal('localStorage',{getItem:()=>null,setItem:vi.fn()});
const {useEditor}=await import('../state/editor');
function setup(){const b=emptyBoard();const s=makeStructure(b,'building',{x:2,y:2,w:10,d:10});b.structures=[s];return {b,s};}
beforeEach(()=>useEditor.setState({selected:[],past:[],future:[],mode:'select'}));
it('snaps wall ends and faces inside building boundaries at both orientations',()=>{
 const {s}=setup();for(const [x,y,side] of [[1.7,5,'north'],[5,.2,'north'],[5,1.7,'east'],[9.9,5,'east']] as const){const e=interiorElement(s,x,y,'wall',1,side,3,true);expect(elementFits(s,e)).toBe(true);expect(e.x===1.5||e.y===.11||e.y===1.5||e.x===9.89).toBe(true);}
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
