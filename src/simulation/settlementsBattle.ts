import { validateBattleSetup, type BattleSetup, type DeployedUnit, type UnitPosition } from './deployment';
import { footprintBounds, footprintDistance, footprintOverlapsStructure } from './footprint';
import { checkMovementPath, positionErrors, previewMovement } from './movement';
import { defaultSpatialConfig } from './spatialGeometry';
import { queryVisibility, type VisibilityRay } from './visibility';
import { parseRulesPack, type RulesPack } from './rulesPacks';
import { settlementsId, weaponProfile, type WeaponProfile } from './settlementsContent';
import { boardFeature, COMPACTOR, CONVEYOR, CRANE, hatchEnds, inContact, JUNCTION_BOX, lit, operateTerrain, RETRACTABLE, SERVICE_HATCH, setTerrainMarkerActive, terrainControls, terrainForMovement, terrainPosition, type MachineryHazard } from './settlementsTerrain';
import { planConveyor, type ConveyorOperation } from './settlementsConveyor';
import { planRetraction, retractedSpatial, type RetractionPlan } from './settlementsRetraction';
import { planCompactor, planCrane, type CraneOperation, type MachinePlan } from './settlementsMachines';
import { CLIMBING_GEAR, climbingLink, FOLDING_BARRICADE, foldingBarricade } from './settlementsFieldTools';
import { AREA_EQUIPMENT, blastTargets, smokeOnLine, templateTargets, terrainRay, type SmokeScreen } from './settlementsArea';
import { createDevice, DEVICE_PLACEMENT, isAerial, isDrone, type BattleDevice } from './settlementsDevices';
import { settlementsOpposed, settlementsTest } from './settlementsChecks';
import { WORKSHOP_BREAKTHROUGH, WORKSHOP_CONTROL } from './settlementsFixtures';
export { settlementsTest } from './settlementsChecks';

type Morale = 'broken' | 'bolting' | 'bugging-out';
type Health = 'standing' | 'pinned' | 'down' | 'unconscious' | 'withdrawn' | 'evacuated' | 'out-of-action';
interface WeaponInstance {id: string; ownerId: string; loaded: boolean; uses: number}
export interface FighterState {
  health: Health;
  morale: Morale | null;
  stress: number;
  alert: boolean;
  reacted: boolean;
  activated: boolean;
  move: boolean;
  core: boolean;
  attacked: boolean;
  aimed: boolean;
  hidden: boolean;
  capturedBy: string | null;
  downRound: number | null;
  revived: boolean;
  sawCasualty: boolean;
  orders: number;
  ordered: boolean;
  pivoted: boolean;
  stunned: boolean;
  chemStats: string[];
  chemDoses: number;
  usedSkills: string[];
  droneTurn: 'ready' | 'acting' | 'done';
  carrying: string | null;
  carriedBy: string | null;
  holding: string | null;
  heldBy: string | null;
  entangledBy: string | null;
  moved: boolean;
  stationaryUsed: boolean;
  fire: number | null;
  fireMiss: boolean;
  poison: {round:number; loss:number} | null;
  brace: boolean;
  auras: string[];
  toughness: boolean;
  taunt: number;
  coordinationQueued?: true;
  coordination?: 'extra-move' | 'spent';
  motivateQueued?: true;
  motivate?: 'active' | 'repeated';
  extraCore?: true;
  plannedRangedId?: string;
  fieldTools?: Record<string,number>;
  weapons: WeaponInstance[];
  supplies: Record<string, number>;
}

interface StrikeDie {weaponId: string; modifier: number; injury?: number; damage?: number; face?: number; reroll?: number}
interface Attack {
  actorId: string;
  targetId: string;
  kind: 'shoot' | 'fight';
  dice: StrikeDie[];
  defence: StrikeDie[];
  cancel: number[];
  selfStress?: number;
  phantom?: boolean;
  thrown?: WeaponInstance;
  riposte?: true;
  furyStep?: 1|2;
  aboutToBreak?: true;
  area?: {ownerId:string; effect:'injury'|'stun'|'gas'|'fire'; piercing:boolean};
}
type AreaDeclaration = {type:'area'; point:UnitPosition; itemId:string; targetId?:string; dice?:number[]; scatterAngle?:number};
type Continuation = 'begin' | 'end' | 'exchange' | 'charge';
interface Charge {targetId: string; weaponIds: string[]; defenceId?: string}
type AfterAttack = {endActivation?: boolean; charge?: Charge};
type EyesAward = {sourceId:string; defeatedId:string};
type MachineryDecision = {kind:'machinery'; ownerId:string; stage:'escape'|'injury'; hazards:MachineryHazard[]; escaped:string[]};
type RetractionDecision = {kind:'retraction'; plan:RetractionPlan; escaped:string[]|null};
type Pending =
  | {kind: 'reaction'; triggeringId: string; candidates: string[]; then: Continuation; attacks: Attack[]; charge?: Charge; area?:AreaDeclaration}
  | {kind:'areaRoll'; actorId:string; declaration:AreaDeclaration; attacks:Attack[]}
  | {kind:'planningAhead'; actorId:string}
  | {kind:'deviceAttack'; actorId:string; deviceId:string; weaponId:string; stage:'hit'|'injury'; count:number; modifier:number}
  | {kind:'riposte'; actorId:string; targetId:string; after:AfterAttack}
  | {kind:'bladeFury'; actorId:string; targets:string[]; step:1|2; after:AfterAttack}
  | {kind:'shadows'; candidates:string[]; after:AfterAttack}
  | {kind: 'charge'; charge: Charge}
  | {kind: 'grappleEscape'; actorId: string; holderId: string}
  | {kind: 'areaInjury'; ownerId: string; targetIds: string[]; damage: number; piercing: boolean}
  | {kind: 'fall'; actorId:string; height:number; destination:UnitPosition}
  | MachineryDecision
  | RetractionDecision
  | ({kind: 'collision'; actorId:string; ownerId:string} & AfterAttack)
  | {kind: 'cleave'; actorId:string; targets:string[]; weapon:string}
  | ({kind: 'hit'; attacks: Attack[]} & AfterAttack)
  | ({kind: 'reroll'; attacks: Attack[]; eligible: {attack: number; die: number}[]} & AfterAttack)
  | ({kind: 'bash'; attacks: Attack[]; eligible: number[]} & AfterAttack)
  | ({kind: 'cancellation'; attacks: Attack[]} & AfterAttack)
  | ({kind: 'injury'; attacks: Attack[]} & AfterAttack)
  | null;

export interface SettlementsEvent {number: number; round: number; detail: string; owners: string[]; faces?: number[]}
export interface SettlementsDeed {event: number; teamId: string; ownerId: string}
export type SettlementsRulingEffect =
  | {kind:'fighter'; id:string; position?:UnitPosition; wounds?:number; stress?:number; pin?:boolean; hidden?:boolean; alert?:boolean; remove?:boolean; poison?:boolean; releaseHold?:boolean}
  | {kind:'device'; id:string; state?:BattleDevice['state']; position?:UnitPosition}
  | {kind:'feature'; id:string; enabled:boolean};
export type SettlementsVariant = 'baseline' | 'full-offhand-atk';
export interface SettlementsBattle {
  schema: 'nexus.settlements_battle'; version: 1;
  pack: RulesPack;
  fixture: string;
  diagnostic: boolean;
  variant: SettlementsVariant;
  attemptId: string;
  start: BattleSetup;
  setup: BattleSetup;
  round: number;
  roundLimit: number;
  phase: 'initiative' | 'first-choice' | 'activation' | 'fire' | 'morale' | 'finished';
  firstChoice: string | null;
  firstTeam: string | null;
  turn: string | null;
  actorId: string | null;
  followActivationId?: string;
  eyesPeeled?: {awards:EyesAward[]; after?:AfterAttack};
  eyesPeeledQueued?: EyesAward[];
  forcedBreak?: {actorId:string; after:AfterAttack};
  moraleQueue: {id: string; rally: boolean}[];
  fighters: Record<string, FighterState>;
  scores: Record<string, number>;
  terrainActive: Record<string, boolean>;
  terrainPower: Record<string, boolean>;
  fireQueue: string[];
  frozenTerminals: string[];
  tableDecisions: number;
  smoke: SmokeScreen[];
  deeds: SettlementsDeed[];
  withdrawal: string | null;
  marks: {sourceId:string; targetId:string; teamId:string}[];
  devices: BattleDevice[];
  loot: {event:number;ownerId:string;fromId:string;toId:string}[];
  weaponTokens: {item:WeaponInstance;position:UnitPosition;originId:string}[];
  winner: string | null;
  result: string;
  pending: Pending;
  seed: number;
  rng: number;
  events: SettlementsEvent[];
}

export type SettlementsCommand =
  | {type: 'initiative'; dice?: number[]}
  | {type: 'chooseFirst'; teamId: string}
  | {type: 'activate'; actorId: string}
  | {type: 'endActivation'; followId?:string}
  | {type: 'eyesAlert'; recipientId:string}
  | {type:'selectRanged'; weaponId:string}
  | {type:'convertMotivatedMove'}
  | {type:'attackDevice'; deviceId:string; weaponId:string; mode:'shoot'|'fight'}
  | {type:'deviceAttackDice'; dice?:number[]}
  | {type:'breakthroughExit'}
  | {type:'riposte'; weaponIds?:string[]; defenceId?:string}
  | {type:'bladeFury'; targetId?:string; weaponIds?:string[]; defenceId?:string; destination?:UnitPosition}
  | {type:'shadows'; destination?:UnitPosition; observerId?:string}
  | {type:'forcedBreak'; dice?:number[]}
  | {type: 'move'; mode: 'move' | 'sprint' | 'sneak'; destination: UnitPosition; facing?: number; reloadId?:string}
  | {type: 'pivot'; facing: number}
  | {type: 'aim' | 'alert' | 'recover' | 'hide'}
  | {type: 'attack'; kind: 'shoot' | 'fight'; targetId: string; weaponIds: string[]; defenceId?: string; rage?:number; implode?:number; interceptionDie?:number}
  | {type: 'shove'; targetId: string; dice?: number[]}
  | {type: 'grapple'; targetId: string; dice?: number[]}
  | {type: 'escapeGrapple'; dice?: number[]}
  | {type: 'releaseGrapple'}
  | {type: 'throwFighter'; direction?: number; dice?: number[]}
  | ({type: 'charge'} & Charge)
  | {type: 'chargeMove'; destination: UnitPosition; dice?: number[]}
  | AreaDeclaration
  | {type:'areaRoll'; dice?:number[]}
  | {type: 'areaInjury'; dice?: number[]}
  | {type: 'traverse'; mode:'climb'|'jump'|'drop'; destination:UnitPosition; dice?:number[]}
  | {type: 'deployBarricade'; start:UnitPosition; end:UnitPosition}
  | {type: 'deployLadder'; destination:UnitPosition}
  | {type: 'fallDice'; dice?:number[]}
  | {type: 'machineryDice'; dice?:number[]}
  | {type: 'retractionDice'; dice?:number[]}
  | {type: 'retractionExits'; exits:Record<string,string>}
  | {type: 'collisionInjury'; dice?:number[]}
  | {type: 'cleave'; targetId?:string; defenceId?:string}
  | {type: 'breach'; doorId:string; weaponId?:string; charge?:boolean; dice?:number[]}
  | {type: 'reaction'; weaponId?: string; watchOut?:{providerId:string;resource:'core'|'alert'}; interceptionDie?:number}
  | {type: 'dive'; destination: UnitPosition; dice?: number[]}
  | {type:'reactionMove'; destination:UnitPosition}
  | {type: 'hitDice'; dice?: number[]}
  | {type: 'reroll'; choices: {attack: number; die: number}[]; dice?: number[]}
  | {type: 'bash'; die:number; dice?:number[]}
  | {type: 'cancelHits'; dice: number[]}
  | {type: 'injuryDice'; dice?: number[]}
  | {type: 'morale'; actorId: string; dice?: number[]; providerId?: string}
  | {type: 'fire'; actorId: string; dice?:number[]; direction?:number}
  | {type: 'rally' | 'observe'; targetId: string; dice?: number[]}
  | {type: 'revive'; targetId: string}
  | {type: 'carry'|'secure'|'rescue'; targetId:string; dice?:number[]}
  | {type: 'drop'; destination:UnitPosition}
  | {type: 'exitBoard'}
  | {type: 'loot'; targetId:string; itemId:string}
  | {type: 'retrieve'; itemId:string}
  | {type: 'disengage'; destination:UnitPosition; dice?:number[]}
  | {type: 'chem'; targetId: string; ownerId: string; free?: boolean}
  | {type: 'antidote'; targetId: string}
  | {type: 'skill'; skillId: string; targetIds: string[]; dice?: number[]}
  | {type: 'reload'; weaponId: string}
  | {type: 'order'; issuerId: string; targetId: string}
  | {type: 'flight'; destination: UnitPosition}
  | {type: 'interact'; featureId: string; terminalId?: string; dice?: number[]; destination?:UnitPosition; free?:boolean; conveyor?:ConveyorOperation; crane?:CraneOperation}
  | {type: 'hatchTravel'; featureId: string}
  | {type: 'deployDevices'; ownerId: string; positions: UnitPosition[]; dice?: number[]; liveToken?: number}
  | {type: 'device'; id: string; operation:'disarm'|'repair'|'power-up'|'observe'; dice?: number[]; repairPack?: boolean}
  | {type: 'drone'; id: string; operation:'move'|'hover'|'mark'|'shoot'|'ram'|'end'; point?: UnitPosition; targetId?: string; dice?: number[]}
  | {type: 'adjudicate'; cardId: string; reason: string; cost: 'none' | 'move' | 'core' | 'both'; effects: SettlementsRulingEffect[]; dice?: number[]}
  | {type: 'withdraw'; teamId: string; agreed: boolean};

const EPS = 1e-5;
const UNARMED = 'V2-283';
const INCAPACITATE:WeaponProfile={id:'V2-325',name:'Incapacitate',range:6,dice:1,damage:0,hands:0,slots:0,keywords:[]};
const AREA_IMPACT:WeaponProfile={id:'V2-248',name:'Area impact',range:0,dice:1,damage:1,hands:0,slots:0,keywords:[]};
const tag = (weapon: WeaponProfile, id: string) => weapon.keywords.find(keyword => keyword.id === id);
const span = (a: UnitPosition, b: UnitPosition) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const engagedDistance = 1;
const conscious = (fighter: FighterState) => fighter.health === 'standing' || fighter.health === 'pinned';
const fighterName = (unit: DeployedUnit) => unit.profileSnapshot.name;
const stateOf = (battle: SettlementsBattle, id: string) => battle.fighters[id];
export const CHEM_STATS: Record<string,string> = {'V2-269':'nrv','V2-504':'str','V2-505':'agi','V2-506':'int','V2-507':'dex','V2-508':'move'};

function unitOf(battle: SettlementsBattle, id: string): DeployedUnit {
  const unit = battle.setup.units.find(unit => unit.id === id);
  if (!unit) throw Error('Choose a fighter from this battle.');
  return unit;
}

function opponent(battle: SettlementsBattle, teamId: string) {
  return battle.setup.teamIds.find(id => id !== teamId)!;
}

function faceUnit(unit:DeployedUnit,degrees:number){
  if(!Number.isFinite(degrees)||degrees<0||degrees>=360)throw Error('Facing must be at least 0° and below 360°.');
  unit.facing=degrees;
}

function event(battle: SettlementsBattle, detail: string, owners: string[], faces?: number[]) {
  battle.events.push({ number: battle.events.length + 1, round: battle.round, detail, owners, ...(faces ? { faces } : {}) });
}

function deed(battle: SettlementsBattle, teamId: string, ownerId: string) {
  battle.deeds.push({event:battle.events.length,teamId,ownerId});
}

function roll(battle: SettlementsBattle, sides: number[], manual?: number[]) {
  if (manual && (manual.length !== sides.length || manual.some((face, index) => !Number.isInteger(face) || face < 1 || face > sides[index]))) {
    throw Error(`Enter exactly ${sides.length} ${sides.every(side => side === 20) ? 'd20' : 'valid'} faces in order.`);
  }
  return manual ? [...manual] : sides.map(side => {
    battle.rng = (Math.imul(1664525, battle.rng) + 1013904223) >>> 0;
    return 1 + Math.floor(battle.rng / 0x100000000 * side);
  });
}

function spec(unit: DeployedUnit) {
  return { shape: unit.baseShape, width: unit.baseDiameter, depth: unit.baseDepth, facing: unit.facing };
}

function gap(a: DeployedUnit, b: DeployedUnit): number {
  if (!a.position || !b.position) return Infinity;
  return Math.hypot(footprintDistance(spec(a), a.position.x, a.position.y, spec(b), b.position.x, b.position.y), a.position.z - b.position.z);
}

function distanceToBoardEdge(battle:SettlementsBattle,unit:DeployedUnit,point:UnitPosition) {
  const shape=footprintBounds(spec(unit)),board=battle.setup.board;
  return Math.min(point.x+shape.minX,point.y+shape.minY,board.width-point.x-shape.maxX,board.depth-point.y-shape.maxY);
}

function forward(a: DeployedUnit, b: DeployedUnit) {
  if (!a.position || !b.position) return false;
  const angle = (a.facing ?? 0) * Math.PI / 180;
  return (b.position.x - a.position.x) * Math.sin(angle) + (b.position.y - a.position.y) * Math.cos(angle) >= -EPS;
}

function bodyBlocks(unit: Pick<DeployedUnit,'position'|'silhouette'|'baseDiameter'>, ray: VisibilityRay) {
  const position = unit.position!;
  const dx = ray.to.x - ray.from.x, dy = ray.to.y - ray.from.y, dz = ray.to.z - ray.from.z;
  const t = ((position.x - ray.from.x) * dx + (position.y - ray.from.y) * dy) / (dx * dx + dy * dy || 1);
  if (t <= EPS || t >= 1 - EPS) return false;
  const z = ray.from.z + dz * t;
  return z >= position.z && z <= position.z + unit.silhouette &&
    Math.hypot(position.x - ray.from.x - dx * t, position.y - ray.from.y - dy * t) < unit.baseDiameter / 2 - EPS;
}

function sight(battle: SettlementsBattle, actor: DeployedUnit, target: DeployedUnit, ignoreBodies=false, ignoreUnitId?:string, screeningIds:string[] = []) {
  if (!actor.position || !target.position || !forward(actor, target)) return { visible: false, cover: 0 };
  const smoke = smokeOnLine(ability(actor,'V2-264') ? [] : [...battle.smoke,...battle.devices.filter(device=>device.ownerId==='V2-213'&&device.state==='active').map(device=>({id:device.id,x:device.position.x,y:device.position.y,diameter:3,expires:Infinity}))], actor.position, target.position);
  if (smoke.blocked) return { visible: false, cover: 0 };
  const targetState = stateOf(battle, target.id);
  const flat = targetState.health === 'pinned' || targetState.health === 'down';
  const setup = { ...battle.setup, units: battle.setup.units.map(unit => unit.id === target.id ? { ...target, silhouette: flat ? .08 : target.silhouette } : unit) };
  const result = queryVisibility(setup, setup.spatial ?? defaultSpatialConfig(setup.board), actor.id, target.id,
    { range: 240, origin: 'base', target: 'silhouette',heavyCoverIds:setup.board.structures.filter(structure=>
      structure.rules?.systemId==='settlements'&&structure.rules.cardId===FOLDING_BARRICADE).map(structure=>structure.id) });
  const blockers = ignoreBodies?[]:setup.units.filter(unit => unit.id !== actor.id && unit.id !== target.id && unit.id !== ignoreUnitId && !screeningIds.includes(unit.id) && unit.position &&
    stateOf(battle, unit.id).health === 'standing');
  const shields=battle.devices.filter(device=>device.ownerId==='V2-547'&&device.teamId!==actor.teamId&&device.state==='active')
    .map(device=>({position:device.position,silhouette:2,baseDiameter:40/25.4}));
  const screened=(ray:VisibilityRay)=>shields.some(unit=>bodyBlocks(unit,ray));
  const clear = result.rays.filter(ray => ray.clear && !screened(ray)&&!blockers.some(unit => bodyBlocks(unit, ray))).length;
  return { visible: clear > 0, cover: Math.max(smoke.cover||result.rays.some(screened) ? .5 : 0, result.cover, 1 - clear / result.rays.length) };
}

function enemies(battle: SettlementsBattle, unit: DeployedUnit, includeDown = false) {
  return battle.setup.units.filter(other => other.teamId !== unit.teamId && other.position &&
    (conscious(stateOf(battle, other.id)) || (includeDown && stateOf(battle, other.id).health === 'down')));
}

function engagementReach(battle:SettlementsBattle,unit:DeployedUnit,other:DeployedUnit){
  if(stateOf(battle,unit.id).holding===other.id)return 0;
  if(stateOf(battle,unit.id).entangledBy===other.id)return 3;
  if(stateOf(battle,other.id).entangledBy===unit.id)return 0;
  return wieldsReach(battle,unit)&&wieldsReach(battle,other)?3:engagedDistance;
}

function engaged(battle: SettlementsBattle, unit: DeployedUnit) {
  return enemies(battle,unit).some(other=>{
    const reach=engagementReach(battle,unit,other);
    return reach>0&&unit.position?.z===other.position?.z&&gap(unit,other)<=reach+EPS&&
      (stateOf(battle,unit.id).entangledBy===other.id||sight(battle,unit,other).visible||sight(battle,other,unit).visible);
  });
}

function refreshEntanglements(battle:SettlementsBattle) {
  for(const unit of battle.setup.units){
    const state=stateOf(battle,unit.id);
    if(!state.entangledBy)continue;
    const source=battle.setup.units.find(other=>other.id===state.entangledBy);
    if(!source||!conscious(state)||!conscious(stateOf(battle,source.id))||unit.position?.z!==source.position?.z||gap(unit,source)>3+EPS)
      state.entangledBy=null;
  }
}

function grappleScreens(battle:SettlementsBattle,actor:DeployedUnit,target:DeployedUnit) {
  const from={...actor.position!,z:actor.position!.z+Math.min(actor.silhouette,1.7)};
  const to={...target.position!,z:target.position!.z+(stateOf(battle,target.id).health==='standing'?Math.min(target.silhouette,1):.025)};
  return battle.setup.units.flatMap(holder=>{
    const captiveId=stateOf(battle,holder.id).holding;
    if(!captiveId||holder.teamId===actor.teamId||target.teamId!==holder.teamId)return [];
    const direct=target.id===holder.id;
    if(direct||bodyBlocks(holder,{from,to,clear:true})||bodyBlocks(unitOf(battle,captiveId),{from,to,clear:true}))return [{holderId:holder.id,captiveId,direct}];
    return [];
  });
}

function weapon(battle: SettlementsBattle, ownerId: string) {
  if(ownerId===INCAPACITATE.id)return INCAPACITATE;
  if(ownerId===AREA_IMPACT.id)return AREA_IMPACT;
  const card = battle.pack.cards.find(card => card.id === ownerId);
  if (!card) throw Error(`Missing weapon ${ownerId}.`);
  return weaponProfile(card);
}

// Handles only keywords that are executable in this fixture. Unknown behavior cannot silently fall back to a plain attack.
const SUPPORTED_KEYWORDS = new Set(['V2-231','V2-234','V2-236','V2-237','V2-238','V2-239','V2-240','V2-241','V2-242','V2-243','V2-244','V2-246','V2-456','V2-512','V2-513','V2-514','V2-543','V2-567','V2-568','V2-572','V2-573','V2-580','V2-581','V2-582','V2-583','V2-584','V2-585','V2-586']);

function wieldsReach(battle:SettlementsBattle,unit:DeployedUnit){
  return stateOf(battle,unit.id).weapons.some(instance=>instance.loaded&&tag(weapon(battle,instance.ownerId),'V2-512'));
}

function equipped(battle: SettlementsBattle, unit: DeployedUnit, instanceId: string): {instance?: WeaponInstance; profile: WeaponProfile} {
  if (instanceId === UNARMED) return { profile: weapon(battle, UNARMED) };
  const instance = stateOf(battle, unit.id).weapons.find(item => item.id === instanceId);
  if (!instance) throw Error(`${fighterName(unit)} does not have that weapon.`);
  return { instance, profile: weapon(battle, instance.ownerId) };
}

function canAttackWith(profile: WeaponProfile, instance?: WeaponInstance) {
  return (!instance || instance.loaded) && !(instance && tag(profile, 'V2-244') && instance.uses > 0) &&
    !(instance && tag(profile, 'V2-586') && instance.uses >= (tag(profile, 'V2-586')?.value ?? 0)) &&
    profile.dice !== 'Auto' && profile.keywords.every(keyword => SUPPORTED_KEYWORDS.has(keyword.id));
}

export function settlementsWeapons(battle: SettlementsBattle, id: string, mode: 'shoot' | 'fight' | 'defend') {
  const state=stateOf(battle,id);
  if(state.heldBy)return [];
  const items = state.weapons.map(instance => ({ instance, profile: weapon(battle, instance.ownerId) }));
  const unit=unitOf(battle,id);
  const choices = items.filter(({ instance, profile }) => (!state.holding||profile.hands===1||ability(unit,'V2-309')&&!tag(profile,'V2-456'))&&
    (typeof profile.range!=='number'||!state.plannedRangedId||state.plannedRangedId===instance.id)&&
    (mode === 'shoot' ? profile.range !== 'melee' : typeof profile.range !== 'number'||profile.hands===1&&ability(unit,'V2-554')) &&
    (mode === 'defend' ? typeof profile.dice === 'number' : canAttackWith(profile, instance)));
  const options = choices.map(({ instance, profile }) => ({ id: instance.id, name: profile.name }));
  if (mode !== 'shoot' && options.length === 0) options.push({ id: UNARMED, name: 'Unarmed' });
  return options;
}

export function settlementsRangedChoices(battle:SettlementsBattle,id:string) {
  return stateOf(battle,id).weapons.filter(instance=>typeof weapon(battle,instance.ownerId).range==='number')
    .map(instance=>({id:instance.id,name:weapon(battle,instance.ownerId).name,loaded:instance.loaded}));
}

export function settlementsAttackAvailable(state:FighterState) {
  return !state.attacked||state.motivate==='active';
}

function recordAttack(state:FighterState) {
  if(state.attacked&&state.motivate==='active')state.motivate='repeated';
  state.attacked=true;
}

function reserveWeapon(battle: SettlementsBattle, unit: DeployedUnit, id: string) {
  const { instance, profile } = equipped(battle, unit, id);
  if (!canAttackWith(profile, instance)) throw Error(`${profile.name} cannot be used in this attack.`);
  if (instance) {
    instance.uses++;
    if (tag(profile, 'V2-243')) instance.loaded = false;
  }
}

function ability(unit: DeployedUnit, owner: string) {
  return unit.profileSnapshot.loadout?.some(item => item.equipmentId === settlementsId(owner)) ?? false;
}

