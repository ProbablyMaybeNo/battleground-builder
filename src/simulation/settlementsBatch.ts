import { HOLD_THE_BLOCK, holdTheBlockSetup, settlementsDrillSetup, WORKSHOP_BREAKTHROUGH, WORKSHOP_CONTROL } from './settlementsFixtures';
import { activationCandidates, breakthroughEdge, settlementsAttackAvailable, settlementsCancellations, settlementsCommand, settlementsEyesRecipients, settlementsRangedChoices, settlementsWeapons, startSettlementsBattle, type SettlementsBattle, type SettlementsCommand, type SettlementsVariant } from './settlementsBattle';
import type { RulesPack } from './rulesPacks';

export interface SettlementsBatchInput {pack: RulesPack; fixture: string; seeds: number[]; compareOffhand?: boolean}
export interface SettlementsBatchResult {
  seed: number;
  swapped: boolean;
  first: string;
  variant: SettlementsVariant;
  status: 'finished' | 'failed';
  winner: string | null;
  scores: Record<string,number>;
  rounds: number;
  attacks: number;
  events: number;
  actions: Record<string,number>;
  policyProbes: Record<string,{attempted:number;accepted:number}>;
  reactions: {opportunities:number;fired:number;declined:number};
  ownerEvents: Record<string,number>;
  tableDecisions: number;
  error?: string;
}

export const SETTLEMENTS_POLICY = 'objective-pressure-v2';
export const BATCH_FIXTURES = [HOLD_THE_BLOCK,'melee-normal','melee-contact','dual-swords',WORKSHOP_CONTROL,WORKSHOP_BREAKTHROUGH];

type Tracking = Pick<SettlementsBatchResult,'actions'|'policyProbes'|'reactions'>;

