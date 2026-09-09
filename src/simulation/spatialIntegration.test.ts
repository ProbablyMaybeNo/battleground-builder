import {describe,it,expect} from 'vitest';
import {emptyBoard,makeStructure} from '../domain/model';
import {createDefaultLibrary} from './content';
import {setupFromTeams,serializeBattleSetup,parseBattleSetup} from './deployment';
import {defaultSpatialConfig} from './spatialGeometry';
import {commitMovement,previewMovement} from './movement';
import {queryVisibility} from './visibility';

function fixture(){
 const board=emptyBoard(18,18);const building=makeStructure(board,'building',{x:5,y:3,w:4,d:4});building.id='hab';board.structures.push(building);
 board.elements.push({id:'door',name:'Door',type:'doorway',parentId:'hab',x:0,y:2,side:'west',floor:1,width:2,placement:'edge'});
 const library=createDefaultLibrary();library.profiles=[{id:'unit',name:'Unit',stats:{},baseDiameter:1,silhouette:1.2,color:'#65cbd1'}];library.teams=[{id:'team',name:'Team',units:[{profileId:'unit',quantity:2}]}];
 const setup=setupFromTeams(board,library,['team']);setup.units[0].position={x:3,y:5,z:0};setup.units[1].position={x:11,y:5,z:0};setup.spatial=defaultSpatialConfig(board);setup.spatial.budget=20;return setup;
}
describe('spatial setup integration',()=>{
 it('preserves spatial state, interior positions and the original board through save/load',()=>{
  const setup=fixture(),original=structuredClone(setup.board);setup.spatial!.states.door={open:true};
  const moved=commitMovement(setup,setup.spatial!,setup.units[0].id,{x:6,y:5,z:0});const restored=parseBattleSetup(serializeBattleSetup(moved));
  expect(restored.spatial).toEqual(setup.spatial);expect(restored.units[0].position).toEqual({x:6,y:5,z:0});expect(restored.board).toEqual(original);expect(setup.units[0].position).toEqual({x:3,y:5,z:0});
  expect(()=>parseBattleSetup(JSON.stringify({...restored,units:restored.units.map((u,i)=>i?u:{...u,position:{x:6,y:5,z:99}})}))).toThrow(/surface|position/);
 });
 it('opening and destruction change queries without editing the design',()=>{
  const setup=fixture(),config=setup.spatial!,id=setup.units[0].id,destination={x:6,y:5,z:0};
  expect(previewMovement(setup,config,id,destination).legal).toBe(false);config.states.door={open:true};expect(previewMovement(setup,config,id,destination).legal).toBe(true);
  expect(queryVisibility(setup,config,id,setup.units[1].id).visible).toBe(false);config.states.hab={destroyed:true};expect(queryVisibility(setup,config,id,setup.units[1].id).visible).toBe(true);expect(setup.board.structures).toHaveLength(1);
 });
});
