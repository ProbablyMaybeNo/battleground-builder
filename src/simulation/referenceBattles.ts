import {battleExample} from './battleExample';
import {defaultBattleRules,startBattle} from './battleRuntime';
import {defaultMilestoneConfiguration} from './milestoneDefinitions';
import {defaultPhase2Configuration,type ReferenceSystemKind,REFERENCE_SYSTEMS} from './phase2Completion';
import {referenceMechanics} from './mechanics';
export function referenceBattle(kind:ReferenceSystemKind){
 const setup=battleExample(),rules=defaultBattleRules(setup),mechanics=referenceMechanics(),index=kind==='summed-roll-over'?0:kind==='success-pool'?1:2;
 setup.board.name=REFERENCE_SYSTEMS[kind].name;setup.units[1].position=null;setup.units[2].position={x:16,y:2,z:0};setup.units[3].position={x:16,y:4,z:0};
 setup.board.markers.push({id:'entry',name:'Reinforcement entry',type:'deployment',x:1,y:1,w:3,d:3,color:'#ffffff',notes:''},{id:'extraction',name:'Extraction',type:'deployment',x:2,y:6,w:2,d:2,color:'#ffffff',notes:''},{id:'hazard',name:'Hazard strip',type:'poi',x:7,y:6,w:1,d:2,color:'#ff6600',notes:''});
 rules.attack=structuredClone(mechanics[index]);rules.hacking=structuredClone(mechanics[index===2?3:index]);rules.actionsPerUnit=14-index;rules.moveAllowance=20;rules.turnMode=index===0?'team':index===1?'alternating-unit':'initiative-unit';rules.initiativeStatId='move';rules.initiativeDirection='highest';
 rules.milestone=defaultMilestoneConfiguration(setup,rules.attack,rules.hacking);rules.milestone.name=REFERENCE_SYSTEMS[kind].name;rules.milestone.system.name=rules.milestone.name;
 rules.milestone.pools.forEach(pool=>pool.initial=index+1);
 rules.phase2=defaultPhase2Configuration(setup);const phase=rules.phase2;phase.name=REFERENCE_SYSTEMS[kind].name;
 phase.scenarios[0].reserves=[{unitIds:[setup.units[1].id],teamId:'cyan',arrivalBoundary:'manual',entryZoneIds:['entry'],capacity:1,blockedArrival:'choose-entry'}];phase.scenarios[0].roundLimit=5;
 phase.hazards=[{id:'hazard',name:'Hazard strip',markerId:'hazard',damage:1,movementCost:1,priority:1,stacking:'highest',trigger:'enter'}];
 phase.objectives[0]={...phase.objectives[0],kind:index===0?'hold':'deliver',scoreBoundary:index===0?'round':'interaction',deliveryMarkerId:index===0?undefined:'extraction',apCost:index===0?0:1,interactionCheckId:index===1?'hacking':undefined};
 phase.victory={mode:'any',threshold:index===2?undefined:1,elimination:false,survival:false,extraction:index===2,drawOnSimultaneous:true,noProgressRounds:3};
 return startBattle(setup,rules,42);
}
