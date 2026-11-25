import { validateContentDocument, type ContentDocument, type UnitProfile } from './content';
import type { SettlementsBattle } from './settlementsBattle';
import type { RulesPack } from './rulesPacks';
import { settlementsId, settlementsLibrary, weaponProfile, type SettlementsStat } from './settlementsContent';
import { settlementsRosterIssues, type SettlementsRosterEntry } from './settlementsRoster';

type Phase = 'resolve' | 'build' | 'recruit' | 'settlement' | 'prepare';
interface Member {profile: UnitProfile; advancement: number; injury: string; availability: 'available'|'pending'|'miss-next'|'lost'; worker: boolean; workplace?:number}
interface BuildRecord {name:string; cost:number; housing:number; output:number; demand:number; powered:boolean; ruling:string;
  stashSlots?:number; workerSlots?:number; workerRequirement?:{stat:SettlementsStat;minimum:number}}
interface Crew {id: string; name: string; credits: number; materials: number; xp: number; members: Member[]; stash: Record<string,number>; buildings?:BuildRecord[]}
export interface SettlementCampaign {
  schema: 'nexus.settlements_campaign'; version: 1; sourceHash: string; revision: number;
  round: number; phase: Phase; crews: Crew[]; completed: string[];
}

export const STARTING_SETTLEMENT_ASSETS = ['HQ','Dormitory (10)','Med bay','Basic trader’s store','Generator (1 Power)'];

const phases: Phase[] = ['resolve','build','recruit','settlement','prepare'];
const grades = ['recruit','fighter','specialist','veteran'];

export function campaignDebrief(battle: SettlementsBattle) {
  if (battle.phase !== 'finished') throw Error('Complete the battle before generating a debrief.');
  const byId = new Map(battle.pack.cards.map(card => [card.id,card]));
  return {
    schema:'nexus.settlements_debrief' as const,version:1,attemptId:battle.attemptId,fixture:battle.fixture,
    revision:battle.pack.revision,sourceHash:battle.pack.sourceHash,winner:battle.winner,tableDecisions:battle.tableDecisions,
    crews:battle.setup.teamIds.map(id => {
      const roster = battle.setup.units.filter(unit=>unit.teamId===id);
      const deeds = battle.deeds.filter(deed=>deed.teamId===id && !(['V2-481','V2-553'].includes(deed.ownerId) && battle.withdrawal===id));
      const survival = roster.filter(unit => ['standing','pinned','withdrawn','evacuated'].includes(battle.fighters[unit.id].health) && !battle.fighters[unit.id].capturedBy);
      const xp = deeds.reduce((sum,entry)=>sum+Number(byId.get(entry.ownerId)?.profile.xp ?? 0),0) + survival.length * Number(byId.get('V2-552')?.profile.xp ?? 0);
      return {id,name:battle.setup.content.teams.find(team=>team.id===id)!.name,vp:battle.scores[id],credits:battle.winner===id?250:125,xp,
        loot:battle.loot.filter(entry=>roster.some(unit=>unit.id===entry.toId)),
        members:roster.map(unit => ({profile:structuredClone(unit.profileSnapshot),health:battle.fighters[unit.id].health,
          captured:!!battle.fighters[unit.id].capturedBy,awaitingChart:['down','unconscious','out-of-action'].includes(battle.fighters[unit.id].health) || !!battle.fighters[unit.id].capturedBy}))};
    }),
  };
}

function physicalItem(pack:RulesPack,id:string){
  return pack.cards.some(card=>settlementsId(card.id)===id&&['Equipment','Weapon','Armour','Deployable'].includes(card.kind));
}

function freshCrew(crew: ReturnType<typeof campaignDebrief>['crews'][number],pack:RulesPack): Crew {
  const members: Member[] = [];
  const stash: Record<string,number> = {};
  for (const member of crew.members) for (const item of member.profile.loadout ?? []) {
    if (physicalItem(pack,item.equipmentId)) stash[item.equipmentId] = (stash[item.equipmentId] ?? 0) + item.quantity;
  }
  return {id:crew.id,name:crew.name,credits:0,materials:250,xp:0,members,stash};
}

