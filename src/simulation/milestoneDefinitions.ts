import type {BattleSetup} from './deployment';
import type {Mechanic} from './mechanics';
import {validateGameSystem,type GameSystemPackage} from './gameSystemPackages';
import type {ActionDefinition} from './actionSystem';
import type {StatusDefinition} from './statusEffects';
import {validateCoverBinding,validateInjuryPolicy,validateMoralePolicy,validateResolutionSequenceDefinition,type ResolutionSequenceDefinition,type CoverBinding,type InjuryPolicy,type MoralePolicy} from './resolutionSequences';
import {createSharedResourceState,type SharedPoolDefinition,type RecoveryRule} from './sharedResources';
import {instantiateEquipment,reusableEquipmentTemplates,type EquipmentTemplate} from './equipmentRuntime';
import {validateInterruptRule,type InterruptRule} from './interrupts';
import {validateAreaRule,type AreaRule} from './areaEffects';
import {validateAdvancedMovementRule,type AdvancedMovementRule,type ForcedMovementRule} from './advancedMovement';
import type {Phase2Configuration} from './phase2Completion';
import {validatePhase2Configuration} from './phase2Completion';

export interface AuthoredForcedMovementRule extends ForcedMovementRule {id:string;name:string}

export interface MilestoneConfiguration {
 schema:'nexus.manual_mechanics';version:1;id:string;revision:number;name:string;
 system:GameSystemPackage;sequences:ResolutionSequenceDefinition[];cover:CoverBinding|null;
 injury:InjuryPolicy;morale:MoralePolicy;pools:SharedPoolDefinition[];recovery:RecoveryRule[];
 actionSharedCosts:Record<string,Array<{poolId:string;amount:number}>>;
 equipment:EquipmentTemplate[];interrupts:InterruptRule[];areas:Record<string,AreaRule>;movement:AdvancedMovementRule[];forcedMovement:AuthoredForcedMovementRule[];
 /** Linked terrain, environment, scenario and objective authoring package. */
 phase2?:Phase2Configuration;
}

const ref=(collection:'stat'|'mechanic'|'effect'|'status',id:string,version=1)=>({collection,id,version} as const);
const action=(id:string,name:string,targets:ActionDefinition['eligibility']['targets'],ap:number,extra:Partial<ActionDefinition>={}):ActionDefinition=>({schema:'nexus.action',version:1,id,definitionVersion:1,name,description:`Reusable ${name.toLowerCase()} action.`,tags:[id],assignments:[{kind:'game-system'}],eligibility:{targets,useLimit:{scope:'activation',maximum:1}},cost:{ap,resources:[]},checkRef:null,effects:[],...extra});
const status=(id:string,name:string,patch:Partial<StatusDefinition>):StatusDefinition=>({schema:'nexus.status',version:1,id,definitionVersion:1,name,description:`Executable ${name.toLowerCase()} condition.`,tags:[id],priority:10,stacking:{policy:'refresh'},duration:{count:1,boundary:'end-activation'},modifiers:[],restrictions:[],ongoing:[],removeWhen:[],grantsImmunity:{statusIds:[],tags:[]},...patch});

function mechanics(attack:Mechanic,hacking:Mechanic){return [{id:'attack',version:1,name:'Attack check',value:structuredClone(attack)},{id:'hacking',version:1,name:'Hacking check',value:structuredClone(hacking)}];}

