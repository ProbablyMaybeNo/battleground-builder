import {test,expect} from 'vitest';
import {emptyBoard,makeStructure,placementError,elevation,occupancy} from './model';
import {parseBoard} from './persistence';
test('ground terrain overlaps solids and each other; circles have circular occupancy',()=>{
 const b=emptyBoard();b.structures.push(makeStructure(b,'building',{x:2,y:2,w:8,d:8}));
 for(const type of ['woods','water','road'] as const){const s=makeStructure(b,type,{x:2,y:2,w:6,d:9});expect(placementError(b,[s])).toBeNull();b.structures.push(s);}
 const woods=b.structures.find(s=>s.type==='woods')!;expect(woods.parts[0]).toMatchObject({w:6,d:6});
 expect(occupancy(b,2,2).structures).not.toContain(woods);expect(occupancy(b,5,5).structures).toContain(woods);
});
test('platform supports contained structures and forbids placement beneath existing structures',()=>{
 const b=emptyBoard();const p=makeStructure(b,'platform',{x:2,y:2,w:10,d:10});p.height=2;b.structures=[p];
 const building=makeStructure(b,'building',{x:4,y:4,w:4,d:4});expect(placementError(b,[building])).toBeNull();b.structures.push(building);expect(elevation(b,building)).toBe(2);
 expect(placementError(b,[{...building,x:10}])).toMatch(/entirely/);
 expect(parseBoard(JSON.stringify(b))).toEqual(b);
 const bare=emptyBoard();bare.structures=[building];expect(placementError(bare,[p])).toMatch(/platform first/);
 const other={...p,x:20};bare.structures.push(other);expect(placementError(bare,[p])).toMatch(/platform first/);
});
test('loaded ground terrain is single-floor and objective diameter respects bounds',()=>{
 const b=emptyBoard();const s=makeStructure(b,'woods',{x:2,y:2,w:4,d:4});s.floors=4;b.structures=[s];
 expect(parseBoard(JSON.stringify(b)).structures[0].floors).toBe(1);
 b.markers=[{id:'o',name:'Objective',type:'objective',x:0,y:34,w:3,d:1,color:'#ffffff',notes:''}];
 expect(()=>parseBoard(JSON.stringify(b))).toThrow(/marker/);
});