export function campaignAssignWorker(source: SettlementCampaign, crewId: string, memberId: string, assigned: boolean, workplace?:number) {
  const next=structuredClone(source);
  const crew=next.crews.find(crew=>crew.id===crewId),member=crew?.members.find(member=>member.profile.id===memberId);
  if(next.phase!=='settlement'||!crew||!member||member.availability!=='available')throw Error('Assign an available worker during the Settlement Phase.');
  if(assigned){
    const building=workplace===undefined?undefined:crew.buildings?.[workplace];
    if(!building?.powered||!building.workerSlots||crew.members.filter(other=>other!==member&&other.worker&&other.workplace===workplace).length>=building.workerSlots)
      throw Error('Choose an active structure with a free worker position.');
    const requirement=building.workerRequirement;
    if(requirement&&member.profile.stats[requirement.stat]<requirement.minimum)throw Error('This inhabitant does not meet the profile’s worker Stat requirement.');
    member.workplace=workplace;
  }else delete member.workplace;
  member.worker=assigned;
  return next;
}

export function campaignStashUsage(crew:Crew,pack:RulesPack){
  const used=Object.entries(crew.stash).filter(([id])=>physicalItem(pack,id)).reduce((sum,[id,quantity])=>{
    const issued=crew.members.filter(member=>member.availability!=='lost')
      .flatMap(member=>member.profile.loadout??[]).filter(item=>item.equipmentId===id).reduce((total,item)=>total+item.quantity,0);
    return sum+Math.max(0,quantity-issued);
  },0);
  const capacity=25+(crew.buildings??[]).filter(building=>building.powered).reduce((sum,building)=>sum+(building.stashSlots??0),0);
  return {used,capacity};
}

export function campaignPurchase(source: SettlementCampaign, pack: RulesPack, crewId: string, itemId: string) {
  const next=structuredClone(source),crew=next.crews.find(crew=>crew.id===crewId);
  const item=pack.cards.find(card=>card.id===itemId);
  if(next.phase!=='settlement'||!crew||next.sourceHash!==pack.sourceHash||!item||item.profile.access!=='Basic'||!['Equipment','Weapon','Armour'].includes(item.kind)||typeof item.profile.credits!=='number'||item.profile.credits<1||crew.credits<item.profile.credits)throw Error('The starting trader can sell a Basic item you can afford in the Settlement Phase.');
  const storage=campaignStashUsage(crew,pack);
  if(storage.used>=storage.capacity)throw Error('The stash has no unassigned storage space.');
  const id=settlementsId(item.id);crew.stash[id]=(crew.stash[id]??0)+1;crew.credits-=item.profile.credits;
  return next;
}

export function campaignBuild(source:SettlementCampaign,crewId:string,record:Omit<BuildRecord,'powered'>){
  const next=structuredClone(source),crew=next.crews.find(item=>item.id===crewId);
  if(next.phase!=='build'||!crew||!record.name.trim()||!record.ruling.trim()||
    ![record.cost,record.housing,record.output,record.demand,record.stashSlots??0,record.workerSlots??0].every(value=>Number.isSafeInteger(value)&&value>=0)||
    record.workerRequirement&&(!record.workerSlots||!['str','dex','agi','int','nrv'].includes(record.workerRequirement.stat)||
      !Number.isInteger(record.workerRequirement.minimum)||record.workerRequirement.minimum<0||record.workerRequirement.minimum>6)||
    crew.materials<record.cost)throw Error('Enter the table-agreed structure profile and an affordable Material cost in the Build Phase.');
  crew.materials-=record.cost;
  (crew.buildings??=[]).push({...record,powered:record.demand===0});
  return next;
}

