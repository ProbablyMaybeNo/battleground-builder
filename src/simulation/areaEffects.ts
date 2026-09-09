import type {BattleSetup,DeployedUnit,UnitPosition} from './deployment';
import type {SpatialConfig} from './spatialGeometry';
import {footprintDistance} from './footprint';
import {queryVisibility} from './visibility';

export interface AreaRule {
 shape:'circle'|'cone'|'line'; size:number; coneAngle:number; lineWidth:number;
 range:number; sameFloor:boolean; heightTolerance:number; requireSight:boolean; obstruction:'block'|'ignore';
 includeSelf:boolean; friendlyFire:boolean; maxTargets:number; order:'distance'|'setup';
 checks:'shared'|'per-target'; damage:'shared'|'per-target'; falloff:Array<{distance:number;multiplier:number}>;
}
export interface AreaTarget {unitId:string;distance:number;multiplier:number;order:number;explanation:string[]}
export interface AreaPreview {legal:boolean;origin:UnitPosition;aim:UnitPosition;targets:AreaTarget[];errors:string[];template:string}
export interface PendingAreaResolution {actionId:string;actorId:string;targetIds:string[];index:number;costPaid:boolean;sharedCheck?:boolean;multipliers:Record<string,number>;outcomes:Array<{unitId:string;success:boolean;amount:number}>}

