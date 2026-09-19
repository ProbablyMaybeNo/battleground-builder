import {describe,expect,it} from 'vitest';
import {emptyBoard,makeStructure} from '../domain/model';
import {battleExample} from './battleExample';
import {previewAdvancedMovement,type AdvancedMovementRule} from './advancedMovement';
import {defaultSpatialConfig} from './spatialGeometry';

const rule=(mode:AdvancedMovementRule['mode'],patch:Partial<AdvancedMovementRule>={}):AdvancedMovementRule=>({id:mode,name:mode,mode,maxDistance:20,maxAscent:10,maxDescent:10,costPerInch:1,clearance:.1,requiresCheck:false,allowWhileEngaged:true,engagementRange:1.5,canHover:mode==='flight',offBoard:'forbid',failure:'stay',fallDamagePerInch:1,...patch});
function openSetup(){const setup=battleExample();setup.board=emptyBoard(18,18);setup.spatial=defaultSpatialConfig(setup.board);setup.units.slice(1).forEach(unit=>unit.position=null);return setup;}

describe('Batch 18 geometry acceptance matrix',()=>{
 it('lands a climb on a structure roof and rejects an excessive surface transition',()=>{const setup=openSetup(),actor=setup.units[0],building=makeStructure(setup.board,'building',{x:4,y:4,w:4,d:4});building.height=3;setup.board.structures.push(building);setup.spatial=defaultSpatialConfig(setup.board);actor.position={x:3.5,y:5,z:0};expect(previewAdvancedMovement(setup,setup.spatial!,actor.id,{x:5,y:5,z:3},rule('climb')).errors).toEqual([]);expect(previewAdvancedMovement(setup,setup.spatial,actor.id,{x:6,y:5,z:3},rule('climb')).errors.join(' ')).toMatch(/surface/);});
 it('blocks a jump and flight through solid or low-clearance geometry',()=>{const setup=openSetup(),actor=setup.units[0],container=makeStructure(setup.board,'container',{x:5,y:4,w:2,d:2});container.height=2;setup.board.structures.push(container);setup.spatial=defaultSpatialConfig(setup.board);actor.position={x:3,y:5,z:0};for(const mode of ['jump','flight'] as const)expect(previewAdvancedMovement(setup,setup.spatial,actor.id,{x:8,y:5,z:mode==='flight'?1:0},rule(mode)).errors.join(' ')).toMatch(/clearance/);});
 it('lands jump and flight on a bridge platform surface',()=>{const setup=openSetup(),actor=setup.units[0],platform=makeStructure(setup.board,'platform',{x:5,y:4,w:4,d:2});platform.height=1;setup.board.structures.push(platform);setup.spatial=defaultSpatialConfig(setup.board);setup.spatial.profiles.platform.bridge=true;actor.position={x:3,y:5,z:0};for(const mode of ['jump','flight'] as const)expect(previewAdvancedMovement(setup,setup.spatial,actor.id,{x:6,y:5,z:1},rule(mode)).legal).toBe(true);});
 it('checks contact for disengage with circular and rotated rectangular bases',()=>{const setup=openSetup(),actor=setup.units[0],enemy=setup.units.find(unit=>unit.teamId!==actor.teamId)!;actor.position={x:5,y:5,z:0};actor.baseShape='rectangle';actor.baseDiameter=2;actor.baseDepth=1;actor.facing=45;enemy.position={x:6.1,y:5,z:0};enemy.baseShape='circle';enemy.baseDiameter=1;expect(previewAdvancedMovement(setup,setup.spatial!,actor.id,{x:3,y:5,z:0},rule('disengage',{allowWhileEngaged:true})).errors).toEqual([]);expect(previewAdvancedMovement(setup,setup.spatial!,actor.id,{x:3,y:5,z:0},rule('flight',{allowWhileEngaged:false})).errors.join(' ')).toMatch(/engaged/);});
 it('rejects a flight destination occupied by another model',()=>{const setup=openSetup(),actor=setup.units[0],other=setup.units.find(unit=>unit.id!==actor.id)!;actor.position={x:3,y:3,z:0};other.position={x:7,y:7,z:0};const preview=previewAdvancedMovement(setup,setup.spatial!,actor.id,{x:7,y:7,z:0},rule('flight',{canHover:true,maxDistance:20,maxAscent:5}));expect(preview.legal).toBe(false);expect(preview.errors.join(' ')).toMatch(/overlaps another model/);});
});