export function campaignPower(source:SettlementCampaign,crewId:string,index:number){
  const next=structuredClone(source),crew=next.crews.find(item=>item.id===crewId),structure=crew?.buildings?.[index];
  if(next.phase!=='settlement'||!crew||!structure||!structure.demand)throw Error('Choose a structure that uses Power during the Settlement Phase.');
  const total=1+(crew.buildings??[]).filter(item=>item.powered).reduce((sum,item)=>sum+item.output-item.demand,0);
  if(structure.powered?total-structure.output+structure.demand<0:structure.demand>total)throw Error('This crew has insufficient unassigned Power.');
  if(structure.powered&&crew.members.some(member=>member.worker&&member.workplace===index))throw Error('Release the assigned worker before turning off this structure.');
  structure.powered=!structure.powered;
  return next;
}

export function campaignRecruit(source:SettlementCampaign,pack:RulesPack,crewId:string,recruit:SettlementsRosterEntry){
  const next=structuredClone(source),crew=next.crews.find(item=>item.id===crewId);
  if(next.phase!=='recruit'||!crew||next.sourceHash!==pack.sourceHash)throw Error('Use the Recruit Phase and the campaign’s rules revision.');
  const grade=pack.cards.find(card=>card.id===recruit.grade&&card.kind==='Training grade');
  const cost=Number(grade?.profile.credits);
  if(!grade||!Number.isFinite(cost)||cost>crew.credits)throw Error('Choose a training grade the crew can afford.');
  if(crew.members.filter(member=>member.availability!=='lost').length>=10+(crew.buildings??[]).filter(item=>item.powered).reduce((sum,item)=>sum+item.housing,0))throw Error('The settlement dormitories are full.');
  const issues=settlementsRosterIssues(pack,recruit);
  if(issues.length||recruit.selections.some(id=>pack.cards.find(card=>card.id===id)?.kind!=='Skill'))throw Error(issues.join(' ')||'Recruit with skills only. Issue purchased equipment from the stash.');
  crew.credits-=cost;
  const index=next.crews.indexOf(crew);
  crew.members.push({profile:{id:`${crew.id}-${recruit.id}`,name:recruit.name,baseShape:'circle',baseDiameter:28/25.4,silhouette:2,
    color:index===0?'#68e8ee':'#ffa96b',facing:index===0?0:180,stats:{...recruit.stats,move:6+2*Number(recruit.selections.includes('V2-329')),
      wounds:1+Number(recruit.selections.includes('V2-314')),armour:0},tags:[grade.name.split(' ')[0].toLowerCase()],baseCost:cost,
    loadout:recruit.selections.map(id=>({equipmentId:settlementsId(id),quantity:1}))},advancement:0,injury:'',availability:'available',worker:false});
  return next;
}

export function campaignEquip(source:SettlementCampaign,pack:RulesPack,crewId:string,memberId:string,ownerId:string,remove=false){
  const next=structuredClone(source),crew=next.crews.find(item=>item.id===crewId);
  const member=crew?.members.find(item=>item.profile.id===memberId);
  const item=pack.cards.find(card=>card.id===ownerId);
  if(next.phase!=='prepare'||!crew||!member||member.availability==='lost'||next.sourceHash!==pack.sourceHash||!item||!['Armour','Weapon','Equipment','Deployable'].includes(item.kind))throw Error('Use Battle Preparation to issue or return equipment.');
  const equipmentId=settlementsId(item.id),current=member.profile.loadout??[];
  const found=current.find(entry=>entry.equipmentId===equipmentId);
  if(remove){
    if(!found)throw Error('This fighter does not have the item.');
    const storage=campaignStashUsage(crew,pack);
    if(storage.used>=storage.capacity)throw Error('The stash has no room to return this equipment.');
    found.quantity--;member.profile.loadout=current.filter(entry=>entry.quantity>0);
  }else{
    const issued=crew.members.filter(member=>member.availability!=='lost').flatMap(item=>item.profile.loadout??[]).filter(entry=>entry.equipmentId===equipmentId).reduce((sum,entry)=>sum+entry.quantity,0);
    if(issued>=(crew.stash[equipmentId]??0))throw Error('No unassigned copy of this item is available in the stash.');
    if(found)found.quantity++;else current.push({equipmentId,quantity:1});
    member.profile.loadout=current;
  }
  const profile=member.profile, rank=grades.findIndex(grade=>profile.tags?.includes(grade));
  const gear=(profile.loadout??[]).flatMap(entry=>Array(entry.quantity).fill(entry.equipmentId.replace(/^settlements:/,'')) as string[]);
  const issues=settlementsRosterIssues(pack,{id:profile.id,name:profile.name,grade:`V2-0${30+rank}`,stats:profile.stats,selections:gear},false);
  if(issues.length)throw Error(issues.join(' '));
  const armour=pack.cards.find(card=>card.kind==='Armour'&&gear.includes(card.id));
  const heavy=pack.cards.filter(card=>card.kind==='Weapon'&&gear.includes(card.id)).some(card=>weaponProfile(card).keywords.some(keyword=>keyword.id==='V2-456'));
  profile.stats.armour=Number(armour?.profile.armour??0);
  profile.stats.move=6+Number(armour?.profile.move_modifier??0)+2*Number(gear.includes('V2-329'))-2*Number(heavy&&!gear.includes('V2-315')&&!gear.includes('V2-500'));
  return next;
}