function effectiveStat(battle: SettlementsBattle, unit: DeployedUnit, key: string) {
  const state=stateOf(battle,unit.id);
  return unit.stats[key] + (state.chemStats.includes(key) ? 4 : 0) - (key==='move'?(state.poison?.loss??0):0);
}

function stressPenalty(battle: SettlementsBattle, unit: DeployedUnit, isBreak = false) {
  const stress = stateOf(battle,unit.id).stress;
  return !isBreak && ability(unit,'V2-540') ? Math.ceil(stress/2) : stress;
}

function statCheck(battle: SettlementsBattle, unit: DeployedUnit, key: string, bonus = 0, isBreak = false) {
  return effectiveStat(battle,unit,key)-stressPenalty(battle,unit,isBreak)+bonus;
}

function bonusRange(battle:SettlementsBattle,actor:DeployedUnit, profile:WeaponProfile) {
  return (typeof profile.range==='number'?profile.range:profile.range==='thrown'?effectiveStat(battle,actor,'str')*2:0) + (profile.hands===2 && ability(actor,'V2-510') ? 12 : 0);
}

function attackPlan(battle: SettlementsBattle, actor: DeployedUnit, target: DeployedUnit, kind: Attack['kind'], ids: string[], defenceId?: string,skipTaunt=false): Attack {
  if (!actor.position || !target.position || actor.teamId === target.teamId || !conscious(stateOf(battle, actor.id)) || !enemies(battle, actor, true).some(enemy => enemy.id === target.id)) throw Error('Choose a conscious attacker and a targetable enemy.');
  if (!ids.length || ids.length > 2 || new Set(ids).size !== ids.length) throw Error('Select one weapon, or two distinct eligible melee weapons.');
  const isMelee = kind === 'fight';
  const a = stateOf(battle, actor.id), t = stateOf(battle, target.id);
  if (a.health !== 'standing' || a.morale || a.capturedBy || a.heldBy || a.brace) throw Error('The attacker must be standing, free and clear of morale conditions.');
  const incapacitate=ids[0]===INCAPACITATE.id;
  if(incapacitate&&(kind!=='shoot'||ids.length!==1||!ability(actor,INCAPACITATE.id)||a.holding||a.carrying||!conscious(t)))throw Error('Incapacitate needs its skill, a standing unencumbered attacker and a conscious target.');
  const available = settlementsWeapons(battle, actor.id, kind);
  const profiles = incapacitate?[INCAPACITATE]:ids.map(id => equipped(battle, actor, id).profile);
  if(!isMelee&&ids.length>1&&profiles.some(profile=>profile.range==='thrown'||tag(profile,'V2-585')))throw Error('Dual throws or multiple Impale shots need their own adjudicated resolution.');
  if(a.carrying&&(profiles.length!==1||profiles[0].hands!==1))throw Error('A carrying fighter can use one one-handed weapon.');
  if((t.holding||t.heldBy)&&profiles.some(profile=>tag(profile,'V2-513')||tag(profile,'V2-568')))throw Error('Force moving a grappled pair requires a table ruling.');
  if (!incapacitate&&ids.some(id => !available.some(option => option.id === id))) throw Error('Choose a weapon that can execute this attack.');
  if (ids.length === 2 && (!isMelee && !ability(actor, 'V2-318') || profiles.some(profile => profile.hands !== 1 || profile.id === UNARMED))) throw Error('This pair is not legal for the selected attack.');
  if (profiles.some(profile => tag(profile, 'V2-573')) && battle.actorId===actor.id && a.moved) throw Error('Stationary cannot fire after moving this activation.');
  const distance = gap(actor, target);
  const screens=isMelee?[]:grappleScreens(battle,actor,target);
  const los = sight(battle, actor, target,profiles.some(profile=>tag(profile,'V2-585')),a.holding??undefined,
    screens.flatMap(screen=>[screen.holderId,screen.captiveId]));
  if (!los.visible) throw Error('The target is outside the forward arc or obscured.');
  const attackReach=profiles.every(profile=>tag(profile,'V2-512'))?3:engagedDistance;
  if (isMelee && (actor.position.z !== target.position.z || distance > (t.health === 'down' ? EPS : attackReach + EPS))) throw Error('Melee requires weapon reach on the same level, or contact for a Down target.');
  const inMelee = !isMelee && engaged(battle, actor);
  if (!isMelee && (profiles.some(profile => profile.range==='melee' || distance > bonusRange(battle,actor,profile) + EPS) ||
      (inMelee && (profiles.some(profile => !tag(profile, 'V2-236')) || distance > 1 + EPS || actor.position.z !== target.position.z)))) throw Error('Range or engagement prevents this attack.');
  if (!isMelee && t.hidden && distance > (ability(target,'V2-528')?6:12)+EPS) throw Error('The Hidden target is beyond its targeting range.');
  if(!skipTaunt){
    const taunters=enemies(battle,actor).filter(unit=>stateOf(battle,unit.id).taunt&&gap(unit,actor)<=6+EPS);
    taunters.sort((a,b)=>stateOf(battle,b.id).taunt-stateOf(battle,a.id).taunt);
    const taunter=taunters[0];
    if(taunter&&taunter.id!==target.id){
      let legal=true;
      try{attackPlan(battle,actor,taunter,kind,ids,settlementsWeapons(battle,taunter.id,'defend')[0]?.id,true);}catch{legal=false;}
      if(legal)throw Error(`Come On Then requires targeting ${fighterName(taunter)} while that attack is legal.`);
    }
  }
  const cover = isMelee ? 0 : los.cover >= .5 ? 4 : los.cover > 0 ? 2 : 0;
  const condition = isMelee ? t.health === 'pinned' ? 2 : 0 : t.health === 'down' || (t.health === 'pinned' && cover > 0) ? -2 : 0;
  const dice = profiles.flatMap((profile, index): StrikeDie[] => {
    const stat = incapacitate?'agi':isMelee || inMelee ? tag(profile, 'V2-234') || isMelee&&typeof profile.range==='number'&&ability(actor,'V2-554') ? 'agi' : 'str' : 'dex';
    const fullOffhand=battle.variant==='full-offhand-atk'&&profiles.length===2&&profiles.every(weapon=>weapon.hands===1&&weapon.dice===2);
    const count = isMelee && index === 1 && !fullOffhand ? 1 : Number(profile.dice);
    const marked = !isMelee && battle.marks.some(mark=>mark.teamId===actor.teamId && mark.targetId===target.id);
    const headShot=!isMelee&&marked&&profile.dice===1&&!a.moved&&ability(actor,'V2-317');
    return Array.from({ length: count }, () => ({ weaponId: profile.id,
      injury:headShot?2:0,
      modifier: statCheck(battle,actor,stat) - Math.max(0,cover - (tag(profile,'V2-239')?.value ?? 0)) + condition + (a.aimed ? 2 : 0) + (marked ? 2 : 0) - (!isMelee && t.hidden ? 4 : 0) - (t.brace ? 4 : 0) }));
  });
  const defence: StrikeDie[] = [];
  if (isMelee && conscious(t) && !t.capturedBy && !t.heldBy) {
    const choices = settlementsWeapons(battle, target.id, 'defend');
    if (!defenceId && choices.length > 1) throw Error('Choose the defender’s weapon before rolling.');
    const chosen = defenceId ?? choices[0].id;
    if (!choices.some(option => option.id === chosen)) throw Error('Choose an eligible defence weapon.');
    const profile = equipped(battle, target, chosen).profile;
    const stat = tag(profile, 'V2-234') || typeof profile.range==='number'&&ability(target,'V2-554') ? 'agi' : 'str';
    const count = Number(profile.dice) + (tag(profile, 'V2-543')?.value ?? 0) + (ability(target, 'V2-256') ? 2 : 0) - Number(profiles.some(item => tag(item,'V2-572')));
    for (let index = 0; index < count; index++) defence.push({ weaponId: profile.id, modifier: statCheck(battle,target,stat) });
  }
  return { actorId: actor.id, targetId: target.id, kind, dice: isMelee && t.health === 'down' ? [{ ...dice[0], face: 20 }] : dice, defence, cancel: [],phantom:!incapacitate&&!isMelee&&a.hidden&&ability(actor,'V2-527') };
}

function impaleTargets(battle:SettlementsBattle, actor:DeployedUnit,target:DeployedUnit,profile:WeaponProfile){
  if(!actor.position||!target.position||!tag(profile,'V2-585'))return [];
  const from={...actor.position,z:actor.position.z+1.7},to={...target.position,z:target.position.z+(stateOf(battle,target.id).health==='standing'?1.7:.05)};
  const range=span(from,to),dx=(to.x-from.x)/range,dy=(to.y-from.y)/range,dz=(to.z-from.z)/range;
  const h=dx*dx+dy*dy;
  if(h<EPS)throw Error('A vertical Impale line needs a table-defined aim.');
  return enemies(battle,actor,true).filter(unit=>unit.id!==target.id).map(unit=>{
    const p=unit.position!,offset=((p.x-from.x)*dx+(p.y-from.y)*dy)/h;
    const radial=Math.hypot(p.x-from.x-offset*dx,p.y-from.y-offset*dy);
    if(radial>unit.baseDiameter/2)return null;
    const first=offset-Math.sqrt(((unit.baseDiameter/2)**2-radial**2)/h);
    const at=Math.max(first,range);
    const hit={x:from.x+dx*at,y:from.y+dy*at,z:from.z+dz*at};
    if(offset<range||at>bonusRange(battle,actor,profile)+actor.baseDiameter/2||hit.z<p.z||hit.z>p.z+(stateOf(battle,unit.id).health==='standing'?unit.silhouette:.05)||!terrainRay(battle,from,hit))return null;
    return {unit,at};
  }).filter(item=>item!==null).sort((a,b)=>a.at-b.at).map(item=>item.unit);
}

function shootingPlans(battle:SettlementsBattle,actor:DeployedUnit,target:DeployedUnit,ids:string[],interceptionDie?:number) {
  const secondary=ids.length===1&&ids[0]!==INCAPACITATE.id?impaleTargets(battle,actor,target,equipped(battle,actor,ids[0]).profile):[];
  const plans=[target,...secondary].map(unit=>({unit,attack:attackPlan(battle,actor,unit,'shoot',ids,undefined,unit.id!==target.id),
    screens:grappleScreens(battle,actor,unit)}));
  let face:number|undefined;
  for(const {unit,attack,screens} of plans){
    const direct=screens.find(screen=>screen.direct);
    if(!direct&&screens.length>1)throw Error('The shot crosses multiple Grapple pairs. Record the order at the table.');
    const screen=direct??screens[0];
    if(!screen)continue;
    if(!direct&&face===undefined){
      [face]=roll(battle,[6],interceptionDie===undefined?undefined:[interceptionDie]);
      event(battle,`${fighterName(actor)} rolls ${face} for Grapple interception.`,['V2-308'],[face]);
    }
    if(direct||(face??6)<=3){
      attack.targetId=screen.captiveId;
      event(battle,`${fighterName(unitOf(battle,screen.captiveId))} shields ${fighterName(unit)} from the shot.`,['V2-308']);
    }
  }
  return plans.map(plan=>plan.attack).filter((plan,index,all)=>all.findIndex(other=>other.targetId===plan.targetId)===index);
}

function throwInstance(battle:SettlementsBattle,unit:DeployedUnit,id:string,attack:Attack){
  const {instance,profile}=equipped(battle,unit,id);
  if(profile.range!=='thrown')return;
  if(!instance)throw Error('The thrown weapon needs a held instance.');
  attack.thrown={...instance,loaded:true};
  stateOf(battle,unit.id).weapons=stateOf(battle,unit.id).weapons.filter(item=>item.id!==id);
}

function pinned(battle: SettlementsBattle, id: string) {
  const state = stateOf(battle, id);
  if (conscious(state)) state.health = 'pinned';
  if(state.holding)endGrapple(battle,id);
  state.alert = false;
  if(state.carrying&&battle.fighters[state.carrying].capturedBy===id)releaseLoad(battle,unitOf(battle,id));
}

function endGrapple(battle:SettlementsBattle,id:string) {
  const state=stateOf(battle,id);
  if(state.holding)stateOf(battle,state.holding).heldBy=null;
  if(state.heldBy)stateOf(battle,state.heldBy).holding=null;
  state.holding=null;state.heldBy=null;
}

function stun(battle: SettlementsBattle, id: string) {
  const fighter = stateOf(battle,id);
  if (conscious(fighter)) fighter.stunned = true;
  pinned(battle,id);
}

function auraProvider(battle:SettlementsBattle,target:DeployedUnit,aura:string){
  return battle.setup.units.find(source=>source.position&&source.teamId===target.teamId&&
    stateOf(battle,source.id).auras.includes(aura)&&(aura!=='V2-343'||source.id!==target.id)&&
    gap(source,target)<=(ability(source,'V2-541')?4.5:3)+EPS);
}

function applyStress(battle:SettlementsBattle,target:DeployedUnit,amount:number){
  if(amount<=0)return;
  const other=auraProvider(battle,target,'V2-343');
  if(other){
    const provider=stateOf(battle,other.id);
    const accepted=Math.min(amount,Math.max(0,(ability(other,'V2-538')?7:5)-provider.stress));
    provider.stress+=accepted;amount-=accepted;
    if(accepted)event(battle,`${fighterName(other)} takes ${accepted} of ${fighterName(target)}’s Stress.`,['V2-343']);
  }
  const state=stateOf(battle,target.id);
  state.stress=Math.min(ability(target,'V2-538')?7:5,state.stress+amount);
}

function defenseInjury(battle:SettlementsBattle,target:DeployedUnit){
  return Math.max(stateOf(battle,target.id).toughness?4:0,auraProvider(battle,target,'V2-344')?2:0);
}

export function settlementsEyesRecipients(battle:SettlementsBattle) {
  const award=battle.eyesPeeled?.awards[0];
  if(!award)return [];
  const source=unitOf(battle,award.sourceId);
  if(!source.position||!conscious(stateOf(battle,source.id)))return [];
  return battle.setup.units.filter(unit=>unit.teamId===source.teamId&&unit.position&&conscious(stateOf(battle,unit.id))&&
    !stateOf(battle,unit.id).holding&&!stateOf(battle,unit.id).heldBy&&
    (unit.id===source.id||gap(source,unit)<=12+EPS&&sight(battle,source,unit).visible));
}

function afterExchange(battle:SettlementsBattle,after:AfterAttack,awards:EyesAward[] = []) {
  for(const award of awards)if(conscious(stateOf(battle,award.sourceId)))(battle.eyesPeeledQueued??=[]).push(award);
  if(battle.forcedBreak||battle.pending?.kind==='collision')return;
  if(checkElimination(battle)||battle.pending)return;
  if(after.endActivation||battle.actorId&&!conscious(stateOf(battle,battle.actorId)))nextActivation(battle);
  else if(after.charge&&battle.actorId){
    if(stateOf(battle,battle.actorId).health==='standing')battle.pending={kind:'charge',charge:after.charge};
    else event(battle,'The reaction interrupted the Charge. Move and Core remain spent.',['V2-065','V2-082']);
  }
}

function meleeFollowUp(battle:SettlementsBattle,attack:Attack,newlyDowned:boolean,hitCount:number,after:AfterAttack) {
  if(attack.kind!=='fight'||battle.pending)return;
  const actor=unitOf(battle,attack.actorId),defender=unitOf(battle,attack.targetId);
  const state=stateOf(battle,actor.id);
  if(newlyDowned&&ability(actor,'V2-530')&&state.health==='standing'&&!state.morale&&!state.holding&&!state.carrying&&
    (attack.furyStep===1||attack.furyStep===undefined&&!state.usedSkills.includes('V2-530'))){
    const step=attack.furyStep===1?2:1,range=step===1?6:3;
    const targets=enemies(battle,actor).filter(enemy=>enemy.position?.z===actor.position?.z&&gap(actor,enemy)<=range+EPS);
    if(targets.length)battle.pending={kind:'bladeFury',actorId:actor.id,targets:targets.map(enemy=>enemy.id),step,after};
    if(battle.pending)return;
  }
  if(!hitCount&&!attack.riposte&&ability(defender,'V2-531')){
    const defence=settlementsWeapons(battle,actor.id,'defend')[0]?.id;
    const eligible=settlementsWeapons(battle,defender.id,'fight').some(item=>{
      try{attackPlan(battle,defender,actor,'fight',[item.id],defence);return true;}catch{return false;}
    });
    if(eligible){battle.pending={kind:'riposte',actorId:defender.id,targetId:actor.id,after};return;}
  }
  offerShadows(battle,[actor.id,defender.id],after);
}

function offerShadows(battle:SettlementsBattle,participants:string[],after:AfterAttack) {
  const candidates=participants.filter(id=>{
    const unit=unitOf(battle,id),state=stateOf(battle,id);
    return !!unit.position&&ability(unit,'V2-526')&&state.health==='standing'&&!state.morale&&!state.stunned&&state.fire===null&&
      !state.holding&&!state.heldBy&&!state.carrying&&!state.capturedBy&&!state.usedSkills.includes('V2-526');
  });
  if(candidates.length)battle.pending={kind:'shadows',candidates,after};
}

function retreatToShadows(battle:SettlementsBattle,actor:DeployedUnit,observer:DeployedUnit,destination:UnitPosition) {
  const origin=actor.position!;
  if(!observer.position||observer.teamId===actor.teamId||origin.z!==destination.z)throw Error('Choose an enemy cover reference and a same-level destination.');
  const route=measuredTravel(battle,actor,destination,6);
  if(!route.legal||route.warnings.length||entersMineZone(battle,actor,route.path))throw Error('Choose a supported retreat route within 6 inches that avoids hazards.');
  const other=enemies(battle,actor);
  for(const enemy of other.filter(enemy=>enemy.position!.z===origin.z&&gap(actor,enemy)>1+EPS)){
    if(route.path.slice(1).some((end,index)=>{
      const start=route.path[index],dx=end.x-start.x,dy=end.y-start.y;
      const along=Math.max(0,Math.min(1,((enemy.position!.x-start.x)*dx+(enemy.position!.y-start.y)*dy)/(dx*dx+dy*dy||1)));
      const point={x:start.x+along*dx,y:start.y+along*dy,z:origin.z};
      return gap({...actor,position:point},enemy)<1-EPS;
    }))throw Error('The retreat cannot enter another engagement.');
  }
  actor.position=destination;
  const setup=battle.setup,config=setup.spatial??defaultSpatialConfig(setup.board);
  const cover=queryVisibility(setup,config,observer.id,actor.id,{range:240,origin:'base',target:'silhouette',
    heavyCoverIds:setup.board.structures.filter(item=>item.rules?.cardId===FOLDING_BARRICADE).map(item=>item.id)});
  const smoke=smokeOnLine(battle.smoke,observer.position,destination);
  if(cover.visible&&cover.cover<.5&&!smoke.cover&&!smoke.blocked)throw Error('End in or behind Heavy cover from the selected enemy.');
  if(other.some(enemy=>stateOf(battle,enemy.id).alert&&sight(battle,enemy,actor).visible))throw Error('An ALERT enemy can see that destination.');
  const state=stateOf(battle,actor.id),previous=route.path.at(-2);
  if(previous&&span(previous,destination)>EPS)actor.facing=(Math.atan2(destination.x-previous.x,destination.y-previous.y)*180/Math.PI+360)%360;
  state.moved=true;state.alert=false;state.usedSkills.push('V2-526');
  state.hidden=!lit(battle,destination)&&!battle.marks.some(mark=>mark.targetId===actor.id)&&!other.some(enemy=>sight(battle,enemy,actor).visible);
  revealHidden(battle,actor);
  event(battle,`${fighterName(actor)} retreats ${route.distance.toFixed(2)}″ and ${state.hidden?'becomes Hidden':'remains visible'}.`,['V2-526','V2-154']);
}

function receiveHits(battle: SettlementsBattle, target: DeployedUnit, hitCount: number, wounds: number, executeDown = false) {
  const state = stateOf(battle,target.id);
  if (hitCount) { applyStress(battle,target,hitCount); state.alert = false; state.hidden = false; }
  if (state.health === 'down' && executeDown && wounds > 0) { state.health = 'unconscious'; target.position = null; }
  else if (conscious(state) && wounds > 0) {
    target.stats.wounds = Math.max(0, target.stats.wounds - wounds);
    if (target.stats.wounds === 0) down(battle,target);
    else pinned(battle,target.id);
  }
}

function down(battle: SettlementsBattle, unit: DeployedUnit) {
  const fighter = stateOf(battle, unit.id);
  if(battle.eyesPeeledQueued)battle.eyesPeeledQueued=battle.eyesPeeledQueued.filter(award=>award.sourceId!==unit.id);
  endGrapple(battle,unit.id);
  fighter.health = 'down'; fighter.downRound = battle.round; fighter.alert = false; fighter.aimed = false; fighter.hidden = false;
  fighter.auras=[];fighter.brace=false;fighter.toughness=false;
  fighter.taunt=0;
  battle.marks = battle.marks.filter(mark=>mark.targetId!==unit.id && mark.sourceId!==unit.id);
  if (fighter.carrying && unit.position) releaseLoad(battle,unit);
  for(const device of battle.devices.filter(device=>device.operatorId===unit.id&&device.state==='active')){
    const card=battle.pack.cards.find(card=>card.id===device.ownerId)!;
    if(isDrone(card))device.state=isAerial(card)?'destroyed':'offline';
  }
  for (const observer of battle.setup.units.filter(other => other.id !== unit.id && other.teamId === unit.teamId && other.position)) {
    const state = stateOf(battle, observer.id);
    if (!state.sawCasualty && conscious(state) && gap(observer, unit) <= 6 + EPS && sight(battle, observer, unit).visible) {
      state.sawCasualty = true;
      applyStress(battle,observer,1);
      event(battle, `${fighterName(observer)} gains 1 Stress seeing an ally go Down.`, ['V2-139']);
    }
  }
}

function releaseLoad(battle:SettlementsBattle,unit:DeployedUnit,destination?:UnitPosition){
  const state=stateOf(battle,unit.id);
  if(!state.carrying||!unit.position)throw Error('The fighter has no casualty to release.');
  const target=unitOf(battle,state.carrying),other=stateOf(battle,target.id),position=unit.position;
  const config=battle.setup.spatial??defaultSpatialConfig(battle.setup.board);
  const landing=destination??[1,1.25,1.5,1.75,2].flatMap(distance=>Array.from({length:16},(_,i)=>{
    const angle=i*Math.PI/8;return {x:position.x+Math.sin(angle)*distance,y:position.y+Math.cos(angle)*distance,z:position.z};
  })).find(point=>!positionErrors(battle.setup,config,target.id,point).length);
  if(!landing||landing.z!==position.z||gap(unit,{...target,position:landing})>2+EPS||positionErrors(battle.setup,config,target.id,landing).length)throw Error('Place the casualty in a clear position within 2 inches on the same surface.');
  target.position=landing;other.carriedBy=null;state.carrying=null;
  if(other.capturedBy===unit.id){other.capturedBy=null;if(conscious(other))pinned(battle,target.id);}
}

export function settlementsLootOptions(battle:SettlementsBattle,targetId:string){
  const target=stateOf(battle,targetId);
  if(!target||target.health!=='down')return [];
  return [...target.weapons.filter(item=>item.uses===0||!tag(weapon(battle,item.ownerId),'V2-244')).map(item=>({id:item.id,name:weapon(battle,item.ownerId).name})),
    ...Object.entries(target.supplies).filter(([id,quantity])=>quantity>(target.fieldTools?.[id]??0)).map(([id])=>({id,name:battle.pack.cards.find(card=>card.id===id)!.name}))];
}

function finish(battle: SettlementsBattle, winner: string | null, reason: string) {
  battle.phase = 'finished'; battle.pending = null; battle.actorId = null; battle.winner = winner; battle.result = reason;
  delete battle.followActivationId;
  delete battle.eyesPeeled;
  delete battle.eyesPeeledQueued;
  event(battle, winner ? `${battle.setup.content.teams.find(team => team.id === winner)?.name} wins. ${reason}` : `Draw. ${reason}`, ['V2-153', 'V2-454']);
}

function checkElimination(battle: SettlementsBattle) {
  const remaining = battle.setup.teamIds.filter(id => battle.setup.units.some(unit => unit.teamId === id && unit.position && conscious(stateOf(battle, unit.id))));
  if (remaining.length !== 2){
    const winner=workshopScenario(battle)?scoreWinner(battle):remaining[0]??null;
    finish(battle,winner,workshopScenario(battle)?'Play ended when a crew had no conscious fighters on the board. VP determined the result.':'Conscious fighters remaining on the board determined the result.');
  }
  return remaining.length !== 2;
}

function workshopScenario(battle:SettlementsBattle) {
  return battle.fixture===WORKSHOP_CONTROL||battle.fixture===WORKSHOP_BREAKTHROUGH;
}

function scoreWinner(battle:SettlementsBattle) {
  const [left,right]=battle.setup.teamIds;
  return battle.scores[left]===battle.scores[right]?null:battle.scores[left]>battle.scores[right]?left:right;
}

export function breakthroughEdge(battle:SettlementsBattle,id:string) {
  const initial=battle.start.units.find(other=>other.id===id)?.position;
  return (initial?.y??0)<battle.setup.board.depth/2?battle.setup.board.depth:0;
}

function scoreRound(battle: SettlementsBattle) {
  battle.frozenTerminals = [];
  battle.smoke = battle.smoke.filter(screen => screen.expires > battle.round);
  for (const marker of battle.setup.board.markers.filter(marker => marker.type === 'objective')) {
    const present = battle.setup.units.filter(unit => {
      const state = stateOf(battle, unit.id);
      if(!unit.position||!conscious(state)||state.morale||state.capturedBy)return false;
      return workshopScenario(battle)?span(unit.position,terrainPosition(battle.setup.board,marker))-unit.baseDiameter/2<=3+EPS:
        unit.position.z===0&&footprintDistance(spec(unit),unit.position.x,unit.position.y,{shape:'circle',width:marker.w},
          marker.x+marker.w/2,marker.y+marker.d/2)<=EPS;
    });
    const teams = [...new Set(present.map(unit => unit.teamId))];
    if (teams.length === 1) battle.scores[teams[0]]++;
    event(battle, `${marker.name} · ${teams.length === 1 ? `${battle.setup.content.teams.find(t => t.id === teams[0])?.name} +1 VP` : teams.length > 1 ? 'contested' : 'unclaimed'}`, ['V2-073', 'V2-454']);
  }
  if (battle.round === battle.roundLimit) {
    const winner = battle.withdrawal ? opponent(battle,battle.withdrawal) : scoreWinner(battle);
    finish(battle,winner,battle.withdrawal?'The withdrawing crew loses at the round limit.':'The round limit was reached.');
  } else {
    battle.round++;
    battle.phase = 'initiative'; battle.turn = null;
    for (const state of Object.values(battle.fighters)) {
      state.move = true; state.core = true; state.attacked = false; state.ordered = false;
      state.activated = false; state.reacted = false; state.sawCasualty = false;
      state.chemDoses=0;state.usedSkills=[];
    }
  }
}

