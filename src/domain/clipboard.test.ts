import {test,expect,vi} from 'vitest';
import {emptyBoard,makeStructure,interiorElement} from './model';
import {copySelection,pasteSelection} from './clipboard';
vi.stubGlobal('localStorage',{getItem:()=>null,setItem:vi.fn()});
const {useEditor}=await import('../state/editor');
test('copy preserves attached wall links and creates independent IDs on every paste',()=>{
 const b=emptyBoard(),s=makeStructure(b,'building',{x:2,y:2,w:8,d:8});b.structures=[s];
 const wall=interiorElement(s,4,4,'wall',1,'north',6,true);
 const door=interiorElement(s,4,4,'doorway',1,'north',1,true,[wall]);b.elements=[wall,door];
 const clip=copySelection(b,[s.id])!;const first=pasteSelection(b,clip),second=pasteSelection(first.board,clip);
 expect(second.board.structures).toHaveLength(3);expect(new Set(second.board.elements.map(e=>e.id)).size).toBe(6);
 const pasted=first.board.elements.slice(2);expect(pasted[1].wallId).toBe(pasted[0].id);expect(pasted[0].parentId).toBe(first.ids[0]);
 expect(clip.structures[0].x).toBe(2);expect(first.ids[0]).not.toBe(s.id);
});
test('cut and paste participate independently in undo and redo',()=>{
 const b=emptyBoard(),s=makeStructure(b,'building',{x:2,y:2,w:4,d:4});b.structures=[s];
 useEditor.setState({board:b,selected:[s.id],past:[],future:[],clipboard:null});
 useEditor.getState().cut();expect(useEditor.getState().board.structures).toHaveLength(0);
 useEditor.getState().paste();expect(useEditor.getState().board.structures[0]).toMatchObject({x:2,y:2});
 useEditor.getState().undo();expect(useEditor.getState().board.structures).toHaveLength(0);
 useEditor.getState().undo();expect(useEditor.getState().board.structures[0].id).toBe(s.id);
 useEditor.getState().redo();expect(useEditor.getState().board.structures).toHaveLength(0);
});
test('blocked paste keeps clipboard and board unchanged',()=>{
 const b=emptyBoard(4,4),s=makeStructure(b,'building',{x:0,y:0,w:4,d:4});b.structures=[s];
 useEditor.setState({board:b,selected:[s.id],past:[],future:[],clipboard:null});useEditor.getState().copy();const clip=useEditor.getState().clipboard;
 useEditor.getState().paste();expect(useEditor.getState().board).toEqual(b);expect(useEditor.getState().clipboard).toBe(clip);expect(useEditor.getState().notice).toMatch(/No room/);
});
