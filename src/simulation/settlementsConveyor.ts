import { bounds, inside, placementError, supportedBy, type Board, type Structure } from '../domain/model';
import type { DeployedUnit, UnitPosition } from './deployment';
import { footprintBounds, footprintCoveredByRects } from './footprint';
import { checkMovementPath, positionErrors } from './movement';
import type { SettlementsBattle } from './settlementsBattle';
import type { MachineryHazard } from './settlementsTerrain';
import { buildSpatialGeometry, defaultSpatialConfig } from './spatialGeometry';
import { clearTerrainRay } from './visibility';

export type ConveyorEnd = 'stop' | 'fall' | 'crush';
export type ConveyorOperation = { direction: -1 | 1; distance: number };

const EPS = 1e-5;
const isEnd = (value: unknown): value is ConveyorEnd => value === 'stop' || value === 'fall' || value === 'crush';

export function conveyorSettings(belt: Structure) {
  const footprint = bounds(belt);
  const { axis = footprint.w >= footprint.d ? 'x' : 'y', lowEnd = 'stop', highEnd = 'stop', lowCrushDepth, highCrushDepth } = belt.rules?.parameters ?? {};
  if ((axis !== 'x' && axis !== 'y') || !isEnd(lowEnd) || !isEnd(highEnd)) throw Error('Choose a conveyor axis and valid ends.');
  const length=axis==='x'?footprint.w:footprint.d;
  const depth=(end:ConveyorEnd,value:unknown)=>{
    if(end!=='crush')return 0;
    if(typeof value!=='number'||!Number.isFinite(value)||value<=0||value>=length)throw Error('Set the declared Crush zone depth at the marked conveyor end.');
    return value;
  };
  return { axis, lowEnd, highEnd, lowCrushDepth:depth(lowEnd,lowCrushDepth), highCrushDepth:depth(highEnd,highCrushDepth) } as const;
}

function base(unit: DeployedUnit) {
  return { shape: unit.baseShape, width: unit.baseDiameter, depth: unit.baseDepth, facing: unit.facing };
}