function endRound(battle: SettlementsBattle) {
  battle.fireQueue=battle.setup.units.filter(unit=>unit.position&&stateOf(battle,unit.id).fire!==null).map(unit=>unit.id);
  if(battle.fireQueue.length){battle.phase='fire';battle.turn=null;return;}
  endRoundAfterFire(battle);
}

function endRoundAfterFire(battle:SettlementsBattle){
  for (const unit of battle.setup.units) {
    const state = stateOf(battle, unit.id);
    if (unit.position&&state.poison&&state.poison.round<battle.round) advancePoison(battle,unit);
    if (state.health === 'down' && state.downRound !== null && battle.round >= state.downRound + 2) {
      state.health = 'unconscious'; unit.position = null;
      event(battle, `${fighterName(unit)} becomes Unconscious and is removed.`, ['V2-073', 'V2-122']);
    }
  }
  if (checkElimination(battle)) return;
  battle.moraleQueue = battle.setup.units.filter(unit => unit.position && conscious(stateOf(battle, unit.id)) &&
    (stateOf(battle, unit.id).morale || stateOf(battle, unit.id).stress >= 2)).map(unit => ({ id: unit.id, rally: !!stateOf(battle, unit.id).morale }));
  if (battle.moraleQueue.length) { battle.phase = 'morale'; battle.turn = null; }
  else scoreRound(battle);
}

function advancePoison(battle:SettlementsBattle,unit:DeployedUnit) {
  const state=stateOf(battle,unit.id);
  const poison=state.poison??={round:battle.round,loss:0};
  poison.loss+=2;
  if(poison.loss>=unit.stats.move){
    endGrapple(battle,unit.id);
    if(state.carrying&&unit.position)releaseLoad(battle,unit);
    state.health='unconscious';state.alert=false;state.hidden=false;unit.position=null;
    event(battle,`${fighterName(unit)} becomes Unconscious from Poisoned.`,['V2-498']);
  }else event(battle,`${fighterName(unit)} has lost ${poison.loss} MOVE to Poisoned.`,['V2-498']);
}

export function activationCandidates(battle: SettlementsBattle, teamId = battle.turn) {
  return battle.setup.units.filter(unit => unit.teamId === teamId && unit.position && conscious(stateOf(battle, unit.id)) &&
    !stateOf(battle, unit.id).activated && !stateOf(battle, unit.id).capturedBy);
}

export function commandingPresence(battle:SettlementsBattle,id:string) {
  const target=unitOf(battle,id);
  return battle.setup.units.filter(unit=>unit.id!==id && unit.teamId===target.teamId && ability(unit,'V2-346') && unit.position &&
    stateOf(battle,unit.id).health==='standing' && !stateOf(battle,unit.id).morale && !stateOf(battle,unit.id).usedSkills.includes('V2-346') &&
    gap(unit,target)<=8+EPS && sight(battle,unit,target).visible);
}

export function settlementsFollowOptions(battle:SettlementsBattle) {
  if(!battle.actorId)return [];
  const source=unitOf(battle,battle.actorId);
  if(!source.position||!conscious(stateOf(battle,source.id))||!ability(source,'V2-525'))return [];
  return activationCandidates(battle,source.teamId).filter(target=>target.id!==source.id&&gap(source,target)<=6+EPS&&sight(battle,source,target).visible);
}

function nextActivation(battle: SettlementsBattle) {
  if (!battle.actorId) return;
  const unit = unitOf(battle, battle.actorId), state = stateOf(battle, unit.id);
  const awards=battle.eyesPeeledQueued?.filter(award=>award.sourceId===unit.id);
  if(awards?.length){
    battle.eyesPeeledQueued=battle.eyesPeeledQueued!.filter(award=>award.sourceId!==unit.id);
    if(conscious(state)&&unit.position){
      battle.eyesPeeled={awards};
      if(settlementsEyesRecipients(battle).length)return;
      delete battle.eyesPeeled;
    }
  }
  const next=settlementsFollowOptions(battle).find(candidate=>candidate.id===battle.followActivationId);
  delete battle.followActivationId;
  state.move = false; state.core = false; state.activated = true; battle.actorId = null;
  delete state.extraCore;
  delete state.motivate;
  if(state.coordination){
    delete state.coordination;
    if(conscious(state)){
      applyStress(battle,unit,1);
      event(battle,`${fighterName(unit)} gains 1 Stress after Field Coordination.`,['V2-536']);
    }
  }
  for(const device of battle.devices.filter(device=>device.operatorId===unit.id&&device.state==='active'))device.armed=true;
  if(next){
    event(battle,`${fighterName(unit)} immediately activates ${fighterName(next)} with On Me.`,['V2-525']);
    activateFighter(battle,next);
    return;
  }
  const other = opponent(battle, unit.teamId);
  battle.turn = activationCandidates(battle, other).length ? other : activationCandidates(battle, unit.teamId).length ? unit.teamId : null;
  if (!battle.turn) endRound(battle);
}

function reactionChoices(battle: SettlementsBattle, trigger: DeployedUnit, targetId?: string) {
  if (trigger.position && battle.devices.some(device=>device.ownerId==='V2-550'&&device.state==='active'&&device.teamId===trigger.teamId&&span(device.position,trigger.position!)<=2.5+EPS))return [];
  return enemies(battle, trigger).filter(unit => {
    if (targetId && unit.id !== targetId) return false;
    if (!settlementsHasAlert(battle,unit.id)||engaged(battle,unit)) return false;
    return !!targetId||sight(battle,unit,trigger).visible;
  }).map(unit => unit.id);
}

export function settlementsWatchOut(battle:SettlementsBattle,targetId:string) {
  const target=unitOf(battle,targetId);
  if(!target.position||stateOf(battle,targetId).health!=='standing')return [];
  return battle.setup.units.filter(unit=>{
    if(unit.id===targetId||unit.teamId!==target.teamId||!unit.position||!ability(unit,'V2-521')||
      gap(unit,target)>12+EPS||!sight(battle,unit,target).visible||engaged(battle,unit))return false;
    const state=stateOf(battle,unit.id);
    return state.health==='standing'&&!state.morale&&!state.capturedBy&&!state.heldBy&&!state.brace&&(state.core||state.alert&&!state.reacted);
  });
}

export function settlementsHasAlert(battle:SettlementsBattle,id:string) {
  const state=stateOf(battle,id);
  return state.alert&&!state.reacted&&state.health==='standing'&&!state.morale&&!state.capturedBy&&!state.holding&&!state.heldBy&&!state.brace;
}

function advanceReaction(battle: SettlementsBattle, continuation: Continuation, attacks: Attack[], charge?: Charge, area?:AreaDeclaration) {
  if(area){
    battle.pending={kind:'areaRoll',actorId:battle.actorId!,declaration:area,attacks};
    return;
  }
  battle.pending = attacks.length ? { kind: 'hit', attacks, endActivation: continuation === 'end', charge } : charge ? { kind: 'charge', charge } : null;
  if (continuation === 'end' && !attacks.length) nextActivation(battle);
}

function openReaction(battle: SettlementsBattle, trigger: DeployedUnit, continuation: Continuation, attacks: Attack[] = [], targetId?: string, charge?: Charge) {
  const candidates = reactionChoices(battle, trigger, targetId);
  if(continuation==='charge'&&targetId&&!candidates.length&&settlementsWatchOut(battle,targetId).length)candidates.push(targetId);
  if (candidates.length) battle.pending = { kind: 'reaction', triggeringId: trigger.id, candidates, then: continuation, attacks, charge };
  else advanceReaction(battle, continuation, attacks, charge);
}

function revealHidden(battle: SettlementsBattle, unit: DeployedUnit) {
  refreshEntanglements(battle);
  const own = stateOf(battle, unit.id);
  if (own.hidden && unit.position && lit(battle, unit.position)) own.hidden = false;
  if (own.hidden && enemies(battle, unit).some(other => gap(unit, other) <= 12 + EPS && sight(battle, other, unit).visible)) own.hidden = false;
  for (const other of enemies(battle, unit)) if (stateOf(battle, other.id).hidden && gap(unit, other) <= 3 + EPS && sight(battle, unit, other).visible) stateOf(battle, other.id).hidden = false;
}

function activateFighter(battle:SettlementsBattle,unit:DeployedUnit) {
  battle.actorId=unit.id;
  const state=stateOf(battle,unit.id);
  state.droneTurn='ready';
  state.moved=false;state.stationaryUsed=false;
  state.brace=false;state.toughness=false;state.taunt=0;state.pivoted=false;
  if(state.coordinationQueued){
    state.coordination='extra-move';
    delete state.coordinationQueued;
    event(battle,`${fighterName(unit)} starts with one extra Move.`,['V2-536']);
  }
  if(state.motivateQueued){
    state.motivate='active';
    delete state.motivateQueued;
    event(battle,`${fighterName(unit)} can convert Move to Core during this activation.`,['V2-342']);
  }
  for(const device of battle.devices.filter(device=>device.operatorId===unit.id&&device.ownerId==='V2-215'&&device.state==='active'))device.state='offline';
  battle.marks=battle.marks.filter(mark=>mark.sourceId!==unit.id);
  if(state.heldBy)battle.pending={kind:'grappleEscape',actorId:unit.id,holderId:state.heldBy};
  else beginActivation(battle,unit);
}

function beginActivation(battle:SettlementsBattle,unit:DeployedUnit) {
  const state=stateOf(battle,unit.id);
  if(state.stunned||state.fireMiss||state.fire!==null){
    state.stunned=false;state.fireMiss=false;
    event(battle,`${fighterName(unit)} misses this activation.`,['V2-498']);
    nextActivation(battle);
    return;
  }
  if(ability(unit,'V2-524')){
    const choices=settlementsRangedChoices(battle,unit.id);
    if(choices.length>1){battle.pending={kind:'planningAhead',actorId:unit.id};return;}
    state.plannedRangedId=choices[0]?.id;
  }
  startActivationActions(battle,unit);
}

function startActivationActions(battle:SettlementsBattle,unit:DeployedUnit) {
  revealHidden(battle,unit);
  event(battle,`${fighterName(unit)} activates.`,['V2-055']);
  openReaction(battle,unit,'begin');
}

function activator(battle: SettlementsBattle, allowMorale = false) {
  if (battle.phase !== 'activation' || !battle.actorId) throw Error('Activate a fighter first.');
  const unit = unitOf(battle, battle.actorId), state = stateOf(battle, unit.id);
  if (!conscious(state) || state.capturedBy || state.heldBy || state.fire!==null || state.brace || (state.morale && !allowMorale)) throw Error('This fighter cannot take that action.');
  return { unit, state };
}

function spendCore(state: FighterState, allowPinned = false) {
  if (!state.core || (!allowPinned && state.health !== 'standing')) throw Error('This action requires an available Core and an eligible fighter.');
  if(state.extraCore)delete state.extraCore;
  else state.core=false;
  state.alert=false;
}

function spendMove(state:FighterState) {
  if(!state.move)throw Error('Move is already spent.');
  if(state.coordination==='extra-move')state.coordination='spent';
  else state.move=false;
  state.alert=false;
}

function successes(dice: StrikeDie[]) { return dice.filter(die => settlementsTest(die.reroll ?? die.face!, die.modifier)); }
function critical(die: StrikeDie) { return (die.reroll ?? die.face) === 20; }
function hits(attack: Attack) { return successes(attack.dice.filter((_, index) => !attack.cancel.includes(index))); }

function cancellationOptions(attack: Attack) {
  const successful = attack.dice.map((die, index) => ({ die, index })).filter(({ die }) => settlementsTest(die.reroll ?? die.face!, die.modifier));
  const defence = successes(attack.defence);
  const normal = successful.filter(item => !critical(item.die));
  const crit = successful.filter(item => critical(item.die));
  return {normal, critical: crit, cancelNormal: Math.min(normal.length, defence.filter(die => !critical(die)).length), cancelCritical: Math.min(crit.length, defence.filter(critical).length)};
}

function afterHit(battle: SettlementsBattle, attacks: Attack[], after: AfterAttack) {
  const bash=attacks.find(attack=>attack.dice.some(die=>tag(weapon(battle,die.weaponId),'V2-237')));
  if(bash){
    const eligible=bash.defence.map((die,index)=>({die,index})).filter(({die})=>die.reroll===undefined&&settlementsTest(die.face!,die.modifier)).map(({index})=>index);
    if(eligible.length&&!bash.defence.some(die=>die.reroll!==undefined)){battle.pending={kind:'bash',attacks,eligible,...after};return;}
  }
  for (const attack of attacks) if (attack.defence.length) {
    const choice = cancellationOptions(attack);
    if ((choice.cancelNormal && choice.cancelNormal < choice.normal.length) || (choice.cancelCritical && choice.cancelCritical < choice.critical.length)) {
      battle.pending = { kind: 'cancellation', attacks, ...after }; return;
    }
    attack.cancel = [...choice.normal.slice(0, choice.cancelNormal), ...choice.critical.slice(0, choice.cancelCritical)].map(die => die.index);
  }
  battle.pending = { kind: 'injury', attacks, ...after };
}

export function settlementsDiceNeeded(battle: SettlementsBattle): number {
  const pending = battle.pending;
  if (!pending) return battle.phase === 'initiative' ? 2 : battle.phase === 'morale'||battle.phase==='fire' ? 1 : 0;
  if(pending.kind==='deviceAttack')return pending.count;
  if (pending.kind === 'hit') return pending.attacks.reduce((count, attack) => count + attack.dice.filter(die => die.face === undefined).length + attack.defence.length, 0);
  if (pending.kind === 'charge') return battle.actorId&&ability(unitOf(battle,battle.actorId),'V2-519')?2:1;
  if (pending.kind === 'grappleEscape') return 2;
  if (pending.kind === 'collision' || pending.kind === 'bash') return 1;
  if (pending.kind === 'fall') return Math.ceil(pending.height/3);
  if (pending.kind === 'machinery') return pending.hazards.reduce((total,hazard)=>total+machineryDiceCount(battle,pending,hazard),0);
  if (pending.kind === 'retraction') return pending.escaped===null?pending.plan.riders.filter(rider=>rider.canRoll).length:0;
  if (pending.kind === 'areaInjury') return pending.targetIds.length * (pending.piercing ? 2 : 1);
  if (pending.kind === 'injury') return pending.attacks.reduce((count,attack)=>
    count+hits(attack).reduce((total,die)=>total+attackInjuryDice(battle,attack,die),0),0);
  return pending.kind === 'reroll' ? pending.eligible.length : 0;
}

function machineryDiceCount(battle:SettlementsBattle,pending:MachineryDecision,hazard:MachineryHazard) {
  if (pending.stage==='escape') return Number(hazard.kind==='crush'&&!hazard.noEscape&&conscious(stateOf(battle,hazard.actorId)));
  if (hazard.kind==='fall') return hazard.height>12 ? 0 : Math.ceil(hazard.height/3);
  return Number(!pending.escaped.includes(hazard.actorId));
}

function applyConveyor(battle:SettlementsBattle, plan:ReturnType<typeof planConveyor>) {
  battle.setup.board=plan.board;
  for (const rider of [...plan.positions,...plan.hazards]) {
    const unit=unitOf(battle,rider.actorId),state=stateOf(battle,rider.actorId);
    unit.position=rider.destination;state.moved=true;state.alert=false;
    if ('kind'in rider&&rider.kind==='fall') state.hidden=false;
  }
  for (const rider of [...plan.positions,...plan.hazards]) revealHidden(battle,unitOf(battle,rider.actorId));
  if (plan.hazards.length) {
    const canEscape=plan.hazards.some(hazard=>hazard.kind==='crush'&&conscious(stateOf(battle,hazard.actorId)));
    battle.pending={kind:'machinery',ownerId:CONVEYOR,stage:canEscape?'escape':'injury',hazards:plan.hazards,escaped:[]};
  }
  return `runs ${plan.distance}″ with ${plan.positions.length+plan.hazards.length} fighters, ${plan.lootCount} loot and ${plan.scatterCount} scatter on`;
}

function retractWithRiders(battle:SettlementsBattle,pending:RetractionDecision,exits:Record<string,string>) {
  const {plan,escaped}=pending;
  const falling=plan.riders.filter(rider=>!escaped?.includes(rider.fall.actorId)).map(rider=>rider.fall);
  const positions=new Map(falling.map(fall=>[fall.actorId,fall.destination]));
  for(const id of escaped??[]){
    const rider=plan.riders.find(rider=>rider.fall.actorId===id)!;
    const exit=plan.exits.find(exit=>exit.id===exits[id]&&rider.exitIds.includes(exit.id));
    if(!exit)throw Error('Choose a legal marked end for every successful escape.');
    positions.set(id,exit.position);
  }
  const config=retractedSpatial(battle,plan.featureId);
  const setup={...battle.setup,units:battle.setup.units.map(unit=>({...unit,position:positions.get(unit.id)??unit.position}))};
  for(const [id,position] of positions)if(positionErrors(setup,config,id,position).length)throw Error('Choose separate unoccupied escape positions.');
  battle.setup.spatial=config;
  for(const [id,position] of positions){
    const unit=unitOf(battle,id),state=stateOf(battle,id);
    unit.position=position;state.moved=true;state.hidden=false;state.alert=false;
    if(escaped?.includes(id))event(battle,`${fighterName(unit)} reaches ${plan.exits.find(exit=>exit.id===exits[id])!.name}.`,[plan.ownerId]);
  }
  battle.pending=falling.length?{kind:'machinery',ownerId:plan.ownerId,stage:'injury',hazards:falling,escaped:[]}:null;
}

function startRetraction(battle:SettlementsBattle,plan:RetractionPlan) {
  const pending:RetractionDecision={kind:'retraction',plan,escaped:null};
  if(plan.riders.some(rider=>rider.canRoll))battle.pending=pending;
  else retractWithRiders(battle,pending,{});
  return 'starts retracting';
}

function applyMachine(battle:SettlementsBattle,plan:MachinePlan) {
  battle.setup.board=plan.board;
  battle.terrainActive[plan.id]=plan.active;
  for(const hazard of plan.hazards){
    const unit=unitOf(battle,hazard.actorId),state=stateOf(battle,hazard.actorId);
    unit.position=hazard.destination;
    state.moved=true;
    state.alert=false;
    state.hidden=false;
    revealHidden(battle,unit);
  }
  if(plan.hazards.length){
    const canEscape=plan.hazards.some(hazard=>!hazard.noEscape&&conscious(stateOf(battle,hazard.actorId)));
    battle.pending={kind:'machinery',ownerId:plan.ownerId,stage:canEscape?'escape':'injury',hazards:plan.hazards,escaped:[]};
  }
  return plan.description;
}

function resolveMachinery(battle:SettlementsBattle,pending:MachineryDecision,dice?:number[]) {
  const faces=roll(battle,Array(settlementsDiceNeeded(battle)).fill(20),dice);
  let index=0;
  if (pending.stage==='escape') {
    for (const hazard of pending.hazards.filter(hazard=>machineryDiceCount(battle,pending,hazard)>0)) {
      const unit=unitOf(battle,hazard.actorId),face=faces[index++];
      const escapes=settlementsTest(face,statCheck(battle,unit,'agi'));
      if(escapes)pending.escaped.push(unit.id);
      event(battle,`${fighterName(unit)} ${escapes?'escapes':'fails to escape'} Crush.`,[pending.ownerId,'V2-176'],[face]);
    }
    pending.stage='injury';
    if(settlementsDiceNeeded(battle)>0)return;
  }

  index=0;
  for (const hazard of pending.hazards) if(hazard.kind==='fall') receiveHits(battle,unitOf(battle,hazard.actorId),1,0);
  for (const hazard of pending.hazards) {
    const unit=unitOf(battle,hazard.actorId), state=stateOf(battle,hazard.actorId);
    const count=machineryDiceCount(battle,pending,hazard), injury=faces.slice(index,index+count);
    index+=count;
    if(hazard.kind==='fall'&&hazard.height>12){
      state.health='out-of-action';unit.position=null;
      event(battle,`${fighterName(unit)} goes Out of Action after a ${hazard.height.toFixed(1)}″ fall.`,[pending.ownerId,'V2-084']);
      continue;
    }
    const wounds=injury.filter(face=>settlementsTest(face,hazard.kind==='crush'?4:0)).length;
    receiveHits(battle,unit,0,wounds,true);
    pinned(battle,unit.id);
    const outcome=hazard.kind==='fall'?`falls ${hazard.height.toFixed(1)}″`:pending.escaped.includes(unit.id)?'clears the machinery':'takes a Crush Injury roll';
    event(battle,`${fighterName(unit)} ${outcome} and loses ${wounds} Wounds.`,[pending.ownerId,hazard.kind==='fall'?'V2-084':'V2-176','V2-114'],injury);
  }
  battle.pending=null;
  if(!checkElimination(battle)&&battle.actorId&&!conscious(stateOf(battle,battle.actorId)))nextActivation(battle);
}

function injuryDice(profile: WeaponProfile) {
  return profile.id===INCAPACITATE.id||tag(profile,'V2-583') ? 0 : tag(profile,'V2-238') ? 2 : 1;
}

function attackInjuryDice(battle:SettlementsBattle,attack:Attack,die:StrikeDie) {
  if(!attack.area)return injuryDice(weapon(battle,die.weaponId));
  return attack.area.effect==='injury'?(attack.area.piercing?2:1):0;
}

export function settlementsAreaOptions(battle: SettlementsBattle, actorId: string) {
  const state = stateOf(battle,actorId);
  const options: {id:string;name:string}[] = Object.entries(AREA_EQUIPMENT).filter(([id]) => state.supplies[id] > 0).map(([id,profile]) => ({id,name:profile.name}));
  for (const instance of state.weapons) {
    const profile = weapon(battle,instance.ownerId);
    const limited = tag(profile,'V2-586');
    if (instance.loaded && (!state.plannedRangedId||state.plannedRangedId===instance.id) &&
      (tag(profile,'V2-247') || tag(profile,'V2-515')) && (!limited || instance.uses < (limited.value ?? 0))) options.push({id:instance.id,name:profile.name});
  }
  return options;
}

function resolveArea(battle:SettlementsBattle,actor:DeployedUnit,state:FighterState,command:AreaDeclaration,replies?:Attack[]) {
  if(!actor.position||!state.core||state.health!=='standing'||!settlementsAttackAvailable(state)||engaged(battle,actor)||
    !settlementsAreaOptions(battle,actor.id).some(option=>option.id===command.itemId))
    throw Error('Choose a loaded area weapon or grenade with Core available while standing and unengaged.');
  const supply = AREA_EQUIPMENT[command.itemId as keyof typeof AREA_EQUIPMENT];
  const equip = supply ? null : equipped(battle,actor,command.itemId);
  const profile = equip?.profile;
  const template = profile && tag(profile,'V2-515');
  const point = command.point, board = battle.setup.board;
  const distance = span(actor.position,point);
  const range = profile && typeof profile.range === 'number' ? profile.range : 8;
  if (![point.x,point.y,point.z].every(Number.isFinite) || point.x < 0 || point.y < 0 || point.x > board.width || point.y > board.depth || point.z < 0 || distance <= EPS || distance - actor.baseDiameter/2 > range + EPS ||
      !forward(actor,{ ...actor, position:point })) throw Error('Choose a point in the forward arc and within range.');
  const origin = { ...actor.position, z:actor.position.z + actor.silhouette / 2 };
  if (!template && (!terrainRay(battle,origin,{...point,z:point.z+.05}) || smokeOnLine(battle.smoke,origin,point).blocked)) throw Error('Choose a visible impact point.');
  const diameter = supply?.diameter ?? (profile && tag(profile,'V2-247')?.value) ?? 3;
  if(!replies&&command.targetId){
    const target=unitOf(battle,command.targetId);
    if(!target.position||span(target.position,point)>EPS)throw Error('Use the declared target’s position as the aim point.');
    const candidates=reactionChoices(battle,actor,target.id);
    if(candidates.length){
      battle.pending={kind:'reaction',triggeringId:actor.id,candidates,then:'exchange',attacks:[],area:command};
      event(battle,`${fighterName(actor)} declares an area attack against ${fighterName(target)}.`,['V2-248','V2-065']);
      return;
    }
  }
  spendCore(state);
  recordAttack(state); state.hidden = false;
  if (supply) state.supplies[command.itemId]--;
  if (equip?.instance) {
    equip.instance.uses++;
    if (profile && tag(profile,'V2-243')) equip.instance.loaded = false;
  }
  const owner = profile?.id ?? command.itemId;
  let center = point, faces: number[] = [];
  if (!template) {
    if (command.dice && (command.dice.length < 1 || command.dice.length > 2)) throw Error('Enter a d20 and, for a miss, a d6 scatter distance.');
    const [face] = roll(battle,[20],command.dice?.slice(0,1));
    faces = [face];
    const hit = settlementsTest(face,actor.stats.dex - state.stress + (state.aimed ? 2 : 0) - (smokeOnLine(battle.smoke,origin,point).cover ? 4 : 0));
    if (!hit) {
      if (command.scatterAngle !== undefined && (!Number.isFinite(command.scatterAngle) || command.scatterAngle < 0 || command.scatterAngle >= 360)) throw Error('Scatter direction must be at least 0 and below 360 degrees.');
      const [scatter] = roll(battle,[6],command.dice?.length === 2 ? command.dice.slice(1) : undefined);
      const direction = (command.scatterAngle ?? roll(battle,[360])[0] - 1) * Math.PI / 180;
      center = { x:point.x + Math.sin(direction)*scatter, y:point.y + Math.cos(direction)*scatter, z:point.z };
      faces.push(scatter);
      event(battle,`Area attack scatters ${scatter}″ to ${center.x.toFixed(2)}, ${center.y.toFixed(2)}.`,['V2-248',owner],faces);
    }
  }
  state.aimed = false;
  let targets: DeployedUnit[];
  if (template) {
    const horizontal = Math.hypot(point.x - origin.x,point.y - origin.y) || 1;
    const edge = { x:origin.x + (point.x-origin.x)/horizontal*actor.baseDiameter/2, y:origin.y + (point.y-origin.y)/horizontal*actor.baseDiameter/2, z:origin.z };
    targets = templateTargets(battle,actor.id,edge,point);
  } else targets = blastTargets(battle,center,diameter);
  const effect=supply?.effect??'injury';
  if(effect!=='smoke')targets=screenAreaTargets(battle,targets);
  event(battle,`${fighterName(actor)} uses ${supply?.name ?? profile?.name}. Affected: ${targets.map(fighterName).join(', ') || 'none'}.`,['V2-248',owner],faces);
  const damage=profile?.damage??1,piercing=!!(profile&&tag(profile,'V2-238'));
  if(effect==='smoke'){
    battle.smoke.push({id:`smoke-${battle.events.length}`,x:center.x,y:center.y,diameter,expires:battle.round});
    if(replies?.length)battle.pending={kind:'hit',attacks:replies};
  }else if(replies?.length){
    const impacts:Attack[]=targets.map(target=>({actorId:actor.id,targetId:target.id,kind:'shoot',defence:[],cancel:[],
      area:{ownerId:owner,effect,piercing},dice:[{weaponId:AREA_IMPACT.id,modifier:0,damage,face:20}]}));
    battle.pending={kind:'hit',attacks:[...replies,...impacts]};
  }else if(effect!=='injury')targets.forEach(unit=>applyAreaCondition(battle,actor,unit,effect));
  else if(targets.length)battle.pending={kind:'areaInjury',ownerId:owner,targetIds:targets.map(unit=>unit.id),damage,piercing};
}