/** The command and squad pools a battle starts with, and the rules that refill them. */
export function starterPools(setup:BattleSetup):{pools:SharedPoolDefinition[];recovery:RecoveryRule[]}{
 const pools:SharedPoolDefinition[]=setup.teamIds.map(teamId=>({id:`command:${teamId}`,name:`${setup.content.teams.find(t=>t.id===teamId)?.name??teamId} command`,scope:'team',ownerId:teamId,initial:3,capacity:5,spendPolicy:'owner_members'}));
 for(const team of setup.content.teams.filter(t=>setup.teamIds.includes(t.id)))for(const squad of team.squads??[])pools.push({id:`squad:${squad.id}`,name:`${squad.name} supply`,scope:'squad',ownerId:squad.id,initial:2,capacity:3,spendPolicy:'owner_members'});
 const recovery:RecoveryRule[]=pools.flatMap(pool=>[
  {id:`round:${pool.id}`,target:{kind:'shared' as const,poolId:pool.id},amount:1,cap:pool.capacity,boundary:'round_start' as const,usesPerBattle:99,cooldownBoundaries:0},
  {id:`team:${pool.id}`,target:{kind:'shared' as const,poolId:pool.id},amount:1,cap:pool.capacity,boundary:'team_turn_start' as const,usesPerBattle:99,cooldownBoundaries:0},
  {id:`activation:${pool.id}`,target:{kind:'shared' as const,poolId:pool.id},amount:1,cap:pool.capacity,boundary:'activation_start' as const,usesPerBattle:99,cooldownBoundaries:1},
  {id:`rest:${pool.id}`,target:{kind:'shared' as const,poolId:pool.id},amount:2,cap:pool.capacity,boundary:'rest' as const,usesPerBattle:3,cooldownBoundaries:1},
 ]);
 return {pools,recovery};
}