function automatedStep(battle: SettlementsBattle, first: string, tracking:Tracking): SettlementsBattle {
  const key=(command:SettlementsCommand)=>command.type==='attack'?command.kind:command.type;
  const run=(command:SettlementsCommand)=>{
    const next=settlementsCommand(battle,command),action=key(command);
    tracking.actions[action]=(tracking.actions[action]??0)+1;
    return next;
  };
  const attempt=(command:SettlementsCommand,from=battle)=>{
    const action=key(command);
    const probe=tracking.policyProbes[action]??={attempted:0,accepted:0};
    probe.attempted++;
    try{
      const next=settlementsCommand(from,command);
      probe.accepted++;
      tracking.actions[action]=(tracking.actions[action]??0)+1;
      return next;
    }catch{return null;}
  };
  if(battle.eyesPeeled){
    const recipients=settlementsEyesRecipients(battle);
    return run({type:'eyesAlert',recipientId:(recipients.find(unit=>unit.id===battle.eyesPeeled!.awards[0].sourceId)??recipients[0]).id});
  }
  if(battle.forcedBreak)return run({type:'forcedBreak'});
  const pending = battle.pending;
  if(pending?.kind==='areaRoll')return run({type:'areaRoll'});
  if(pending?.kind==='deviceAttack')return run({type:'deviceAttackDice'});
  if(pending?.kind==='collision')return run({type:'collisionInjury'});
  if(pending?.kind==='riposte'){
    const defenceId=settlementsWeapons(battle,pending.targetId,'defend')[0]?.id;
    for(const {id} of settlementsWeapons(battle,pending.actorId,'fight')){
      const next=attempt({type:'riposte',weaponIds:[id],defenceId});
      if(next)return next;
    }
    return run({type:'riposte'});
  }
  if(pending?.kind==='bladeFury')throw Error('The diagnostic policy has no qualified Blade Fury route selection.');
  if(pending?.kind==='shadows')return run({type:'shadows'});
  if(pending?.kind==='planningAhead'){
    const choices=settlementsRangedChoices(battle,pending.actorId);
    return run({type:'selectRanged',weaponId:(choices.find(choice=>choice.loaded)??choices[0]).id});
  }
  if (pending?.kind === 'reaction') {
    tracking.reactions.opportunities++;
    for (const weapon of settlementsWeapons(battle,pending.candidates[0],'shoot')) {
      const next = attempt({type:'reaction',weaponId:weapon.id});
      if (next) {tracking.reactions.fired++;return next;}
    }
    tracking.reactions.declined++;
    return run({type:'reaction'});
  }
  if (pending?.kind === 'hit') return run({type:'hitDice'});
  if (pending?.kind === 'grappleEscape') return run({type:'escapeGrapple'});
  if (pending?.kind === 'injury') return run({type:'injuryDice'});
  if (pending?.kind === 'areaInjury') return run({type:'areaInjury'});
  if (pending?.kind === 'bash') return run({type:'bash',die:pending.eligible[0]});
  if (pending?.kind === 'fall') return run({type:'fallDice'});
  if (pending?.kind === 'machinery') return run({type:'machineryDice'});
  if (pending?.kind === 'cleave') return run({type:'cleave',targetId:pending.targets[0],defenceId:settlementsWeapons(battle,pending.targets[0],'defend')[0]?.id});
  if (pending?.kind === 'reroll') return run({type:'reroll',choices:pending.eligible.filter((choice,index,all) => all.findIndex(other => other.attack === choice.attack && pending.attacks[other.attack].dice[other.die].weaponId === pending.attacks[choice.attack].dice[choice.die].weaponId) === index)});
  if (pending?.kind === 'cancellation') {
    const options = settlementsCancellations(battle)!;
    return run({type:'cancelHits',dice:[...options.normal.slice(0,options.cancelNormal),...options.critical.slice(0,options.cancelCritical)].map(item => item.index)});
  }
  if (pending) throw Error(`The selected policy does not support ${pending.kind}.`);
  if (battle.phase === 'initiative') return run({type:'initiative'});
  if (battle.phase === 'first-choice') return run({type:'chooseFirst',teamId:battle.round === 1 ? first : battle.firstChoice!});
  if (battle.phase === 'morale') return run({type:'morale',actorId:battle.moraleQueue[0].id});
  if (battle.phase === 'fire') return run({type:'fire',actorId:battle.fireQueue[0]});
  if (!battle.actorId) return run({type:'activate',actorId:activationCandidates(battle)[0].id});
  const actor = battle.setup.units.find(unit => unit.id === battle.actorId)!;
  const state = battle.fighters[actor.id];
  const origin = actor.position!;
  const enemy = battle.setup.units.filter(unit => unit.teamId !== actor.teamId && unit.position && unit.stats.wounds > 0).sort((a,b) =>
    Math.hypot(a.position!.x-origin.x,a.position!.y-origin.y) - Math.hypot(b.position!.x-origin.x,b.position!.y-origin.y));
  if (state.morale === 'broken' && state.core) return run({type:'rally',targetId:actor.id});
  if (state.morale === 'bolting' || state.morale === 'bugging-out') {
    const edge = origin.y < battle.setup.board.depth / 2 ? actor.baseDiameter/2 : battle.setup.board.depth - actor.baseDiameter/2;
    const y = origin.y + Math.sign(edge-origin.y)*Math.min(Math.abs(edge-origin.y),actor.stats.move * 2);
    const flight = attempt({type:'flight',destination:{x:origin.x,y,z:origin.z}});
    if (flight) return flight;
    throw Error(`${actor.profileSnapshot.name} needs a forced flight route the policy cannot choose.`);
  }
  if (state.health === 'pinned' && state.move && !state.morale) return run({type:'recover'});
  const breakthrough=battle.fixture===WORKSHOP_BREAKTHROUGH;
  const edge=breakthrough?breakthroughEdge(battle,actor.id):0;
  if(breakthrough&&state.core&&state.health==='standing'&&Math.abs(origin.y-edge)<=actor.baseDiameter){
    const extracted=attempt({type:'breakthroughExit'});
    if(extracted)return extracted;
  }
  if (state.core && settlementsAttackAvailable(state) && state.health === 'standing' && !state.morale) {
    for (const target of enemy) for (const mode of ['fight','shoot'] as const) {
      const options = settlementsWeapons(battle,actor.id,mode);
      const defenceId = mode === 'fight' ? settlementsWeapons(battle,target.id,'defend')[0]?.id : undefined;
      const beforeAttack = options.length && !state.pivoted ? (() => {
        try{return settlementsCommand(battle,{type:'pivot',facing:(Math.atan2(target.position!.x-origin.x,target.position!.y-origin.y)*180/Math.PI+360)%360});}
        catch{return battle;}
      })() : battle;
      for (const weapon of options) {
        const pair = mode === 'fight' ? options.filter(option => option.id !== weapon.id).slice(0,1).map(option => option.id) : [];
        const attack = {type:'attack' as const,kind:mode,targetId:target.id,defenceId};
        const result = (pair.length ? attempt({...attack,weaponIds:[weapon.id,...pair]},beforeAttack) : null) ?? attempt({...attack,weaponIds:[weapon.id]},beforeAttack);
        if (result) return result;
      }
    }
  }
  if (state.move && state.health === 'standing' && !state.morale) {
    const markers = battle.setup.board.markers.filter(marker => marker.type === 'objective').map(marker => ({x:marker.x+marker.w/2,y:marker.y+marker.d/2,w:marker.w}));
    markers.sort((a,b) => Math.hypot(a.x-origin.x,a.y-origin.y)-Math.hypot(b.x-origin.x,b.y-origin.y));
    const target = breakthrough?{x:origin.x,y:edge?edge-actor.baseDiameter/2:actor.baseDiameter/2,w:.01}:markers[0];
    const dx = target.x-origin.x, dy = target.y-origin.y, distance = Math.hypot(dx,dy);
    if (distance > target.w/3) for (const fraction of [1,.66,.33]) {
      const radius = Math.min(distance,actor.stats.move*fraction);
      for (const rotation of [0,.7,-.7]) {
        const angle = Math.atan2(dy,dx) + rotation;
        const step = attempt({type:'move',mode:'move',destination:{x:origin.x+Math.cos(angle)*radius,y:origin.y+Math.sin(angle)*radius,z:origin.z}});
        if (step) return step;
      }
    }
  }
  return run({type:'endActivation'});
}