function screenAreaTargets(battle:SettlementsBattle,targets:DeployedUnit[]) {
  const affected=new Map<string,DeployedUnit>();
  for(const target of targets){
    const holding=stateOf(battle,target.id).holding;
    const captive=holding?unitOf(battle,holding):null;
    if(captive?.position){
      affected.set(captive.id,captive);
      event(battle,`${fighterName(target)} shields against the area attack with ${fighterName(captive)}.`,['V2-308','V2-248']);
    }else affected.set(target.id,target);
  }
  return [...affected.values()];
}

function applyAreaCondition(battle:SettlementsBattle,actor:DeployedUnit,unit:DeployedUnit,effect:'stun'|'gas'|'fire'){
  if(effect==='stun'&&unit.teamId!==actor.teamId)stun(battle,unit.id);
  if(effect==='gas'&&!ability(unit,'V2-264'))pinned(battle,unit.id);
  const state=stateOf(battle,unit.id);
  if(effect==='fire'&&state.fire===null){
    state.fire=0;state.alert=false;runFromFire(battle,unit);
  }
}

function runFromFire(battle:SettlementsBattle,unit:DeployedUnit,direction?:number){
  const origin=unit.position;if(!origin)return;
  endGrapple(battle,unit.id);
  if(direction!==undefined&&(!Number.isFinite(direction)||direction<0||direction>=360))throw Error('Fire movement direction must be 0 to under 360 degrees.');
  const board=battle.setup.board,config=battle.setup.spatial??defaultSpatialConfig(board);
  const water=board.structures.filter(structure=>structure.type==='water').map(structure=>terrainPosition(board,structure))
    .filter(center=>terrainRay(battle,{...origin,z:origin.z+1},{...center,z:.1})).sort((a,b)=>span(a,origin)-span(b,origin))[0];
  const angle=water?Math.atan2(water.x-origin.x,water.y-origin.y):(direction??roll(battle,[360])[0]-1)*Math.PI/180;
  for(let step=1;step<=48;step++){
    const point={x:origin.x+Math.sin(angle)*step/8,y:origin.y+Math.cos(angle)*step/8,z:origin.z};
    if(positionErrors(battle.setup,config,unit.id,point).length)break;
    unit.position=point;
    if(point.z===0&&board.structures.some(structure=>structure.type==='water'&&footprintOverlapsStructure(spec(unit),point.x,point.y,structure))){
      stateOf(battle,unit.id).fire=null;break;
    }
  }
  event(battle,`${fighterName(unit)} flees fire to ${unit.position!.x.toFixed(2)}, ${unit.position!.y.toFixed(2)}.${stateOf(battle,unit.id).fire===null?' Water extinguishes it.':''}`,['V2-498']);
}

export function settlementsDeviceOptions(battle:SettlementsBattle, unitId:string) {
  const unit=unitOf(battle,unitId);
  return battle.pack.cards.filter(card=>card.kind==='Deployable'&&ability(unit,card.id));
}

function usableControl(battle:SettlementsBattle, device:BattleDevice) {
  const operator=unitOf(battle,device.operatorId);
  const card=battle.pack.cards.find(card=>card.id===device.ownerId)!;
  return operator.position&&span(operator.position,device.position)-operator.baseDiameter/2<=Number(card.profile.control_range??0)+EPS;
}

export function settlementsDeviceTargets(battle:SettlementsBattle,actorId:string){
  const actor=unitOf(battle,actorId);
  return battle.devices.filter(device=>device.teamId!==actor.teamId&&!device.concealed&&!['destroyed','disarmed'].includes(device.state)&&
    device.ownerId!=='V2-545');
}

const DEVICE_WEAPON_KEYWORDS=new Set(['V2-234','V2-236','V2-238','V2-239','V2-240','V2-243','V2-244','V2-246','V2-456','V2-512','V2-573','V2-581','V2-586']);

function attackDevice(battle:SettlementsBattle,actor:DeployedUnit,state:FighterState,command:Extract<SettlementsCommand,{type:'attackDevice'}>) {
  const device=settlementsDeviceTargets(battle,actor.id).find(item=>item.id===command.deviceId);
  if(!device||!actor.position||!settlementsAttackAvailable(state))throw Error('Choose a revealed enemy device and a remaining attack.');
  const card=battle.pack.cards.find(card=>card.id===device.ownerId)!;
  const target:DeployedUnit={...actor,id:device.id,position:device.position,baseDiameter:Math.max(.25,Number(card.profile.base_mm??0)/25.4),
    baseShape:'circle',baseDepth:undefined,silhouette:device.state==='down'?.08:device.ownerId==='V2-547'?2:1};
  const {profile}=equipped(battle,actor,command.weaponId);
  const ranged=command.mode==='shoot', flying=isAerial(card)&&device.flight;
  if(!settlementsWeapons(battle,actor.id,command.mode).some(item=>item.id===command.weaponId)||profile.range==='thrown'||
    profile.keywords.some(keyword=>!DEVICE_WEAPON_KEYWORDS.has(keyword.id)))throw Error('Choose a supported direct weapon for a device attack.');
  if(ranged&&engaged(battle,actor)||tag(profile,'V2-573')&&state.moved)throw Error('Use a legal attack while clear of engagement or after a stationary activation.');
  const range=ranged?bonusRange(battle,actor,profile):tag(profile,'V2-512')?3:1;
  if(!forward(actor,target)||gap(actor,target)>range+EPS||!ranged&&(flying||device.position.z!==actor.position.z))throw Error('The device is outside reach, range or forward arc.');
  const smoke=smokeOnLine(ability(actor,'V2-264')?[]:battle.smoke,actor.position,device.position);
  const setup={...battle.setup,units:[...battle.setup.units,target]};
  const los=queryVisibility(setup,setup.spatial??defaultSpatialConfig(setup.board),actor.id,target.id,{range:240,origin:'base',target:'silhouette'});
  const bodies=battle.setup.units.filter(unit=>unit.id!==actor.id&&stateOf(battle,unit.id).health==='standing');
  const shields=battle.devices.filter(other=>other.id!==device.id&&other.ownerId==='V2-547'&&other.teamId!==actor.teamId&&other.state==='active')
    .map(other=>({position:other.position,baseDiameter:40/25.4,silhouette:2}));
  const screened=(ray:VisibilityRay)=>shields.some(body=>bodyBlocks(body,ray));
  const clear=los.rays.filter(ray=>ray.clear&&!screened(ray)&&!bodies.some(body=>bodyBlocks(body,ray))).length;
  if(!clear||smoke.blocked)throw Error('The device is obscured.');
  const cover=ranged?Math.max(los.cover,smoke.cover||los.rays.some(screened)?.5:0,1-clear/los.rays.length):0;
  const penalty=cover>=.5?4:cover>0?2:0;
  const modifier=statCheck(battle,actor,ranged?'dex':tag(profile,'V2-234')?'agi':'str')-
    Math.max(0,penalty-(tag(profile,'V2-239')?.value??0))+(state.aimed?2:0)-Number(flying)*2;
  spendCore(state);recordAttack(state);reserveWeapon(battle,actor,command.weaponId);
  state.aimed=false;
  if(!tag(profile,'V2-240'))state.hidden=false;
  if(tag(profile,'V2-573'))state.stationaryUsed=true;
  battle.pending={kind:'deviceAttack',actorId:actor.id,deviceId:device.id,weaponId:profile.id,stage:'hit',count:Number(profile.dice),modifier};
  event(battle,`${fighterName(actor)} attacks ${card.name}.`,['V2-202','V2-220',card.id,profile.id]);
}

function resolveDeviceAttack(battle:SettlementsBattle,pending:Extract<Pending,{kind:'deviceAttack'}>,dice?:number[]){
  const device=battle.devices.find(item=>item.id===pending.deviceId)!;
  const card=battle.pack.cards.find(card=>card.id===device.ownerId)!;
  const profile=weapon(battle,pending.weaponId);
  const faces=roll(battle,Array(pending.count).fill(20),dice);
  if(pending.stage==='hit'){
    let hits=faces.filter(face=>settlementsTest(face,pending.modifier)).length;
    if(device.ownerId==='V2-547'&&device.state==='active'&&hits)hits--;
    event(battle,`${card.name} takes ${hits} effective hits.`,['V2-202',card.id],faces);
    if(hits){
      if(isAerial(card)||['V2-212','V2-551'].includes(card.id))device.state='destroyed';
      else if(Number(card.profile.wounds??0)>0){
        battle.pending={...pending,stage:'injury',count:hits*injuryDice(profile),modifier:profile.damage-device.armour};
        return;
      }else device.state=device.state==='offline'||hits>1?'destroyed':'offline';
    }
  }else{
    const pool=injuryDice(profile);
    let wounds=0;
    for(let i=0;i<faces.length;i+=pool)if(settlementsTest(Math.max(...faces.slice(i,i+pool)),pending.modifier))wounds++;
    if(wounds){
      device.wounds=Math.max(0,device.wounds-wounds);
      if(!device.wounds)device.state=isDrone(card)&&device.state!=='down'?'down':'destroyed';
    }
    event(battle,`${card.name} loses ${wounds} Wounds and is ${device.state}.`,['V2-114','V2-202',card.id],faces);
  }
  battle.pending=null;
}

function runDevice(battle:SettlementsBattle, unit:DeployedUnit, state:FighterState, command:Extract<SettlementsCommand,{type:'device'|'drone'}>) {
  const device=battle.devices.find(item=>item.id===command.id);
  if(!device||['disarmed','destroyed'].includes(device.state)||!unit.position)throw Error('Choose an active or recoverable device.');
  const card=battle.pack.cards.find(card=>card.id===device.ownerId)!;
  if(command.type==='device'){
    if(engaged(battle,unit))throw Error('Device work requires an unengaged fighter.');
    const distance=span(unit.position,device.position)-unit.baseDiameter/2-Number(card.profile.base_mm??0)/50.8;
    const observed=command.operation==='observe';
    if(observed?(!device.concealed||distance>12+EPS||!terrainRay(battle,{...unit.position,z:unit.position.z+1},{...device.position,z:device.position.z+.1})):distance>.02)throw Error(observed?'Observe a concealed visible device within 12 inches.':'The fighter must be in base contact.');
    if(command.operation==='disarm'&&isDrone(card))throw Error('Drone electronics use the drone control and repair rules.');
    if(command.operation==='repair'&&(device.teamId!==unit.teamId||device.state==='active'||device.repaired||isAerial(card)))throw Error('Choose a recoverable friendly device. A ground drone can be repaired once.');
    if(command.operation==='power-up'&&(device.state!=='offline'||!hasDeviceSkill(unit,card)))throw Error('Power-up requires an Offline device and its qualifying skill.');
    if(command.repairPack&&(command.operation!=='repair'||!state.supplies['V2-265']))throw Error('Equip an unused Repair pack and select Repair.');
    spendCore(state);
    const faces=command.repairPack?[]:roll(battle,[20],command.dice);
    const pass=command.repairPack||settlementsTest(faces[0],statCheck(battle,unit,'int'));
    if(command.repairPack)state.supplies['V2-265']--;
    if(command.operation==='repair'&&isDrone(card)){
      device.repaired=true;
      if(!pass)device.state='destroyed';
    }
    if(pass){
      if(observed)device.concealed=false;
      else if(command.operation==='disarm'){device.state='disarmed';device.concealed=false;}
      else {device.state='active';device.wounds=Number(card.profile.wounds??0);if(command.operation==='power-up'){device.operatorId=unit.id;device.teamId=unit.teamId;}}
    } else if(command.operation==='disarm'&&faces[0]===1&&device.armed&&['V2-212','V2-551'].includes(device.ownerId))triggerMine(battle,device,unit,unit.position);
    event(battle,`${fighterName(unit)} ${pass?'passes':'fails'} ${command.operation} for ${card.name}${command.repairPack?' with a Repair pack':''}.`,['V2-202',card.id,...(command.repairPack?['V2-265']:[])],faces);
    return;
  }
  if(!isDrone(card)||device.operatorId!==unit.id||device.state!=='active'||state.droneTurn==='done')throw Error('Choose this fighter’s active drone.');
  if((!state.move||!state.core)&&(state.move||state.core)&&state.droneTurn!=='acting')throw Error('Finish the operator’s remaining action or start the drone before the operator acts.');
  if(state.droneTurn==='ready'){
    if(!usableControl(battle,device)){
      device.state=isAerial(card)?'destroyed':'offline';state.droneTurn='done';
      event(battle,`${card.name} loses control and powers down.`,['V2-220',card.id]);return;
    }
    state.droneTurn='acting';device.usedCore=false;device.usedMove=false;
    battle.marks=battle.marks.filter(mark=>mark.sourceId!==device.id);
  }
  if(command.operation==='end'){state.droneTurn='done';return;}
  const distance=(point:UnitPosition)=>span(device.position,point);
  if(command.operation==='move'||command.operation==='hover'){
    if(device.usedMove)throw Error('The drone has used Move.');
    const point=command.point ?? device.position;
    const bounds=battle.setup.board;
    if(![point.x,point.y,point.z].every(Number.isFinite)||point.x<0||point.y<0||point.x>bounds.width||point.y>bounds.depth||point.z<0)throw Error('Keep the drone within the battlefield.');
    if(command.operation==='hover'&&!isAerial(card))throw Error('Only an aerial drone can change flight mode.');
    if(command.operation==='hover')device.flight=!device.flight;
    if(distance(point)>Number(card.profile.move??0)*(command.operation==='hover'?.5:1)+EPS)throw Error('This move exceeds the drone’s allowance.');
    if(!device.flight&&point.z!==0)throw Error('Ground and hover movement in this build uses the ground surface.');
    if(!terrainRay(battle,{...device.position,z:device.position.z+.2},{...point,z:point.z+.2}))throw Error('Choose a direct route clear of solid geometry.');
    device.position=point;device.usedMove=true;
    event(battle,`${card.name} ${command.operation==='hover'?'changes flight mode':'moves'}.`,['V2-220',card.id]);return;
  }
  if(device.usedCore||!command.targetId)throw Error('Choose a target and an unused Drone Core.');
  const target=unitOf(battle,command.targetId);
  if(!target.position||target.teamId===device.teamId||!conscious(stateOf(battle,target.id)))throw Error('Choose an eligible enemy.');
  const targetRange=distance(target.position)-target.baseDiameter/2-Number(card.profile.base_mm??0)/50.8;
  if(!terrainRay(battle,{...device.position,z:device.position.z+.25},{...target.position,z:target.position.z+target.silhouette/2}))throw Error('Solid terrain blocks the drone’s target.');
  if(command.operation==='mark'&&card.id==='V2-544'){
    if(targetRange>12+EPS)throw Error('Surveillance drone Mark needs a target within 12 inches.');
    const [face]=roll(battle,[20],command.dice),pass=settlementsTest(face,3);
    if(pass){battle.marks=battle.marks.filter(mark=>mark.teamId!==unit.teamId);battle.marks.push({sourceId:device.id,targetId:target.id,teamId:unit.teamId});stateOf(battle,target.id).hidden=false;}
    event(battle,`${card.name} ${pass?'marks':'fails to mark'} ${fighterName(target)}.`,['V2-220',card.id],[face]);
  }else if(command.operation==='shoot'&&card.id==='V2-546'){
    const gun=weapon(battle,'V2-294');
    if(!battle.marks.some(mark=>mark.teamId===unit.teamId&&mark.targetId===target.id)||targetRange>Number(gun.range)+EPS)throw Error('The Gunner drone requires a Marked target in weapon range.');
    if(stateOf(battle,target.id).alert)throw Error('Resolve reaction eligibility against a drone at the table.');
    const faces=roll(battle,Array(Number(gun.dice)).fill(20),command.dice),hits=faces.filter(face=>settlementsTest(face,5)).length;
    if(hits)battle.pending={kind:'areaInjury',ownerId:card.id,targetIds:Array(hits).fill(target.id),damage:gun.damage,piercing:false};
    event(battle,`${card.name} rolls ${hits} hits with its assault turret.`,['V2-220',card.id],faces);
  }else if(command.operation==='ram'&&card.id==='V2-548'){
    if(targetRange>1+EPS||target.position.z!==device.position.z)throw Error('The ram requires melee range on the same level.');
    battle.pending={kind:'areaInjury',ownerId:card.id,targetIds:[target.id],damage:4,piercing:false};
    event(battle,`${card.name} lands one automatic ram hit.`,['V2-220',card.id]);
  }else throw Error('This drone profile uses table adjudication for that operation.');
  device.usedCore=true;
}

function hasDeviceSkill(unit:DeployedUnit, card:RulesPack['cards'][number]) {
  return ability(unit,isDrone(card)?isAerial(card)?'V2-532':'V2-533':'V2-534');
}

function triggerMine(battle:SettlementsBattle,device:BattleDevice,unit:DeployedUnit,point:UnitPosition){
  device.concealed=false;
  if(device.ownerId==='V2-551'&&device.wounds===0){
    device.state='disarmed';event(battle,'A revealed decoy was an X token.',['V2-551']);return;
  }
  const seeker=device.ownerId==='V2-212';
  let center=device.position;
  if(seeker){
    const length=span(center,point);
    if(center.z!==point.z||!terrainRay(battle,{...center,z:center.z+.25},{...point,z:point.z+.25}))throw Error('The Seeker mine has a blocked or vertical pursuit route. Resolve the shortest legal chase at the table.');
    const travel=Math.min(12,Math.max(0,length-1-unit.baseDiameter/2))/(length||1);
    center={x:center.x+(point.x-center.x)*travel,y:center.y+(point.y-center.y)*travel,z:center.z};
  }
  const targets=screenAreaTargets(battle,blastTargets(battle,center,3));
  for(const member of battle.devices.filter(member=>member.ownerId===device.ownerId&&member.operatorId===device.operatorId))member.state='destroyed';
  if(targets.length)battle.pending={kind:'areaInjury',ownerId:device.ownerId,targetIds:targets.map(target=>target.id),damage:seeker?2:1,piercing:false};
  event(battle,`${seeker?'Seeker mine':'Live decoy token'} detonates. Affected: ${targets.map(fighterName).join(', ')||'none'}.`,['V2-202',device.ownerId]);
}

function stepFieldDevices(battle:SettlementsBattle,unit:DeployedUnit,path:UnitPosition[]){
  for(let index=1;index<path.length;index++){
    const from=path[index-1],to=path[index],samples=Math.max(1,Math.ceil(span(from,to)*12));
    for(let step=1;step<=samples;step++){
      const t=step/samples,p={x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t,z:from.z+(to.z-from.z)*t};
      for(const device of battle.devices.filter(device=>device.state==='active'&&device.teamId!==unit.teamId)){
        const distance=span(device.position,p)-unit.baseDiameter/2;
        if(device.concealed&&distance<=2+EPS&&terrainRay(battle,{...p,z:p.z+1},{...device.position,z:device.position.z+.1}))device.concealed=false;
        if(!device.armed||!['V2-212','V2-551'].includes(device.ownerId))continue;
        const radius=device.ownerId==='V2-212'?6:3;
        if(device.ownerId==='V2-212'&&battle.devices.some(field=>field.ownerId==='V2-550'&&field.state==='active'&&field.teamId===unit.teamId&&span(field.position,p)<=2.5))continue;
        if(distance<=radius+EPS&&span(device.position,from)-unit.baseDiameter/2>radius+EPS){
          const finish=unit.position;
          unit.position=p;triggerMine(battle,device,unit,p);
          if(battle.pending)return;
          unit.position=finish;
        }
      }
    }
  }
}

export function settlementsCancellations(battle: SettlementsBattle) {
  if (battle.pending?.kind !== 'cancellation') return null;
  return cancellationOptions(battle.pending.attacks.find(attack => attack.defence.length)!);
}

function measuredTravel(battle: SettlementsBattle, unit: DeployedUnit, destination: UnitPosition, budget: number, ignoreId?:string) {
  const config = terrainForMovement(battle, structuredClone(battle.setup.spatial ?? defaultSpatialConfig(battle.setup.board)));
  config.budget = budget;
  const setup = { ...battle.setup, units: battle.setup.units.map(other => other.id===ignoreId||stateOf(battle, other.id).health === 'down' ? { ...other, position: null } : other) };
  return previewMovement(setup, config, unit.id, destination);
}

function translatedPath(holder:DeployedUnit,captive:DeployedUnit,path:UnitPosition[]) {
  const a=holder.position!,b=captive.position!;
  return path.map(point=>({x:point.x+b.x-a.x,y:point.y+b.y-a.y,z:point.z+b.z-a.z}));
}

function entersMineZone(battle:SettlementsBattle,unit:DeployedUnit,path:UnitPosition[]) {
  return battle.devices.some(device=>device.state==='active'&&device.armed&&device.teamId!==unit.teamId&&['V2-212','V2-551'].includes(device.ownerId)&&
    path.slice(1).some((end,index)=>{
      const start=path[index], dx=end.x-start.x, dy=end.y-start.y, dz=end.z-start.z;
      const t=Math.max(0,Math.min(1,((device.position.x-start.x)*dx+(device.position.y-start.y)*dy+(device.position.z-start.z)*dz)/(dx*dx+dy*dy+dz*dz||1)));
      return span(device.position,{x:start.x+dx*t,y:start.y+dy*t,z:start.z+dz*t})<=unit.baseDiameter/2+(device.ownerId==='V2-212'?6:3)+EPS;
    }));
}

export function settlementsMovePreview(battle: SettlementsBattle, mode: Extract<SettlementsCommand,{type:'move'}>['mode'], destination: UnitPosition) {
  const { unit, state } = activator(battle);
  if (!state.move || state.health !== 'standing' || !unit.position || state.stationaryUsed) throw Error('Movement requires a standing fighter with Move remaining and no Stationary attack this activation.');
  if (mode === 'sneak' && !state.hidden) throw Error('Sneak requires Hidden.');
  if (state.holding&&mode!=='move') throw Error('Use normal Move while holding a captive.');
  if (mode === 'sprint' && ((!state.core && !ability(unit,'V2-331')) || (state.attacked && !ability(unit,'V2-331')) || engaged(battle, unit) || !!state.carrying)) throw Error('Sprint requires its available actions, an empty carry slot and an unengaged fighter.');
  const currentlyEngaged = engaged(battle, unit);
  const heavy = state.weapons.some(item => tag(weapon(battle, item.ownerId), 'V2-456')) && !ability(unit, 'V2-315') && !ability(unit,'V2-500');
  if (mode === 'sprint' && heavy) throw Error('Heavy prevents Sprint.');
  const half = state.carrying&&!ability(unit,'V2-309')&&!ability(unit,'V2-500') || state.holding&&!ability(unit,'V2-309') || mode==='sneak'&&!ability(unit,'V2-330');
  const budget = currentlyEngaged ? 1 : effectiveStat(battle,unit,'move') * (mode === 'sprint' ? 2 : half ? .5 : 1);
  const preview = measuredTravel(battle, unit, destination, budget, state.holding??undefined);
  if (preview.legal) {
    if(state.holding){
      const captive=unitOf(battle,state.holding),path=translatedPath(unit,captive,preview.path);
      const config=terrainForMovement(battle,structuredClone(battle.setup.spatial??defaultSpatialConfig(battle.setup.board)));
      const isolated={...battle.setup,units:battle.setup.units.filter(other=>other.id!==unit.id&&stateOf(battle,other.id).health!=='down')};
      const checked=checkMovementPath(isolated,config,captive,path);
      if(preview.path.some(point=>point.z!==unit.position!.z)||checked.cost>budget+EPS||checked.dangerous||
        entersMineZone(battle,unit,preview.path)||entersMineZone(battle,captive,path)){
        return {...preview,legal:false,errors:['Both fighters need a clear same-level route within the movement allowance. Joint hazards require a table ruling.']};
      }
      preview.cost=Math.max(preview.cost,checked.cost);
    }
    const opponents=enemies(battle,unit).map(other=>({other,reach:engagementReach(battle,unit,other)}))
      .filter(({reach})=>reach>0);
    const inReach=(point:UnitPosition,other:DeployedUnit,reach:number)=>point.z===other.position?.z&&
      gap({...unit,position:point},other)<=reach;
    const existing=new Set(opponents.filter(({other,reach})=>inReach(unit.position!,other,reach+EPS)).map(({other})=>other.id));
    for (const [index, point] of preview.path.entries()) {
      const from = preview.path[Math.max(0, index - 1)], samples = Math.max(1, Math.ceil(span(from, point) * 8));
      for (let sample = 1; sample <= samples; sample++) {
        const t = sample / samples;
        const current = { x: from.x + (point.x - from.x) * t, y: from.y + (point.y - from.y) * t, z: from.z + (point.z - from.z) * t };
        if (opponents.some(({other,reach})=>!existing.has(other.id)&&inReach(current,other,reach-EPS)))
          return {...preview,legal:false,errors:['Only a Charge may enter engagement.']};
      }
    }
    if (currentlyEngaged&&!opponents.some(({other,reach})=>existing.has(other.id)&&inReach(destination,other,reach+EPS)))
      return { ...preview, legal: false, errors: [state.entangledBy?'The Whip keeps its target Entangled within reach.':'Use Disengage to leave the engagement.'] };
  }
  return preview;
}

export const STRUCTURE_COLLISION_DAMAGE=4;

function displaceFromWeapon(battle:SettlementsBattle, actor:DeployedUnit,target:DeployedUnit,profile:WeaponProfile,after:AfterAttack){
  const trait=tag(profile,'V2-513')??tag(profile,'V2-568');
  if(!trait)return;
  displaceDirectly(battle,actor,target,trait.value??0,trait.id,after);
  event(battle,`${fighterName(target)} resolves ${trait.label}.`,[trait.id,'V2-089']);
}