export function applyDebrief(original: SettlementCampaign | null, battle: SettlementsBattle): SettlementCampaign {
  const report = campaignDebrief(battle);
  if (battle.diagnostic || !['hold-the-block-core-r1','custom-board-control-r1','campaign-battle'].includes(battle.fixture)) throw Error('Mechanic drills and experiments are ineligible for campaign rewards.');
  const next: SettlementCampaign = original ? structuredClone(original) : {schema:'nexus.settlements_campaign',version:1,
    sourceHash:report.sourceHash,revision:report.revision,round:0,phase:'prepare',crews:report.crews.map(crew=>freshCrew(crew,battle.pack)),completed:[]};
  if (next.completed.includes(report.attemptId)) throw Error('This battle is already recorded.');
  if (next.sourceHash!==report.sourceHash || next.revision!==report.revision || next.phase!=='prepare' || report.crews.some(crew=>!next.crews.some(saved=>saved.id===crew.id))) throw Error('This campaign must be ready for the next battle and use the same crews and rules revision.');
  for (const crew of report.crews) {
    const record = next.crews.find(saved=>saved.id===crew.id)!;
    record.credits += crew.credits; record.xp += crew.xp;
    for (const member of record.members) {
      if (member.availability === 'miss-next') member.availability = 'available';
      member.worker = false;
      delete member.workplace;
    }
    for (const result of crew.members) {
      const saved = record.members.find(member=>member.profile.id===result.profile.id);
      if (saved) saved.availability = result.awaitingChart ? 'pending' : 'available';
      else record.members.push({profile:result.profile,advancement:0,injury:'',availability:result.awaitingChart?'pending':'available',worker:false});
    }
  }
  const fighters=new Map(battle.setup.units.map(unit=>[unit.id,unit]));
  for(const loot of [...battle.loot].sort((a,b)=>a.event-b.event)){
    const from=fighters.get(loot.fromId),to=fighters.get(loot.toId),id=settlementsId(loot.ownerId);
    const former=next.crews.find(crew=>crew.id===from?.teamId),recipient=next.crews.find(crew=>crew.id===to?.teamId);
    if(!former||!recipient||!physicalItem(battle.pack,id)||!(former.stash[id]>0))continue;
    former.stash[id]--;
    recipient.stash[id]=(recipient.stash[id]??0)+1;
    const member=former.members.find(member=>member.profile.id===from?.profileId);
    const issued=member?.profile.loadout?.find(item=>item.equipmentId===id);
    if(member&&issued){issued.quantity--;member.profile.loadout=member.profile.loadout!.filter(item=>item.quantity>0);}
  }
  next.completed.push(report.attemptId);next.round++;next.phase='resolve';
  return next;
}

export function advanceCampaignPhase(source: SettlementCampaign): SettlementCampaign {
  const at = phases.indexOf(source.phase);
  if (at === 0 && source.crews.some(crew=>crew.members.some(member=>member.availability==='pending'))) throw Error('Record the chart results for each pending fighter first.');
  if (at < 0 || at === phases.length-1) throw Error('Play the next battle to start another Settlement Round.');
  return {...source,phase:phases[at+1]};
}