export function runSettlementsCase(input: SettlementsBatchInput, seed: number, swapped: boolean, firstIndex: number, variant:SettlementsVariant='baseline') {
  if (!BATCH_FIXTURES.includes(input.fixture)) throw Error('The batch policy supports only the listed Settlements fixtures.');
  const setup = input.fixture === HOLD_THE_BLOCK ? holdTheBlockSetup(input.pack) : settlementsDrillSetup(input.pack,input.fixture);
  if (swapped) for (const unit of setup.units) {
    unit.position = { ...unit.position!, x:setup.board.width-unit.position!.x, y:setup.board.depth-unit.position!.y };
    unit.facing = ((unit.facing ?? 0) + 180) % 360;
  }
  const first = setup.teamIds[firstIndex];
  let battle = startSettlementsBattle(setup,input.pack,input.fixture,seed,6,variant);
  battle.diagnostic=true;
  const tracking:Tracking={actions:{},policyProbes:{},reactions:{opportunities:0,fired:0,declined:0}};
  let error: string | undefined;
  try {
    for (let steps = 0; battle.phase !== 'finished'; steps++) {
      if (steps >= 850) throw Error('The run reached its action cap.');
      battle = automatedStep(battle,first,tracking);
    }
  } catch (reason) { error = (reason as Error).message; }
  const ownerEvents:Record<string,number>={};
  for(const entry of battle.events)for(const id of new Set(entry.owners))ownerEvents[id]=(ownerEvents[id]??0)+1;
  const result: SettlementsBatchResult = {seed,swapped,first,variant,status:error ? 'failed' : 'finished',winner:battle.winner,scores:battle.scores,
    rounds:battle.round,attacks:(tracking.actions.shoot??0)+(tracking.actions.fight??0),
    events:battle.events.length,...tracking,ownerEvents,tableDecisions:battle.tableDecisions,...(error ? {error} : {})};
  return {result,battle};
}