export function planConveyor(battle: SettlementsBattle, belt: Structure, operation: ConveyorOperation | undefined) {
  if (belt.type !== 'platform' || belt.parts.length !== 1) throw Error('Bind the conveyor to a rectangular Builder platform.');
  if (!operation || (operation.direction !== 1 && operation.direction !== -1) || !Number.isFinite(operation.distance) ||
    operation.distance <= 0 || operation.distance > 6) throw Error('Choose a conveyor direction and a distance above 0 and up to 6 inches.');

  const { axis, lowEnd, highEnd, lowCrushDepth, highCrushDepth } = conveyorSettings(belt);
  const { direction, distance } = operation;
  const end = direction === 1 ? highEnd : lowEnd;
  const board = battle.setup.board;
  const config = battle.setup.spatial ?? defaultSpatialConfig(board);
  if (config.states[belt.id]?.destroyed || config.states[belt.id]?.enabled === false) throw Error('The conveyor is unavailable.');
  const area = bounds(belt);
  const edge = axis === 'x' ? area.x + (direction === 1 ? area.w : 0) : area.y + (direction === 1 ? area.d : 0);
  const dangerEdge=edge-direction*(direction===1?highCrushDepth:lowCrushDepth);
  const move = (position: UnitPosition, amount: number) => ({ ...position, [axis]: position[axis] + direction * amount });
  const riders = battle.setup.units.filter(unit => unit.position && Math.abs(unit.position.z - belt.height) < EPS &&
    footprintCoveredByRects(base(unit), unit.position.x, unit.position.y, [area]));
  if (riders.some(unit => {
    const state = battle.fighters[unit.id];
    return state.holding || state.heldBy || state.carrying || state.capturedBy;
  })) throw Error('Conveyor movement with attached fighters needs a table ruling.');

  const scatter = board.structures.filter(structure => structure.type === 'scatter' && supportedBy(structure, belt));
  const looseLoot = board.markers.filter(marker => marker.type === 'loot' && Math.abs((marker.elevation ?? 0) - belt.height) < EPS &&
    marker.x >= area.x && marker.y >= area.y && marker.x + marker.w <= area.x + area.w && marker.y + marker.d <= area.y + area.d);
  const movedScatter = scatter.map(structure => ({ ...structure, [axis]: structure[axis] + direction * distance }));
  const movedLoot = looseLoot.map(marker => ({ ...marker, [axis]: marker[axis] + direction * distance }));
  if (movedScatter.some(structure => !supportedBy(structure, belt)) || movedLoot.some(marker => !inside(marker, board) ||
    marker.x < area.x || marker.y < area.y || marker.x + marker.w > area.x + area.w || marker.y + marker.d > area.y + area.d)) {
    throw Error('Loose cargo would leave the deck. Shorten the operation or resolve the cargo landing at the table.');
  }

  const scatterIds = new Set(scatter.map(item => item.id));
  const staticBoard: Board = { ...board, structures: board.structures.filter(structure => !scatterIds.has(structure.id)) };
  for (let index = 1, steps = scatter.length ? Math.ceil(distance * 8) : 0; index <= steps; index++) {
    const shift = direction * distance * index / steps;
    const issue = placementError(staticBoard, scatter.map(structure => ({ ...structure, [axis]: structure[axis] + shift })));
    if (issue) throw Error(`Conveyor cargo route is blocked. ${issue}`);
  }
  const movedLootById = new Map(movedLoot.map(marker => [marker.id, marker]));
  const movedScatterById = new Map(movedScatter.map(structure => [structure.id, structure]));
  const nextBoard: Board = { ...board, markers: board.markers.map(marker => movedLootById.get(marker.id) ?? marker),
    structures: board.structures.map(structure => movedScatterById.get(structure.id) ?? structure) };

  const riderIds = new Set(riders.map(unit => unit.id));
  const stationary = battle.setup.units.filter(unit => !riderIds.has(unit.id));
  const paths: { actorId: string; path: UnitPosition[] }[] = [];
  const hazards: MachineryHazard[] = [];
  const positions: { actorId: string; destination: UnitPosition }[] = [];
  const surfaces = buildSpatialGeometry(staticBoard, config).surfaces.sort((a,b) => b.z-a.z);

  for (const rider of riders) {
    const origin = rider.position!;
    const target = move(origin, distance);
    const testSetup = { ...battle.setup, board: staticBoard, units: [...stationary, rider] };
    const extents = footprintBounds(base(rider));
    const near = axis === 'x' ? extents.minX : extents.minY;
    const far = axis === 'x' ? extents.maxX : extents.maxY;
    const leading = direction===1?far:near;
    const entersCrush=end==='crush'&&direction*(target[axis]+leading-dangerEdge)>EPS;
    if (!entersCrush&&footprintCoveredByRects(base(rider), target.x, target.y, [area])) {
      positions.push({ actorId: rider.id, destination: target });
      paths.push({ actorId: rider.id, path: [origin, target] });
    } else {
      if (end === 'stop') throw Error('A rider would leave the safe end of the conveyor. Choose a shorter move.');
      if (end === 'fall') {
        const lip = { ...origin, [axis]: edge-leading };
        const fullyClear = direction === 1 ? target[axis] + near >= edge - EPS : target[axis] + far <= edge + EPS;
        if (!fullyClear) throw Error('Move far enough for the entire falling base to clear the conveyor lip.');
        const surface = surfaces.find(surface => surface.z < origin.z - EPS && footprintCoveredByRects(base(rider),target.x,target.y,surface.rects));
        if (!surface) throw Error('The conveyor has no supported landing for this rider.');
        const destination = { ...target, z: surface.z };
        if(positionErrors(testSetup,config,rider.id,destination).length)throw Error('The first conveyor landing surface is occupied or obstructed.');
        const above = { ...target, z: target.z + .08 };
        if (!clearTerrainRay(testSetup, config, { ...lip, z: lip.z + .08 }, above) ||
          !clearTerrainRay(testSetup, config, above, { ...destination, z: destination.z + .08 })) {
          throw Error('The conveyor fall path is obstructed. Resolve this landing at the table.');
        }
        hazards.push({ kind:'fall', actorId:rider.id, destination, height:origin.z-surface.z });
        paths.push({ actorId:rider.id, path:[origin,lip,target,destination] });
      } else {
        // Clear the authored danger zone in the same lane and on the same surface.
        const destination = { ...origin, [axis]: dangerEdge-leading-direction*.001 };
        hazards.push({ kind:'crush', actorId:rider.id, destination });
        paths.push({ actorId:rider.id, path:[origin,destination] });
      }
    }

    const path = paths.at(-1)!.path;
    const supportedPath = hazards.at(-1)?.actorId===rider.id && hazards.at(-1)?.kind==='fall' ? path.slice(0,2) : path;
    if (positionErrors(testSetup,config,rider.id,origin).length) throw Error('A conveyor rider starts in obstructed terrain.');
    const route = checkMovementPath(testSetup, config, rider, supportedPath);
    if (!Number.isFinite(route.cost) || route.dangerous) throw Error('A conveyor rider’s route is obstructed or crosses a separate hazard.');
  }

  const destinationById = new Map([...positions, ...hazards].map(rider => [rider.actorId,rider.destination]));
  const finalSetup = { ...battle.setup, board: nextBoard, units: battle.setup.units.map(unit => (
    destinationById.has(unit.id) ? { ...unit, position: destinationById.get(unit.id)! } : unit)) };
  for (const [id, destination] of destinationById) {
    if (positionErrors(finalSetup, config, id, destination).length) throw Error('A conveyor landing or escape position is blocked. Resolve competing landings at the table.');
  }
  return { board: nextBoard, positions, paths, hazards, scatterCount: scatter.length, lootCount: looseLoot.length, distance };
}