const finite=(n:unknown):n is number=>typeof n==='number'&&Number.isFinite(n),EPS=1e-6;
function radius(unit:DeployedUnit){return Math.max(unit.baseDiameter,unit.baseDepth??unit.baseDiameter)/2;}
function pointSegment(p:UnitPosition,a:UnitPosition,b:UnitPosition){const dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy;if(l<EPS)return Math.hypot(p.x-a.x,p.y-a.y);const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/l));return Math.hypot(p.x-(a.x+t*dx),p.y-(a.y+t*dy));}
export function validateAreaRule(rule:AreaRule):AreaRule{
 if(!['circle','cone','line'].includes(rule.shape)||![rule.size,rule.coneAngle,rule.lineWidth,rule.range,rule.heightTolerance].every(finite))throw Error('Area rule contains invalid dimensions.');
 if(rule.size<=0||rule.range<0||rule.heightTolerance<0||rule.coneAngle<=0||rule.coneAngle>360||rule.lineWidth<=0||!Number.isInteger(rule.maxTargets)||rule.maxTargets<1||rule.maxTargets>500)throw Error('Area rule dimensions are out of bounds.');
 if(!['block','ignore'].includes(rule.obstruction)||!['distance','setup'].includes(rule.order)||!['shared','per-target'].includes(rule.checks)||!['shared','per-target'].includes(rule.damage))throw Error('Area rule policy is invalid.');
 const falloff=[...rule.falloff].sort((a,b)=>a.distance-b.distance);if(falloff.some((x,i)=>!finite(x.distance)||x.distance<0||!finite(x.multiplier)||x.multiplier<0||(i>0&&x.distance<=falloff[i-1].distance)))throw Error('Area falloff bands must have increasing non-negative distances and multipliers.');
 return {...structuredClone(rule),falloff};
}
function inTemplate(rule:AreaRule,origin:UnitPosition,aim:UnitPosition,target:DeployedUnit):{hit:boolean;distance:number}{
 const p=target.position!,r=radius(target),distance=Math.hypot(p.x-origin.x,p.y-origin.y);
 if(rule.shape==='circle')return {hit:distance-r<=rule.size+EPS,distance};
 const dx=aim.x-origin.x,dy=aim.y-origin.y,length=Math.hypot(dx,dy);if(length<EPS)return {hit:false,distance};
 if(rule.shape==='line'){const projection=((p.x-origin.x)*dx+(p.y-origin.y)*dy)/length;return {hit:projection>=-r&&projection<=rule.size+r&&pointSegment(p,origin,{x:origin.x+dx/length*rule.size,y:origin.y+dy/length*rule.size,z:origin.z})<=rule.lineWidth/2+r+EPS,distance:Math.max(0,projection)};}
 const projection=((p.x-origin.x)*dx+(p.y-origin.y)*dy)/length;if(projection<-r||projection>rule.size+r)return {hit:false,distance};
 const angle=Math.acos(Math.max(-1,Math.min(1,((p.x-origin.x)*dx+(p.y-origin.y)*dy)/(Math.max(EPS,distance)*length))))*180/Math.PI;
 const allowance=Math.asin(Math.min(1,r/Math.max(r,distance)))*180/Math.PI;return {hit:angle<=rule.coneAngle/2+allowance+EPS,distance};
}
export function previewArea(setup:BattleSetup,config:SpatialConfig,actorId:string,origin:UnitPosition,aim:UnitPosition,ruleInput:AreaRule):AreaPreview{
 const rule=validateAreaRule(ruleInput),actor=setup.units.find(u=>u.id===actorId),errors:string[]=[];
 if(!actor?.position)return {legal:false,origin,aim,targets:[],errors:['Area action requires a deployed actor.'],template:rule.shape};
 if(![origin.x,origin.y,origin.z,aim.x,aim.y,aim.z].every(finite))errors.push('Area origin and aim must be finite.');
 const aimRange=Math.hypot(aim.x-actor.position.x,aim.y-actor.position.y,aim.z-actor.position.z);if(aimRange>rule.range+EPS)errors.push(`Area origin is beyond range ${rule.range}.`);
 const setupOrder=new Map(setup.units.map((u,i)=>[u.id,i]));const targets:AreaTarget[]=[];
 for(const target of setup.units){if(!target.position)continue;if(target.id===actor.id&&!rule.includeSelf)continue;if(target.teamId===actor.teamId&&target.id!==actor.id&&!rule.friendlyFire)continue;
  if(rule.sameFloor&&Math.abs(target.position.z-origin.z)>rule.heightTolerance+EPS)continue;const template=inTemplate(rule,origin,aim,target);if(!template.hit)continue;
  const explanation=[`${rule.shape} intersects the model base at ${template.distance.toFixed(2)} inches.`];
  if(rule.requireSight||rule.obstruction==='block'){try{const sight=queryVisibility(setup,config,actor.id,target.id,{range:Math.max(rule.range,rule.size)+1,origin:'base',target:'silhouette'});if(!sight.visible)continue;explanation.push(...sight.explanation);}catch{continue;}}
  const band=[...rule.falloff].reverse().find(x=>template.distance>=x.distance);targets.push({unitId:target.id,distance:template.distance,multiplier:band?.multiplier??1,order:setupOrder.get(target.id)!,explanation});
 }
 targets.sort((a,b)=>rule.order==='distance'?a.distance-b.distance||a.order-b.order:a.order-b.order);
 return {legal:errors.length===0&&targets.length>0,origin:{...origin},aim:{...aim},targets:targets.slice(0,rule.maxTargets),errors:targets.length?errors:[...errors,'No legal models are under the template.'],template:`${rule.shape} ${rule.size} inches / ${targets.length} affected`};
}
export function beginAreaResolution(actionId:string,actorId:string,preview:AreaPreview):PendingAreaResolution{if(!preview.legal)throw Error(preview.errors.join(' '));return {actionId,actorId,targetIds:preview.targets.map(t=>t.unitId),index:0,costPaid:true,multipliers:Object.fromEntries(preview.targets.map(t=>[t.unitId,t.multiplier])),outcomes:[]};}
export function recordAreaOutcome(pendingInput:PendingAreaResolution,outcome:{unitId:string;success:boolean;amount:number}):PendingAreaResolution|null{const pending=structuredClone(pendingInput),expected=pending.targetIds[pending.index];if(outcome.unitId!==expected)throw Error(`Resolve area target ${expected} next.`);if(!finite(outcome.amount)||outcome.amount<0)throw Error('Area outcome amount must be non-negative.');if(pending.outcomes.some(x=>x.unitId===outcome.unitId))throw Error('A model cannot be hit twice by one area action.');pending.outcomes.push({...outcome});pending.index+=1;return pending.index>=pending.targetIds.length?null:pending;}
export function areaDistanceBetween(setup:BattleSetup,aId:string,bId:string):number{const a=setup.units.find(u=>u.id===aId),b=setup.units.find(u=>u.id===bId);if(!a?.position||!b?.position)return Infinity;return Math.hypot(footprintDistance({shape:a.baseShape,width:a.baseDiameter,depth:a.baseDepth,facing:a.facing},a.position.x,a.position.y,{shape:b.baseShape,width:b.baseDiameter,depth:b.baseDepth,facing:b.facing},b.position.x,b.position.y),a.position.z-b.position.z);}
