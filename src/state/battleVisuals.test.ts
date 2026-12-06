import {describe,it,expect} from 'vitest';
import {battleVisual,pointAlongPath,objectiveOwner,teamColor} from './battleVisuals';
import {showcaseBattle} from '../simulation/showcaseBattle';

describe('battle presentation',()=>{
 it('interpolates along each segment rather than cutting corners',()=>{
  const path=[{x:0,y:0,z:0},{x:4,y:0,z:0},{x:4,y:4,z:0}];
  expect(pointAlongPath(path,.25)).toEqual({x:2,y:0,z:0});
  expect(pointAlongPath(path,.75)).toEqual({x:4,y:2,z:0});
  expect(pointAlongPath(path,2)).toEqual(path[2]);
 });
 it('does not replay old actions when a battle is opened or restored',()=>{
  const r=showcaseBattle();expect(battleVisual(null,r)).toBeNull();expect(battleVisual(r,structuredClone(r))).toBeNull();
  expect(battleVisual(r,{...r,id:'different'})).toBeNull();
 });
 it('uses pre-action positions even when the target was eliminated',()=>{
  const r=showcaseBattle(),next=structuredClone(r),actor=r.setup.units[0],target=r.setup.units[3];
  next.setup.units[3].position=null;
  next.events.push({seq:next.events.length,round:1,teamId:'cyan',action:{type:'attack',actorId:actor.id,targetId:target.id,mode:'ranged'},summary:'Attack',details:[]});
  expect(battleVisual(r,next,0)?.target?.to).toEqual(target.position);
  expect(r.setup.units[3].position).not.toBeNull();
 });
 it('builds a legal movement route without modifying the simulation',()=>{
  const r=showcaseBattle(),before=structuredClone(r),next=structuredClone(r),destination={x:6,y:10,z:0};
  next.setup.units[0].position=destination;
  next.events.push({seq:next.events.length,round:1,teamId:'cyan',action:{type:'move',actorId:r.setup.units[0].id,destination},summary:'Move',details:[]});
  expect(battleVisual(r,next,0)?.movement?.path.at(-1)).toEqual(destination);
  expect(r).toEqual(before);
 });
 it('maps neutral, captured and recaptured objectives to team appearance',()=>{
  const r=showcaseBattle();expect(objectiveOwner(r,'showcase-relay')).toBeNull();
  r.objectiveOwner='cyan';expect(objectiveOwner(r,'showcase-relay')).toBe('cyan');
  expect(teamColor(r,'cyan')).toBe('#4DA3FF');
  r.objectiveOwner='amber';expect(objectiveOwner(r,'showcase-relay')).toBe('amber');
  expect(teamColor(r,'amber')).toBe('#D9B38C');
  expect(objectiveOwner(r,'not-an-objective')).toBeNull();
 });
});
