import {describe, expect, it} from 'vitest';
import {emptyBoard, type Element, type Structure} from '../domain/model';
import {buildSpatialGeometry, defaultSpatialConfig, validateSpatialConfig} from './spatialGeometry';

function structure(id: string, type: Structure['type'], x: number, y: number, parts: Structure['parts'], floors = 1, height = 3): Structure {
 return {id, name: id, type, x, y, parts, floors, height, opacity: 1};
}

describe('spatial geometry contracts', () => {
 it('provides defaults and validates partial legacy configuration without mutating it', () => {
  const board = emptyBoard(20, 16);
  const input = {mode: 'grid', gridSize: 2, profiles: {woods: {movementCost: 3}}, states: {}, links: []};
  const checked = validateSpatialConfig(input, board);
  expect(checked.mode).toBe('grid');
  expect(checked.profiles.woods.movementCost).toBe(3);
  expect(checked.profiles.woods.cover).toBe(0.5);
  expect(checked.profiles.doorway.traversable).toBe(true);
  expect(input).toEqual({mode: 'grid', gridSize: 2, profiles: {woods: {movementCost: 3}}, states: {}, links: []});
  expect(() => validateSpatialConfig({states: {missing: {destroyed: true}}}, board)).toThrow(/missing board entity/);
  expect(() => validateSpatialConfig({links: [{id: 'a', name: 'A', from: {x: 21, y: 1, z: 0}, to: {x: 1, y: 1, z: 0}, cost: 1, enabled: true}]}, board)).toThrow(/from\.x/);
 });

 it('builds concave exterior walls, floor and roof surfaces, and attached openings', () => {
  const board = emptyBoard(24, 20);
  const building = structure('house', 'building', 3, 2, [{x: 0, y: 0, w: 6, d: 3}, {x: 0, y: 3, w: 3, d: 3}], 2, 6);
  board.structures.push(building);
  const door: Element = {id: 'door', name: 'Door', type: 'doorway', parentId: building.id, x: 2, y: 3, side: 'south', floor: 1, width: 1};
  const window: Element = {id: 'window', name: 'Window', type: 'window', parentId: building.id, x: 5, y: 0, side: 'north', floor: 2, width: 1};
  const interior: Element = {id: 'iwall', name: 'Interior wall', type: 'wall', parentId: building.id, x: 3, y: 2, side: 'east', floor: 1, width: 2, placement: 'interior'};
  const interiorDoor: Element = {id: 'interior-door', name: 'Interior door', type: 'doorway', parentId: building.id, x: 3, y: 2, side: 'east', floor: 1, width: 1, placement: 'interior', wallId: interior.id};
  const access: Element = {id: 'access', name: 'Stair access', type: 'access', parentId: building.id, x: 1, y: 0, side: 'north', floor: 1, width: 1};
  board.elements.push(door, window, interior, interiorDoor, access);
  const closed = buildSpatialGeometry(board);
  expect(closed.surfaces.filter(surface => surface.ownerId === 'house').map(surface => surface.id)).toEqual(['house:floor:1', 'house:floor:2', 'house:roof']);
  expect(closed.walls.some(wall => wall.id === 'house:exterior:1:0')).toBe(true);
  expect(closed.walls.some(wall => wall.id === 'iwall' && wall.openings.some(opening => opening.id === 'interior-door' && !opening.passable))).toBe(true);
  const interiorWall = closed.walls.find(wall => wall.id === 'iwall');
  expect(interiorWall!.top - interiorWall!.bottom).toBeCloseTo(2.7);
  const windowOpening = closed.walls.flatMap(wall => wall.openings).find(opening => opening.id === 'window');
  expect(windowOpening?.passable).toBe(false);
  expect(windowOpening?.bottom).toBeCloseTo(4.325);
  expect(windowOpening?.top).toBeCloseTo(4.975);
  const doorOpening = closed.walls.flatMap(wall => wall.openings).find(opening => opening.id === 'door');
  expect(doorOpening?.bottom).toBe(0);
  expect(doorOpening?.top).toBeCloseTo(1.6);
  expect(closed.walls.flatMap(wall => wall.openings).some(opening => opening.id === 'access')).toBe(false);
  expect(closed.volumes.some(volume => volume.id === 'house')).toBe(false);
  const open = buildSpatialGeometry(board, {states: {door: {open: true}}});
  expect(open.walls.flatMap(wall => wall.openings).find(opening => opening.id === 'door')?.passable).toBe(true);
  const breached = buildSpatialGeometry(board, {states: {door: {destroyed: true}}});
  expect(breached.walls.flatMap(wall => wall.openings).find(opening => opening.id === 'door')?.passable).toBe(true);
  expect(closed.walls.length).toBeGreaterThan(8);
 });

 it('gives ruins walkable interior floors but no roof surface or solid interior volume',()=>{
  const board=emptyBoard(20,20);
  board.structures.push(structure('ruin','ruins',3,3,[{x:0,y:0,w:5,d:5}],2,6));
  const geometry=buildSpatialGeometry(board);
  expect(geometry.surfaces.filter(surface=>surface.ownerId==='ruin').map(surface=>surface.id)).toEqual(['ruin:floor:1','ruin:floor:2']);
  expect(geometry.volumes.some(volume=>volume.id==='ruin')).toBe(false);
  expect(geometry.walls.some(wall=>wall.id.startsWith('ruin:exterior:2:'))).toBe(true);
 });

 it('keeps woods circular, respects explicit bridge profiles, and removes destroyed blockers', () => {
  const board = emptyBoard(20, 20);
  board.structures.push(structure('woods-a', 'woods', 1, 1, [{x: 0, y: 0, w: 4, d: 4}], 1, 0.5));
  board.structures.push(structure('woods-b', 'woods', 4, 1, [{x: 0, y: 0, w: 4, d: 4}], 1, 0.5));
  board.structures.push(structure('river', 'water', 6, 1, [{x: 0, y: 0, w: 4, d: 4}], 1, 0.25));
  board.structures.push(structure('road', 'road', 6, 1, [{x: 0, y: 0, w: 4, d: 1}], 1, 0.25));
  const config = defaultSpatialConfig(board);
  config.profiles.road = {...config.profiles.road, bridge: true};
  const geometry = buildSpatialGeometry(board, config);
  expect(geometry.volumes.filter(volume => volume.type === 'woods')).toHaveLength(2);
  expect(geometry.volumes.find(volume => volume.type === 'woods')?.circular).toBe(true);
  expect(geometry.volumes.find(volume => volume.type === 'woods')?.top).toBe(2);
  expect(geometry.volumes.find(volume => volume.id === 'road')?.profile.bridge).toBe(true);
  expect(geometry.surfaces.find(surface => surface.id === 'road:bridge')).toMatchObject({ownerId: 'road', z: 0.25});
  expect(buildSpatialGeometry(board).surfaces.some(surface => surface.id === 'road:bridge')).toBe(false);
  const destroyed = buildSpatialGeometry(board, {states: {'river': {destroyed: true}}});
  expect(destroyed.volumes.some(volume => volume.id === 'river')).toBe(false);
 });
});