export function defaultMilestoneConfiguration(setup:BattleSetup,attack:Mechanic,hacking:Mechanic):MilestoneConfiguration{
 const healthId=setup.content.stats.find(stat=>/health|hp|wound/i.test(stat.id+' '+stat.name))?.id??setup.content.stats[0]?.id;
 const armorId=setup.content.stats.find(stat=>/armor|armour/i.test(stat.id+' '+stat.name))?.id;
 const statuses:StatusDefinition[]=[
  status('suppression','Suppression',{stacking:{policy:'bounded-additive',maxStacks:3,maxMagnitude:3},duration:{count:2,boundary:'end-activation'},modifiers:[{target:'check',key:'attack',operation:'add',value:-1,scaleByMagnitude:true,priority:10},{target:'action-cost',key:'move',operation:'add',value:1,scaleByMagnitude:false,priority:10}]}),
  status('stun','Stun',{duration:{count:1,boundary:'end-activation'},restrictions:[{kind:'action',reason:'Stunned units cannot take actions.',priority:50},{kind:'movement',reason:'Stunned units cannot move.',priority:50}]}),
  status('burning','Burning',{stacking:{policy:'strongest'},duration:{count:3,boundary:'end-round'},ongoing:[{boundary:'end-round',operation:'damage',statId:'health',amount:1,scaleByMagnitude:true}],removeWhen:[{source:'stat',key:'health',comparison:'<=',value:0}]}),
 ];
 const effects=[
  {id:'apply-shield',version:1,name:'Apply shield',operation:'status',value:{statusId:'shielded',magnitude:1}},
  {id:'apply-suppression',version:1,name:'Apply suppression',operation:'status',value:{statusId:'suppression',magnitude:1}},
  {id:'heal',version:1,name:'Heal',operation:'stat-add',value:{stat:'health',amount:2}},
  {id:'cleanse',version:1,name:'Cleanse',operation:'cleanse',value:{tags:['suppression','burning'],maximum:1}},
 ];
 statuses.push(status('shielded','Shielded',{duration:{count:1,boundary:'end-round'},modifiers:[{target:'stat',key:'armor',operation:'add',value:1,scaleByMagnitude:true,priority:20}],grantsImmunity:{statusIds:['suppression'],tags:[]}}));
 const actions:ActionDefinition[]=[
  action('support','Support',['self','ally'],1,{description:'No-roll support action that grants a temporary shield.',effects:[{effectRef:ref('status','shielded'),when:'always',target:'target'}]}),
  action('override','Override',['terrain','objective'],1,{description:'Checked hacking action.',checkRef:ref('mechanic','hacking'),eligibility:{targets:['terrain','objective'],maxRange:6,requiresSight:false,useLimit:{scope:'round',maximum:2}}}),
  action('suppressive-fire','Suppressive fire',['enemy'],2,{description:'Checked attack that applies suppression in an authored area.',tags:['suppressive-fire','attack'],checkRef:ref('mechanic','attack'),effects:[{effectRef:ref('status','suppression'),when:'success',target:'target'}]}),
  action('field-dress','Field dress',['self','ally'],1,{effects:[{effectRef:ref('effect','heal'),when:'always',target:'target'}]}),
  action('cleanse','Cleanse',['self','ally'],1,{effects:[{effectRef:ref('effect','cleanse'),when:'always',target:'target'}]}),
  action('move-template','Move',['self'],1,{template:'move'}),action('attack-template','Attack',['enemy'],1,{template:'attack'}),action('hack-template','Hack',['terrain'],1,{template:'hack'}),action('interact-template','Interact',['terrain'],1,{template:'interact'}),action('capture-template','Capture',['objective'],1,{template:'capture'}),
 ];
 const system:GameSystemPackage={schema:'nexus.game_system',version:1,id:'starter-system',revision:1,name:'Manual skirmish system',description:'Editable generic game-system package for manual play.',stats:setup.content.stats.map(s=>({id:s.id,version:1,name:s.name,value:structuredClone(s)})),mechanics:mechanics(attack,hacking),content:[{id:setup.content.id,version:setup.content.version,name:setup.content.name,value:structuredClone(setup.content)}],effects,turnSettings:{id:'turns',version:1,name:'Battle turn settings',value:{}},actions,statuses};
 const sequences:ResolutionSequenceDefinition[]=[
  {schema:'nexus.resolution_sequence_definition',version:1,id:'attack-defense-injury',name:'Attack, defense and injury',entryStepId:'attack',maxTransitions:8,steps:[{id:'attack',name:'Attack',manualDiceCount:1,next:{success:'defense',critical:'injury',failure:null,tie:null},bindings:[{source:'margin',key:'attack-margin'}]},{id:'defense',name:'Defense or armor',manualDiceCount:1,next:{success:null,critical:null,failure:'injury',tie:null},bindings:[{source:'score',key:'defense-score'}]},{id:'injury',name:'Injury',manualDiceCount:1,next:{success:null,critical:null,failure:null,tie:null},bindings:[{source:'damage',key:'damage'}],damage:{source:'rolled',armor:'target-stat',penetration:{kind:'value',key:'attack-margin'}}}]},
  {schema:'nexus.resolution_sequence_definition',version:1,id:'morale-rally',name:'Morale and rally',entryStepId:'morale',maxTransitions:4,steps:[{id:'morale',name:'Morale',manualDiceCount:1,next:{success:null,critical:null,failure:'rally',tie:'rally'}},{id:'rally',name:'Rally',manualDiceCount:1,next:{success:null,critical:null,failure:null,tie:null}}]},
 ];
 const {pools,recovery}=starterPools(setup);
 const equipment:EquipmentTemplate[]=[{schema:'nexus.equipment_template',version:1,id:'service-rifle',name:'Service rifle',kind:'weapon',mode:'active',requiredTags:[],effects:[{target:'target',operation:'add',key:'health',value:-1}],useCosts:[{source:'action_points',id:'ap',amount:1}],usesPerRound:6,ammunition:{magazineCapacity:3,reserveCapacity:9,initialMagazine:3,initialReserve:6,perUse:1,reloadAmount:3,reloadCosts:[{source:'action_points',id:'ap',amount:1}]},selection:{group:'weapon',mustBeEquipped:false,switchPolicy:'costed',switchCosts:[{source:'action_points',id:'ap',amount:1}],switchesPerActivation:2}},...reusableEquipmentTemplates()];
 const movement:AdvancedMovementRule[]=['climb','jump','flight','disengage'].map(mode=>({id:mode,name:mode[0].toUpperCase()+mode.slice(1),mode:mode as AdvancedMovementRule['mode'],maxDistance:mode==='flight'?12:6,maxAscent:mode==='flight'?8:mode==='climb'?6:3,maxDescent:mode==='flight'?8:6,costPerInch:1,clearance:.1,requiresCheck:mode==='jump'||mode==='climb',...((mode==='jump'||mode==='climb')?{checkRef:ref('mechanic','attack')}:{}) ,allowWhileEngaged:mode==='disengage',engagementRange:1.5,canHover:mode==='flight',offBoard:'forbid',failure:mode==='climb'?'fall':'stay',fallDamagePerInch:1}));
 const interrupts:InterruptRule[]=[{id:'overwatch',name:'Overwatch',point:'movement-path',actionId:'attack-template',optional:true,priority:10,maxDepth:1,allowChaining:false,triggerTags:['move'],responderTags:[],cost:1,payment:'reserve-then-spend',invalidOriginal:'refund'},{id:'counter-shot',name:'Counter-shot',point:'before-resolution',actionId:'attack-template',optional:true,priority:20,maxDepth:1,allowChaining:false,triggerTags:['attack'],responderTags:[],cost:1,payment:'spend-on-resolution',invalidOriginal:'spend'}];
 const areas:Record<string,AreaRule>={'suppressive-fire':{shape:'circle',size:3,coneAngle:90,lineWidth:1,range:18,sameFloor:true,heightTolerance:1,requireSight:true,obstruction:'block',includeSelf:false,friendlyFire:true,maxTargets:12,order:'distance',checks:'per-target',damage:'per-target',falloff:[{distance:0,multiplier:1},{distance:2,multiplier:.5}]}};
 const forcedMovement:AuthoredForcedMovementRule[]=[{id:'push',name:'Push',mode:'push',distance:2,offBoard:'stop',collision:'stop',fallDamagePerInch:1},{id:'pull',name:'Pull',mode:'pull',distance:2,offBoard:'stop',collision:'stop',fallDamagePerInch:1},{id:'retreat',name:'Retreat',mode:'retreat',distance:3,offBoard:'stop',collision:'fall',fallDamagePerInch:1}];
 const configuration={schema:'nexus.manual_mechanics' as const,version:1 as const,id:crypto.randomUUID(),revision:1,name:'Manual mechanics package',system,sequences,cover:{minimumFraction:.25,effect:{kind:'numeric_modifier',modifier:-1}},injury:{woundedAtOrBelow:2,incapacitatedAtOrBelow:1,eliminatedAtOrBelow:0,maxHealingPerBattle:4,maxRecoveryUses:2,allowHealIncapacitated:true},morale:{failureState:'routing' as const,criticalFailureState:'routing' as const,retreatOnRouting:true,routingAllowedActions:['rally','retreat']},pools,recovery,actionSharedCosts:{'suppressive-fire':[{poolId:'@team',amount:1}]},equipment,interrupts,areas,movement,forcedMovement} satisfies Omit<MilestoneConfiguration,'phase2'>;
 // Starter examples bind to this designer's stat IDs, never inject demo-only stats.
 const statId=(key:string)=>key==='health'?healthId:key==='armor'?armorId:key;
 for(const definition of statuses){
  definition.modifiers=definition.modifiers.flatMap(modifier=>{const key=modifier.target==='stat'?statId(modifier.key):modifier.key;return key?[{...modifier,key}]:[];});
  definition.ongoing=definition.ongoing.flatMap(effect=>{const id=statId(effect.statId);return id?[{...effect,statId:id}]:[];});
  definition.removeWhen=definition.removeWhen.flatMap(condition=>{const key=condition.source==='stat'?statId(condition.key):condition.key;return key?[{...condition,key}]:[];});
 }
 for(const effect of effects)if(effect.operation==='stat-add'&&effect.value.stat)effect.value.stat=statId(effect.value.stat)??effect.value.stat;
 configuration.equipment=equipment.flatMap(template=>{const bound=template.effects.flatMap(effect=>{const key=effect.operation==='status'?effect.key:statId(effect.key);return key?[{...effect,key}]:[];});return bound.length?[{...template,effects:bound}]:[];});
 return configuration;
}

