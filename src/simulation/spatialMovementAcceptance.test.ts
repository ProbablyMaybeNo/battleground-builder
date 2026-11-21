import {describe,it,expect} from 'vitest';
import {emptyBoard,makeStructure} from '../domain/model';
import {createDefaultLibrary} from './content';
import {setupFromTeams} from './deployment';
import {defaultSpatialConfig} from './spatialGeometry';
import {previewMovement} from './movement';

function scene(){const board=emptyBoard(16,16),library=createDefaultLibrary();library.profiles=[{id:'u',name:'Model',stats:{},baseDiameter:1,silhouette:1.2,color:'#65cbd1'}];library.teams=[{id:'t',name:'Team',units:[{profileId:'u',quantity:1}]}];const setup=setupFromTeams(board,library,['t']);setup.units[0].position={x:1,y:5,z:0};const config=defaultSpatialConfig(board);config.budget=30;return {setup,config,id:setup.units[0].id};}
describe('spatial movement acceptance edges',()=>{
 it('charges terrain crossed between endpoints and keeps woods circular',()=>{
  const {setup,config,id}=scene();setup.board.structures.push(makeStructure(setup.board,'woods',{x:3,y:3,w:4,d:4}));
  const crossing=previewMovement(setup,config,id,{x:9,y:5,z:0});expect(crossing.legal).toBe(true);expect(crossing.cost).toBeGreaterThan(10);
  setup.units[0].position={x:1,y:2.6,z:0};const corner=previewMovement(setup,config,id,{x:3.1,y:2.6,z:0});expect(corner.legal).toBe(true);expect(corner.cost).toBeCloseTo(2.1,1);
 });
 it('routes to and from an explicit link on different floors',()=>{
  const {setup,config,id}=scene();const building=makeStructure(setup.board,'building',{x:3,y:3,w:8,d:8});building.floors=2;building.height=6;setup.board.structures.push(building);setup.units[0].position={x:4,y:4,z:0};
  config.links=[{id:'stairs',name:'Stairs',from:{x:5,y:5,z:0},to:{x:5,y:5,z:3},cost:3,enabled:true}];
  const result=previewMovement(setup,config,id,{x:8,y:8,z:3});expect(result.legal,result.errors.join(' ')).toBe(true);expect(result.path).toContainEqual(config.links[0].from);expect(result.path).toContainEqual(config.links[0].to);expect(result.cost).toBeGreaterThan(7);
 });
 it('requires full doorway width and silhouette height',()=>{
  const {setup,config,id}=scene();const building=makeStructure(setup.board,'building',{x:5,y:3,w:4,d:4});setup.board.structures.push(building);setup.board.elements.push({id:'d',name:'Door',type:'doorway',parentId:building.id,x:0,y:2,side:'west',floor:1,width:2,placement:'edge'});config.states.d={open:true};
  setup.units[0].silhouette=2;expect(previewMovement(setup,config,id,{x:6,y:5,z:0}).legal).toBe(false);
  setup.units[0].silhouette=1.2;setup.board.elements[0].width=.5;expect(previewMovement(setup,config,id,{x:6,y:5,z:0}).legal).toBe(false);
 });
 it('finds an affordable detour around costly terrain',()=>{
  const {setup,config,id}=scene();setup.board.structures.push(makeStructure(setup.board,'woods',{x:3,y:4,w:2,d:2}));config.profiles.woods.movementCost=100;config.budget=12;
  const result=previewMovement(setup,config,id,{x:8,y:5,z:0});expect(result.legal,result.errors.join(' ')).toBe(true);expect(result.cost).toBeLessThanOrEqual(12);expect(result.path.length).toBeGreaterThan(2);
 });
 it('uses an explicitly raised bridge over water with an access link',()=>{
  const {setup,config,id}=scene();setup.board.structures.push(makeStructure(setup.board,'water',{x:4,y:3,w:4,d:4}),makeStructure(setup.board,'road',{x:2,y:4,w:10,d:2}));
  config.links=[{id:'ramp',name:'Ramp',from:{x:1,y:5,z:0},to:{x:3,y:5,z:.25},cost:2,enabled:true}];
  expect(previewMovement(setup,config,id,{x:11,y:5,z:.25}).legal).toBe(false);config.profiles.road.bridge=true;
  const result=previewMovement(setup,config,id,{x:11,y:5,z:.25});expect(result.legal,result.errors.join(' ')).toBe(true);
 });
 it('walks onto a platform through an explicit link and rejects a low ceiling',()=>{
  const {setup,config,id}=scene();setup.board.structures.push(makeStructure(setup.board,'platform',{x:5,y:3,w:4,d:4}));config.links=[{id:'ramp',name:'Ramp',from:{x:3,y:5,z:0},to:{x:6,y:5,z:1},cost:3,enabled:true}];
  const result=previewMovement(setup,config,id,{x:8,y:5,z:1});expect(result.legal,result.errors.join(' ')).toBe(true);
  setup.board.structures=[];const building=makeStructure(setup.board,'building',{x:3,y:3,w:8,d:8});building.floors=2;building.height=6;setup.board.structures.push(building);setup.units[0].position={x:5,y:5,z:0};setup.units[0].silhouette=4;
  expect(previewMovement(setup,config,id,{x:6,y:5,z:0}).legal).toBe(false);
 });
 it('distinguishes grid destinations from measured destinations',()=>{
  const {setup,config,id}=scene();config.mode='measured';expect(previewMovement(setup,config,id,{x:1.3,y:5,z:0}).legal).toBe(true);
  config.mode='grid';config.gridSize=1;expect(previewMovement(setup,config,id,{x:1.3,y:5,z:0}).legal).toBe(false);
 });
});
it('uses a drawn road for a ground approach and bridge over water in both directions',()=>{
  const {setup,config,id}=scene(), b=setup.board;
  b.structures.push(makeStructure(b,'platform',{x:5,y:3,w:3,d:4}),makeStructure(b,'water',{x:8,y:3,w:3,d:4}),
    makeStructure(b,'platform',{x:11,y:3,w:3,d:4}),makeStructure(b,'road',{x:1,y:4,w:12,d:2}));
  const landing={x:12,y:5,z:1};
  const crossing=previewMovement(setup,config,id,landing);
  expect(crossing.legal,crossing.errors.join(' ')).toBe(true);
  expect(crossing.path).toContainEqual({x:3,y:5,z:0});
  expect(crossing.cost).toBeCloseTo(9+Math.sqrt(5));
  setup.units[0].position=landing;
  expect(previewMovement(setup,config,id,{x:1,y:5,z:0}).legal).toBe(true);
  config.mode='grid';
  expect(previewMovement(setup,config,id,{x:1,y:5,z:0}).legal).toBe(true);
  setup.units[0].position={x:12.5,y:5.5,z:1};
  const descent=previewMovement(setup,config,id,{x:1.5,y:5.5,z:0});
  expect(descent.legal,descent.errors.join(' ')).toBe(true);
});
