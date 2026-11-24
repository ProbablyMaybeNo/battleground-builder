import { describe, expect, it } from 'vitest';
import packData from '../../public/rules/settlements.json';
import { parseRulesPack } from './rulesPacks';
import { holdTheBlockSetup } from './settlementsFixtures';
import { activationCandidates, parseSettlementsBattle, settlementsCommand, settlementsDiceNeeded, settlementsMovePreview, settlementsTest, settlementsWeapons, startSettlementsBattle, type SettlementsCommand } from './settlementsBattle';
import { runSettlementsCase } from './settlementsBatch';
import { advanceCampaignPhase, applyDebrief, campaignDebrief, campaignLibrary } from './settlementsCampaign';
import { settlementsDrillSetup } from './settlementsFixtures';
import { makeStructure } from '../domain/model';
import { createDefaultLibrary } from './content';
import { boardFeature, operateTerrain } from './settlementsTerrain';
import { setupFromTeams } from './deployment';

const pack = parseRulesPack(JSON.stringify(packData));

describe('Settlements rules pack and guided battle', () => {
  it('imports the owner inventory and legal core fixture', () => {
    expect(pack.cards.filter(card => card.kind === 'Rule')).toHaveLength(79);
    expect(pack.cards.filter(card => card.kind !== 'Rule')).toHaveLength(197);
    expect(pack.cards.find(card => card.id === 'V2-292')?.profile.keywords).toContainEqual({id:'V2-513', label:'Push 2″',value:2});
    const battle = startSettlementsBattle(holdTheBlockSetup(pack), pack, 'core', 42);
    expect(battle.setup.units).toHaveLength(12);
    expect(settlementsTest(1, 19)).toBe(false);
    expect(settlementsTest(20, -19)).toBe(true);
    expect(settlementsTest(11, 2)).toBe(true);
    expect(settlementsTest(12, 0)).toBe(false);
  });

  it('round-trips before simultaneous Return Fire with no dice or effects consumed', () => {
    const setup = holdTheBlockSetup(pack);
    const a = setup.units[0].id, b = setup.units[6].id;
    setup.units[0].position = {x: 4, y: 21, z: 0}; setup.units[0].facing = 0;
    setup.units[6].position = {x: 4, y: 24, z: 0}; setup.units[6].facing = 180;
    let battle = startSettlementsBattle(setup, pack, 'reaction-drill', 23);
    battle = settlementsCommand(battle, {type:'initiative', dice:[17,5]});
    battle = settlementsCommand(battle, {type:'chooseFirst', teamId:setup.teamIds[0]});
    battle = settlementsCommand(battle, {type:'activate', actorId:a});
    battle = settlementsCommand(battle, {type:'alert'});
    battle = settlementsCommand(battle, {type:'endActivation'});
    battle = settlementsCommand(battle, {type:'activate', actorId:b});
    expect(battle.pending?.kind).toBe('reaction');
    battle = settlementsCommand(battle, {type:'reaction'});
    battle = settlementsCommand(battle, {type:'attack',kind:'shoot',targetId:a,weaponIds:[settlementsWeapons(battle,b,'shoot')[0].id]});
    const saved = parseSettlementsBattle(JSON.stringify(battle));
    expect(saved.pending?.kind === 'reaction' && saved.pending.then).toBe('exchange');
    expect(saved.fighters[a].alert).toBe(true);
    battle = settlementsCommand(saved, {type:'reaction',weaponId:settlementsWeapons(saved,a,'shoot')[0].id});
    expect(settlementsDiceNeeded(battle)).toBe(2);
    expect(() => settlementsCommand(battle, {type:'hitDice',dice:[19]})).toThrow('exactly 2');
    battle = settlementsCommand(battle, {type:'hitDice',dice:[20,20]});
    expect(battle.fighters[a].stress).toBe(0);
    expect(battle.fighters[b].stress).toBe(0);
    battle = settlementsCommand(battle, {type:'injuryDice',dice:[20,20]});
    expect(battle.setup.units.filter(unit => unit.id === a || unit.id === b).map(unit => unit.stats.wounds)).toEqual([1,1]);
    expect([a,b].map(id => battle.fighters[id].health)).toEqual(['pinned','pinned']);
  });

  it('plays six rounds and scores the uncontested ground-level marker', () => {
    const setup = holdTheBlockSetup(pack);
    setup.units[0].position = {x:12,y:24,z:0};
    let battle = startSettlementsBattle(setup, pack, 'core', 42);
    for (let round = 1; round <= 6; round++) {
      battle = settlementsCommand(battle,{ type:'initiative',dice:[14,2] });
      battle = settlementsCommand(battle,{ type:'chooseFirst',teamId:setup.teamIds[0] });
      for (let step = 0; step < 12; step++) {
        battle = settlementsCommand(battle,{ type:'activate',actorId:activationCandidates(battle)[0].id });
        battle = settlementsCommand(battle,{ type:'endActivation' });
      }
      expect(battle.scores[setup.teamIds[0]]).toBe(round);
    }
    expect(battle.phase).toBe('finished');
    expect(battle.winner).toBe(setup.teamIds[0]);
  });

  it('uses the same melee rules for each repeat of a diagnostic seed', () => {
    const inputs = {pack,fixture:'melee-contact',seeds:[42]};
    const first = runSettlementsCase(inputs,42,false,0);
    const repeat = runSettlementsCase(inputs,42,false,0);
    expect(first.result).toEqual(repeat.result);
    expect(first.battle.events).toEqual(repeat.battle.events);
    expect(first.result.attacks).toBeGreaterThan(0);
    expect(first.result.status).toBe('finished');
  });

  it('revives one casualty in contact and consumes only one Medkit', () => {
    const setup=settlementsDrillSetup(pack,'f03-recovery');
    const [medic,patient]=setup.units;
    let battle=startSettlementsBattle(setup,pack,'f03-recovery',142);
    battle=settlementsCommand(battle,{type:'initiative',dice:[19,5]});
    battle=settlementsCommand(battle,{type:'chooseFirst',teamId:setup.teamIds[0]});
    battle=settlementsCommand(battle,{type:'activate',actorId:medic.id});
    battle=settlementsCommand(battle,{type:'revive',targetId:patient.id});
    expect(battle.fighters[medic.id].supplies['V2-257']).toBe(0);
    expect(battle.fighters[patient.id]).toMatchObject({health:'pinned',stress:2,revived:true});
    expect(battle.deeds.at(-1)?.ownerId).toBe('V2-483');
  });

  it('spends Core and shoves exactly two inches on a winning opposed STR check', () => {
    const setup=settlementsDrillSetup(pack,'melee-contact');
    const [actor,target]=setup.units;
    let battle=startSettlementsBattle(setup,pack,'melee-contact',13);
    battle=settlementsCommand(battle,{type:'initiative',dice:[19,5]});
    battle=settlementsCommand(battle,{type:'chooseFirst',teamId:setup.teamIds[0]});
    battle=settlementsCommand(battle,{type:'activate',actorId:actor.id});
    const tied=settlementsCommand(battle,{type:'shove',targetId:target.id,dice:[20,20]});
    expect(tied.setup.units[1].position).toEqual(target.position);
    battle=settlementsCommand(battle,{type:'shove',targetId:target.id,dice:[20,1]});
    expect(battle.setup.units[1].position?.y).toBeCloseTo(target.position!.y+2);
    expect(battle.fighters[actor.id]).toMatchObject({core:false,move:true,attacked:true});
    expect(battle.pending).toBeNull();
  });

  it('runs the climb and lift controls on the two terrain drill boards', () => {
    const start=(key:string)=>{
      const setup=settlementsDrillSetup(pack,key);
      let battle=startSettlementsBattle(setup,pack,key,13);
      battle=settlementsCommand(battle,{type:'initiative',dice:[19,5]});
      battle=settlementsCommand(battle,{type:'chooseFirst',teamId:setup.teamIds[0]});
      return settlementsCommand(battle,{type:'activate',actorId:setup.units[0].id});
    };
    let vertical=start('vertical-route');
    vertical=settlementsCommand(vertical,{type:'traverse',mode:'climb',destination:{x:10,y:4.6,z:1},dice:[20]});
    expect(vertical.setup.units[0].position?.z).toBe(1);
    let machinery=start('linked-machinery');
    machinery=settlementsCommand(machinery,{type:'interact',featureId:'drill-lift',terminalId:'drill-console',destination:{x:7.5,y:6.5,z:2},dice:[20]});
    expect(machinery.setup.board.structures.find(item=>item.id==='drill-lift')?.height).toBe(2);
  });

  function startGrapple() {
    const setup=settlementsDrillSetup(pack,'grapple-throw'),[holder,captive]=setup.units;
    let battle=startSettlementsBattle(setup,pack,'grapple-throw',9);
    battle=settlementsCommand(battle,{type:'initiative',dice:[19,5]});
    battle=settlementsCommand(battle,{type:'chooseFirst',teamId:holder.teamId});
    battle=settlementsCommand(battle,{type:'activate',actorId:holder.id});
    return {battle,holder,captive};
  }

  it('drags both bases at half speed and restores the captive’s pending escape', () => {
    let {battle,holder,captive}=startGrapple();
    const failed=settlementsCommand(battle,{type:'grapple',targetId:captive.id,dice:[1,20]});
    expect(failed.fighters[holder.id]).toMatchObject({holding:null,core:false,move:true,attacked:false});
    battle=settlementsCommand(battle,{type:'grapple',targetId:captive.id,dice:[20,1]});
    expect(settlementsMovePreview(battle,'move',{x:14,y:7.3,z:0}).legal).toBe(false);
    battle=settlementsCommand(battle,{type:'move',mode:'move',destination:{x:13,y:7.3,z:0}});
    expect(battle.setup.units[1].position?.x).toBeCloseTo(13);
    battle=settlementsCommand(battle,{type:'endActivation'});
    battle=settlementsCommand(battle,{type:'activate',actorId:captive.id});
    battle=parseSettlementsBattle(JSON.stringify(battle));
    expect(battle.pending?.kind).toBe('grappleEscape');
    expect(()=>settlementsCommand(battle,{type:'aim'})).toThrow('Grapple escape');
    const held=settlementsCommand(battle,{type:'escapeGrapple',dice:[1,20]});
    expect(held.fighters[captive.id].heldBy).toBe(holder.id);
    expect(held.actorId).toBeNull();
    expect(held.round).toBe(2);
    const escaped=settlementsCommand(battle,{type:'escapeGrapple',dice:[20,1]});
    expect(escaped.fighters[captive.id]).toMatchObject({heldBy:null,move:true,core:true});
    expect(escaped.fighters[holder.id].holding).toBeNull();
  });

  it('releases freely, retains the hold on a failed Throw, and throws six inches on success', () => {
    let {battle,holder,captive}=startGrapple();
    battle=settlementsCommand(battle,{type:'grapple',targetId:captive.id,dice:[20,1]});
    const released=settlementsCommand(battle,{type:'releaseGrapple'});
    expect(released.setup.units[1].position?.y).toBeCloseTo(captive.position!.y+3);
    expect(released.fighters[holder.id]).toMatchObject({holding:null,core:false,move:true});
    battle=settlementsCommand(battle,{type:'endActivation'});
    battle=settlementsCommand(battle,{type:'activate',actorId:captive.id});
    battle=settlementsCommand(battle,{type:'escapeGrapple',dice:[1,20]});
    battle=settlementsCommand(battle,{type:'initiative',dice:[19,5]});
    battle=settlementsCommand(battle,{type:'chooseFirst',teamId:holder.teamId});
    battle=settlementsCommand(battle,{type:'activate',actorId:holder.id});
    const failed=settlementsCommand(battle,{type:'throwFighter',dice:[1]});
    expect(failed.fighters[holder.id]).toMatchObject({holding:captive.id,core:false});
    const thrown=settlementsCommand(battle,{type:'throwFighter',dice:[20]});
    expect(thrown.setup.units[1].position?.y).toBeCloseTo(captive.position!.y+6);
    expect(thrown.fighters[holder.id]).toMatchObject({holding:null,core:false,move:true});
  });

  it('stops a thrown fighter at another base and pins both', () => {
    const fixture=settlementsDrillSetup(pack,'grapple-throw');
    fixture.content.teams[1].units[0].quantity=2;
    fixture.content.teams[1].pointLimit=400;
    const setup=setupFromTeams(fixture.board,fixture.content,fixture.teamIds),[holder,captive,blocker]=setup.units;
    holder.position={x:10,y:7.3,z:0};captive.position={x:10,y:8.7,z:0};blocker.position={x:10,y:13,z:0};
    setup.spatial=fixture.spatial;
    let battle=startSettlementsBattle(setup,pack,'grapple-throw',23);
    battle=settlementsCommand(battle,{type:'initiative',dice:[19,5]});
    battle=settlementsCommand(battle,{type:'chooseFirst',teamId:holder.teamId});
    battle=settlementsCommand(battle,{type:'activate',actorId:holder.id});
    battle=settlementsCommand(battle,{type:'grapple',targetId:captive.id,dice:[20,1]});
    const pinned=settlementsCommand(battle,{type:'adjudicate',cardId:'V2-117',reason:'Test the holder becoming Pinned.',cost:'none',effects:[{kind:'fighter',id:holder.id,pin:true}]});
    expect(pinned.fighters[captive.id].heldBy).toBeNull();
    expect(pinned.setup.units[1].position).toEqual(captive.position);
    const commands:SettlementsCommand[]=[
      {type:'endActivation'}, {type:'activate',actorId:captive.id}, {type:'escapeGrapple',dice:[1,20]},
      {type:'activate',actorId:blocker.id}, {type:'endActivation'}, {type:'initiative',dice:[19,5]},
      {type:'chooseFirst',teamId:holder.teamId}, {type:'activate',actorId:holder.id}, {type:'throwFighter',dice:[20]},
    ];
    for(const command of commands)battle=settlementsCommand(battle,command);
    expect(battle.setup.units[1].position?.y).toBeCloseTo(blocker.position.y-(captive.baseDiameter+blocker.baseDiameter)/2,4);
    expect(battle.fighters[captive.id].health).toBe('pinned');
    expect(battle.fighters[blocker.id].health).toBe('pinned');
  });

  it('persists a Junction box outage, clears powered smoke and leaves the manual door control available', () => {
    const setup=settlementsDrillSetup(pack,'linked-machinery'),[actor]=setup.units;
    let battle=startSettlementsBattle(setup,pack,'linked-machinery',49);
    battle=settlementsCommand(battle,{type:'initiative',dice:[19,5]});
    battle=settlementsCommand(battle,{type:'chooseFirst',teamId:actor.teamId});
    battle=settlementsCommand(battle,{type:'activate',actorId:actor.id});
    operateTerrain(battle,boardFeature(battle.setup.board,'drill-vent')!);
    expect(battle.smoke).toHaveLength(1);
    battle=settlementsCommand(battle,{type:'interact',featureId:'drill-junction'});
    battle=parseSettlementsBattle(JSON.stringify(battle));
    expect(battle.smoke).toHaveLength(0);
    expect(battle.terrainActive['drill-vent']).toBe(true);
    expect(battle.terrainPower['drill-security']).toBe(false);
    expect(battle.setup.spatial?.states['drill-security']?.open).toBeUndefined();
    expect(()=>settlementsCommand(battle,{type:'interact',terminalId:'drill-console',featureId:'drill-security',dice:[20]})).toThrow('no power');
    operateTerrain(battle,boardFeature(battle.setup.board,'drill-security')!);
    expect(battle.setup.spatial?.states['drill-security'].open).toBe(true);
    operateTerrain(battle,boardFeature(battle.setup.board,'drill-junction')!);
    expect(battle.smoke).toHaveLength(1);
  });

  it('opens a mapped Service hatch and crosses the wall by spending Move at half speed', () => {
    const setup=settlementsDrillSetup(pack,'service-hatch'),[actor]=setup.units;
    let battle=startSettlementsBattle(setup,pack,'service-hatch',27);
    battle=settlementsCommand(battle,{type:'initiative',dice:[19,5]});
    battle=settlementsCommand(battle,{type:'chooseFirst',teamId:actor.teamId});
    battle=settlementsCommand(battle,{type:'activate',actorId:actor.id});
    const cross={type:'hatchTravel',featureId:'drill-hatch'} as const;
    expect(()=>settlementsCommand(battle,cross)).toThrow('open Service hatch');
    battle=settlementsCommand(battle,{type:'interact',featureId:'drill-hatch'});
    expect(battle.fighters[actor.id]).toMatchObject({move:true,core:false});
    const slowed=structuredClone(battle);
    slowed.setup.units[0].stats.move=5;
    expect(()=>settlementsCommand(slowed,cross)).toThrow('half-speed movement');
    const crossed=settlementsCommand(battle,cross);
    expect(crossed.setup.units[0].position).toEqual({x:10,y:6,z:0});
    expect(crossed.fighters[actor.id]).toMatchObject({move:false,core:false,moved:true});
    expect(parseSettlementsBattle(JSON.stringify(crossed)).terrainActive['drill-hatch']).toBe(true);
  });

  it('uses AGI for Incapacitate and lets a simultaneous reaction finish before the stun', () => {
    const setup=settlementsDrillSetup(pack,'f02-reaction');
    const [actor,target]=setup.units;
    actor.position={x:10,y:7,z:0};
    actor.stats.agi=4;
    actor.stats.dex=0;
    actor.profileSnapshot.loadout=[...actor.profileSnapshot.loadout??[],{equipmentId:'settlements:V2-325',quantity:1}];
    setup.content.profiles.find(profile=>profile.id===actor.profileId)!.loadout=structuredClone(actor.profileSnapshot.loadout);
    let battle=startSettlementsBattle(setup,pack,'f02-reaction',39);
    battle=settlementsCommand(battle,{type:'initiative',dice:[19,5]});
    battle=settlementsCommand(battle,{type:'chooseFirst',teamId:actor.teamId});
    battle=settlementsCommand(battle,{type:'activate',actorId:actor.id});
    if(battle.pending?.kind==='reaction')battle=settlementsCommand(battle,{type:'reaction'});
    battle=settlementsCommand(battle,{type:'attack',kind:'shoot',targetId:target.id,weaponIds:['V2-325']});
    battle=settlementsCommand(battle,{type:'reaction',weaponId:settlementsWeapons(battle,target.id,'shoot')[0].id});
    battle=settlementsCommand(battle,{type:'hitDice',dice:[9,20]});
    expect(battle.fighters[target.id].stunned).toBe(false);
    expect(settlementsDiceNeeded(battle)).toBe(1);
    battle=settlementsCommand(battle,{type:'injuryDice',dice:[1]});
    expect(battle.setup.units[1].stats.wounds).toBe(target.stats.wounds);
    expect(battle.fighters[target.id]).toMatchObject({health:'pinned',stunned:true});
    expect(battle.fighters[actor.id].stress).toBe(1);
  });

  it('commits several table effects together and saves the Poisoned condition', () => {
    const setup=settlementsDrillSetup(pack,'linked-machinery'), [actor,target]=setup.units;
    let battle=startSettlementsBattle(setup,pack,'linked-machinery',72);
    const ruling={type:'adjudicate',cardId:'V2-498',reason:'Test a table-resolved poison exposure and open exit.',cost:'none'} as const;
    const poison={kind:'fighter',id:target.id,poison:true} as const;
    expect(()=>settlementsCommand(battle,{...ruling,effects:[poison,{kind:'feature',id:'missing',enabled:true}]})).toThrow('linked Settlements board feature');
    expect(battle.fighters[target.id].poison).toBeNull();
    battle=settlementsCommand(battle,{...ruling,effects:[poison,{kind:'feature',id:'drill-security',enabled:true}]});
    expect(battle.tableDecisions).toBe(1);
    expect(battle.setup.spatial?.states['drill-security'].open).toBe(true);
    expect(parseSettlementsBattle(JSON.stringify(battle)).fighters[target.id].poison?.loss).toBe(2);
    for(let round=1;round<=3;round++){
      battle=settlementsCommand(battle,{type:'initiative',dice:[19,5]});
      battle=settlementsCommand(battle,{type:'chooseFirst',teamId:actor.teamId});
      for(const unit of [actor,target]){
        battle=settlementsCommand(battle,{type:'activate',actorId:unit.id});
        battle=settlementsCommand(battle,{type:'endActivation'});
      }
      expect(battle.fighters[target.id].poison?.loss).toBe(round*2);
    }
    expect(battle.fighters[target.id].health).toBe('unconscious');
    expect(battle.winner).toBe(actor.teamId);
  });

  it('retains a terminal freeze and the source XP event across a round',()=>{
    const setup=settlementsDrillSetup(pack,'f01-open'),[operator]=setup.units;
    const board=setup.board;
    const building=makeStructure(board,'building',{x:1,y:1,w:3,d:3});
    board.structures.push(building);
    board.elements.push({id:'security',parentId:building.id,type:'doorway',name:'Security door',x:1.5,y:0,side:'north',floor:1,width:1.5,rules:{systemId:'settlements',cardId:'V2-181'}});
    board.markers.push({id:'console',name:'Terminal',type:'terminal',x:9.5,y:2.5,w:1,d:1,color:'#77aaaa',notes:'',rulesLinks:['security']});
    let battle=startSettlementsBattle(setup,pack,'f01-open',61);
    for (const die of [1,20]) {
      battle=settlementsCommand(battle,{type:'initiative',dice:[20,2]});
      battle=settlementsCommand(battle,{type:'chooseFirst',teamId:setup.teamIds[0]});
      battle=settlementsCommand(battle,{type:'activate',actorId:operator.id});
      battle=settlementsCommand(battle,{type:'interact',featureId:'security',terminalId:'console',dice:[die]});
      if (die===1) {
        expect(battle.frozenTerminals).toEqual(['console']);
        battle=settlementsCommand(battle,{type:'endActivation'});
        battle=settlementsCommand(battle,{type:'activate',actorId:setup.units[1].id});
        battle=settlementsCommand(battle,{type:'endActivation'});
        expect(battle.frozenTerminals).toEqual([]);
      }
    }
    expect(battle.setup.spatial?.states.security?.open).toBe(true);
    expect(battle.deeds.at(-1)?.ownerId).toBe('V2-482');
  });

  it('updates the campaign once and prepares the next crews from the same pack',()=>{
    const setup=holdTheBlockSetup(pack);
    const started=startSettlementsBattle(setup,pack,'hold-the-block-core-r1',76);
    const finished=settlementsCommand(started,{type:'withdraw',teamId:setup.teamIds[1],agreed:true});
    const debrief=campaignDebrief(finished);
    expect(debrief.crews.map(crew=>crew.credits)).toEqual([250,125]);
    let campaign=applyDebrief(null,finished);
    for (let i=0;i<4;i++)campaign=advanceCampaignPhase(campaign);
    expect(campaign.phase).toBe('prepare');
    expect(campaignLibrary(campaign,pack,1000).profiles).toHaveLength(12);
    expect(()=>applyDebrief(campaign,finished)).toThrow('already recorded');
  });

  it('accepts a second generic system and rejects unsupported executable operations',()=>{
    const library = {...createDefaultLibrary(),id:'crosscheck',name:'Crosscheck'};
    const definition = {schema:'nexus.game_system',version:1,id:'crosscheck',revision:1,name:'Crosscheck',description:'Generic system',
      stats:[],mechanics:[],content:[],effects:[],turnSettings:{id:'turns',version:1,name:'Turns',value:{}},actions:[],statuses:[]};
    const source={schema:'nexus.rules_pack',version:1,id:'crosscheck',name:'Crosscheck',revision:1,runtime:'generic',sourceHash:'0'.repeat(64),cards:[],definition,library};
    expect(parseRulesPack(JSON.stringify(source)).library?.name).toBe('Crosscheck');
    expect(()=>parseRulesPack(JSON.stringify({...source,definition:{...definition,effects:[{id:'unregistered',name:'Unsupported',version:1,operation:'unregistered',value:{}}]}}))).toThrow('not supported');
  });

  it('keeps the approved off-hand die separate from the full ATK variant',()=>{
    const setup=settlementsDrillSetup(pack,'dual-swords'),[attacker,defender]=setup.units;
    function rollCount(variant:'baseline'|'full-offhand-atk'){
      let battle=startSettlementsBattle(setup,pack,'dual-swords',61,1,variant);
      battle=settlementsCommand(battle,{type:'initiative',dice:[20,2]});
      battle=settlementsCommand(battle,{type:'chooseFirst',teamId:setup.teamIds[0]});
      battle=settlementsCommand(battle,{type:'activate',actorId:attacker.id});
      battle=settlementsCommand(battle,{type:'attack',kind:'fight',targetId:defender.id,weaponIds:settlementsWeapons(battle,attacker.id,'fight').map(weapon=>weapon.id)});
      expect(battle.pending?.kind).toBe('hit');
      return battle.pending?.kind==='hit'?battle.pending.attacks[0].dice.length:0;
    }
    expect(rollCount('baseline')).toBe(3);
    expect(rollCount('full-offhand-atk')).toBe(4);
  });

  it('spends both Charge actions even when before-movement fire Pins the charger',()=>{
    const setup=settlementsDrillSetup(pack,'f02-reaction'),[attacker,defender]=setup.units;
    let battle=startSettlementsBattle(setup,pack,'f02-reaction',99);
    battle=settlementsCommand(battle,{type:'initiative',dice:[20,1]});
    battle=settlementsCommand(battle,{type:'chooseFirst',teamId:setup.teamIds[0]});
    battle=settlementsCommand(battle,{type:'activate',actorId:attacker.id});
    battle=settlementsCommand(battle,{type:'reaction'});
    battle=settlementsCommand(battle,{type:'charge',targetId:defender.id,weaponIds:settlementsWeapons(battle,attacker.id,'fight').map(weapon=>weapon.id)});
    expect(battle.pending?.kind==='reaction'&&battle.pending.then).toBe('charge');
    battle=settlementsCommand(battle,{type:'reaction',weaponId:settlementsWeapons(battle,defender.id,'shoot')[0].id});
    battle=settlementsCommand(battle,{type:'hitDice',dice:[20]});
    battle=settlementsCommand(battle,{type:'injuryDice',dice:[20]});
    expect(battle.pending).toBeNull();
    expect(battle.fighters[attacker.id]).toMatchObject({health:'pinned',move:false,core:false});
    expect(battle.setup.units[0].position).toEqual(attacker.position);
  });
});