export function validateMilestoneConfiguration(input:MilestoneConfiguration):MilestoneConfiguration{const config=structuredClone(input);if(config.schema!=='nexus.manual_mechanics'||config.version!==1||!config.id?.trim()||!config.name?.trim()||!Number.isInteger(config.revision)||config.revision<1)throw Error('Expected a named version 1 manual mechanics package with a stable id and positive revision.');validateGameSystem(config.system,{supportedTemplates:['move','attack','hack','interact','capture'],supportedEffectOperations:['status','stat-add','cleanse','resource']});config.sequences.forEach(validateResolutionSequenceDefinition);if(config.cover)validateCoverBinding(config.cover);validateInjuryPolicy(config.injury);validateMoralePolicy(config.morale);createSharedResourceState(config.pools);config.equipment.forEach((template,index)=>instantiateEquipment(template,`validate:${index}:${template.id}`,'validate-unit'));config.interrupts.forEach(rule=>{validateInterruptRule(rule);if(!config.system.actions.some(action=>action.id===rule.actionId))throw Error(`${rule.name} references missing reaction action ${rule.actionId}.`);});for(const [actionId,rule] of Object.entries(config.areas)){if(!config.system.actions.some(action=>action.id===actionId))throw Error(`Area rule references missing action ${actionId}.`);validateAreaRule(rule);}config.movement.forEach(rule=>{validateAdvancedMovementRule(rule);if(rule.requiresCheck&&rule.checkRef&&!config.system.mechanics.some(mechanic=>mechanic.id===rule.checkRef!.id&&mechanic.version===rule.checkRef!.version))throw Error(`${rule.name} references missing movement check ${rule.checkRef.id}.`);});config.forcedMovement??=[];for(const rule of config.forcedMovement){if(!rule.id?.trim()||!rule.name?.trim()||!['push','pull','retreat'].includes(rule.mode)||!['stop','eliminate'].includes(rule.offBoard)||!['stop','fall'].includes(rule.collision)||!Number.isFinite(rule.distance)||rule.distance<0||!Number.isFinite(rule.fallDamagePerInch)||rule.fallDamagePerInch<0)throw Error('Forced movement rule is invalid.');}for(const [actionId,costs] of Object.entries(config.actionSharedCosts)){if(!config.system.actions.some(action=>action.id===actionId))throw Error(`Shared cost references missing action ${actionId}.`);for(const cost of costs)if((cost.poolId!=='@team'&&!config.pools.some(pool=>pool.id===cost.poolId))||!Number.isFinite(cost.amount)||cost.amount<0)throw Error(`Shared cost for ${actionId} is invalid.`);}for(const rule of config.recovery){if(!rule.id?.trim()||!Number.isFinite(rule.amount)||rule.amount<0||!Number.isFinite(rule.cap)||rule.cap<0)throw Error('Recovery rule is invalid.');}if(config.phase2)config.phase2=config.phase2=validatePhase2Configuration(config.phase2);return config;}
export function serializeMilestoneConfiguration(value:MilestoneConfiguration):string{return JSON.stringify(validateMilestoneConfiguration(value),null,2);}
export function parseMilestoneConfiguration(raw:string):MilestoneConfiguration{let value:unknown;try{value=JSON.parse(raw);}catch{throw Error('Manual mechanics file is not valid JSON.');}const config=value as MilestoneConfiguration;if(!config||config.schema!=='nexus.manual_mechanics'||config.version!==1||!config.name?.trim()||!config.system||!Array.isArray(config.sequences)||!Array.isArray(config.pools)||!Array.isArray(config.equipment)||!Array.isArray(config.interrupts)||!Array.isArray(config.movement))throw Error('Expected a version 1 manual mechanics package.');return validateMilestoneConfiguration({...config,forcedMovement:Array.isArray(config.forcedMovement)?config.forcedMovement:[]});}