function displaceDirectly(battle:SettlementsBattle, actor:DeployedUnit,target:DeployedUnit,range:number,ownerId:string,after:AfterAttack={}){
  if(!actor.position||!target.position)return;
  const from={...target.position},position=actor.position;
  const distance=Math.hypot(from.x-position.x,from.y-position.y);
  if(!distance)return;
  const pull=ownerId==='V2-568';
  const weaponDisplacement=pull||ownerId==='V2-513';
  const count=Math.max(1,Math.ceil(range*16)),board=battle.setup.board;
  const config=battle.setup.spatial??defaultSpatialConfig(board);
  const path=[from];
  for(let index=1;index<=count;index++){
    const length=index*range/count*(pull?-1:1);
    const point={x:from.x+(from.x-position.x)/distance*length,y:from.y+(from.y-position.y)/distance*length,z:from.z};
    if(point.x<=0||point.y<=0||point.x>=board.width||point.y>=board.depth)break;
    const other=battle.setup.units.find(unit=>unit.id!==target.id&&unit.position&&
      (weaponDisplacement||stateOf(battle,unit.id).health!=='down')&&gap(unit,{...target,position:point})<=EPS);
    if(other){
      pinned(battle,target.id);pinned(battle,other.id);
      if(weaponDisplacement)event(battle,`${fighterName(target)} collides with ${fighterName(other)}. Both are Pinned if conscious. The collision causes no Injury.`,[ownerId,'V2-117']);
      break;
    }
    const issue=positionErrors(battle.setup,config,target.id,point);
    if(issue.length){
      if(issue.some(reason=>reason.includes('surface'))&&point.z>0){
        const landing={...point,z:0};
        if(!positionErrors(battle.setup,config,target.id,landing).length){
          if(point.z>12){stateOf(battle,target.id).health='out-of-action';target.position=null;deed(battle,actor.teamId,'V2-484');}
          else battle.pending={kind:'fall',actorId:target.id,height:point.z,destination:landing};
        }
      } else if(issue.some(reason=>reason.includes('blocked'))){
        if(ownerId==='V2-106'||ownerId==='V2-308')pinned(battle,target.id);
        else battle.pending={kind:'collision',actorId:target.id,ownerId,...after};
      }
      break;
    }
    target.position=point;
    path.push(point);
  }
  if((ownerId==='V2-106'||ownerId==='V2-308')&&!battle.pending&&target.position&&path.length>1)stepFieldDevices(battle,target,path);
}

function groundThrow(battle:SettlementsBattle,actor:DeployedUnit,target:DeployedUnit,direction?:number) {
  const origin=actor.position!;
  const angle=direction===undefined?null:direction*Math.PI/180;
  if((angle!==null&&!Number.isFinite(angle))||origin.z!==0||target.position&&target.position.z!==0)throw Error('The guided Throw requires a same-level ground release and a valid bearing.');
  if(!target.position&&angle===null)throw Error('Choose an away direction for the carried fighter.');
  const start=target.position??{x:origin.x+Math.sin(angle!)*(actor.baseDiameter+target.baseDiameter)/2,
    y:origin.y+Math.cos(angle!)*(actor.baseDiameter+target.baseDiameter)/2,z:origin.z};
  const distance=span(start,origin);
  if(distance<=EPS)throw Error('The thrown fighter needs a distinct starting base.');
  const delta={x:(start.x-origin.x)/distance,y:(start.y-origin.y)/distance};
  const board=battle.setup.board;
  const config=terrainForMovement(battle,structuredClone(battle.setup.spatial??defaultSpatialConfig(board)));
  const geometryOnly={...battle.setup,units:[target]};
  const at=(length:number)=>({x:start.x+delta.x*length,y:start.y+delta.y*length,z:0});
  if(positionErrors(geometryOnly,config,target.id,start).length)throw Error('Choose a clear base position for the thrown casualty.');
  function contact(point:UnitPosition) {
    return battle.setup.units.find(unit=>unit.id!==actor.id&&unit.id!==target.id&&unit.position&&gap(unit,{...target,position:point})<=EPS);
  }
  if(contact(start))throw Error('Choose an unoccupied release point.');
  let end=at(6),hit:DeployedUnit|undefined;
  for(let index=1;index<=96;index++){
    const far=index/16;
    hit=contact(at(far));
    if(!hit)continue;
    let lo=far-1/16,hi=far;
    for(let step=0;step<14;step++){
      const mid=(lo+hi)/2;
      if(contact(at(mid)))hi=mid;else lo=mid;
    }
    end=at(lo);
    break;
  }
  const path=[start,end];
  const route=checkMovementPath(geometryOnly,config,target,path);
  if(!Number.isFinite(route.cost)||route.dangerous||entersMineZone(battle,target,path))throw Error('Throw across a board edge, scenery or active hazard requires a table ruling.');
  if(hit&&(stateOf(battle,hit.id).holding||stateOf(battle,hit.id).heldBy||stateOf(battle,hit.id).carrying))throw Error('Throw into an attached fighter requires a table ruling.');
  return {end,hit};
}

export function startSettlementsBattle(source: BattleSetup, pack: RulesPack, fixture: string, seed: number, roundLimit = 6, variant:SettlementsVariant='baseline'): SettlementsBattle {
  const setup = validateBattleSetup(source);
  if (pack.runtime !== 'settlements' || setup.teamIds.length !== 2 || setup.units.some(unit => !unit.position) ||
      !setup.teamIds.every(id => setup.units.some(unit => unit.teamId === id))) throw Error('This playtest needs two fully placed Settlements crews.');
  if (!Number.isSafeInteger(seed) || seed < 0 || seed > 0xffffffff || !Number.isInteger(roundLimit) || roundLimit < 1 || roundLimit > 30) throw Error('Invalid seed or round limit.');
  if (!setup.board.markers.some(marker => marker.type === 'objective')) throw Error('Add at least one objective marker before using Hold the Block scoring.');
  const fighters = Object.fromEntries(setup.units.map(unit => {
    const weapons: WeaponInstance[] = [], supplies: Record<string, number> = {};
    for (const item of unit.profileSnapshot.loadout ?? []) {
      const card = pack.cards.find(card => settlementsId(card.id) === item.equipmentId);
      if (!card) throw Error(`${fighterName(unit)} is equipped with an item missing from this revision.`);
      if (card.kind === 'Equipment') supplies[card.id] = (supplies[card.id] ?? 0) + item.quantity;
      if (card.kind === 'Weapon') for (let index = 0; index < item.quantity; index++) weapons.push({
        id: `${unit.id}/weapon-${weapons.length + 1}`, ownerId: card.id, loaded: true, uses: 0,
      });
    }
    const tags = unit.profileSnapshot.tags ?? [];
    const state: FighterState = { health: 'standing', morale: null, stress: 0, alert: false, reacted: false, activated: false,
      move: true, core: true, attacked: false, aimed: false, hidden: false, capturedBy: null, downRound: null, revived: false,
      sawCasualty: false, orders: tags.includes('leader') ? 2 : tags.includes('specialist') || tags.includes('veteran') ? 1 : 0,
      ordered: false, pivoted: false, stunned: false, chemStats:[],chemDoses:0,usedSkills:[],droneTurn:'ready',carrying:null,carriedBy:null,holding:null,heldBy:null,entangledBy:null,moved:false,stationaryUsed:false,fire:null,fireMiss:false,poison:null,brace:false,auras:[],toughness:false,taunt:0,weapons,supplies };
    return [unit.id, state];
  }));
  const battle: SettlementsBattle = { schema: 'nexus.settlements_battle', version: 1, pack: structuredClone(pack), fixture,
    diagnostic:variant!=='baseline'||fixture===WORKSHOP_CONTROL||fixture===WORKSHOP_BREAKTHROUGH,variant,attemptId: crypto.randomUUID(), start: structuredClone(setup), setup,
    round: 1, roundLimit, phase: 'initiative', firstChoice: null, firstTeam: null, actorId: null, turn: null, moraleQueue: [],
    fighters, scores: Object.fromEntries(setup.teamIds.map(id => [id, 0])), terrainActive: {},terrainPower:{}, frozenTerminals: [], tableDecisions: 0, smoke: [], deeds:[], withdrawal:null,marks:[],devices:[],loot:[],weaponTokens:[],fireQueue:[],
    winner: null, result: '', pending: null, seed, rng: seed, events: [] };
  for(const unit of setup.units)if(ability(unit,'V2-524'))stateOf(battle,unit.id).plannedRangedId=settlementsRangedChoices(battle,unit.id)[0]?.id;
  if (fixture === 'f02-reaction') battle.fighters[setup.units[1].id].alert = true;
  if(fixture==='area-return-fire')for(const unit of setup.units.slice(1))battle.fighters[unit.id].alert=true;
  if (fixture === 'f03-recovery') {
    const patient = setup.units[1];
    patient.stats.wounds = 0;
    battle.fighters[patient.id].health = 'down';
    battle.fighters[patient.id].downRound = 1;
  }
  return battle;
}

