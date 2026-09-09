import {describe,it,expect} from 'vitest';
import {emptyBoard,makeStructure} from '../domain/model';
import {marqueeIds,touchesSelection} from './selection';
describe('screen-space box selection',()=>{
 it('selects partial overlap without requiring the center',()=>{
  const b=emptyBoard();const s=makeStructure(b,'building',{x:2,y:2,w:8,d:8});b.structures=[s];
  expect(marqueeIds(b,{x:1,y:3,w:1.2,d:2},(x,_y,z)=>({x,y:z}))).toEqual([s.id]);
 });
 it('does not select the empty corner of a joined footprint',()=>{
  const b=emptyBoard();const s=makeStructure(b,'building',{x:0,y:0,w:8,d:2});s.parts.push({x:0,y:2,w:2,d:6});b.structures=[s];
  expect(marqueeIds(b,{x:4,y:4,w:2,d:2},(x,_y,z)=>({x,y:z}))).toEqual([]);
 });
 it('uses the silhouette instead of its enclosing screen rectangle',()=>{
  const diamond=[{x:0,y:5},{x:5,y:0},{x:10,y:5},{x:5,y:10}];
  expect(touchesSelection(diamond,{x:0,y:0,w:1,d:1})).toBe(false);
  expect(touchesSelection(diamond,{x:4,y:0,w:2,d:1})).toBe(true);
 });
});