export function recordAftermath(source: SettlementCampaign, crewId: string, memberId: string, availability: 'available'|'miss-next'|'lost', injury: string) {
  const next = structuredClone(source);
  const member = next.crews.find(crew=>crew.id===crewId)?.members.find(member=>member.profile.id===memberId);
  if (next.phase!=='resolve' || !member || member.availability!=='pending' || !injury.trim()) throw Error('Record the table’s chart outcome for a pending fighter.');
  member.injury=injury.trim().slice(0,500);member.availability=availability;
  if(availability!=='lost')next.crews.find(crew=>crew.id===crewId)!.xp++;
  return next;
}

export function advanceCampaignMember(source: SettlementCampaign, pack: RulesPack, crewId: string, memberId: string, stat: SettlementsStat, skillId?: string) {
  const next = structuredClone(source);
  const crew = next.crews.find(crew=>crew.id===crewId), member = crew?.members.find(member=>member.profile.id===memberId);
  if(next.phase!=='settlement'||!crew||!member||member.availability==='lost'||crew.xp<10||next.sourceHash!==pack.sourceHash)throw Error('Advancement needs a surviving member and 10 shared XP in the Settlement Phase.');
  const profile=member.profile,rank=grades.findIndex(grade=>profile.tags?.includes(grade));
  const value=profile.stats[stat]+1;
  if(rank<0 || value>rank+3)throw Error('This Stat would exceed the current grade limit.');
  if(value%2===0){
    const skill=pack.cards.find(card=>card.id===skillId && card.kind==='Skill' && card.profile.stat===stat.toUpperCase());
    if(!skill || profile.loadout?.some(item=>item.equipmentId===settlementsId(skill.id)))throw Error('This advance unlocks one distinct skill from the chosen Stat.');
    profile.loadout=[...(profile.loadout??[]),{equipmentId:settlementsId(skill.id),quantity:1}];
  }
  profile.stats[stat]=value;member.advancement+=10;crew.xp-=10;
  profile.baseCost=(profile.baseCost??0)+(value%2===0?20:5);
  if(member.advancement%30===0 && rank<3)profile.tags=[...(profile.tags??[]).filter(tag=>tag!==grades[rank]),grades[rank+1]];
  return next;
}

export function campaignLibrary(source: SettlementCampaign, pack: RulesPack, rating: number, selection?:string[]): ContentDocument {
  if(source.phase!=='prepare' || pack.sourceHash!==source.sourceHash)throw Error('Finish the Settlement Round under the recorded rules before preparing crews.');
  const library=settlementsLibrary(pack);
  for(const crew of source.crews){
    const profiles=crew.members.filter(member=>member.availability==='available'&&!member.worker&&(!selection||selection.includes(member.profile.id))).map(member=>structuredClone(member.profile));
    if(!profiles.length)throw Error(`${crew.name} has no available fighters.`);
    const leader=profiles.find(profile=>profile.tags?.includes('leader')) ?? profiles.find(profile=>profile.tags?.includes('veteran'));
    if(!leader)throw Error(`${crew.name} needs an available Veteran Leader.`);
    for(const profile of profiles)profile.tags=[...(profile.tags??[]).filter(tag=>tag!=='leader'),...(profile.id===leader.id?['leader']:[])];
    library.profiles.push(...profiles);
    library.teams.push({id:crew.id,name:crew.name,pointLimit:rating,units:profiles.map(profile=>({profileId:profile.id,quantity:1}))});
  }
  return validateContentDocument(library);
}

const key=(pack:RulesPack)=>`nexus.settlements.campaign.${pack.revision}`;
export function readCampaign(pack: RulesPack): SettlementCampaign | null {
  const saved = localStorage.getItem(key(pack));
  return saved ? JSON.parse(saved) as SettlementCampaign : null;
}
export function saveCampaign(pack: RulesPack, campaign: SettlementCampaign) {
  localStorage.setItem(key(pack),JSON.stringify(campaign));
}
