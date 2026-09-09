import {describe,expect,it} from 'vitest';
import {battleExample} from './battleExample';
import {defaultSpatialConfig} from './spatialGeometry';
import {beginAreaResolution,previewArea,recordAreaOutcome,type AreaRule} from './areaEffects';
import {previewAdvancedMovement,resolveForcedMovement,type AdvancedMovementRule} from './advancedMovement';
import {chooseInterrupt,completeInterrupt,openInterrupt,type InterruptRule} from './interrupts';

const area:AreaRule={shape:'circle',size:5,coneAngle:90,lineWidth:2,range:20,sameFloor:true,heightTolerance:.1,requireSight:false,obstruction:'ignore',includeSelf:false,friendlyFire:true,maxTargets:20,order:'distance',checks:'per-target',damage:'per-target',falloff:[{distance:3,multiplier:.5}]};
const movement:AdvancedMovementRule={id:'jump',name:'Jump',mode:'jump',maxDistance:20,maxAscent:6,maxDescent:6,costPerInch:1,clearance:0,requiresCheck:true,allowWhileEngaged:true,engagementRange:1.5,canHover:false,offBoard:'forbid',failure:'stay',fallDamagePerInch:1};
const reaction:InterruptRule={id:'overwatch',name:'Overwatch',point:'movement-path',actionId:'shoot',optional:true,priority:1,maxDepth:1,allowChaining:false,triggerTags:['move'],responderTags:['guard'],cost:1,payment:'reserve-then-spend',invalidOriginal:'refund'};

describe('Batch 16 interrupts',()=>{
 it('orders responders, reserves cost and refunds when the original becomes illegal',()=>{const pending=openInterrupt(reaction,{id:'move-1',actorId:'a',tags:['move'],pathIndex:2},[{unitId:'b',teamId:'2',tags:['guard'],affordable:true,eligible:true},{unitId:'c',teamId:'1',tags:['guard'],affordable:true,eligible:true}])!;expect(pending.responders).toEqual(['c','b']);const committed=chooseInterrupt(reaction,pending,{responderId:'c',choice:'react'});expect(committed.reservedCost).toBe(1);const result=completeInterrupt(reaction,committed,{responderId:'c',originalStillLegal:false,summary:'Actor was displaced.'});expect(result).toMatchObject({pending:null,costSpent:0,refund:1,continueOriginal:false});});
 it('bounds nesting and supports deliberate no-chaining',()=>expect(openInterrupt(reaction,{id:'nested',actorId:'a',tags:['move']},[{unitId:'b',teamId:'2',tags:['guard'],affordable:true,eligible:true}],1)).toBeNull());
});

describe('Batch 17 areas',()=>{
 it('uses base intersection, deterministic order, floors and cost-once pending state',()=>{const setup=battleExample(),actor=setup.units[0];actor.position={x:2,y:2,z:0};setup.units[1].position={x:5,y:2,z:0};const preview=previewArea(setup,defaultSpatialConfig(setup.board),actor.id,{x:5,y:2,z:0},{x:6,y:2,z:0},area);expect(preview.legal).toBe(true);expect(preview.targets.map(t=>t.unitId)).toContain(setup.units[1].id);const pending=beginAreaResolution('blast',actor.id,preview);expect(pending.costPaid).toBe(true);let next=recordAreaOutcome(pending,{unitId:pending.targetIds[0],success:true,amount:2});while(next)next=recordAreaOutcome(next,{unitId:next.targetIds[next.index],success:false,amount:0});expect(next).toBeNull();});
 it('supports cone and line templates and excludes models on disallowed floors',()=>{const setup=battleExample(),config=defaultSpatialConfig(setup.board),actor=setup.units[0];actor.position={x:2,y:2,z:0};setup.units[1].position={x:6,y:2,z:3};for(const shape of ['cone','line'] as const){const preview=previewArea(setup,config,actor.id,actor.position,{x:12,y:2,z:0},{...area,shape,sameFloor:true});expect(preview.targets.some(t=>t.unitId===setup.units[1].id)).toBe(false);}});
 it('measures a circle template range from the actor instead of its aimed center',()=>{const setup=battleExample(),config=defaultSpatialConfig(setup.board),actor=setup.units[0];actor.position={x:2,y:2,z:0};const aim={x:10,y:2,z:0};const preview=previewArea(setup,config,actor.id,aim,aim,{...area,range:3});expect(preview.legal).toBe(false);expect(preview.errors.join(' ')).toMatch(/beyond range/);});
});

describe('Batch 18 movement',()=>{
 it('previews a checked jump with exact cost and landing validation',()=>{const setup=battleExample(),config=defaultSpatialConfig(setup.board),actor=setup.units[0];actor.position={x:2,y:2,z:0};const preview=previewAdvancedMovement(setup,config,actor.id,{x:4,y:2,z:0},movement);expect(preview).toMatchObject({legal:true,requiresCheck:true,cost:2,ascent:0,descent:0});});
 it('rejects excessive ascent and handles bounded off-board forced movement',()=>{const setup=battleExample(),config=defaultSpatialConfig(setup.board),actor=setup.units[0];actor.position={x:2,y:2,z:0};expect(previewAdvancedMovement(setup,config,actor.id,{x:2,y:2,z:9},movement).errors.join(' ')).toMatch(/Ascent/);const result=resolveForcedMovement(setup,config,actor.id,{x:10,y:2,z:0},{mode:'pull',distance:50,offBoard:'eliminate',collision:'stop',fallDamagePerInch:1});expect(result.eliminated).toBe(true);});
});
