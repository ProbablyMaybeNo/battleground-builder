import {expect,it} from 'vitest';
import {emptyBoard,elevation,makeStructure} from './model';
import {terrainSpans,spanHeight} from './terrainSurface';

it('builds approaches and a sloping bridge from one road, in either direction',()=>{
  for(const vertical of [false,true]){
    const board=emptyBoard();
    const rect=(x:number,y:number,w:number,d:number)=>vertical?{x:y,y:x,w:d,d:w}:{x,y,w,d};
    const road=makeStructure(board,'road',rect(1,5,23,2));
    const first=makeStructure(board,'platform',rect(6,4,4,5));
    const second=makeStructure(board,'platform',rect(15,4,4,5));
    first.height=2;second.height=1;
    board.structures=[second,road,first];
    const spans=terrainSpans(board,road);
    expect(spans.map(p=>[p.kind,p.startHeight,p.endHeight])).toEqual([
      ['surface',0,0],['ramp',0,2],['surface',2,2],['bridge',2,1],['surface',1,1],['ramp',1,0],['surface',0,0]]);
    expect(spanHeight(spans[3],vertical?6:12.5,vertical?12.5:6)).toBe(1.5);
    board.structures=[road,first];
    expect(terrainSpans(board,road).some(p=>p.kind==='bridge')).toBe(false);
  }
});

it('keeps water at the height of each covered area and woods on their platform',()=>{
  const b=emptyBoard();
  const p=makeStructure(b,'platform',{x:4,y:4,w:4,d:4});
  const water=makeStructure(b,'water',{x:3,y:3,w:7,d:4});
  b.structures=[p,water];p.height=3;
  const spans=terrainSpans(b,water);
  expect(spans.reduce((a,s)=>a+s.w*s.d,0)).toBe(28);
  expect(spans.filter(s=>s.startHeight===3)).toMatchObject([{x:4,y:4,w:4,d:3}]);
  expect(elevation(b,makeStructure(b,'woods',{x:4,y:4,w:3,d:3}))).toBe(3);
});