export function settlementsCommand(previous: SettlementsBattle, command: SettlementsCommand): SettlementsBattle {
  if (previous.phase === 'finished') throw Error('The battle has finished.');
  const battle = { ...structuredClone({ ...previous, pack: null, start: null }), pack: previous.pack, start: previous.start };
  refreshEntanglements(battle);
  if(battle.forcedBreak&&!battle.eyesPeeled){
    if(command.type!=='forcedBreak')throw Error('Resolve the immediate Break test first.');
    const {actorId,after}=battle.forcedBreak,unit=unitOf(battle,actorId),state=stateOf(battle,actorId);
    const [face]=roll(battle,[20],command.dice),modifier=unit.stats.nrv-state.stress;
    const pass=settlementsTest(face,modifier);
    if(pass){state.stress=0;state.morale=null;}
    else{
      state.morale=state.stress<=2?'broken':state.stress<=4?'bolting':'bugging-out';
      endGrapple(battle,unit.id);
      state.alert=false;
      if(state.morale==='broken')pinned(battle,unit.id);
    }
    event(battle,`${fighterName(unit)} ${pass?'passes':'fails'} the immediate Break test (${face} + ${modifier}).`,['V2-537','V2-139'],[face]);
    delete battle.forcedBreak;
    afterExchange(battle,after);
    return battle;
  }
  if(battle.eyesPeeled){
    if(command.type!=='eyesAlert')throw Error('Choose an ALERT recipient for Eyes Peeled first.');
    const {awards}=battle.eyesPeeled;
    const recipients=settlementsEyesRecipients(battle);
    const recipient=recipients.find(unit=>unit.id===command.recipientId);
    if(!recipient)throw Error('Select the shooter or a visible conscious friendly within 12 inches who can hold ALERT.');
    stateOf(battle,recipient.id).alert=true;
    event(battle,`${fighterName(recipient)} gains ALERT from Eyes Peeled.`,['V2-523','V2-065']);
    awards.shift();
    if(!awards.length){
      delete battle.eyesPeeled;
      nextActivation(battle);
    }
    return battle;
  }
  if (command.type === 'adjudicate') {
    if (battle.pending) throw Error('Resolve the current reaction, roll or decision before recording a table ruling.');
    const rule = battle.pack.cards.find(card => card.id === command.cardId);
    if (!rule || !command.reason.trim() || command.reason.length > 1000) throw Error('Choose an owning card and record the agreed outcome (up to 1,000 characters).');
    if (command.effects.length>32) throw Error('Record up to 32 effects with one table ruling.');
    if (command.cost !== 'none') {
      const actor = activator(battle, true).state;
      if (command.cost !== 'core') {
        spendMove(actor);
      }
      if (command.cost !== 'move') spendCore(actor, true);
      actor.alert = false;
    }
    const affected = new Set<string>();
    for (const change of command.effects) {
      if (change.kind==='device') {
        const device=battle.devices.find(item=>item.id===change.id);
        if(!device)throw Error('Choose a device on this battlefield.');
        if(change.state!==undefined){
          if(!['active','offline','down','destroyed','disarmed'].includes(change.state))throw Error('Choose a valid device state.');
          device.state=change.state;
          if(change.state==='destroyed'||change.state==='disarmed'){device.armed=false;device.concealed=false;}
        }
        if(change.position){
          const {x,y,z}=change.position,{width,depth}=battle.setup.board;
          if(![x,y,z].every(Number.isFinite)||x<0||y<0||z<0||x>width||y>depth)throw Error('Choose device coordinates within the battlefield.');
          device.position={x,y,z};
        }
        affected.add(battle.pack.cards.find(card=>card.id===device.ownerId)?.name??device.id);
        continue;
      }
      if(change.kind==='feature'){
        const feature=boardFeature(battle.setup.board,change.id);
        if(!feature?.rules||feature.rules.systemId!=='settlements'||typeof change.enabled!=='boolean')throw Error('Choose a linked Settlements board feature.');
        const config=battle.setup.spatial??=defaultSpatialConfig(battle.setup.board);
        if(feature.type==='doorway')config.states[feature.id]={...config.states[feature.id],open:change.enabled};
        else if('w'in feature)setTerrainMarkerActive(battle,feature,change.enabled);
        else config.states[feature.id]={...config.states[feature.id],enabled:change.enabled};
        affected.add(feature.name);
        continue;
      }
      const target=unitOf(battle,change.id),state=stateOf(battle,target.id);
      affected.add(fighterName(target));
      if(change.releaseHold||change.remove)endGrapple(battle,target.id);
      if (change.position) {
        if(state.holding||state.heldBy)throw Error('Queue Release Grapple before manually moving either attached fighter.');
        const config = battle.setup.spatial ?? defaultSpatialConfig(battle.setup.board);
        const issues = positionErrors(battle.setup, config, target.id, change.position);
        if (issues.length) throw Error(issues.join(' '));
        target.position = { ...change.position };
      }
      if (change.stress !== undefined) {
        if (!Number.isInteger(change.stress) || change.stress < 0 || change.stress > (ability(target, 'V2-538') ? 7 : 5)) throw Error('Stress is outside this fighter’s cap.');
        state.stress = change.stress;
      }
      if (change.wounds !== undefined) {
        const maximum = target.profileSnapshot.tags?.includes('leader') ? 4 : 3;
        if (!Number.isInteger(change.wounds) || change.wounds < 0 || change.wounds > maximum) throw Error('Wounds are outside this fighter’s limit.');
        target.stats.wounds = change.wounds;
        if (change.wounds === 0 && conscious(state)) down(battle, target);
        if (change.wounds > 0 && state.health === 'down') { state.health = 'pinned'; state.downRound = null; }
      }
      if (change.pin) pinned(battle, target.id);
      if (change.hidden !== undefined) state.hidden = change.hidden;
      if (change.alert !== undefined) {
        if(change.alert&&(state.holding||state.heldBy))throw Error('Fighters in a Grapple cannot hold ALERT.');
        state.alert = change.alert;
      }
      if (change.poison&&!state.poison&&target.position) advancePoison(battle,target);
      if (change.remove) { target.position = null; state.health = 'out-of-action'; }
    }
    if (command.dice && (command.dice.length > 100 || command.dice.some(die => !Number.isInteger(die) || die < 1 || die > 20))) throw Error('Record up to 100 dice faces between 1 and 20.');
    battle.tableDecisions++;
    event(battle, `Table ruling · ${rule.name}${affected.size ? ` · ${[...affected].join(', ')}` : ''} · ${command.reason.trim()}`, ['V2-174', rule.id], command.dice);
    checkElimination(battle);
    if(battle.phase==='activation'&&battle.actorId&&!conscious(stateOf(battle,battle.actorId)))nextActivation(battle);
    return battle;
  }
  const pending = battle.pending;
  if (pending) {
    if(pending.kind==='areaRoll'){
      if(command.type!=='areaRoll')throw Error('Resolve the declared area attack first.');
      const actor=unitOf(battle,pending.actorId);
      battle.pending=null;
      resolveArea(battle,actor,stateOf(battle,actor.id),{...pending.declaration,dice:command.dice??pending.declaration.dice},pending.attacks);
      return battle;
    }
    if(pending.kind==='shadows'){
      if(command.type!=='shadows')throw Error('Resolve or pass the Return to the Shadows opportunity.');
      const actor=unitOf(battle,pending.candidates.shift()!);
      if(command.destination){
        if(!command.observerId)throw Error('Choose the enemy reference for Heavy cover.');
        retreatToShadows(battle,actor,unitOf(battle,command.observerId),command.destination);
      }
      if(!pending.candidates.length){
        battle.pending=null;
        afterExchange(battle,pending.after);
      }
      return battle;
    }
    if(pending.kind==='riposte'||pending.kind==='bladeFury'){
      if(command.type!==pending.kind)throw Error('Resolve or pass the melee follow-up first.');
      battle.pending=null;
      if((command.type==='riposte'&&!command.weaponIds?.length)||(command.type==='bladeFury'&&!command.targetId)){
        if(pending.kind==='riposte')offerShadows(battle,[pending.targetId,pending.actorId],pending.after);
        else offerShadows(battle,[pending.actorId],pending.after);
        afterExchange(battle,pending.after);
        return battle;
      }
      const actor=unitOf(battle,pending.actorId),state=stateOf(battle,actor.id);
      const ids=command.weaponIds??[];
      if(pending.kind==='bladeFury'&&command.type==='bladeFury'){
        if(!command.targetId||!pending.targets.includes(command.targetId)||!command.destination||!actor.position||
          command.destination.z!==actor.position.z)throw Error('Choose the melee follow-up target and a supported endpoint on the same level.');
        const target=unitOf(battle,command.targetId),distance=pending.step===1?6:3;
        const path=measuredTravel(battle,actor,command.destination,distance);
        if(!path.legal||path.warnings.length||entersMineZone(battle,actor,path.path))throw Error('Choose a clear route within the Blade Fury allowance.');
        actor.position=command.destination;state.moved=true;
        const plan=attackPlan(battle,actor,target,'fight',ids,command.defenceId);
        state.hidden=false;
        if(pending.step===1)state.usedSkills.push('V2-530');
        ids.forEach(id=>reserveWeapon(battle,actor,id));
        battle.pending={kind:'hit',attacks:[{...plan,furyStep:pending.step}],...pending.after};
        event(battle,`${fighterName(actor)} attacks ${fighterName(target)} with Blade Fury.`,['V2-530']);
        return battle;
      }
      if(pending.kind==='riposte'&&command.type==='riposte'){
        const target=unitOf(battle,pending.targetId);
        const plan=attackPlan(battle,actor,target,'fight',ids,command.defenceId);
        ids.forEach(id=>reserveWeapon(battle,actor,id));
        state.hidden=false;
        battle.pending={kind:'hit',attacks:[{...plan,riposte:true}],...pending.after};
        event(battle,`${fighterName(actor)} counters ${fighterName(target)} with Riposte.`,['V2-531']);
      }
      return battle;
    }
    if(pending.kind==='deviceAttack'){
      if(command.type!=='deviceAttackDice')throw Error('Resolve the device attack dice first.');
      resolveDeviceAttack(battle,pending,command.dice);
      return battle;
    }
    if(pending.kind==='planningAhead'){
      if(command.type!=='selectRanged')throw Error('Choose the active ranged weapon for Planning Ahead.');
      const unit=unitOf(battle,pending.actorId);
      const choice=settlementsRangedChoices(battle,unit.id).find(item=>item.id===command.weaponId);
      if(!choice)throw Error('Choose a ranged weapon from this fighter’s loadout.');
      stateOf(battle,unit.id).plannedRangedId=choice.id;
      battle.pending=null;
      event(battle,`${fighterName(unit)} readies ${choice.name} with Planning Ahead.`,['V2-524']);
      startActivationActions(battle,unit);
      return battle;
    }
    if(pending.kind==='retraction'){
      if(pending.escaped===null){
        if(command.type!=='retractionDice')throw Error('Resolve the retracting surface’s escape tests first.');
        const riders=pending.plan.riders.filter(rider=>rider.canRoll);
        const faces=roll(battle,Array(riders.length).fill(20),command.dice);
        pending.escaped=riders.flatMap((rider,index)=>{
          const unit=unitOf(battle,rider.fall.actorId),face=faces[index];
          const pass=settlementsTest(face,statCheck(battle,unit,'agi'));
          event(battle,`${fighterName(unit)} ${pass?'passes':'fails'} the retraction escape test.`,[pending.plan.ownerId,'V2-084'],[face]);
          return pass?[unit.id]:[];
        });
        if(!pending.escaped.length)retractWithRiders(battle,pending,{});
      }else{
        if(command.type!=='retractionExits')throw Error('Choose the ends for the successful escape tests.');
        retractWithRiders(battle,pending,command.exits);
      }
      return battle;
    }
    if(pending.kind==='machinery'){
      if(command.type!=='machineryDice')throw Error('Resolve the pending machinery hazard first.');
      resolveMachinery(battle,pending,command.dice);
      return battle;
    }
    if(pending.kind==='grappleEscape'){
      if(command.type!=='escapeGrapple')throw Error('Resolve the free activation-start Grapple escape.');
      const unit=unitOf(battle,pending.actorId),holder=unitOf(battle,pending.holderId);
      const faces=roll(battle,[20,20],command.dice);
      const pass=settlementsOpposed(faces[0],statCheck(battle,unit,'str'),faces[1],statCheck(battle,holder,'str'));
      battle.pending=null;
      event(battle,`${fighterName(unit)} ${pass?'escapes':'fails to escape'} ${fighterName(holder)}’s Grapple.`,['V2-023','V2-308'],faces);
      if(pass){endGrapple(battle,unit.id);beginActivation(battle,unit);}
      else nextActivation(battle);
      return battle;
    }
    if(pending.kind==='cleave'){
      if(command.type!=='cleave')throw Error('Choose a Cleave target or pass.');
      battle.pending=null;
      if(!command.targetId)return battle;
      if(!pending.targets.includes(command.targetId))throw Error('Cleave requires another enemy in base contact.');
      const actor=unitOf(battle,pending.actorId),target=unitOf(battle,command.targetId);
      const attack=attackPlan(battle,actor,target,'fight',[pending.weapon],command.defenceId);
      reserveWeapon(battle,actor,pending.weapon);
      battle.pending={kind:'hit',attacks:[attack]};
      event(battle,`${fighterName(actor)} starts a free Cleave attack against ${fighterName(target)}.`,['V2-567']);
      return battle;
    }
    if(pending.kind==='collision'){
      if(command.type!=='collisionInjury')throw Error('Resolve the structure collision Injury roll.');
      const target=unitOf(battle,pending.actorId);
      const [face]=roll(battle,[20],command.dice),wound=settlementsTest(face,STRUCTURE_COLLISION_DAMAGE-target.stats.armour);
      receiveHits(battle,target,0,Number(wound),true);
      event(battle,`${fighterName(target)} ${wound?'takes a Wound':'takes no Wound'} from the Damage +${STRUCTURE_COLLISION_DAMAGE} structure collision.`,[pending.ownerId,'V2-114'],[face]);
      battle.pending=null;
      afterExchange(battle,pending);
      return battle;
    }
    if(pending.kind==='fall'){
      if(command.type!=='fallDice')throw Error('Resolve the falling Injury dice.');
      const unit=unitOf(battle,pending.actorId);
      const faces=roll(battle,Array(settlementsDiceNeeded(battle)).fill(20),command.dice);
      const wounds=faces.filter(face=>settlementsTest(face,0)).length;
      unit.position=pending.destination;
      receiveHits(battle,unit,0,wounds);pinned(battle,unit.id);
      event(battle,`${fighterName(unit)} falls ${pending.height.toFixed(1)}″ and loses ${wounds} Wounds.`,['V2-084','V2-114'],faces);
      battle.pending=null;checkElimination(battle);
      if(battle.phase!=='finished'&&battle.actorId&&!conscious(stateOf(battle,battle.actorId)))nextActivation(battle);
      return battle;
    }
    if (pending.kind === 'areaInjury') {
      if (command.type !== 'areaInjury') throw Error('Resolve the pending area Injury.');
      const faces = roll(battle,Array(settlementsDiceNeeded(battle)).fill(20),command.dice);
      const size = pending.piercing ? 2 : 1;
      const actor=battle.actorId?unitOf(battle,battle.actorId):null;
      const eligible=actor&&ability(actor,'V2-523')&&pending.ownerId!=='V2-501'&&
        battle.pack.cards.find(card=>card.id===pending.ownerId)?.kind!=='Deployable';
      const awards:{sourceId:string;defeatedId:string}[]=[];
      for(const id of new Set(pending.targetIds)){
        const unit=unitOf(battle,id), hitDice=pending.targetIds.flatMap((target,index)=>target===id?[faces.slice(index*size,(index+1)*size)]:[]);
        const wounds=hitDice.filter(dice=>settlementsTest(Math.max(...dice),pending.damage-unit.stats.armour)).length;
        const wasUp=conscious(stateOf(battle,id));
        receiveHits(battle,unit,hitDice.length,wounds);
        if(eligible&&actor.teamId!==unit.teamId&&wasUp&&stateOf(battle,id).health==='down')awards.push({sourceId:actor.id,defeatedId:id});
        event(battle,`${fighterName(unit)} loses ${wounds} Wounds from ${hitDice.length} hit${hitDice.length===1?'':'s'}.`,['V2-114','V2-248',pending.ownerId],hitDice.flat());
      }
      battle.pending = null;
      afterExchange(battle,{},awards);
      return battle;
    }
    if (pending.kind === 'charge' && command.type === 'chargeMove') {
      const actor = unitOf(battle, battle.actorId!), target = unitOf(battle, pending.charge.targetId);
      const origin = actor.position!;
      const movement=effectiveStat(battle,actor,'move'),extreme=ability(actor,'V2-519');
      const path = measuredTravel(battle, actor, command.destination, movement+(extreme?12:6));
      if (!path.legal || path.warnings.length) throw Error([...path.errors, ...path.warnings].join(' '));
      if (target.position?.z !== command.destination.z || gap({ ...actor, position: command.destination }, target) > 1 + EPS) throw Error('Choose an endpoint in engagement with the target.');
      const faces = roll(battle, extreme?[6,6]:[6], command.dice);
      const succeeds = path.cost <= movement + faces.reduce((sum,face)=>sum+face,0) + EPS;
      let destination = command.destination;
      if (!succeeds) {
        destination = origin;
        // Search back along the declared path for a legal failed-charge endpoint outside engagement.
        for (const [index, point] of path.path.slice(1).entries()) {
          const from = path.path[index], length = span(from, point);
          for (let step = 1; step <= Math.ceil(length * 4); step++) {
            const t = Math.min(1, step / Math.ceil(length * 4));
            const next = { x: from.x + (point.x - from.x) * t, y: from.y + (point.y - from.y) * t, z: from.z + (point.z - from.z) * t };
            if (gap({ ...actor, position: next }, target) > 1 + EPS && measuredTravel(battle, actor, next, movement).legal) destination = next;
          }
        }
      }
      actor.position = destination;
      actor.facing = (Math.atan2(target.position!.x - destination.x, target.position!.y - destination.y) * 180 / Math.PI + 360) % 360;
      battle.pending = null;
      if (succeeds) {
        const attack = attackPlan(battle, actor, target, 'fight', pending.charge.weaponIds, pending.charge.defenceId);
        const defender=stateOf(battle,target.id);
        if(ability(target,'V2-537')&&!defender.usedSkills.includes('V2-537')){
          attack.aboutToBreak=true;
          defender.usedSkills.push('V2-537');
          for(const die of attack.defence)die.modifier+=stressPenalty(battle,target)+defender.stress;
          event(battle,`${fighterName(target)} reverses Stress for the Charge exchange.`,['V2-537']);
        }
        attack.dice.splice(1, 0, { ...attack.dice[0] });
        for (const id of pending.charge.weaponIds) reserveWeapon(battle, actor, id);
        stateOf(battle, actor.id).aimed = false;
        battle.pending = { kind: 'hit', attacks: [attack] };
      }
      event(battle, `${fighterName(actor)} rolls ${faces.join(' + ')} for Charge and ${succeeds ? 'reaches engagement' : 'stops short'}.`, ['V2-082',...(extreme?['V2-519']:[])], faces);
      return battle;
    }
    if ((command.type === 'reaction' || command.type === 'dive'||command.type==='reactionMove') && pending.kind === 'reaction') {
      const candidate = pending.candidates.shift()!;
      const actor = unitOf(battle, candidate), trigger = unitOf(battle, pending.triggeringId);
      const state=stateOf(battle,candidate);
      if (command.type === 'dive') {
        if (!settlementsHasAlert(battle,candidate)||pending.then !== 'exchange' && pending.then !== 'charge') throw Error('Dive requires ALERT and an incoming shot or Charge.');
        const preview = measuredTravel(battle, actor, command.destination, 3);
        if (!preview.legal || preview.warnings.length) throw Error([...preview.errors, ...preview.warnings].join(' '));
        if(entersMineZone(battle,actor,preview.path)||command.destination.z!==actor.position?.z)throw Error('Use a same-level Dive route clear of armed mines.');
        const penetrating=pending.attacks[0]?.dice.some(die=>tag(weapon(battle,die.weaponId),'V2-585'));
        const before = sight(battle, trigger, actor,penetrating,stateOf(battle,trigger.id).holding??undefined);
        const [face] = roll(battle, [20], command.dice);
        const passed = settlementsTest(face,statCheck(battle,actor,'agi'));
        if (passed){actor.position=command.destination;state.moved=true;revealHidden(battle,actor);}
        state.reacted = true; pinned(battle, actor.id);
        const after = sight(battle, trigger, actor,penetrating,stateOf(battle,trigger.id).holding??undefined);
        const penalty = (cover: number) => cover >= .5 ? 4 : cover > 0 ? 2 : 0;
        pending.attacks = pending.attacks.filter(attack => {
          if(attack.actorId!==trigger.id||attack.targetId!==actor.id)return true;
          for (const die of attack.dice){
            const ignore=tag(weapon(battle,die.weaponId),'V2-239')?.value??0;
            die.modifier+=Math.max(0,penalty(before.cover)-ignore)-Math.max(0,penalty(after.cover)-ignore)-(after.cover>0?2:0);
          }
          return after.visible && attack.dice.every(die => {
            const profile=weapon(battle,die.weaponId);
            return profile.range!=='melee'&&gap(trigger,actor)<=bonusRange(battle,trigger,profile)+EPS;
          });
        });
        event(battle, `${fighterName(actor)} ${passed ? 'Dives' : 'fails to Dive'} and is Pinned.`, ['V2-065'], [face]);
        if(pending.charge&&(!after.visible||gap(trigger,actor)>effectiveStat(battle,trigger,'move')+(ability(trigger,'V2-519')?12:6)+EPS)){
          delete pending.charge;
          event(battle,'The Dive leaves the declared Charge unreachable. Move and Core remain spent.',['V2-065','V2-082']);
        }
      } else if(command.type==='reactionMove'){
        if(!settlementsHasAlert(battle,candidate)||!['begin','end'].includes(pending.then)||engaged(battle,actor)||state.stationaryUsed||state.holding||state.carrying)
          throw Error('Use ALERT for a normal reaction Move while standing and unengaged.');
        const preview=measuredTravel(battle,actor,command.destination,effectiveStat(battle,actor,'move'));
        if(!preview.legal||preview.warnings.length||entersMineZone(battle,actor,preview.path)||enemies(battle,actor).some(enemy=>
          enemy.position?.z===command.destination.z&&gap({...actor,position:command.destination},enemy)<1-EPS))
          throw Error('Choose a clear reaction Move that ends outside engagement and avoids hazards.');
        actor.position=command.destination;state.reacted=true;state.alert=false;state.moved=true;state.hidden=false;
        revealHidden(battle,actor);
        event(battle,`${fighterName(actor)} spends ALERT to Move ${preview.distance.toFixed(2)}″.`,['V2-061','V2-065','V2-078']);
      } else if (command.weaponId) {
        const [attack,...continuing] = shootingPlans(battle,actor,trigger,[command.weaponId],command.interceptionDie);
        if(command.watchOut){
          const helper=pending.then==='charge'?settlementsWatchOut(battle,candidate).find(unit=>unit.id===command.watchOut!.providerId):undefined;
          if(!helper)throw Error('Choose a Watch Out provider with line of sight within 12 inches of the charged fighter.');
          const support=stateOf(battle,helper.id);
          if(command.watchOut.resource==='core')spendCore(support);
          else {
            if(command.watchOut.resource!=='alert'||!settlementsHasAlert(battle,helper.id))throw Error('The Watch Out provider needs available ALERT.');
            support.alert=false;support.reacted=true;
          }
          event(battle,`${fighterName(helper)} spends ${command.watchOut.resource.toUpperCase()} to let ${fighterName(actor)} Shoot with Watch Out!.`,['V2-521','V2-065']);
        }else{
          if(!settlementsHasAlert(battle,candidate))throw Error('This fighter has no eligible ALERT. Choose Watch Out or pass.');
          state.alert=false;state.reacted=true;
          event(battle, `${fighterName(actor)} spends ALERT to ${pending.then === 'exchange' ? 'Return Fire' : 'Shoot'}.`, ['V2-061', 'V2-065']);
        }
        state.aimed = false;
        reserveWeapon(battle, actor, command.weaponId);
        throwInstance(battle,actor,command.weaponId,attack);
        pending.attacks.push(attack,...continuing);
      } else event(battle, `${fighterName(actor)} passes the reaction.`, ['V2-065']);
      if (pending.candidates.length === 0) advanceReaction(battle, pending.then, pending.attacks, pending.charge,pending.area);
      return battle;
    }
    if (pending.kind === 'reaction' || pending.kind === 'charge') throw Error('Resolve the pending reaction or Charge first.');
    const after = { endActivation: pending.endActivation, charge: pending.charge };
    if (command.type === 'hitDice' && pending.kind === 'hit') {
      const faces = roll(battle, Array(settlementsDiceNeeded(battle)).fill(20), command.dice);
      let index = 0;
      for (const attack of pending.attacks) {
        for (const die of [...attack.dice, ...attack.defence]) if (die.face === undefined) die.face = faces[index++];
        event(battle, `${fighterName(unitOf(battle, attack.actorId))} rolls ${attack.dice.map(die => `${die.face}${die.modifier >= 0 ? '+' : ''}${die.modifier}`).join(', ')}${attack.defence.length ? `, defence ${attack.defence.map(die => `${die.face}${die.modifier >= 0 ? '+' : ''}${die.modifier}`).join(', ')}` : ''}.`, [attack.kind === 'fight' ? 'V2-106' : 'V2-097', ...attack.dice.map(die => die.weaponId)], [...attack.dice, ...attack.defence].map(die => die.face!));
      }
      const eligible = pending.attacks.flatMap((attack, attackIndex) => attack.dice.flatMap((die, dieIndex) =>
        !settlementsTest(die.face!, die.modifier) && tag(weapon(battle, die.weaponId), 'V2-231') ? [{ attack: attackIndex, die: dieIndex }] : []));
      if (eligible.length) battle.pending = { kind: 'reroll', attacks: pending.attacks, eligible, ...after };
      else afterHit(battle, pending.attacks, after);
    } else if (command.type === 'reroll' && pending.kind === 'reroll') {
      const keys = command.choices.map(choice => `${choice.attack}:${pending.attacks[choice.attack]?.dice[choice.die]?.weaponId}`);
      if (new Set(keys).size !== keys.length || command.choices.some(choice => !pending.eligible.some(item => item.attack === choice.attack && item.die === choice.die))) throw Error('Reroll at most one missed die per Accurate weapon.');
      const faces = roll(battle, Array(command.choices.length).fill(20), command.dice);
      command.choices.forEach((choice, index) => { pending.attacks[choice.attack].dice[choice.die].reroll = faces[index]; });
      event(battle, faces.length ? `Accurate rerolls ${faces.join(', ')}.` : 'Accurate rerolls declined.', ['V2-231'], faces);
      afterHit(battle, pending.attacks, after);
    } else if(command.type==='bash'&&pending.kind==='bash'){
      if(!pending.eligible.includes(command.die))throw Error('Choose a successful defence die to reroll.');
      const attack=pending.attacks.find(attack=>attack.dice.some(die=>tag(weapon(battle,die.weaponId),'V2-237')))!;
      const [face]=roll(battle,[20],command.dice);attack.defence[command.die].reroll=face;
      event(battle,`Bash forces defence die ${command.die+1} to reroll to ${face}.`,['V2-237'],[face]);
      afterHit(battle,pending.attacks,after);
    } else if (command.type === 'cancelHits' && pending.kind === 'cancellation') {
      const attack = pending.attacks.find(attack => attack.defence.length)!;
      const option = cancellationOptions(attack), ids = new Set(command.dice);
      if (ids.size !== command.dice.length || ids.size !== option.cancelNormal + option.cancelCritical ||
        option.normal.filter(item => ids.has(item.index)).length !== option.cancelNormal || option.critical.filter(item => ids.has(item.index)).length !== option.cancelCritical) throw Error('Cancel the specified number of normal and critical successes separately.');
      attack.cancel = [...ids];
      event(battle, `The defender cancels attack dice ${[...ids].map(index => index + 1).join(', ')}.`, ['V2-106']);
      battle.pending = { kind: 'injury', attacks: pending.attacks, ...after };
    } else if (command.type === 'injuryDice' && pending.kind === 'injury') {
      const faces = roll(battle, Array(settlementsDiceNeeded(battle)).fill(20), command.dice);
      let index = 0;
      const results = pending.attacks.map(attack => {
        const target = unitOf(battle, attack.targetId), hit = hits(attack);
        const wasUp=conscious(stateOf(battle,target.id));
        const details = hit.map(die => {
          const profile=weapon(battle,die.weaponId),dice=faces.slice(index,index+attackInjuryDice(battle,attack,die));
          index+=dice.length;
          const defence=attack.area?0:defenseInjury(battle,target);
          return {dice,profile,wounds:!!dice.length&&settlementsTest(Math.max(...dice),(die.damage??profile.damage)+(die.injury??0)-target.stats.armour-defence)};
        });
        return { attack, target, hit, details,wasUp };
      });
      // Determine both sides' rolls before changing either side's state.
      battle.pending = null;
      const awards:EyesAward[]=[];
      for (const result of results) {
        const { attack, target, hit, details } = result;
        const actor = unitOf(battle,attack.actorId), defender=stateOf(battle,target.id);
        const wounds = details.filter(outcome => outcome.wounds).length;
        const canEarnAlert=attack.kind==='shoot'&&conscious(defender)&&actor.teamId!==target.teamId&&ability(actor,'V2-523');
        if(attack.area){
          const {effect,ownerId}=attack.area;
          if(effect==='injury')receiveHits(battle,target,hit.length,wounds);
          else applyAreaCondition(battle,actor,target,effect);
          if(canEarnAlert&&defender.health==='down')awards.push({sourceId:actor.id,defeatedId:target.id});
          event(battle,`${fighterName(target)} resolves the ${effect} effect from the area attack.`,['V2-248',ownerId],details.flatMap(outcome=>outcome.dice));
          continue;
        }
        if(attack.dice[0]?.weaponId===INCAPACITATE.id){
          if(hit.length){receiveHits(battle,target,1,0);stun(battle,target.id);}
          event(battle,`${fighterName(actor)} ${hit.length?`Stuns ${fighterName(target)}`:`misses ${fighterName(target)}`} with Incapacitate.`,[INCAPACITATE.id,'V2-498']);
          continue;
        }
        const tough = attack.kind==='fight'&&hit.length>0&&wounds===0&&ability(target,'V2-517')&&!defender.usedSkills.includes('V2-517');
        const extra = hit.length>0 ? Number(!!auraProvider(battle,actor,'V2-539'))+(attack.phantom?hit.length-wounds:0) : 0;
        if(tough){defender.toughness=true;defender.usedSkills.push('V2-517');event(battle,`${fighterName(target)} ignores the unwounding melee hit with Tough as Nails.`,['V2-517']);}
        else receiveHits(battle,target,hit.length+extra,wounds,attack.kind === 'fight');
        if (details.some(outcome => tag(outcome.profile,'V2-582'))) stun(battle,target.id);
        else if (!tough&&details.some(outcome => !outcome.wounds&&(tag(outcome.profile,'V2-242')||attack.kind==='shoot'&&ability(actor,'V2-522')))) pinned(battle, target.id);
        if(attack.selfStress)applyStress(battle,actor,attack.selfStress);
        if(canEarnAlert&&defender.health==='down')awards.push({sourceId:actor.id,defeatedId:target.id});
        if(attack.aboutToBreak){
          defender.stress=Math.min(ability(target,'V2-538')?7:5,defender.stress+1);
          if(conscious(defender))battle.forcedBreak={actorId:target.id,after};
        }
        if(attack.thrown&&result.wasUp&&defender.health==='down'&&target.position&&actor.position){
          const length=Math.hypot(actor.position.x-target.position.x,actor.position.y-target.position.y)||1;
          const position={x:target.position.x+(actor.position.x-target.position.x)/length*target.baseDiameter/2,
            y:target.position.y+(actor.position.y-target.position.y)/length*target.baseDiameter/2,z:target.position.z};
          battle.weaponTokens.push({item:attack.thrown,position,originId:actor.id});
          event(battle,`A weapon token is placed at ${fighterName(target)}’s base.`,['V2-514',attack.thrown.ownerId]);
        }
        event(battle, `${fighterName(target)} takes ${hit.length} hit${hit.length === 1 ? '' : 's'} and ${wounds} Injury success${wounds === 1 ? '' : 'es'}. ${details.map(outcome => `${outcome.profile.name} ${outcome.dice.join('/')} + ${outcome.profile.damage} − ${target.stats.armour}`).join(', ')}`, ['V2-114', 'V2-122', ...details.map(outcome => outcome.profile.id)], details.flatMap(outcome => outcome.dice));
      }
      for(const result of results){
        if(result.details.some(outcome=>tag(outcome.profile,'V2-584')))stateOf(battle,result.target.id).entangledBy=result.attack.actorId;
        const forced=result.details.find(entry=>tag(entry.profile,'V2-513')||tag(entry.profile,'V2-568'));
        if(forced&&!battle.pending)displaceFromWeapon(battle,unitOf(battle,result.attack.actorId),result.target,forced.profile,after);
        const cleave=result.details.find(entry=>entry.wounds&&tag(entry.profile,'V2-567'));
        if(cleave&&!battle.pending&&result.wasUp&&stateOf(battle,result.target.id).health==='down'){
          const actor=unitOf(battle,result.attack.actorId),item=stateOf(battle,actor.id).weapons.find(weapon=>weapon.ownerId===cleave.profile.id&&canAttackWith(cleave.profile,weapon));
          const targets=enemies(battle,actor).filter(enemy=>enemy.id!==result.target.id&&gap(actor,enemy)<=EPS&&sight(battle,actor,enemy).visible);
          if(item&&targets.length)battle.pending={kind:'cleave',actorId:actor.id,weapon:item.id,targets:targets.map(target=>target.id)};
        }
        meleeFollowUp(battle,result.attack,result.wasUp&&stateOf(battle,result.target.id).health==='down',result.hit.length,after);
      }
      afterExchange(battle,after,awards);
      return battle;
    } else throw Error('Resolve the pending decision before taking another action.');
    return battle;
  }

  if (command.type === 'initiative' && battle.phase === 'initiative') {
    const faces = roll(battle, [20, 20], command.dice);
    const [left, right] = battle.setup.teamIds;
    const broken = (id: string) => battle.setup.units.filter(unit => unit.teamId === id && stateOf(battle, unit.id).morale === 'broken').length;
    const a = faces[0] - broken(left), b = faces[1] - broken(right);
    battle.firstChoice = a === b ? battle.firstTeam ? opponent(battle, battle.firstTeam) : null : a > b ? left : right;
    if (battle.firstChoice) battle.phase = 'first-choice';
    event(battle, `Initiative totals ${a} and ${b}.${battle.firstChoice ? ' The winning crew chooses first activation.' : ' Round-one tie. Roll again.'}`, ['V2-052'], faces);
  } else if (command.type === 'chooseFirst' && battle.phase === 'first-choice') {
    if (!battle.setup.teamIds.includes(command.teamId)) throw Error('Choose one of the two crews.');
    battle.firstTeam = command.teamId; battle.turn = activationCandidates(battle, command.teamId).length ? command.teamId : opponent(battle, command.teamId); battle.phase = 'activation';
    event(battle, `${battle.setup.content.teams.find(team => team.id === battle.turn)?.name} activates first.`, ['V2-052', 'V2-055']);
    if (!activationCandidates(battle).length) endRound(battle);
  } else if (command.type === 'activate' && battle.phase === 'activation' && !battle.actorId) {
    if (!activationCandidates(battle).some(unit => unit.id === command.actorId)) throw Error('Choose a fighter who still has an activation on the active crew.');
    activateFighter(battle,unitOf(battle,command.actorId));
  } else if (command.type === 'endActivation' && battle.phase === 'activation' && battle.actorId) {
    const unit = unitOf(battle, battle.actorId);
    if(stateOf(battle,unit.id).droneTurn==='acting')throw Error('Finish the drone before ending the paired activation.');
    revealHidden(battle, unit);
    if(command.followId){
      if(!settlementsFollowOptions(battle).some(candidate=>candidate.id===command.followId))throw Error('Choose a visible unactivated friendly within 6 inches for On Me.');
      battle.followActivationId=command.followId;
    }
    event(battle, `${fighterName(unit)} ends their activation.`, ['V2-055']);
    openReaction(battle, unit, 'end');
  } else if(command.type==='fire'&&battle.phase==='fire'){
    const unit=unitOf(battle,command.actorId),state=stateOf(battle,unit.id);
    if(!battle.fireQueue.includes(unit.id)||state.fire===null)throw Error('Choose a fighter with a pending fire check.');
    const [face]=roll(battle,[6],command.dice);
    battle.fireQueue=battle.fireQueue.filter(id=>id!==unit.id);
    if(face>=4)state.fire=null;
    else {
      state.fire++;
      if(state.fire===1){runFromFire(battle,unit,command.direction);if(state.fire!==null)pinned(battle,unit.id);state.fireMiss=true;}
      else if(state.fire===2&&conscious(state)){unit.stats.wounds=0;down(battle,unit);}
      else if(state.fire>=3){endGrapple(battle,unit.id);state.health='unconscious';state.fire=null;unit.position=null;}
    }
    event(battle,`${fighterName(unit)} ${state.fire===null?'clears On Fire':`fails fire check ${state.fire}`}.`,['V2-498'],[face]);
    if(!checkElimination(battle)&&!battle.fireQueue.length)endRoundAfterFire(battle);
  } else if (command.type === 'morale' && battle.phase === 'morale') {
    const task = battle.moraleQueue.find(item => item.id === command.actorId);
    if (!task) throw Error('Choose an eligible Break or Rally test.');
    const unit = unitOf(battle, task.id), state = stateOf(battle, unit.id);
    const [face] = roll(battle, [20], command.dice);
    let stat = effectiveStat(battle,unit,'nrv');
    if (command.providerId) {
      const provider = !task.rally ? commandingPresence(battle,unit.id).find(ally=>ally.id===command.providerId) : null;
      if (!provider) throw Error('Choose a currently eligible Commanding Presence provider for a Break test.');
      stat = effectiveStat(battle,provider,'nrv');
      stateOf(battle,provider.id).usedSkills.push('V2-346');
      event(battle,`${fighterName(unit)} uses ${fighterName(provider)}’s NRV.`,['V2-346']);
    }
    const modifier = stat-stressPenalty(battle,unit,!task.rally), pass = settlementsTest(face, modifier);
    if (pass) { state.stress = 0; state.morale = null; if (task.rally) pinned(battle, unit.id); }
    else if (!task.rally) {
      state.morale = state.stress <= 2 ? 'broken' : state.stress <= 4 ? 'bolting' : 'bugging-out';
      if(state.holding)endGrapple(battle,unit.id);
      state.alert = false;
      if (state.morale === 'broken') pinned(battle, unit.id);
    }
    battle.moraleQueue = battle.moraleQueue.filter(item => item !== task);
    event(battle, `${fighterName(unit)} ${pass ? 'passes' : 'fails'} ${task.rally ? 'Rally' : 'Break'} (${face} + ${modifier}).${state.morale ? ` ${state.morale}.` : ''}`, ['V2-073', task.rally ? 'V2-150' : 'V2-139'], [face]);
    if (!battle.moraleQueue.length) scoreRound(battle);
  } else if (command.type === 'withdraw') {
    if (!battle.setup.teamIds.includes(command.teamId) || (!command.agreed && battle.round <= 2) || battle.withdrawal) throw Error('Before the end of round two, both players must agree to withdrawal.');
    battle.withdrawal = command.teamId;
    if(command.agreed)finish(battle, opponent(battle, command.teamId), 'The opposing crew withdrew.');
    else event(battle,`${battle.setup.content.teams.find(team=>team.id===command.teamId)?.name} declares withdrawal and must leave the board.`,['V2-153']);
  } else {
    const { unit, state } = activator(battle, command.type === 'rally' || command.type === 'flight');
    if(command.type!=='drone'&&state.droneTurn==='acting')throw Error('Finish the drone activation first.');
    if(command.type==='breakthroughExit'){
      if(battle.fixture!==WORKSHOP_BREAKTHROUGH||!unit.position||unit.position.z!==0||Math.abs(unit.position.y-breakthroughEdge(battle,unit.id))>unit.baseDiameter+EPS||
        state.holding||state.carrying||engaged(battle,unit))throw Error('Reach the enemy deployment edge on foot to extract.');
      spendCore(state);
      state.health='evacuated';unit.position=null;
      battle.scores[unit.teamId]+=3;
      event(battle,`${fighterName(unit)} extracts for 3 VP.`,['V2-354','V2-454']);
      if(!checkElimination(battle))nextActivation(battle);
    } else if(command.type==='attackDevice'){
      attackDevice(battle,unit,state,command);
    } else if(command.type==='convertMotivatedMove'){
      if(!state.motivate||state.extraCore||state.health!=='standing')throw Error('Motivate lets a standing fighter convert Move to an available Core.');
      spendMove(state);
      if(state.core)state.extraCore=true;
      else state.core=true;
      event(battle,`${fighterName(unit)} converts Move to Core.`,['V2-342']);
    } else if (command.type === 'move') {
      const preview = settlementsMovePreview(battle, command.mode, command.destination);
      if (!preview.legal) throw Error(preview.errors.join(' '));
      if (preview.warnings.length) throw Error('This route has a hazard requiring table adjudication.');
      if(state.holding){
        const captive=unitOf(battle,state.holding),path=translatedPath(unit,captive,preview.path);
        captive.position=path.at(-1)!;revealHidden(battle,captive);
        stepFieldDevices(battle,captive,path);
      }
      unit.position = { ...command.destination }; spendMove(state);
      state.moved = true;
      if (command.mode === 'sprint' && !ability(unit,'V2-331')) spendCore(state);
      if (command.mode !== 'sneak') state.hidden = false;
      if(command.reloadId){
        const {instance,profile}=equipped(battle,unit,command.reloadId);
        if(!ability(unit,'V2-323')||state.usedSkills.includes('V2-323')||!instance||instance.loaded||typeof profile.range!=='number'||!tag(profile,'V2-243'))throw Error('Speed Loader can reload one unloaded ranged weapon per round while moving.');
        instance.loaded=true;state.usedSkills.push('V2-323');event(battle,`${fighterName(unit)} reloads ${profile.name} while moving.`,['V2-323','V2-243']);
      }
      const last = preview.path.at(-2);
      if (command.facing !== undefined) faceUnit(unit,command.facing);
      else if (last && span(last, command.destination) > EPS) unit.facing = (Math.atan2(command.destination.x - last.x, command.destination.y - last.y) * 180 / Math.PI + 360) % 360;
      revealHidden(battle, unitOf(battle, unit.id));
      event(battle, `${fighterName(unit)} uses ${command.mode} for ${preview.distance.toFixed(2)}″.`, ['V2-007', 'V2-078']);
      stepFieldDevices(battle,unit,preview.path);
    } else if (command.type === 'pivot') {
      if (!state.core || state.pivoted || state.health !== 'standing') throw Error('Pivot once before choosing the Core action.');
      faceUnit(unit,command.facing);
      state.pivoted = true;
      event(battle, `${fighterName(unit)} faces ${command.facing}°.`, ['V2-074']);
    } else if (command.type === 'recover') {
      if (state.health !== 'pinned' || !state.move) throw Error('Recover uses Move to stand up from Pinned.');
      spendMove(state); state.health = 'standing';
      event(battle, `${fighterName(unit)} stands up.`, ['V2-117']);
    } else if (command.type === 'aim' || command.type === 'alert' || command.type === 'hide') {
      if (engaged(battle, unit)) throw Error('The fighter must be unengaged.');
      if(command.type==='alert'&&state.holding)throw Error('A grappler holding a captive cannot gain ALERT.');
      if (command.type === 'hide' && (battle.marks.some(mark=>mark.targetId===unit.id) || unit.position && lit(battle, unit.position) || enemies(battle, unit).some(other => sight(battle, other, unit).visible))) throw Error('An enemy has line of sight, the unit is Marked, or floodlights are active.');
      spendCore(state);
      if (command.type === 'aim') state.aimed = true;
      if (command.type === 'alert') state.alert = true;
      if (command.type === 'hide') state.hidden = true;
      event(battle, `${fighterName(unit)} uses ${command.type.toUpperCase()}.`, [command.type === 'aim' ? 'V2-099' : command.type === 'alert' ? 'V2-061' : 'V2-154']);
    } else if(command.type==='deployBarricade'||command.type==='deployLadder'){
      const owner=command.type==='deployBarricade'?FOLDING_BARRICADE:CLIMBING_GEAR;
      const count=state.fieldTools?.[owner]??0;
      if(!unit.position||engaged(battle,unit)||count>=(state.supplies[owner]??0))throw Error('Use an undeployed copy of this tool while unengaged.');
      spendCore(state);
      if(command.type==='deployBarricade')battle.setup={...battle.setup,...foldingBarricade(battle,unit,command.start,command.end)};
      else battle.setup.spatial=climbingLink(battle,unit,command.destination);
      (state.fieldTools??={})[owner]=count+1;
      event(battle,`${fighterName(unit)} deploys ${battle.pack.cards.find(card=>card.id===owner)!.name}.`,[owner]);
    } else if(command.type==='traverse'){
      if(state.holding)throw Error('Release the captive before attempting guided vertical traversal.');
      if(!unit.position||!state.move||state.health!=='standing'||engaged(battle,unit))throw Error('Traversal requires Move and a standing unengaged fighter.');
      const origin=unit.position,destination=command.destination;
      const height=Math.abs(destination.z-origin.z),horizontal=Math.hypot(destination.x-origin.x,destination.y-origin.y);
      const budget=effectiveStat(battle,unit,'move');
      const config=battle.setup.spatial??defaultSpatialConfig(battle.setup.board);
      const errors=positionErrors(battle.setup,config,unit.id,destination);
      if(errors.length)throw Error(errors.join(' '));
      if(enemies(battle,unit).some(enemy=>gap({...unit,position:destination},enemy)<1-EPS))throw Error('Traversal cannot enter engagement.');
      if(command.mode==='climb'&&(destination.z<=origin.z||horizontal>1+unit.baseDiameter||height+horizontal>budget/2+EPS||
        (state.weapons.some(item=>tag(weapon(battle,item.ownerId),'V2-456'))&&!ability(unit,'V2-315')&&!ability(unit,'V2-500'))))throw Error('Climb to a nearby supporting surface with enough half-speed movement and an eligible loadout.');
      if(command.mode==='jump'&&(height>EPS||horizontal>budget+EPS||horizontal>6+EPS||!terrainRay(battle,{...origin,z:origin.z+.25},{...destination,z:destination.z+.25})))throw Error('Choose a clear gap of at most 6 inches with a same-level landing.');
      if(command.mode==='drop'&&(destination.z>=origin.z||horizontal>1+unit.baseDiameter||height+horizontal>budget+EPS))throw Error('Choose a nearby lower landing within the movement allowance.');
      const test=command.mode==='climb'||(command.mode==='jump'?horizontal>3:height>2);
      const canScale=command.mode==='climb'&&state.weapons.some(item=>tag(weapon(battle,item.ownerId),'V2-580'));
      const faces=test?roll(battle,[20],canScale?command.dice?.slice(0,1):command.dice):[];
      const modifier=statCheck(battle,unit,'agi');
      if(canScale&&!settlementsTest(faces[0],modifier))faces.push(...roll(battle,[20],command.dice?.slice(1).length?command.dice.slice(1):undefined));
      const pass=!test||settlementsTest(faces.at(-1)!,modifier);
      spendMove(state);state.hidden=false;
      if(pass)unit.position=destination;
      else if(command.mode==='drop'||command.mode==='jump'||faces.at(-1)===1){
        const landing=command.mode==='drop'?destination:command.mode==='climb'?origin:{x:(origin.x+destination.x)/2,y:(origin.y+destination.y)/2,z:0};
        const drop=command.mode==='climb'?height/2:command.mode==='jump'?origin.z:height;
        const blocked=positionErrors(battle.setup,config,unit.id,landing);
        if(blocked.length||drop<=0)throw Error('This failed traversal needs an agreed landing or fall outcome. Record it as a table ruling.');
        if(drop>12){state.health='out-of-action';unit.position=null;checkElimination(battle);}
        else battle.pending={kind:'fall',actorId:unit.id,height:drop,destination:landing};
      }
      event(battle,`${fighterName(unit)} ${pass?'completes':'fails'} ${command.mode}.`,['V2-084'],faces);
    } else if (command.type === 'deployDevices') {
      const card = settlementsDeviceOptions(battle,unit.id).find(card=>card.id===command.ownerId);
      if(!card||!hasDeviceSkill(unit,card)||engaged(battle,unit)||!unit.position)throw Error('Equip the device and its qualifying skill before deploying.');
      if(isDrone(card)&&battle.devices.some(device=>device.operatorId===unit.id&&['active','offline','down'].includes(device.state)))throw Error('The operator already has a fielded drone or device.');
      if(!isDrone(card)&&battle.devices.some(device=>device.operatorId===unit.id&&device.ownerId===card.id&&['destroyed','disarmed'].includes(device.state)))throw Error('This physical device is spent for the battle.');
      const maximum=DEVICE_PLACEMENT[card.id]??(isDrone(card)?1:.05);
      const radius=Number(card.profile.base_mm??0)/50.8;
      if(command.positions.length!==(card.id==='V2-551'?3:1)||command.positions.some(point=>![point.x,point.y,point.z].every(Number.isFinite)||point.z!==unit.position!.z||
        point.x<0||point.y<0||point.x>battle.setup.board.width||point.y>battle.setup.board.depth||span(point,unit.position!)-unit.baseDiameter/2-radius>maximum+EPS||
        !terrainRay(battle,{...unit.position!,z:unit.position!.z+.2},{...point,z:point.z+.2})))throw Error('Choose the required number of nearby legal device positions.');
      if(card.id==='V2-551'&&(!Number.isInteger(command.liveToken)||command.liveToken!<0||command.liveToken!>2))throw Error('Record which of the three hidden tokens is live.');
      spendCore(state);const [face]=roll(battle,[20],command.dice),pass=settlementsTest(face,statCheck(battle,unit,'int'));
      if(pass){
        if(!isDrone(card))battle.devices=battle.devices.filter(device=>device.operatorId!==unit.id||isDrone(battle.pack.cards.find(card=>card.id===device.ownerId)!));
        for(const [index,point] of command.positions.entries()) {
          const device=createDevice(card,point,`device-${battle.events.length}-${index}`,unit.id,unit.teamId,unit.facing??0,battle.round);
          if(card.id==='V2-551')device.wounds=Number(command.liveToken===index);
          battle.devices.push(device);
        }
      }
      event(battle,`${fighterName(unit)} ${pass?'deploys':'fails to deploy'} ${card.name}.`,[isDrone(card)?'V2-220':'V2-202',card.id],[face]);
    } else if (command.type === 'device'||command.type === 'drone') {
      runDevice(battle,unit,state,command);
    } else if (command.type === 'antidote') {
      const target=unitOf(battle,command.targetId),other=stateOf(battle,target.id);
      if(!state.supplies['V2-509']||!other.poison||!target.position||target.teamId!==unit.teamId||gap(unit,target)>.02)throw Error('Use an Antidote on yourself or a Poisoned ally in contact.');
      spendCore(state);state.supplies['V2-509']--;other.poison=null;
      event(battle,`${fighterName(unit)} clears ${fighterName(target)}’s Poisoned condition with an Antidote.`,['V2-498','V2-509']);
    } else if (command.type === 'chem') {
      const target=unitOf(battle,command.targetId), other=stateOf(battle,target.id), stat=CHEM_STATS[command.ownerId];
      const doc=command.free && ability(unit,'V2-337') && !state.usedSkills.includes('V2-337') && gap(unit,target)<=6+EPS;
      if (!stat || !state.supplies[command.ownerId] || state.health!=='standing' || engaged(battle,unit) || target.teamId!==unit.teamId ||
        !conscious(other) || (!doc && target.id!==unit.id && gap(unit,target)>EPS) ||
        other.chemDoses>=(ability(unit,'V2-535')?2:1) || other.chemStats.includes(stat))throw Error('Choose an available chem and an eligible recipient for this round.');
      if(doc)state.usedSkills.push('V2-337');else spendCore(state);
      state.supplies[command.ownerId]--;other.chemDoses++;other.chemStats.push(stat);
      event(battle,`${fighterName(target)} gains +4 ${stat.toUpperCase()} for the battle.`,['V2-270',command.ownerId]);
    } else if (command.type === 'skill') {
      const id=command.skillId;
      if(!ability(unit,id)||engaged(battle,unit)||!['V2-311','V2-316','V2-336','V2-340','V2-341','V2-342','V2-343','V2-344','V2-516','V2-536','V2-539'].includes(id))throw Error('Choose an equipped guided skill and an eligible user.');
      if(id==='V2-536'||id==='V2-342'){
        const motivate=id==='V2-342',range=motivate?8:6;
        const targets=command.targetIds.map(id=>unitOf(battle,id));
        if(targets.length!==2||targets[0].id===targets[1].id||targets.some(target=>target.teamId!==unit.teamId||!target.position||
          !conscious(stateOf(battle,target.id))||span(unit.position!,target.position)>range+EPS))throw Error(`Choose two distinct friendlies within ${range} inches.`);
        spendCore(state);
        const faces=motivate?roll(battle,[20],command.dice):undefined;
        const pass=!faces||settlementsTest(faces[0],statCheck(battle,unit,'nrv'));
        if(pass)for(const target of targets)stateOf(battle,target.id)[motivate?'motivateQueued':'coordinationQueued']=true;
        event(battle,`${fighterName(unit)} ${pass?(motivate?'motivates':'coordinates'):'fails to motivate'} ${targets.map(fighterName).join(' and ')}.`,[id],faces);
        return battle;
      }
      if(['V2-311','V2-343','V2-344','V2-516','V2-539'].includes(id)){
        spendCore(state);
        if(id==='V2-311')state.brace=true;
        else{
          const [face]=roll(battle,[20],command.dice);
          if(settlementsTest(face,statCheck(battle,unit,id==='V2-516'?'str':'nrv'))){
            if(id==='V2-516')state.taunt=battle.events.length+1;
            else state.auras=[...state.auras.filter(aura=>aura!==id),id].slice(ability(unit,'V2-541')?-2:-1);
          }
          event(battle,`${fighterName(unit)} rolls ${face} to activate ${battle.pack.cards.find(card=>card.id===id)?.name}.`,[id,'V2-305'],[face]);
          return battle;
        }
        event(battle,`${fighterName(unit)} Braces.`,[id]);return battle;
      }
      const targets=[...new Set(command.targetIds)].map(id=>unitOf(battle,id));
      if(!targets.length||targets.length>(id==='V2-340'||id==='V2-341'?3:1))throw Error('Choose the correct number of skill targets.');
      const mark=id==='V2-316',stabilize=id==='V2-336',groupRally=id==='V2-341';
      const range=mark?24:stabilize?EPS:8;
      if(targets.some(target=>!conscious(stateOf(battle,target.id))||gap(unit,target)>range+EPS||
        (mark?(target.teamId===unit.teamId||!sight(battle,unit,target).visible):target.teamId!==unit.teamId)||
        (groupRally&&stateOf(battle,target.id).morale!=='broken')))throw Error('One or more targets are ineligible for this skill.');
      if(stabilize&&state.usedSkills.includes(id))throw Error('Stabilize has been used this round.');
      spendCore(state);
      state.usedSkills.push(id);
      const [face]=roll(battle,[20],command.dice), pass=settlementsTest(face,statCheck(battle,unit,mark?'dex':stabilize?'int':'nrv',stabilize?4:0));
      if(pass)for(const target of targets){
        const other=stateOf(battle,target.id);
        if(mark){battle.marks=battle.marks.filter(mark=>mark.teamId!==unit.teamId);battle.marks.push({sourceId:unit.id,targetId:target.id,teamId:unit.teamId});other.hidden=false;}
        else if(id==='V2-340')other.stress=Math.max(0,other.stress-2);
        else {other.stress=0;if(groupRally){other.morale=null;pinned(battle,target.id);}}
      }
      event(battle,`${fighterName(unit)} ${pass?'passes':'fails'} ${battle.pack.cards.find(card=>card.id===id)?.name}.`,['V2-305',id],[face]);
    } else if (command.type === 'area') {
      resolveArea(battle,unit,state,command);
    } else if (command.type === 'breach') {
      const door=boardFeature(battle.setup.board,command.doorId);
      if(!door||door.type!=='doorway'||!inContact(battle.setup.board,unit,door)||engaged(battle,unit))throw Error('Breach a doorway in base contact while unengaged.');
      const config=battle.setup.spatial??=defaultSpatialConfig(battle.setup.board);
      if(config.states[door.id]?.destroyed)throw Error('This doorway is already breached.');
      if(command.charge&&!state.supplies['V2-501'])throw Error('Equip an available Breaching charge.');
      const bonus=command.weaponId&&tag(equipped(battle,unit,command.weaponId).profile,'V2-241')?4:0;
      spendCore(state);
      const faces=command.charge?[]:roll(battle,[20],command.dice);
      if(command.charge)state.supplies['V2-501']--;
      const success=command.charge||settlementsTest(faces[0],statCheck(battle,unit,'str',bonus));
      if(success)config.states[door.id]={...config.states[door.id],destroyed:true,open:true,locked:false};
      event(battle,`${fighterName(unit)} ${success?'breaches':'fails to breach'} ${door.name}.`,[command.charge?'V2-501':bonus?'V2-241':'V2-476'],faces);
      if(command.charge){
        const center=terrainPosition(battle.setup.board,door),north=door.side==='north'||door.side==='south';
        const side=(p:UnitPosition)=>north?p.y-center.y:p.x-center.x;
        const targets=screenAreaTargets(battle,enemies(battle,unit,true).filter(enemy=>Math.abs(enemy.position!.z-center.z)<=EPS&&
          side(unit.position!)*side(enemy.position!)<0&&span(enemy.position!,center)-enemy.baseDiameter/2<=2+EPS));
        if(targets.length)battle.pending={kind:'areaInjury',ownerId:'V2-501',targetIds:targets.map(target=>target.id),damage:1,piercing:false};
      }
    } else if(command.type==='hatchTravel'){
      const board=battle.setup.board,hatch=board.markers.find(marker=>marker.id===command.featureId&&marker.rules?.systemId==='settlements'&&marker.rules.cardId===SERVICE_HATCH);
      if(!hatch||!battle.terrainActive[hatch.id])throw Error('Choose an open Service hatch.');
      const ends=hatchEnds(board,hatch);
      if(!ends||!unit.position||unit.position.z!==0||!state.move||state.stationaryUsed||state.health!=='standing'||state.holding||state.carrying||engaged(battle,unit))throw Error('Cross a mapped hatch from ground level with Move available and no attached fighter.');
      const {start,end,length}=ends;
      const first=span(unit.position,start)<=span(unit.position,end),entrance=first?start:end,destination=first?end:start;
      if(span(unit.position,entrance)>unit.baseDiameter/2+.05||length>effectiveStat(battle,unit,'move')/2+EPS)throw Error('Start at a marked end with enough half-speed movement to cross.');
      const config=battle.setup.spatial??defaultSpatialConfig(board);
      if(positionErrors(battle.setup,config,unit.id,destination).length||enemies(battle,unit).some(enemy=>gap({...unit,position:destination},enemy)<1-EPS))throw Error('The Service hatch exit is blocked or engaged.');
      if(entersMineZone(battle,unit,[destination,destination]))throw Error('An armed mine covers the hatch exit. Resolve the exit hazard at the table.');
      unit.position={...destination};spendMove(state);state.hidden=false;state.moved=true;
      revealHidden(battle,unit);
      event(battle,`${fighterName(unit)} crosses ${hatch.name} at half speed.`,[SERVICE_HATCH,'V2-078']);
      stepFieldDevices(battle,unit,[destination,destination]);
    } else if (command.type === 'interact') {
      if (engaged(battle, unit)) throw Error('You cannot operate a control while Engaged.');
      const board = battle.setup.board, feature = boardFeature(board, command.featureId);
      if (!feature?.rules || feature.rules.systemId !== 'settlements') throw Error('Choose a board object bound to a Settlements terrain card.');
      const id = feature.rules.cardId;
      if(id===CONVEYOR&&!('parts'in feature))throw Error('Bind the conveyor to a rectangular platform.');
      if(id===CRANE&&(!('w'in feature)||feature.type!=='poi'))throw Error('Bind the crane to a Point of Interest marker.');
      if(id===COMPACTOR&&!('parts'in feature))throw Error('Bind the compactor to an enclosure.');
      const machine=id===CRANE&&'w'in feature?planCrane(battle,feature,command.crane):
        id===COMPACTOR&&'parts'in feature?planCompactor(battle,feature):null;
      if(machine?.hazards.some(hazard=>{
        const target=unitOf(battle,hazard.actorId);
        return entersMineZone(battle,target,[target.position!,hazard.destination]);
      }))throw Error('A Crush escape crosses an armed mine zone. Record the combined hazards at the table.');
      const conveyor=id===CONVEYOR&&'parts'in feature?planConveyor(battle,feature,command.conveyor):null;
      if(conveyor?.paths.some(path=>entersMineZone(battle,unitOf(battle,path.actorId),path.path)))throw Error('Conveyor riders cross an armed mine zone. Resolve their combined hazards at the table.');
      const retraction=RETRACTABLE.has(id)&&'parts'in feature?planRetraction(battle,feature):null;
      if(retraction?.riders.some(rider=>{
        const unit=unitOf(battle,rider.fall.actorId),origin=unit.position!;
        return [rider.fall.destination,...retraction.exits.filter(exit=>rider.exitIds.includes(exit.id)).map(exit=>exit.position)]
          .some(destination=>entersMineZone(battle,unit,[origin,destination]));
      }))throw Error('A retractable surface escape or fall crosses an armed mine zone. Resolve those hazards at the table.');
      const operate=()=>machine?applyMachine(battle,machine):conveyor?applyConveyor(battle,conveyor):retraction?startRetraction(battle,retraction):operateTerrain(battle,feature,command.destination);
      if (command.terminalId) {
        const terminal = board.markers.find(marker => marker.id === command.terminalId && marker.type === 'terminal');
        if (!terminal || !terrainControls(board, terminal).some(linked => linked.id === feature.id)) throw Error('The terminal lacks a valid link to this feature.');
        if(id!==JUNCTION_BOX&&battle.terrainPower[feature.id]===false)throw Error('This feature has no power. Use its manual control or restore power at the Junction box.');
        if (battle.frozenTerminals.includes(terminal.id)) throw Error('This terminal is Frozen until the End Phase.');
        const reach = ability(unit, 'V2-261') && span(unit.position!, terrainPosition(board, terminal)) - unit.baseDiameter / 2 <= 12 + EPS;
        if (!inContact(board, unit, terminal) && !reach) throw Error('Get into contact with the terminal or use a Hacking kit within 12 inches.');
        if(command.free)throw Error('Smart applies to physical Interact.');
        spendCore(state);
        const [face] = roll(battle, [20], command.dice);
        if (face === 1) battle.frozenTerminals.push(terminal.id);
        if (!settlementsTest(face,statCheck(battle,unit,'int',ability(unit,'V2-332')?4:0))) {
          event(battle, `${fighterName(unit)} fails to hack ${terminal.name}${face === 1 ? '; terminal Frozen' : ''}.`, ['V2-165', id], [face]);
          return battle;
        }
        const outcome = operate();
        event(battle, `${fighterName(unit)} ${outcome} ${feature.name} via ${terminal.name}.`, ['V2-165', id], [face]);
        deed(battle,unit.teamId,'V2-482');
      } else {
        const ends=id===SERVICE_HATCH&&'w'in feature?hatchEnds(board,feature):null;
        const atHatch=ends&&unit.position&&Math.min(span(unit.position,ends.start),span(unit.position,ends.end))<=unit.baseDiameter/2+.05;
        const onPlatform=(id===CONVEYOR||RETRACTABLE.has(id))&&'parts'in feature&&unit.position&&Math.abs(unit.position.z-feature.height)<EPS&&
          inContact(board,{...unit,position:{...unit.position,z:0}},feature);
        if (!atHatch&&!onPlatform&&!inContact(board, unit, feature)) throw Error('Use the physical control in base contact.');
        if(command.free){
          if(!ability(unit,'V2-339')||state.usedSkills.includes('V2-339')||state.health!=='standing')throw Error('Smart grants one free physical Interact per round.');
          state.usedSkills.push('V2-339');state.alert=false;
        }else spendCore(state);
        const faces=retraction||machine?.hazards.length||conveyor&&(conveyor.positions.length||conveyor.hazards.length)?roll(battle,[20],command.dice):undefined;
        if(faces&&!settlementsTest(faces[0],statCheck(battle,unit,'int'))){
          event(battle,`${fighterName(unit)} fails the INT test to operate ${feature.name}.`,['V2-162',id],faces);
          return battle;
        }
        const outcome = operate();
        event(battle, `${fighterName(unit)} ${outcome} ${feature.name}.`, ['V2-162', id,...(command.free?['V2-339']:[])],faces);
        deed(battle,unit.teamId,'V2-482');
      }
    } else if(command.type==='grapple'){
      const target=unitOf(battle,command.targetId),other=stateOf(battle,target.id);
      if(!ability(unit,'V2-308')||state.holding||state.carrying||!enemies(battle,unit).includes(target)||
        unit.position?.z!==target.position?.z||gap(unit,target)>1+EPS||other.holding||other.heldBy||other.carrying||
        !sight(battle,unit,target).visible)throw Error('Grapple needs a visible unattached enemy on the same level within 1 inch and an available Grapple skill.');
      spendCore(state);state.hidden=false;other.hidden=false;
      const faces=roll(battle,[20,20],command.dice);
      const pass=settlementsOpposed(faces[0],statCheck(battle,unit,'str'),faces[1],statCheck(battle,target,'str'));
      if(pass){state.holding=target.id;other.heldBy=unit.id;state.alert=false;other.alert=false;}
      event(battle,`${fighterName(unit)} ${pass?'grapples':'fails to grapple'} ${fighterName(target)}.`,['V2-023','V2-308'],faces);
    } else if(command.type==='releaseGrapple'){
      if(!state.holding)throw Error('This fighter has no captive to release.');
      const captive=unitOf(battle,state.holding);
      endGrapple(battle,unit.id);
      displaceDirectly(battle,unit,captive,3,'V2-308');
      event(battle,`${fighterName(unit)} releases ${fighterName(captive)}.`,['V2-308']);
      checkElimination(battle);
    } else if(command.type==='throwFighter'){
      const targetId=state.holding??state.carrying;
      if(!ability(unit,'V2-310')||!targetId)throw Error('Throw requires its skill and a held or carried fighter.');
      const target=unitOf(battle,targetId),other=stateOf(battle,target.id);
      const plan=groundThrow(battle,unit,target,command.direction);
      spendCore(state);
      const faces=roll(battle,[20],command.dice),pass=settlementsTest(faces[0],statCheck(battle,unit,'str'));
      if(pass){
        if(state.holding)endGrapple(battle,unit.id);
        else {state.carrying=null;other.carriedBy=null;other.capturedBy=null;}
        target.position=plan.end;other.hidden=false;other.alert=false;state.hidden=false;
        if(plan.hit){pinned(battle,target.id);pinned(battle,plan.hit.id);}
        revealHidden(battle,target);revealHidden(battle,unit);
      }
      event(battle,`${fighterName(unit)} ${pass?'throws':'fails to throw'} ${fighterName(target)}${pass&&plan.hit?` into ${fighterName(plan.hit)}`:''}.`,['V2-310'],faces);
    } else if(command.type==='carry'||command.type==='secure'||command.type==='rescue'){
      if(!unit.position||engaged(battle,unit))throw Error('This casualty action needs an unengaged fighter.');
      const target=unitOf(battle,command.targetId),other=stateOf(battle,target.id);
      if(!target.position||gap(unit,target)>.02||target.position.z!==unit.position.z)throw Error('Meet the casualty in base contact.');
      if(command.type==='rescue'){
        if(!other.capturedBy||target.teamId!==unit.teamId)throw Error('Choose a friendly Captured casualty.');
        const escort=unitOf(battle,other.capturedBy);
        if(escort.position&&stateOf(battle,escort.id).health==='standing'&&!stateOf(battle,escort.id).morale&&gap(escort,target)<=1+EPS)throw Error('The conscious escort blocks rescue.');
        spendCore(state);other.capturedBy=null;
        event(battle,`${fighterName(unit)} frees ${fighterName(target)}.`,['V2-134']);
      }else if(command.type==='secure'){
        if(other.health!=='down'||other.capturedBy||target.teamId===unit.teamId)throw Error('Secure requires an uncaptured Down enemy.');
        if(enemies(battle,unit).some(enemy=>stateOf(battle,enemy.id).health==='standing'&&(gap(enemy,unit)<=1+EPS||gap(enemy,target)<=1+EPS)))throw Error('An enemy contests Secure. Record the table outcome for this branch.');
        spendCore(state);other.capturedBy=unit.id;
        event(battle,`${fighterName(unit)} Secures ${fighterName(target)}.`,['V2-134']);
      }else{
        if(other.health!=='down'||state.carrying||state.holding||other.capturedBy&&other.capturedBy!==unit.id)throw Error('Choose a Down casualty and an empty carry slot.');
        spendCore(state);const [face]=roll(battle,[20],command.dice),pass=settlementsTest(face,statCheck(battle,unit,'str'));
        if(pass){state.carrying=target.id;other.carriedBy=unit.id;target.position=null;}
        event(battle,`${fighterName(unit)} ${pass?'lifts':'fails to lift'} ${fighterName(target)}.`,['V2-090'],[face]);
      }
    }else if(command.type==='drop'){
      releaseLoad(battle,unit,command.destination);
      event(battle,`${fighterName(unit)} releases the casualty.`,['V2-090','V2-134']);
    }else if(command.type==='exitBoard'){
      if(!unit.position || (battle.withdrawal!==unit.teamId&&!state.carrying))throw Error('Withdraw or carry a casualty to leave the board.');
      const position=unit.position,board=battle.setup.board,radius=unit.baseDiameter/2;
      const edge=Math.min(position.x,position.y,board.width-position.x,board.depth-position.y);
      if(edge>radius+.02 || position.z!==0)throw Error('Move to base contact with a board edge first.');
      if(state.carrying){
        const load=unitOf(battle,state.carrying),other=stateOf(battle,load.id);
        const crewSide=battle.setup.teamIds.indexOf(unit.teamId);
        if((crewSide===0?position.y:board.depth-position.y)>radius+.02)throw Error('Evacuation and extraction use this crew’s deployment edge.');
        const prisoner=other.capturedBy===unit.id;
        other.health=prisoner?'withdrawn':'evacuated';other.carriedBy=null;load.position=null;state.carrying=null;
        event(battle,`${fighterName(unit)} ${prisoner?'extracts':'evacuates'} ${fighterName(load)}.`,['V2-134','V2-153']);
      }
      if(state.holding)throw Error('Release the captive before leaving the board.');
      state.health='withdrawn';unit.position=null;state.alert=false;
      checkElimination(battle);
      if(battle.phase!=='finished')nextActivation(battle);
    }else if(command.type==='loot'){
      const target=unitOf(battle,command.targetId),other=stateOf(battle,target.id);
      if(!target.position||gap(unit,target)>.02||engaged(battle,unit)||!settlementsLootOptions(battle,target.id).some(item=>item.id===command.itemId))throw Error('Loot an eligible item from a Down casualty in contact.');
      const instance=other.weapons.find(item=>item.id===command.itemId);
      const owner=instance?.ownerId??command.itemId;
      if(instance){
        const newWeapon=weapon(battle,owner),existing=state.weapons.map(item=>weapon(battle,item.ownerId));
        const group=(profile:WeaponProfile)=>typeof profile.range==='number'?'ranged':'melee';
        const set=existing.filter(profile=>group(profile)===group(newWeapon));
        if(existing.some(profile=>tag(profile,'V2-456')||tag(profile,'V2-581')) || existing.length && (tag(newWeapon,'V2-456')||tag(newWeapon,'V2-581')) ||
          group(newWeapon)==='ranged'&&set.length || group(newWeapon)==='melee'&&set.reduce((sum,profile)=>sum+profile.hands,newWeapon.hands)>2)throw Error('The current weapon sets cannot hold this item.');
        state.weapons.push(instance);other.weapons=other.weapons.filter(item=>item!==instance);
      }else{
        const total=Object.values(state.supplies).reduce((sum,qty)=>sum+qty,0);
        if(total>=2)throw Error('The current equipment slots cannot hold this item.');
        other.supplies[owner]--;state.supplies[owner]=(state.supplies[owner]??0)+1;
      }
      spendCore(state);
      event(battle,`${fighterName(unit)} loots ${battle.pack.cards.find(card=>card.id===owner)?.name}.`,['V2-131',owner]);
      battle.loot.push({event:battle.events.length,ownerId:owner,fromId:target.id,toId:unit.id});
    }else if(command.type==='retrieve'){
      const token=battle.weaponTokens.find(token=>token.item.id===command.itemId);
      if(!token||!unit.position||!conscious(state)||state.carrying||engaged(battle,unit)||token.position.z!==unit.position.z||span(unit.position,token.position)>unit.baseDiameter/2+.02)throw Error('Meet the weapon token in base contact with an eligible fighter.');
      const existing=state.weapons.map(item=>weapon(battle,item.ownerId));
      const incoming=weapon(battle,token.item.ownerId);
      if(existing.some(item=>tag(item,'V2-456')||tag(item,'V2-581'))||existing.filter(item=>typeof item.range!=='number').reduce((sum,item)=>sum+item.hands,incoming.hands)>2)throw Error('The melee set has no room for this weapon.');
      state.weapons.push(token.item);battle.weaponTokens=battle.weaponTokens.filter(item=>item!==token);
      event(battle,`${fighterName(unit)} retrieves ${incoming.name}.`,['V2-514',incoming.id]);
    }else if(command.type==='disengage'){
      if(state.holding)throw Error('Release the captive before using Disengage.');
      if(!engaged(battle,unit))throw Error('Disengage starts while Engaged.');
      if(state.entangledBy&&gap(unit,unitOf(battle,state.entangledBy))<=3+EPS)throw Error('Entangle prevents Disengage while within Reach.');
      const move=measuredTravel(battle,unit,command.destination,effectiveStat(battle,unit,'move'));
      if(!move.legal||move.warnings.length)throw Error([...move.errors,...move.warnings].join(' '));
      spendCore(state);
      const [face]=roll(battle,[20],command.dice),pass=settlementsTest(face,statCheck(battle,unit,'agi'));
      if(pass){unit.position=command.destination;state.hidden=false;}
      else if(state.move)spendMove(state);
      event(battle,`${fighterName(unit)} ${pass?'disengages':'fails Disengage. Resolve the free enemy hit before moving using a table ruling'}.`,['V2-093'],[face]);
    } else if (command.type === 'charge') {
      const target = unitOf(battle, command.targetId);
      if (!state.move || !state.core || state.health !== 'standing' || !settlementsAttackAvailable(state) || state.carrying || state.holding || engaged(battle, unit) ||
        !enemies(battle, unit).some(enemy => enemy.id === target.id) || !sight(battle, unit, target).visible || gap(unit, target) > effectiveStat(battle,unit,'move')+(ability(unit,'V2-519')?12:6)+EPS ||
        target.position?.z !== unit.position?.z) throw Error('Charge requires a standing unengaged fighter with both actions and a visible enemy within MOVE + 6 on the same level.');
      const hands = command.weaponIds.map(id => equipped(battle, unit, id).profile);
      if (!hands.length || hands.length > 2 || new Set(command.weaponIds).size !== hands.length ||
        hands.some(profile => typeof profile.range === 'number'&&(!ability(unit,'V2-554')||profile.hands!==1) || !canAttackWith(profile)) ||
        (hands.length > 1 && hands.some(profile => profile.hands !== 1))) throw Error('Choose eligible melee weapons before declaring the Charge.');
      const defender = settlementsWeapons(battle, target.id, 'defend');
      if (defender.length > 1 && !defender.some(option => option.id === command.defenceId)) throw Error('Choose the defender’s weapon before the Charge.');
      spendCore(state);spendMove(state);recordAttack(state);state.hidden = false;
      event(battle, `${fighterName(unit)} declares a Charge against ${fighterName(target)}.`, ['V2-082']);
      openReaction(battle, unit, 'charge', [], target.id, { targetId: target.id, weaponIds: command.weaponIds, defenceId: command.defenceId });
    } else if (command.type === 'flight') {
      if (state.morale !== 'bolting' && state.morale !== 'bugging-out') throw Error('This fighter does not face forced flight.');
      if (engaged(battle, unit)) throw Error('Forced flight from engagement needs a table-resolved free exchange before moving.');
      const preview = measuredTravel(battle, unit, command.destination, unit.stats.move * 2);
      if (!preview.legal || preview.warnings.length) throw Error([...preview.errors, ...preview.warnings].join(' '));
      const edge = (point: UnitPosition) => distanceToBoardEdge(battle,unit,point);
      if (state.morale === 'bugging-out' && edge(command.destination) >= edge(unit.position!) - EPS) throw Error('Choose a safe path towards a reachable board edge.');
      if (state.morale === 'bolting' && enemies(battle, unit).some(enemy => sight(battle, enemy, { ...unit, position: command.destination }).visible)) throw Error('Bolting must end outside enemy line of sight in this fixture.');
      unit.position = command.destination;
      if (state.morale === 'bugging-out' && edge(command.destination) <= EPS) { state.health = 'withdrawn'; unit.position = null; }
      state.move = false; state.core = false; state.alert = false; state.hidden = false;
      event(battle, `${fighterName(unit)} resolves forced flight${state.health === 'withdrawn' ? ' and leaves the board' : ''}.`, ['V2-139']);
      checkElimination(battle);
      if (battle.phase !== 'finished') nextActivation(battle);
    } else if(command.type==='shove'){
      const target=unitOf(battle,command.targetId);
      if(!settlementsAttackAvailable(state)||!enemies(battle,unit).includes(target)||unit.position?.z!==target.position?.z||gap(unit,target)>1+EPS||
        !(sight(battle,unit,target).visible||sight(battle,target,unit).visible))throw Error('Shove requires an engaged enemy and an unused attack.');
      if(stateOf(battle,target.id).heldBy||stateOf(battle,target.id).holding)throw Error('Shoving a grappled pair requires a table ruling.');
      spendCore(state);recordAttack(state);state.hidden=false;
      const faces=roll(battle,[20,20],command.dice);
      const pass=settlementsOpposed(faces[0],statCheck(battle,unit,'str'),faces[1],statCheck(battle,target,'str'));
      event(battle,`${fighterName(unit)} ${pass?'shoves':'fails to shove'} ${fighterName(target)}.`,['V2-023','V2-106'],faces);
      if(pass)displaceDirectly(battle,unit,target,2,'V2-106');
      checkElimination(battle);
    } else if (command.type === 'attack') {
      if (!settlementsAttackAvailable(state)) throw Error('The fighter has no attacks remaining this activation.');
      const target = unitOf(battle, command.targetId);
      const rage=command.rage??0,implode=command.implode??0;
      if(!Number.isInteger(rage)||rage<0||rage>3||rage>0&&(command.kind!=='fight'||!ability(unit,'V2-313'))||
        !Number.isInteger(implode)||implode<0||implode>Math.floor(state.stress/2)||implode>0&&(command.kind!=='fight'||!ability(unit,'V2-538')||state.usedSkills.includes('V2-538')))throw Error('This Rage or Implode choice is ineligible.');
      if(implode){state.stress-=implode;state.usedSkills.push('V2-538');}
      const attacks=command.kind==='shoot'?shootingPlans(battle,unit,target,command.weaponIds,command.interceptionDie):
        [attackPlan(battle,unit,target,'fight',command.weaponIds,command.defenceId)];
      const plan=attacks[0];
      const usingSkill=command.weaponIds[0]===INCAPACITATE.id;
      if(rage||implode){
        const primary=plan.dice[0].weaponId;
        for(const die of plan.dice){die.modifier+=implode;die.injury=(die.injury??0)+implode;if(die.weaponId===primary)die.damage=Math.min(6,weapon(battle,die.weaponId).damage+rage);}
        plan.selfStress=rage;
        event(battle,`${fighterName(unit)} commits Rage ${rage} and Implode ${implode}.`,[...(rage?['V2-313']:[]),...(implode?['V2-538']:[])]);
      }
      spendCore(state); recordAttack(state); state.aimed = false;
      if (!plan.dice.every(die => tag(weapon(battle, die.weaponId), 'V2-240'))) {
        if(!usingSkill&&command.kind==='shoot'&&state.hidden&&ability(unit,'V2-326')&&!state.usedSkills.includes('V2-326'))state.usedSkills.push('V2-326');
        else state.hidden = false;
      }
      if(!usingSkill)command.weaponIds.forEach(id => reserveWeapon(battle, unit, id));
      if(!usingSkill&&command.kind==='shoot'&&command.weaponIds.length===1)throwInstance(battle,unit,command.weaponIds[0],plan);
      if(plan.dice.some(die=>tag(weapon(battle,die.weaponId),'V2-573')))state.stationaryUsed=true;
      event(battle, `${fighterName(unit)} declares ${usingSkill?'Incapacitate':command.kind} against ${fighterName(target)}.`, [command.kind === 'shoot' ? 'V2-097' : 'V2-106',...(usingSkill?[INCAPACITATE.id]:[])]);
      if (command.kind === 'shoot') openReaction(battle, unit, 'exchange', attacks, target.id);
      else battle.pending = { kind: 'hit', attacks: [plan] };
    } else if (command.type === 'rally' || command.type === 'observe' || command.type === 'revive') {
      const target = unitOf(battle, command.targetId), other = stateOf(battle, target.id), same = target.id === unit.id;
      if (command.type === 'observe') {
        if (target.teamId === unit.teamId || !other.hidden || gap(unit, target) > 12 + EPS || !sight(battle, unit, target).visible || engaged(battle, unit)) throw Error('Observe needs a visible Hidden enemy within 12 inches.');
        spendCore(state); const [face] = roll(battle, [20], command.dice), pass = settlementsTest(face,statCheck(battle,unit,'int'));
        if (pass) other.hidden = false;
        event(battle, `${fighterName(unit)} ${pass ? 'reveals' : 'fails to reveal'} ${fighterName(target)}.`, ['V2-154', 'V2-017'], [face]);
      } else if (command.type === 'revive') {
        if (other.health !== 'down' || other.revived || other.capturedBy || target.teamId !== unit.teamId ||
          gap(unit, target) > EPS || engaged(battle, unit) || !state.supplies['V2-257']) throw Error('Revive needs an unengaged medic in contact with an eligible Down ally and a Medkit.');
        spendCore(state); state.supplies['V2-257']--; other.revived = true; other.morale = null; other.stress = ability(unit,'V2-336')?0:2;
        target.stats.wounds = 1; other.health = 'pinned'; other.downRound = null;
        event(battle, `${fighterName(unit)} revives ${fighterName(target)}.`, ['V2-126', 'V2-257']);
        deed(battle,unit.teamId,'V2-483');
      } else {
        if (target.teamId !== unit.teamId || !conscious(other) || (!same && (gap(unit, target) > 3 + EPS || !sight(battle, unit, target).visible || engaged(battle, unit) || state.health !== 'standing' || state.morale)) ||
          (same && state.morale && state.morale !== 'broken')) throw Error('Choose an eligible Rally target.');
        spendCore(state, same);
        const [face] = roll(battle, [20], command.dice), pass = settlementsTest(face,statCheck(battle,target,'nrv'));
        if (pass) { other.stress = 0; other.morale = null; pinned(battle, target.id); }
        event(battle, `${fighterName(target)} ${pass ? 'passes' : 'fails'} Rally.`, ['V2-150'], [face]);
      }
    } else if (command.type === 'reload') {
      const { instance, profile } = equipped(battle, unit, command.weaponId);
      if (!instance || instance.loaded || !tag(profile, 'V2-243') || engaged(battle, unit)) throw Error('Select an unloaded Reload weapon while unengaged.');
      spendCore(state); instance.loaded = true;
      event(battle, `${fighterName(unit)} reloads ${profile.name}.`, ['V2-243']);
    } else if (command.type === 'order') {
      const issuer = unitOf(battle, command.issuerId), target = unitOf(battle, command.targetId);
      const leader = stateOf(battle, issuer.id), other = stateOf(battle, target.id);
      if (issuer.teamId !== unit.teamId || target.teamId !== unit.teamId || issuer.id === target.id || !leader.orders ||
        !conscious(leader) || leader.capturedBy || other.ordered || !conscious(other) || other.holding||other.heldBy||
        gap(issuer, target) > 12 + EPS || !sight(battle, issuer, target).visible) throw Error('Order needs a conscious issuer and a visible eligible ally within 12 inches.');
      leader.orders--; other.ordered = true; other.alert = true;
      event(battle, `${fighterName(issuer)} gives ${fighterName(target)} ALERT.`, ['V2-485']);
    } else throw Error('This command is unavailable at the current boundary.');
  }
  return battle;
}

