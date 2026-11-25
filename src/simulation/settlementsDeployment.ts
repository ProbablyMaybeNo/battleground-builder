import { intersects, type Board, type Rect } from '../domain/model';
import type { BattleSetup, DeployedUnit, UnitPosition } from './deployment';
import { footprintCoveredByRects } from './footprint';

interface Zone extends Rect {id:string; name:string}
export interface SettlementsDeployment {
  rng: number;
  rolls: [number,number][];
  zoneId?: string;
  order: string[];
}

export function settlementsDeploymentZones(board:Board):[Zone,Zone] {
  const markers=board.markers.filter(marker=>marker.type==='deployment');
  if(markers.length===2&&!intersects(markers[0],markers[1]))return [markers[0],markers[1]];
  if(markers.length)throw Error('Set exactly two non-overlapping deployment zones.');
  if(board.depth<=12)throw Error('Place two custom deployment zones on boards 12 inches deep or smaller.');
  return [
    {id:'north-edge',name:'North edge · 6″',x:0,y:0,w:board.width,d:6},
    {id:'south-edge',name:'South edge · 6″',x:0,y:board.depth-6,w:board.width,d:6},
  ];
}

export function deploymentWinner(state:SettlementsDeployment) {
  const last=state.rolls.at(-1);
  return !last||last[0]===last[1]?null:last[0]>last[1]?0:1;
}

export function guidedDeploymentTurn(setup:BattleSetup) {
  const state=setup.rulesPack?.deployment;
  if(!state?.zoneId)return null;
  let index=1-deploymentWinner(state)!;
  for(const id of state.order)index=1-setup.teamIds.indexOf(setup.units.find(unit=>unit.id===id)!.teamId);
  const available=(side:number)=>setup.units.some(unit=>unit.teamId===setup.teamIds[side]&&!unit.position);
  return available(index)?setup.teamIds[index]:available(1-index)?setup.teamIds[1-index]:null;
}

export function guidedDeploymentIssue(setup:BattleSetup,unit:DeployedUnit,point:UnitPosition) {
  const state=setup.rulesPack?.deployment;
  if(!state)return null;
  if(!state.zoneId)return 'Roll for deployment and choose a zone first.';
  if(!unit.position&&unit.teamId!==guidedDeploymentTurn(setup))return 'Place a fighter from the current deployment crew.';
  const zones=settlementsDeploymentZones(setup.board),preferred=zones.find(zone=>zone.id===state.zoneId)!;
  const zone=unit.teamId===setup.teamIds[deploymentWinner(state)!]?preferred:zones.find(zone=>zone.id!==preferred.id)!;
  const spec={shape:unit.baseShape,width:unit.baseDiameter,depth:unit.baseDepth,facing:unit.facing};
  return footprintCoveredByRects(spec,point.x,point.y,[zone])?null:`Keep the entire base within ${zone.name}.`;
}

export function rollDeployment(state:SettlementsDeployment,manual?:number[]):SettlementsDeployment {
  if(deploymentWinner(state)!==null)throw Error('The deployment roll is complete.');
  let rng=state.rng;
  const face=()=>1+Math.floor((rng=(Math.imul(1664525,rng)+1013904223)>>>0)/0x100000000*20);
  const dice=manual??[face(),face()];
  if(dice.length!==2||dice.some(die=>!Number.isInteger(die)||die<1||die>20))throw Error('Enter two d20 faces, one per crew.');
  return {...state,rng,rolls:[...state.rolls,[dice[0],dice[1]]]};
}

export function validateSettlementsDeployment(value:unknown,setup:BattleSetup):SettlementsDeployment {
  const state=value as SettlementsDeployment;
  if(!state||setup.teamIds.length!==2||!Number.isInteger(state.rng)||state.rng<0||state.rng>0xffffffff||!Array.isArray(state.rolls)||state.rolls.length>1000||
    state.rolls.some((dice,index)=>!Array.isArray(dice)||dice.length!==2||dice.some(die=>!Number.isInteger(die)||die<1||die>20)||
      index<state.rolls.length-1&&dice[0]!==dice[1])||!Array.isArray(state.order)||state.order.length>setup.units.length||
    new Set(state.order).size!==state.order.length||state.order.some(id=>!setup.units.some(unit=>unit.id===id&&unit.position))||
    setup.units.some(unit=>unit.position&&!state.order.includes(unit.id))||
    (state.zoneId!==undefined&&(deploymentWinner(state)===null||!settlementsDeploymentZones(setup.board).some(zone=>zone.id===state.zoneId)))||
    !state.zoneId&&state.order.length)throw Error('Invalid Settlements deployment record.');
  const simulated={...setup,rulesPack:{...setup.rulesPack!,deployment:{...state,order:[] as string[]}},units:setup.units.map(unit=>({...unit,position:null as UnitPosition|null}))};
  for(const id of state.order){
    const unit=simulated.units.find(unit=>unit.id===id)!;
    const point=setup.units.find(unit=>unit.id===id)!.position!;
    if(guidedDeploymentIssue(simulated,unit,point))throw Error('Invalid position or crew order in Settlements deployment.');
    unit.position=point;
    simulated.rulesPack.deployment.order.push(id);
  }
  return structuredClone(state);
}
