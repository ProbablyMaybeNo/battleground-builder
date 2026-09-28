import {beforeEach,expect,it,vi} from 'vitest';
import {bounds,emptyBoard,makeStructure,rects,snapElement,type Board} from './model';
import {rotatedBoard} from './rotation';
import {parseBoard} from './persistence';

vi.stubGlobal('localStorage',{getItem:()=>null,setItem:vi.fn()});
const {useEditor}=await import('../state/editor');
const state=()=>useEditor.getState();
beforeEach(()=>useEditor.setState({board:emptyBoard(),selected:[],past:[],future:[],mode:'select'}));
function fixture():Board {
  const b=emptyBoard(),s=makeStructure(b,'building',{x:10,y:10,w:8,d:6});s.floors=2;s.height=6;b.structures=[s];
  b.elements=[snapElement(s,8,2,'window',2),
    {id:'wall',name:'Wall',parentId:s.id,type:'wall',placement:'interior',x:3,y:3,side:'east',floor:2,width:4},
    {id:'door',name:'Door',parentId:s.id,wallId:'wall',type:'doorway',placement:'interior',x:3,y:4,side:'east',floor:2,width:1}];
  return b;
}
it('turns the footprint and every attachment together, persists, and undoes as one edit',()=>{
  const board=fixture(),id=board.structures[0].id;useEditor.setState({board,selected:[id]});
  state().rotateStructure(id,1);
  expect(bounds(state().board.structures[0])).toEqual({x:11,y:9,w:6,d:8});
  expect(state().board.elements.find(e=>e.id==='wall')).toMatchObject({x:3,y:3,side:'south',floor:2});
  expect(state().board.elements.find(e=>e.id==='door')).toMatchObject({x:2,y:3,side:'south',floor:2,wallId:'wall'});
  expect(state().past).toHaveLength(1);expect(parseBoard(JSON.stringify(state().board))).toEqual(state().board);
  const turned=state().board;state().undo();expect(state().board).toEqual(board);state().redo();expect(state().board).toEqual(turned);
});
it('four turns restore joined footprints and openings without drift',()=>{
  const b=fixture(),s=b.structures[0];s.parts=[{x:-2,y:0,w:4,d:2},{x:-2,y:2,w:2,d:4}];b.elements=[snapElement(s,-2,1,'window',2)];
  let next=b;for(let i=0;i<4;i++)next=rotatedBoard(next,s.id,1);
  expect(rects(next.structures[0])).toEqual(rects(s));
  expect(next.elements[0].x+next.structures[0].x).toBe(b.elements[0].x+s.x);
  expect(next.elements[0].y+next.structures[0].y).toBe(b.elements[0].y+s.y);
  expect(next.elements[0].side).toBe(b.elements[0].side);
});
it('preserves whole grid positions with mixed odd/even sizes, and exact centre without snap',()=>{
  const b=fixture(),s=b.structures[0];s.parts=[{x:0,y:0,w:7,d:4}];b.elements=[];
  let next=b;for(let i=0;i<4;i++){next=rotatedBoard(next,s.id,1);const r=bounds(next.structures[0]);expect(Number.isInteger(r.x)&&Number.isInteger(r.y)).toBe(true);}
  expect(next).toEqual(b);
  b.grid.snap=false;const r=bounds(rotatedBoard(b,s.id,-1).structures[0]);expect(r.x+r.w/2).toBe(13.5);expect(r.y+r.d/2).toBe(12);
});
it('rejects overlaps and board-edge violations without altering saved state or history',()=>{
  const b=emptyBoard(),s=makeStructure(b,'building',{x:4,y:4,w:8,d:2});b.structures=[s,makeStructure(b,'building',{x:7,y:1,w:2,d:2})];
  useEditor.setState({board:b});state().rotateStructure(s.id,1);expect(state().board).toEqual(b);expect(state().past).toHaveLength(0);expect(state().notice).toMatch(/overlap/);
  b.structures=[{...s,x:0,y:0}];useEditor.setState({board:b});state().rotateStructure(s.id,-1);expect(state().board).toEqual(b);expect(state().past).toHaveLength(0);expect(state().notice).toMatch(/inside the board/);
});
it('opposite turns restore attachments and full turns create no history entry',()=>{
  const b=fixture(),id=b.structures[0].id;useEditor.setState({board:b});state().rotateStructure(id,-1);state().rotateStructure(id,1);expect(state().board).toEqual(b);
  const count=state().past.length;state().rotateStructure(id,4);expect(state().past).toHaveLength(count);
});