export function parseSettlementsBattle(raw: string): SettlementsBattle {
  if (new TextEncoder().encode(raw).length > 8_000_000) throw Error('Choose a Settlements battle under 8 MB.');
  let saved: SettlementsBattle;
  try { saved = JSON.parse(raw) as SettlementsBattle; }
  catch { throw Error('That file is not valid JSON.'); }
  if (saved?.schema !== 'nexus.settlements_battle' || saved.version !== 1) throw Error('Expected a Settlements battle version 1.');
  const pack = parseRulesPack(JSON.stringify(saved.pack));
  if(!saved.fighters||!Array.isArray(saved.setup?.units))throw Error('The save has invalid fighters or setup data.');
  const downPositions=new Map(saved.setup.units.filter(unit=>saved.fighters[unit.id]?.health==='down'&&unit.position).map(unit=>[unit.id,unit.position!]));
  const setup=validateBattleSetup({...saved.setup,units:saved.setup.units.map(unit=>downPositions.has(unit.id)?{...unit,position:null}:unit)}),start=validateBattleSetup(saved.start);
  for(const unit of setup.units){
    const position=downPositions.get(unit.id);
    if(position){
      const isolated={...setup,units:[unit]};
      if(positionErrors(isolated,setup.spatial??defaultSpatialConfig(setup.board),unit.id,position).length)throw Error('A Down casualty has an invalid board position.');
      unit.position=position;
    }
  }
  if (pack.runtime !== 'settlements' || setup.id !== start.id || !saved.fighters || !Array.isArray(saved.events) || !Array.isArray(saved.moraleQueue) ||
      !['initiative', 'first-choice', 'activation', 'fire', 'morale', 'finished'].includes(saved.phase) || !Number.isInteger(saved.round) || saved.round < 1 ||
      !Number.isInteger(saved.roundLimit) || saved.round > saved.roundLimit || !Number.isInteger(saved.rng) || saved.rng < 0 || saved.rng > 0xffffffff ||
      setup.units.some(unit => !saved.fighters[unit.id] || !Array.isArray(saved.fighters[unit.id].weapons)) ||
      (saved.actorId && !saved.fighters[saved.actorId])) throw Error('The save has invalid rules, fighters, round or decision data.');
  const ids=new Set(setup.units.map(unit=>unit.id));
  const teamIds=new Set(setup.teamIds);
  const validHealth=['standing','pinned','down','unconscious','withdrawn','evacuated','out-of-action'];
  const bounded=(value:unknown,min:number,max:number)=>typeof value==='number'&&Number.isInteger(value)&&value>=min&&value<=max;
  if(Object.keys(saved.fighters).length!==ids.size||Object.entries(saved.fighters).some(([id,state])=>!ids.has(id)||!validHealth.includes(state.health)||!bounded(state.stress,0,7)||
      ![null,'broken','bolting','bugging-out'].includes(state.morale)||typeof state.alert!=='boolean'||typeof state.move!=='boolean'||typeof state.core!=='boolean'||
      !state.supplies||Object.values(state.supplies).some(quantity=>!bounded(quantity,0,100))||state.weapons.some(weapon=>typeof weapon.id!=='string'||!pack.cards.some(card=>card.id===weapon.ownerId&&card.kind==='Weapon')))||
      saved.moraleQueue.some(item=>!ids.has(item.id)||typeof item.rally!=='boolean')||[saved.firstChoice,saved.firstTeam,saved.turn,saved.winner].some(team=>team!==null&&!teamIds.has(team)))throw Error('The save has invalid fighter status, weapon references or crew choices.');
  const pending=saved.pending;
  const validEyesAwards=(awards:unknown)=>Array.isArray(awards)&&awards.every(award=>award&&ids.has(award.sourceId)&&ids.has(award.defeatedId)&&
    ability(setup.units.find(unit=>unit.id===award.sourceId)!,'V2-523'));
  if(saved.eyesPeeledQueued!==undefined&&!validEyesAwards(saved.eyesPeeledQueued)||
    saved.eyesPeeled&&(!validEyesAwards(saved.eyesPeeled.awards)||!saved.eyesPeeled.awards.length||
    (saved.eyesPeeled.after?saved.eyesPeeled.after.charge&&!ids.has(saved.eyesPeeled.after.charge.targetId):
      saved.eyesPeeled.awards.some(award=>award.sourceId!==saved.actorId||!conscious(saved.fighters[award.sourceId])))))
    throw Error('The save has an invalid Eyes Peeled decision.');
  if(saved.forcedBreak&&(!ids.has(saved.forcedBreak.actorId)||!saved.forcedBreak.after||!conscious(saved.fighters[saved.forcedBreak.actorId])))
    throw Error('The save has an invalid immediate Break test.');
  const validAreaDeclaration=(value:AreaDeclaration)=>value?.type==='area'&&typeof value.itemId==='string'&&value.point&&
    [value.point.x,value.point.y,value.point.z].every(Number.isFinite)&&!!value.targetId&&ids.has(value.targetId);
  if (pending && (!['hit','injury','reroll','bash','cancellation','reaction','charge','grappleEscape','areaInjury','areaRoll','fall','retraction','machinery','collision','cleave','planningAhead','deviceAttack','riposte','bladeFury','shadows'].includes(pending.kind)||
    ('actorId'in pending&&!ids.has(pending.actorId))||('attacks'in pending&&(!Array.isArray(pending.attacks)||pending.attacks.some(attack=>!ids.has(attack.actorId)||!ids.has(attack.targetId)||!Array.isArray(attack.dice)||!Array.isArray(attack.defence)||!Array.isArray(attack.cancel))))||
    pending.kind==='reaction'&&(!Array.isArray(pending.candidates)||!pending.candidates.length||pending.candidates.some(id=>!ids.has(id))||!ids.has(pending.triggeringId)||
      pending.area&&(!validAreaDeclaration(pending.area)||pending.then!=='exchange'||pending.triggeringId!==saved.actorId||pending.area.targetId!==pending.candidates[0]))||
    pending.kind==='areaRoll'&&(pending.actorId!==saved.actorId||!validAreaDeclaration(pending.declaration))||
    pending.kind==='areaInjury'&&(!Array.isArray(pending.targetIds)||pending.targetIds.some(id=>!ids.has(id)))||
    pending.kind==='planningAhead'&&(saved.actorId!==pending.actorId||!ability(setup.units.find(unit=>unit.id===pending.actorId)!,'V2-524'))||
    pending.kind==='riposte'&&(!ids.has(pending.targetId)||!pending.after||!ability(setup.units.find(unit=>unit.id===pending.actorId)!,'V2-531'))||
    pending.kind==='shadows'&&(!Array.isArray(pending.candidates)||!pending.candidates.length||!pending.after||
      pending.candidates.some(id=>!ids.has(id)||!ability(setup.units.find(unit=>unit.id===id)!,'V2-526')))||
    pending.kind==='bladeFury'&&(!Array.isArray(pending.targets)||!pending.targets.length||pending.targets.some(id=>!ids.has(id))||![1,2].includes(pending.step)||
      !pending.after||!ability(setup.units.find(unit=>unit.id===pending.actorId)!,'V2-530'))||
    pending.kind==='deviceAttack'&&(saved.actorId!==pending.actorId||!Array.isArray(saved.devices)||!saved.devices.some(device=>device.id===pending.deviceId)||
      pending.weaponId!==UNARMED&&!pack.cards.some(card=>card.id===pending.weaponId&&card.kind==='Weapon')||
      !['hit','injury'].includes(pending.stage)||!bounded(pending.count,1,100)||!Number.isFinite(pending.modifier))||
    pending.kind==='machinery'&&(!['escape','injury'].includes(pending.stage)||![CRANE,COMPACTOR,CONVEYOR].includes(pending.ownerId)&&!RETRACTABLE.has(pending.ownerId)||
      !Array.isArray(pending.hazards)||!pending.hazards.length||new Set(pending.hazards.map(hazard=>hazard?.actorId)).size!==pending.hazards.length||
      pending.hazards.some(hazard=>!hazard||!ids.has(hazard.actorId)||!['fall','crush'].includes(hazard.kind)||
        hazard.kind==='fall'&&(!Number.isFinite(hazard.height)||hazard.height<=0||hazard.height>36)||
        hazard.kind==='crush'&&hazard.noEscape!==undefined&&hazard.noEscape!==true||
        !hazard.destination||![hazard.destination.x,hazard.destination.y,hazard.destination.z].every(Number.isFinite)||
        !setup.units.some(unit=>unit.id===hazard.actorId&&unit.position&&span(unit.position,hazard.destination)<EPS))||
      !Array.isArray(pending.escaped)||pending.escaped.some(id=>!pending.hazards.some(hazard=>hazard.kind==='crush'&&hazard.actorId===id)))||
    pending.kind==='charge'&&(!pending.charge||!ids.has(pending.charge.targetId))||
    pending.kind==='grappleEscape'&&(saved.actorId!==pending.actorId||saved.fighters[pending.actorId]?.heldBy!==pending.holderId||!ids.has(pending.holderId))))throw Error('The save has an invalid pending decision.');
  for(const state of Object.values(saved.fighters)){
    state.chemStats??=[];state.chemDoses??=0;state.usedSkills??=[];state.droneTurn??='ready';state.carrying??=null;state.carriedBy??=null;state.entangledBy??=null;state.moved??=false;state.stationaryUsed??=false;state.fire??=null;state.fireMiss??=false;state.poison??=null;state.brace??=false;state.auras??=[];state.toughness??=false;state.taunt??=0;
    if(state.poison&&(!bounded(state.poison.round,1,saved.round)||!bounded(state.poison.loss,2,32)||state.poison.loss%2))throw Error('The save has an invalid Poisoned condition.');
    state.holding??=null;state.heldBy??=null;
    if(state.holding||state.heldBy)state.alert=false;
    if(state.coordinationQueued!==undefined&&state.coordinationQueued!==true||
      state.coordination!==undefined&&!['extra-move','spent'].includes(state.coordination))throw Error('The save has invalid Field Coordination actions.');
    if(state.motivateQueued!==undefined&&state.motivateQueued!==true||state.extraCore!==undefined&&(state.extraCore!==true||!state.core||!state.motivate)||
      state.motivate!==undefined&&!['active','repeated'].includes(state.motivate)||
      state.plannedRangedId!==undefined&&typeof state.plannedRangedId!=='string')throw Error('The save has invalid Motivate or weapon choices.');
    if(state.fieldTools&&Object.entries(state.fieldTools).some(([id,count])=>![FOLDING_BARRICADE,CLIMBING_GEAR].includes(id)||!bounded(count,1,100)))
      throw Error('The save has invalid deployed tools.');
  }
  if(saved.followActivationId!==undefined&&(!ids.has(saved.followActivationId)||!saved.actorId||
    saved.followActivationId===saved.actorId||setup.units.find(unit=>unit.id===saved.followActivationId)?.teamId!==saved.turn))
    throw Error('The save has an invalid On Me recipient.');
  for(const unit of setup.units){
    const state=saved.fighters[unit.id];
    if(state.heldBy&&(!ids.has(state.heldBy)||saved.fighters[state.heldBy].holding!==unit.id))throw Error('The save has inconsistent Grapple links.');
    if(!state.holding)continue;
    const captive=setup.units.find(other=>other.id===state.holding);
    if(!captive||captive.teamId===unit.teamId||saved.fighters[captive.id].heldBy!==unit.id||saved.fighters[captive.id].holding||
      state.heldBy||state.health!=='standing'||state.morale||!conscious(saved.fighters[captive.id])||
      unit.position?.z!==captive.position?.z||gap(unit,captive)>1+EPS)throw Error('The save has an invalid Grapple position or status.');
  }
  if(pending?.kind==='retraction'){
    const feature=boardFeature(setup.board,pending.plan?.featureId);
    if(!feature||!('parts'in feature)||feature.rules?.systemId!=='settlements'||!RETRACTABLE.has(feature.rules.cardId))throw Error('The save has an invalid retractable surface.');
    const plan=planRetraction({...saved,setup},feature);
    if(!plan||pending.escaped!==null&&(!Array.isArray(pending.escaped)||!pending.escaped.length||
      new Set(pending.escaped).size!==pending.escaped.length||pending.escaped.some(id=>!plan.riders.some(rider=>rider.canRoll&&rider.fall.actorId===id)))){
      throw Error('The save has an invalid retraction decision.');
    }
    pending.plan=plan;
  }
  if(saved.variant!==undefined&&!['baseline','full-offhand-atk'].includes(saved.variant))throw Error('Unrecognized Settlements variant.');
  saved.terrainPower??={};
  if(typeof saved.terrainPower!=='object'||Array.isArray(saved.terrainPower)||Object.entries(saved.terrainPower).some(([id,powered])=>
    typeof powered!=='boolean'||!boardFeature(setup.board,id)))throw Error('The save has invalid terrain power states.');
  const restored={ ...saved, setup, start, pack, variant:saved.variant??'baseline',diagnostic:saved.variant==='full-offhand-atk'||(saved.diagnostic??false),attemptId:saved.attemptId ?? setup.id, frozenTerminals: saved.frozenTerminals ?? [], terrainActive: saved.terrainActive ?? {}, tableDecisions: saved.tableDecisions ?? 0, smoke: saved.smoke ?? [], deeds:saved.deeds ?? [], withdrawal:saved.withdrawal ?? null,marks:saved.marks??[],devices:saved.devices??[],loot:saved.loot??[],weaponTokens:saved.weaponTokens??[],fireQueue:saved.fireQueue??[] } satisfies SettlementsBattle;
  if(restored.eyesPeeled?.after){
    const {after,awards}=restored.eyesPeeled;
    delete restored.eyesPeeled;
    afterExchange(restored,after,awards);
  }
  return restored;
}
