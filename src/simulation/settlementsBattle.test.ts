import { describe, expect, it } from 'vitest';
import packData from '../../public/rules/settlements.json';
import { parseRulesPack } from './rulesPacks';
import { holdTheBlockSetup, WORKSHOP_BREAKTHROUGH, WORKSHOP_CONTROL } from './settlementsFixtures';
import { activationCandidates, parseSettlementsBattle, settlementsCommand, settlementsDiceNeeded, settlementsMovePreview, settlementsRangedChoices, settlementsTest, settlementsWeapons, startSettlementsBattle, type SettlementsCommand } from './settlementsBattle';
import { runSettlementsCase } from './settlementsBatch';
import { advanceCampaignPhase, applyDebrief, campaignAssignWorker, campaignBuild, campaignDebrief, campaignLibrary, campaignPower, campaignStashUsage, recordAftermath } from './settlementsCampaign';
import { settlementsDrillSetup } from './settlementsFixtures';
import { emptyBoard, makeStructure } from '../domain/model';
import { createDefaultLibrary } from './content';
import { boardFeature, operateTerrain } from './settlementsTerrain';
import { placeUnit, removeUnitPosition, setupFromTeams, validateBattleSetup, type BattleSetup } from './deployment';
import { deploymentWinner, guidedDeploymentTurn, rollDeployment } from './settlementsDeployment';
import { createDevice } from './settlementsDevices';
import { settlementsCoverage } from './settlementsCoverage';

const pack = parseRulesPack(JSON.stringify(packData));

function syncLoadouts(setup:BattleSetup){
  for(const unit of setup.units)setup.content.profiles.find(profile=>profile.id===unit.profileId)!.loadout=unit.profileSnapshot.loadout;
}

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
    expect(first.result.policyProbes.fight.accepted).toBe(first.result.actions.fight);
    expect(first.result.reactions.opportunities).toBe(first.result.reactions.fired+first.result.reactions.declined);
    expect(first.result.ownerEvents['V2-106']).toBeGreaterThan(0);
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

  describe.each([
    {trait:'Push',weapon:'V2-292',owner:'V2-513'},
    {trait:'Pull',weapon:'V2-575',owner:'V2-568'},
  ])('$trait collisions',({trait,weapon,owner})=>{
    function prepare(terrain:boolean,downed=false){
      const setup=holdTheBlockSetup(pack),actor=setup.units[0],target=setup.units[6];
      const collisionPartner=trait==='Pull'?actor:setup.units[7];
      setup.board.structures=[];setup.board.elements=[];setup.spatial=undefined;
      actor.position={x:4,y:4,z:0};
      target.position={x:4,y:terrain?8:trait==='Pull'?7:8,z:0};
      if(terrain){
        const y=trait==='Push'?9.4:6.4;
        setup.board.structures.push({...makeStructure(setup.board,'barrier',{x:3,y,w:2,d:.25}),height:.25});
      }else if(trait==='Push')collisionPartner.position={x:4,y:10.5,z:0};
      target.stats.armour=2;target.stats.wounds=downed?1:2;
      actor.profileSnapshot.loadout=[{equipmentId:`settlements:${weapon}`,quantity:1}];
      syncLoadouts(setup);
      let battle=startSettlementsBattle(setup,pack,'collision',42);
      battle=settlementsCommand(battle,{type:'initiative',dice:[20,1]});
      battle=settlementsCommand(battle,{type:'chooseFirst',teamId:actor.teamId});
      battle=settlementsCommand(battle,{type:'activate',actorId:actor.id});
      battle=settlementsCommand(battle,{type:'attack',kind:'shoot',targetId:target.id,weaponIds:[settlementsWeapons(battle,actor.id,'shoot')[0].id]});
      battle=settlementsCommand(battle,{type:'hitDice',dice:[20]});
      battle=settlementsCommand(battle,{type:'injuryDice',dice:[downed?20:1]});
      return {battle,target,collisionPartner};
    }

    it('offers one Damage +4 structure Injury after the weapon Injury and preserves it on reload',()=>{
      const {battle,target}=prepare(true);
      const restored=parseSettlementsBattle(JSON.stringify(battle));
      expect(restored.pending).toMatchObject({kind:'collision',actorId:target.id,ownerId:owner});
      expect(settlementsDiceNeeded(restored)).toBe(1);
      const miss=settlementsCommand(restored,{type:'collisionInjury',dice:[10]});
      expect(miss.setup.units.find(unit=>unit.id===target.id)?.stats.wounds).toBe(2);
      const wound=settlementsCommand(restored,{type:'collisionInjury',dice:[11]});
      expect(wound.setup.units.find(unit=>unit.id===target.id)?.stats.wounds).toBe(1);
      expect(wound.tableDecisions).toBe(0);
      expect(wound.fighters[target.id].stress).toBe(1);
    });

    it('makes a Down casualty Unconscious on a successful structure Injury',()=>{
      const {battle,target}=prepare(true,true);
      expect(battle.fighters[target.id].health).toBe('down');
      const result=settlementsCommand(battle,{type:'collisionInjury',dice:[20]});
      expect(result.fighters[target.id].health).toBe('unconscious');
    });

    it('Pins both fighters on contact without adding Injury or Stress',()=>{
      const {battle,target,collisionPartner}=prepare(false);
      expect(battle.pending).toBeNull();
      expect(battle.setup.units.find(unit=>unit.id===target.id)?.stats.wounds).toBe(2);
      expect(battle.setup.units.find(unit=>unit.id===collisionPartner.id)?.stats.wounds).toBe(collisionPartner.stats.wounds);
      expect(battle.fighters[target.id]).toMatchObject({health:'pinned',stress:1});
      expect(battle.fighters[collisionPartner.id]).toMatchObject({health:'pinned',stress:0});
    });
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

  function startConveyor(end:'fall'|'crush'|'stop',height=4) {
    const setup=settlementsDrillSetup(pack,'conveyor'),[operator,rider]=setup.units;
    const belt=setup.board.structures.find(structure=>structure.id==='drill-conveyor')!;
    belt.rules!.parameters!.highEnd=end;
    if(end==='crush')belt.rules!.parameters!.highCrushDepth=1;
    belt.height=height;
    rider.position!.z=height;
    rider.stats.armour=6;
    setup.board.markers.find(marker=>marker.id==='drill-loot')!.elevation=height;
    let battle=startSettlementsBattle(setup,pack,'conveyor',62);
    battle=settlementsCommand(battle,{type:'initiative',dice:[19,5]});
    battle=settlementsCommand(battle,{type:'chooseFirst',teamId:operator.teamId});
    battle=settlementsCommand(battle,{type:'activate',actorId:operator.id});
    return {battle,operator,rider,belt};
  }

  it('moves cargo without moving the conveyor and restores a pending armour-ignoring fall',()=>{
    const {battle,operator,rider,belt}=startConveyor('fall');
    const operate={type:'interact',featureId:belt.id,conveyor:{direction:1,distance:3}} as const;
    const failed=settlementsCommand(battle,{...operate,dice:[1]});
    expect(failed.fighters[operator.id].core).toBe(false);
    expect(failed.setup.board).toEqual(battle.setup.board);
    expect(failed.setup.units[1].position).toEqual(rider.position);
    expect(()=>settlementsCommand(battle,{...operate,conveyor:{direction:1,distance:6.25}})).toThrow('up to 6 inches');
    expect(battle.fighters[operator.id].core).toBe(true);
    const moved=settlementsCommand(battle,{...operate,dice:[20]});
    expect(moved.setup.board.structures.find(item=>item.id===belt.id)).toEqual(belt);
    expect(moved.setup.board.structures.find(item=>item.id==='drill-scatter')?.x).toBe(10);
    expect(moved.setup.board.markers.find(item=>item.id==='drill-loot')).toMatchObject({x:10,elevation:4});
    const restored=parseSettlementsBattle(JSON.stringify(moved));
    expect(restored.pending?.kind).toBe('machinery');
    expect(settlementsDiceNeeded(restored)).toBe(2);
    const landed=settlementsCommand(restored,{type:'machineryDice',dice:[13,12]});
    expect(landed.setup.units[1].position).toEqual({x:15,y:8,z:0});
    expect(landed.setup.units[1].stats.wounds).toBe(rider.stats.wounds-1);
    expect(landed.fighters[rider.id]).toMatchObject({health:'pinned',stress:1});
    expect(landed.pending).toBeNull();
  });

  it('resolves one Crush escape or one Damage 4 Injury through a linked terminal',()=>{
    const {battle,rider,belt}=startConveyor('crush');
    const moved=settlementsCommand(battle,{type:'interact',featureId:belt.id,terminalId:'drill-belt-console',
      conveyor:{direction:1,distance:3},dice:[20]});
    expect(moved.pending).toMatchObject({kind:'machinery',stage:'escape'});
    const escape=settlementsCommand(moved,{type:'machineryDice',dice:[20]});
    expect(escape.pending).toBeNull();
    expect(escape.fighters[rider.id].health).toBe('pinned');
    expect(escape.setup.units[1].stats.wounds).toBe(rider.stats.wounds);
    const failure=parseSettlementsBattle(JSON.stringify(settlementsCommand(moved,{type:'machineryDice',dice:[1]})));
    expect(settlementsDiceNeeded(failure)).toBe(1);
    const injured=settlementsCommand(failure,{type:'machineryDice',dice:[9]});
    expect(injured.setup.units[1].stats.wounds).toBe(rider.stats.wounds-1);
    expect(injured.fighters[rider.id]).toMatchObject({health:'pinned',stress:0});
  });

  it('retains passengers on the deck during a short reverse move and rejects overrunning a safe end',()=>{
    const {battle,rider,belt}=startConveyor('stop');
    expect(()=>settlementsCommand(battle,{type:'interact',featureId:belt.id,conveyor:{direction:1,distance:3},dice:[20]})).toThrow('safe end');
    const moved=settlementsCommand(battle,{type:'interact',featureId:belt.id,conveyor:{direction:-1,distance:.5},dice:[20]});
    expect(moved.setup.units[1].position).toEqual({x:rider.position!.x-.5,y:8,z:4});
    expect(moved.pending).toBeNull();
  });

  function machineStart(fixture:string) {
    const setup=settlementsDrillSetup(pack,fixture),[operator,target]=setup.units;
    target.stats.armour=6;
    let battle=startSettlementsBattle(setup,pack,fixture,42);
    battle=settlementsCommand(battle,{type:'initiative',dice:[19,5]});
    battle=settlementsCommand(battle,{type:'chooseFirst',teamId:operator.teamId});
    battle=settlementsCommand(battle,{type:'activate',actorId:operator.id});
    return {battle,operator,target};
  }

  function machineNextRound(battle:ReturnType<typeof startSettlementsBattle>,operatorId:string) {
    while(battle.phase==='activation'){
      battle=settlementsCommand(battle,battle.actorId?{type:'endActivation'}:{type:'activate',actorId:activationCandidates(battle)[0].id});
    }
    battle=settlementsCommand(battle,{type:'initiative',dice:[19,5]});
    battle=settlementsCommand(battle,{type:'chooseFirst',teamId:battle.setup.units.find(unit=>unit.id===operatorId)!.teamId});
    return settlementsCommand(battle,{type:'activate',actorId:operatorId});
  }

  it('collects and moves crane cargo separately, then offers one AGI escape from its drop',()=>{
    const {battle,operator,target}=machineStart('cargo-crane');
    const use={type:'interact',featureId:'drill-crane',terminalId:'drill-machine-console',dice:[20]} as const;
    const interact=(state:typeof battle,crane:Extract<SettlementsCommand,{type:'interact'}>['crane'])=>
      settlementsCommand(state,{...use,dice:[20],crane});
    expect(()=>interact(battle,{operation:'drop'})).toThrow('Collect cargo');
    expect(()=>interact(battle,{operation:'move',destination:{x:11,y:9,z:4}})).toThrow('on the cable');
    const picked=interact(battle,{operation:'pickup'});
    expect(boardFeature(picked.setup.board,'drill-cargo')).toMatchObject({x:5.5,y:7.5,elevation:4});
    expect(()=>interact(picked,{operation:'move',destination:{x:12,y:8,z:4}})).toThrow(/Core/i);
    const moved=interact(machineNextRound(picked,operator.id),{operation:'move',destination:{x:12,y:8,z:4}});
    expect(boardFeature(moved.setup.board,'drill-cargo')).toMatchObject({x:11.5,y:7.5,elevation:4});
    const dropped=interact(machineNextRound(moved,operator.id),{operation:'drop'});
    expect(dropped.terrainActive['drill-crane']).toBe(false);
    expect(boardFeature(dropped.setup.board,'drill-cargo')).toMatchObject({x:11.5,y:7.5,elevation:0});
    const saved=parseSettlementsBattle(JSON.stringify(dropped));
    expect(settlementsDiceNeeded(saved)).toBe(1);
    const escaped=settlementsCommand(saved,{type:'machineryDice',dice:[20]});
    expect(escaped.pending).toBeNull();
    expect(escaped.setup.units[1].stats.wounds).toBe(target.stats.wounds);
    const clear=escaped.setup.units[1].position!;
    expect(Math.hypot(clear.x-12,clear.y-8)-target.baseDiameter/2-.5).toBeCloseTo(1,2);
    const failed=settlementsCommand(saved,{type:'machineryDice',dice:[1]});
    expect(settlementsDiceNeeded(failed)).toBe(1);
    expect(settlementsCommand(failed,{type:'machineryDice',dice:[9]}).setup.units[1].stats.wounds).toBe(target.stats.wounds-1);
  });

  it('closes compactor walls, moves its casualties clear and restores the original walls on reopening',()=>{
    const {battle,operator,target}=machineStart('compactor');
    const use={type:'interact',featureId:'drill-compactor',terminalId:'drill-machine-console',dice:[20]} as const;
    const closed=settlementsCommand(battle,{...use,dice:[20]});
    expect(closed.terrainActive['drill-compactor']).toBe(true);
    expect(closed.setup.board.elements.map(wall=>wall.x)).toEqual([4,4]);
    expect(settlementsDiceNeeded(closed)).toBe(1);
    const escaped=settlementsCommand(parseSettlementsBattle(JSON.stringify(closed)),{type:'machineryDice',dice:[20]});
    expect(escaped.fighters[target.id].health).toBe('pinned');
    const reopened=settlementsCommand(machineNextRound(escaped,operator.id),{...use,dice:[20]});
    expect(reopened.terrainActive['drill-compactor']).toBe(false);
    expect(reopened.setup.board.elements.map(wall=>wall.x)).toEqual([3,5]);
  });

  it('rerolls tied deployment, places the losing crew first, and preserves the order in setup files',()=>{
    const initial=holdTheBlockSetup(pack,emptyBoard(32,24));
    const [north,south]=initial.teamIds;
    const a=initial.units.find(unit=>unit.teamId===north)!, b=initial.units.find(unit=>unit.teamId===south)!;
    const tied=rollDeployment({rng:96,rolls:[],order:[]},[10,10]);
    expect(deploymentWinner(tied)).toBeNull();
    const deployment={...rollDeployment(tied,[20,1]),zoneId:'north-edge'};
    initial.rulesPack={id:pack.id,revision:pack.revision,sourceHash:pack.sourceHash,deployment};
    expect(guidedDeploymentTurn(initial)).toBe(south);
    expect(()=>placeUnit(initial,a.id,2,2)).toThrow('current deployment crew');
    expect(()=>placeUnit(initial,b.id,2,18.25)).toThrow('entire base');
    const placed=placeUnit(initial,b.id,2,22);
    expect(deployment.order).toEqual([]);
    const restored=validateBattleSetup(JSON.parse(JSON.stringify(placed)));
    expect(guidedDeploymentTurn(restored)).toBe(north);
    const after=placeUnit(restored,a.id,2,2);
    expect(after.rulesPack?.deployment?.order).toEqual([b.id,a.id]);
    expect(()=>removeUnitPosition(after,b.id)).toThrow('most recently placed');
    expect(guidedDeploymentTurn(removeUnitPosition(after,a.id))).toBe(north);
  });

  it('gives two Moves at the next activation and resolves On Me before the other crew activates',()=>{
    const setup=holdTheBlockSetup(pack),[leader,ally,second]=setup.units;
    leader.position={x:4,y:3,z:0};ally.position={x:4,y:6,z:0};second.position={x:6,y:5,z:0};
    leader.profileSnapshot.loadout=[...(leader.profileSnapshot.loadout??[]),
      ...['V2-525','V2-536'].map(id=>({equipmentId:`settlements:${id}`,quantity:1}))];
    syncLoadouts(setup);
    let battle=startSettlementsBattle(setup,pack,'support-skills',70);
    battle=settlementsCommand(battle,{type:'initiative',dice:[20,1]});
    battle=settlementsCommand(battle,{type:'chooseFirst',teamId:leader.teamId});
    battle=settlementsCommand(battle,{type:'activate',actorId:leader.id});
    expect(()=>settlementsCommand(battle,{type:'skill',skillId:'V2-536',targetIds:[ally.id,ally.id]})).toThrow('distinct');
    battle=settlementsCommand(battle,{type:'skill',skillId:'V2-536',targetIds:[ally.id,second.id]});
    battle=settlementsCommand(battle,{type:'endActivation',followId:ally.id});
    expect(battle.actorId).toBe(ally.id);
    expect(battle.fighters[ally.id]).toMatchObject({coordination:'extra-move',stress:0,move:true,core:true});
    battle=settlementsCommand(parseSettlementsBattle(JSON.stringify(battle)),{type:'move',mode:'move',destination:{x:4,y:7,z:0}});
    expect(battle.fighters[ally.id]).toMatchObject({coordination:'spent',stress:0,move:true});
    battle=settlementsCommand(battle,{type:'move',mode:'move',destination:{x:4,y:8,z:0}});
    expect(battle.fighters[ally.id].move).toBe(false);
    battle=settlementsCommand(battle,{type:'endActivation'});
    expect(battle.fighters[ally.id].stress).toBe(1);
    expect(battle.fighters[ally.id].coordination).toBeUndefined();
    expect(battle.turn).toBe(setup.teamIds[1]);
  });

  it('selects one ranged instance and converts Move for two Motivate attacks',()=>{
    const setup=holdTheBlockSetup(pack),[leader,ally,second]=setup.units,opponent=setup.units[6];
    leader.position={x:4,y:3,z:0};ally.position={x:4,y:6,z:0};second.position={x:6,y:5,z:0};opponent.position={x:4,y:12,z:0};
    leader.profileSnapshot.loadout=[...(leader.profileSnapshot.loadout??[]),{equipmentId:'settlements:V2-342',quantity:1},{equipmentId:'settlements:V2-525',quantity:1}];
    ally.profileSnapshot.loadout=['V2-524','V2-290','V2-293','V2-286'].map(id=>({equipmentId:`settlements:${id}`,quantity:1}));
    syncLoadouts(setup);
    let battle=startSettlementsBattle(setup,pack,'motivate',70);
    battle=settlementsCommand(battle,{type:'initiative',dice:[20,1]});
    battle=settlementsCommand(battle,{type:'chooseFirst',teamId:leader.teamId});
    battle=settlementsCommand(battle,{type:'activate',actorId:leader.id});
    const motivate={type:'skill',skillId:'V2-342',targetIds:[ally.id,second.id]} as const;
    const failed=settlementsCommand(battle,{...motivate,targetIds:[...motivate.targetIds],dice:[1]});
    expect(failed.fighters[ally.id].motivateQueued).toBeUndefined();
    battle=settlementsCommand(battle,{...motivate,targetIds:[...motivate.targetIds],dice:[20]});
    battle=settlementsCommand(battle,{type:'endActivation',followId:ally.id});
    expect(battle.pending?.kind).toBe('planningAhead');
    const carbine=settlementsRangedChoices(battle,ally.id).find(choice=>choice.name==='Carbine')!;
    battle=settlementsCommand(parseSettlementsBattle(JSON.stringify(battle)),{type:'selectRanged',weaponId:carbine.id});
    expect(settlementsWeapons(battle,ally.id,'shoot').map(choice=>choice.id)).toEqual([carbine.id]);
    expect(settlementsWeapons(battle,ally.id,'fight')[0].name).toBe('Sword / Machete');
    battle=settlementsCommand(battle,{type:'convertMotivatedMove'});
    expect(battle.fighters[ally.id]).toMatchObject({core:true,move:false,extraCore:true});
    const fire={type:'attack',kind:'shoot',targetId:opponent.id,weaponIds:[carbine.id]} as const;
    for(let i=0;i<2;i++){
      battle=settlementsCommand(battle,{...fire,weaponIds:[carbine.id]});
      battle=settlementsCommand(battle,{type:'hitDice',dice:Array(settlementsDiceNeeded(battle)).fill(1)});
      if(battle.pending?.kind==='reroll')battle=settlementsCommand(battle,{type:'reroll',choices:[],dice:[]});
      if(battle.pending?.kind==='injury')battle=settlementsCommand(battle,{type:'injuryDice',dice:[]});
    }
    expect(battle.fighters[ally.id]).toMatchObject({attacked:true,motivate:'repeated',core:false});
    expect(()=>settlementsCommand(battle,{...fire,weaponIds:[carbine.id]})).toThrow('no attacks remaining');
  });

  it.each([false,true])('resolves Eyes Peeled only after end reactions, with end reaction casualty %s',downAtEnd=>{
    const setup=holdTheBlockSetup(pack),shooter=setup.units[0],target=setup.units[6],watcher=setup.units[7];
    setup.board.structures=[];setup.board.elements=[];setup.spatial=undefined;
    shooter.position={x:4,y:4,z:0};target.position={x:4,y:8,z:0};
    watcher.position={x:7,y:8,z:0};
    shooter.stats.wounds=2;target.stats.wounds=1;
    shooter.profileSnapshot.loadout=[{equipmentId:'settlements:V2-290',quantity:1},{equipmentId:'settlements:V2-523',quantity:1}];
    target.profileSnapshot.loadout=[{equipmentId:'settlements:V2-290',quantity:1}];
    watcher.profileSnapshot.loadout=[{equipmentId:'settlements:V2-290',quantity:1}];
    syncLoadouts(setup);
    let battle=startSettlementsBattle(setup,pack,'eyes-peeled',75);
    battle.fighters[target.id].alert=true;
    battle=settlementsCommand(battle,{type:'initiative',dice:[20,1]});
    battle=settlementsCommand(battle,{type:'chooseFirst',teamId:shooter.teamId});
    battle=settlementsCommand(battle,{type:'activate',actorId:shooter.id});
    battle=settlementsCommand(battle,{type:'reaction'});
    battle=settlementsCommand(battle,{type:'attack',kind:'shoot',targetId:target.id,weaponIds:[settlementsWeapons(battle,shooter.id,'shoot')[0].id]});
    battle=settlementsCommand(battle,{type:'reaction',weaponId:settlementsWeapons(battle,target.id,'shoot')[0].id});
    battle=settlementsCommand(battle,{type:'hitDice',dice:[20,20]});
    const simultaneous=structuredClone(battle);
    simultaneous.setup.units.find(unit=>unit.id===shooter.id)!.stats.wounds=1;
    const bothDown=settlementsCommand(simultaneous,{type:'injuryDice',dice:[20,20]});
    expect(bothDown.fighters[shooter.id]).toMatchObject({health:'down',alert:false});
    expect(bothDown.eyesPeeledQueued).toBeUndefined();
    battle=settlementsCommand(battle,{type:'injuryDice',dice:[20,20]});
    expect(battle.fighters[shooter.id]).toMatchObject({health:'pinned',alert:false,stress:1});
    expect(battle.fighters[target.id]).toMatchObject({health:'down',reacted:true});
    expect(battle.eyesPeeled).toBeUndefined();
    battle=parseSettlementsBattle(JSON.stringify(battle));
    battle.fighters[watcher.id].alert=true;
    battle=settlementsCommand(battle,{type:'endActivation'});
    expect(battle.pending).toMatchObject({kind:'reaction',then:'end',candidates:[watcher.id]});
    expect(battle.eyesPeeled).toBeUndefined();
    if(downAtEnd){
      battle=settlementsCommand(battle,{type:'reaction',weaponId:settlementsWeapons(battle,watcher.id,'shoot')[0].id});
      battle=settlementsCommand(battle,{type:'hitDice',dice:[20]});
      battle=settlementsCommand(battle,{type:'injuryDice',dice:[20]});
      expect(battle.fighters[shooter.id]).toMatchObject({health:'down',alert:false});
      expect(battle.eyesPeeled).toBeUndefined();
    }else{
      battle=settlementsCommand(battle,{type:'reaction'});
      expect(battle.eyesPeeled?.awards).toEqual([{sourceId:shooter.id,defeatedId:target.id}]);
      battle=settlementsCommand(parseSettlementsBattle(JSON.stringify(battle)),{type:'eyesAlert',recipientId:shooter.id});
      expect(battle.fighters[shooter.id]).toMatchObject({health:'pinned',alert:true});
    }
    expect(battle.actorId).toBeNull();
  });

  function startScreeningGrapple(){
    const setup=holdTheBlockSetup(pack),holder=setup.units[0],behind=setup.units[1],captive=setup.units[6],shooter=setup.units[7];
    setup.board.structures=[];setup.board.elements=[];setup.spatial=undefined;
    holder.position={x:8,y:8,z:0};captive.position={x:8,y:10.08,z:0};shooter.position={x:8,y:4,z:0};behind.position={x:8,y:13,z:0};
    shooter.facing=0;
    holder.profileSnapshot.loadout=[{equipmentId:'settlements:V2-308',quantity:1}];
    shooter.profileSnapshot.loadout=[{equipmentId:'settlements:V2-290',quantity:1},{equipmentId:'settlements:V2-259',quantity:1}];
    syncLoadouts(setup);
    let battle=startSettlementsBattle(setup,pack,'screening-grapple',21);
    battle.fighters[holder.id].alert=true;
    battle.fighters[captive.id].alert=true;
    battle=settlementsCommand(battle,{type:'initiative',dice:[20,1]});
    battle=settlementsCommand(battle,{type:'chooseFirst',teamId:holder.teamId});
    battle=settlementsCommand(battle,{type:'activate',actorId:holder.id});
    if(battle.pending?.kind==='reaction')battle=settlementsCommand(battle,{type:'reaction'});
    battle=settlementsCommand(battle,{type:'grapple',targetId:captive.id,dice:[20,1]});
    return {battle,holder,behind,captive,shooter};
  }

  it('clears ALERT on Grapple and transfers direct, through-line and area exposure to the captive',()=>{
    let {battle,holder,behind,captive,shooter}=startScreeningGrapple();
    expect(battle.fighters[holder.id]).toMatchObject({holding:captive.id,alert:false});
    expect(battle.fighters[captive.id]).toMatchObject({heldBy:holder.id,alert:false});
    expect(()=>settlementsCommand(battle,{type:'alert'})).toThrow('cannot gain ALERT');
    battle=settlementsCommand(battle,{type:'endActivation'});
    battle=settlementsCommand(battle,{type:'activate',actorId:shooter.id});
    const weaponId=settlementsWeapons(battle,shooter.id,'shoot')[0].id;
    const shoot={type:'attack',kind:'shoot',weaponIds:[weaponId]} as const;
    const direct=settlementsCommand(battle,{...shoot,weaponIds:[weaponId],targetId:holder.id});
    expect(direct.pending).toMatchObject({kind:'hit',attacks:[{targetId:captive.id}]});
    const screened=settlementsCommand(battle,{...shoot,weaponIds:[weaponId],targetId:behind.id,interceptionDie:3});
    expect(screened.pending).toMatchObject({kind:'hit',attacks:[{targetId:captive.id}]});
    const clear=settlementsCommand(battle,{...shoot,weaponIds:[weaponId],targetId:behind.id,interceptionDie:4});
    expect(clear.pending).toMatchObject({kind:'hit',attacks:[{targetId:behind.id}]});
    for(const y of [7.8,8.3]){
      const blast=settlementsCommand(battle,{type:'area',itemId:'V2-259',point:{x:8,y,z:0},dice:[20]});
      expect(blast.pending).toMatchObject({kind:'areaInjury',targetIds:[captive.id]});
      expect(settlementsDiceNeeded(blast)).toBe(1);
    }
  });

  it('allows either crew to start End Phase tests and releases the captive immediately on failed Break',()=>{
    const {battle,holder,captive,shooter}=startScreeningGrapple();
    battle.actorId=null;battle.phase='morale';battle.turn=null;
    battle.fighters[holder.id].stress=2;battle.fighters[shooter.id].stress=2;
    battle.moraleQueue=[{id:holder.id,rally:false},{id:shooter.id,rally:false}];
    const holderRoll={type:'morale',actorId:holder.id,dice:[1]} as const;
    const enemyRoll={type:'morale',actorId:shooter.id,dice:[20]} as const;
    const holderFirst=settlementsCommand(battle,{...holderRoll,dice:[1]});
    expect(holderFirst.fighters[captive.id].heldBy).toBeNull();
    const enemyFirst=settlementsCommand(battle,{...enemyRoll,dice:[20]});
    expect(enemyFirst.fighters[captive.id].heldBy).toBe(holder.id);
    const resolvedA=settlementsCommand(holderFirst,{...enemyRoll,dice:[20]});
    const resolvedB=settlementsCommand(enemyFirst,{...holderRoll,dice:[1]});
    expect(resolvedA.fighters).toEqual(resolvedB.fighters);
    expect(resolvedA.scores).toEqual(resolvedB.scores);
  });

  function returnFireSetup(item:string,splash:boolean){
    const setup=holdTheBlockSetup(pack),actor=setup.units[0],declared=setup.units[6],extra=setup.units[7];
    setup.board.structures=[];setup.board.elements=[];setup.spatial=undefined;
    actor.position={x:4,y:4,z:0};declared.position={x:4,y:8,z:0};extra.position=splash?{x:5.7,y:8,z:0}:{x:4,y:11,z:0};
    actor.stats.wounds=1;declared.stats.wounds=1;
    actor.profileSnapshot.loadout=[{equipmentId:`settlements:${item}`,quantity:1}];
    declared.profileSnapshot.loadout=[{equipmentId:'settlements:V2-290',quantity:1}];
    syncLoadouts(setup);
    let battle=startSettlementsBattle(setup,pack,'return-fire-declared-target',21);
    battle=settlementsCommand(battle,{type:'initiative',dice:[20,1]});
    battle=settlementsCommand(battle,{type:'chooseFirst',teamId:actor.teamId});
    battle=settlementsCommand(battle,{type:'activate',actorId:actor.id});
    battle.fighters[declared.id].alert=true;battle.fighters[extra.id].alert=true;
    return {battle,actor,declared,extra};
  }

  it('opens Return Fire only for the declared Impale target, with all shots in the same exchange',()=>{
    let {battle,actor,declared,extra}=returnFireSetup('V2-575',false);
    battle=settlementsCommand(battle,{type:'attack',kind:'shoot',weaponIds:[settlementsWeapons(battle,actor.id,'shoot')[0].id],targetId:declared.id});
    expect(battle.pending).toMatchObject({kind:'reaction',then:'exchange',candidates:[declared.id]});
    battle=settlementsCommand(battle,{type:'reaction',weaponId:settlementsWeapons(battle,declared.id,'shoot')[0].id});
    expect(battle.pending).toMatchObject({kind:'hit',attacks:[{targetId:declared.id},{targetId:extra.id},{targetId:actor.id}]});
    expect(battle.fighters[extra.id]).toMatchObject({alert:true,reacted:false});
    expect(settlementsDiceNeeded(battle)).toBe(3);
  });

  it('opens Return Fire only for the declared area target before scatter and resolves both sides together',()=>{
    let {battle,actor,declared,extra}=returnFireSetup('V2-259',true);
    const point=declared.position!;
    const unnamed=settlementsCommand(battle,{type:'area',itemId:'V2-259',point,dice:[20]});
    expect(unnamed.pending).toMatchObject({kind:'areaInjury',targetIds:[declared.id,extra.id]});
    const before=battle.rng;
    battle=settlementsCommand(battle,{type:'area',itemId:'V2-259',targetId:declared.id,point});
    expect(battle.rng).toBe(before);
    expect(battle.pending).toMatchObject({kind:'reaction',then:'exchange',candidates:[declared.id]});
    battle=settlementsCommand(parseSettlementsBattle(JSON.stringify(battle)),{type:'reaction',weaponId:settlementsWeapons(battle,declared.id,'shoot')[0].id});
    expect(battle.pending).toMatchObject({kind:'areaRoll'});
    battle=settlementsCommand(parseSettlementsBattle(JSON.stringify(battle)),{type:'areaRoll',dice:[20]});
    battle=settlementsCommand(battle,{type:'hitDice',dice:[20]});
    expect(battle.setup.units.find(unit=>unit.id===actor.id)?.stats.wounds).toBe(1);
    expect(battle.setup.units.find(unit=>unit.id===declared.id)?.stats.wounds).toBe(1);
    battle=settlementsCommand(battle,{type:'injuryDice',dice:[20,20,1]});
    expect([actor,declared].map(unit=>battle.fighters[unit.id].health)).toEqual(['down','down']);
    expect(battle.fighters[extra.id]).toMatchObject({reacted:false,stress:2});
  });

  it('lets the Whip wielder walk away while a Spear-equipped Entangled target cannot Disengage',()=>{
    const setup=settlementsDrillSetup(pack,'melee-contact'),[whip,spear]=setup.units;
    whip.position={x:8,y:4,z:0};spear.position={x:8,y:7.2,z:0};
    whip.profileSnapshot.loadout=[{equipmentId:'settlements:V2-579',quantity:1}];
    spear.profileSnapshot.loadout=[{equipmentId:'settlements:V2-288',quantity:1}];
    syncLoadouts(setup);
    let battle=startSettlementsBattle(setup,pack,'whip-entangle',21);
    battle=settlementsCommand(battle,{type:'initiative',dice:[20,1]});
    battle=settlementsCommand(battle,{type:'chooseFirst',teamId:whip.teamId});
    battle=settlementsCommand(battle,{type:'activate',actorId:whip.id});
    const retreat={x:8,y:2.5,z:0};
    expect(settlementsMovePreview(battle,'move',retreat).legal).toBe(false);
    battle=settlementsCommand(battle,{type:'attack',kind:'fight',targetId:spear.id,weaponIds:[settlementsWeapons(battle,whip.id,'fight')[0].id]});
    battle=settlementsCommand(battle,{type:'hitDice',dice:[20,...Array(settlementsDiceNeeded(battle)-1).fill(1)]});
    battle=settlementsCommand(battle,{type:'injuryDice',dice:[1]});
    expect(battle.fighters[spear.id].entangledBy).toBe(whip.id);
    const moved=settlementsCommand(battle,{type:'move',mode:'move',destination:retreat});
    expect(moved.setup.units[0].position).toEqual(retreat);
    expect(moved.fighters[spear.id].entangledBy).toBeNull();
    battle=settlementsCommand(battle,{type:'endActivation'});
    battle=settlementsCommand(battle,{type:'activate',actorId:spear.id});
    const escape={x:8,y:8.15,z:0};
    expect(()=>settlementsCommand(battle,{type:'disengage',destination:escape,dice:[20]})).toThrow('Entangle prevents Disengage');
    expect(settlementsMovePreview(battle,'move',escape).legal).toBe(false);
  });

  it('withdraws on forced flight when the oriented base reaches the edge',()=>{
    const setup=settlementsDrillSetup(pack,'f01-open'),[runner]=setup.units;
    runner.baseShape='rectangle';runner.baseDepth=.5;
    runner.profileSnapshot.baseShape='rectangle';runner.profileSnapshot.baseDepth=.5;
    const profile=setup.content.profiles.find(item=>item.id===runner.profileId)!;
    profile.baseShape='rectangle';profile.baseDepth=.5;
    let battle=startSettlementsBattle(setup,pack,'flight-edge',21);
    battle.fighters[runner.id].morale='bugging-out';
    battle=settlementsCommand(battle,{type:'initiative',dice:[20,1]});
    battle=settlementsCommand(battle,{type:'chooseFirst',teamId:runner.teamId});
    battle=settlementsCommand(battle,{type:'activate',actorId:runner.id});
    const near=settlementsCommand(battle,{type:'flight',destination:{x:10,y:.3,z:0}});
    expect(near.fighters[runner.id].health).toBe('standing');
    const atEdge=settlementsCommand(battle,{type:'flight',destination:{x:10,y:.25,z:0}});
    expect(atEdge.fighters[runner.id].health).toBe('withdrawn');
    expect(atEdge.setup.units[0].position).toBeNull();
  });

  it('deploys a reusable ladder to a supported ledge and uses it without a climb roll',()=>{
    const setup=settlementsDrillSetup(pack,'vertical-route'),[unit]=setup.units;
    unit.profileSnapshot.loadout=[{equipmentId:'settlements:V2-262',quantity:1}];
    syncLoadouts(setup);
    let battle=startSettlementsBattle(setup,pack,'test-ladder',21);
    battle=settlementsCommand(battle,{type:'initiative',dice:[20,1]});
    battle=settlementsCommand(battle,{type:'chooseFirst',teamId:unit.teamId});
    battle=settlementsCommand(battle,{type:'activate',actorId:unit.id});
    const before=battle.rng,destination={x:10,y:4.6,z:1};
    battle=settlementsCommand(battle,{type:'deployLadder',destination});
    expect(battle.setup.spatial?.links[0]).toMatchObject({from:unit.position,to:destination,enabled:true});
    battle=settlementsCommand(parseSettlementsBattle(JSON.stringify(battle)),{type:'move',mode:'move',destination});
    expect(battle.rng).toBe(before);
    expect(battle.setup.units[0].position).toEqual(destination);
    expect(battle.setup.spatial?.links[0].enabled).toBe(true);
  });

  it('deploys durable Heavy cover with one Core and keeps the route blocked',()=>{
    const setup=settlementsDrillSetup(pack,'f01-open'),[unit,opponent]=setup.units;
    unit.position={x:4,y:4,z:0};opponent.position={x:4,y:12,z:0};
    unit.profileSnapshot.loadout=[{equipmentId:'settlements:V2-209',quantity:1}];
    syncLoadouts(setup);
    let battle=startSettlementsBattle(setup,pack,'folding-barricade',21);
    battle=settlementsCommand(battle,{type:'initiative',dice:[20,1]});
    battle=settlementsCommand(battle,{type:'chooseFirst',teamId:unit.teamId});
    battle=settlementsCommand(battle,{type:'activate',actorId:unit.id});
    const start={x:2.5,y:4.75,z:0},end={x:5.5,y:4.75,z:0};
    expect(()=>settlementsCommand(battle,{type:'deployBarricade',start,end:{...end,x:6}})).toThrow('3 inches');
    const before=battle.rng;
    battle=settlementsCommand(battle,{type:'deployBarricade',start,end});
    const barrier=battle.setup.board.structures.find(item=>item.rules?.cardId==='V2-209')!;
    expect(battle.rng).toBe(before);
    expect(battle.fighters[unit.id]).toMatchObject({core:false,move:true,fieldTools:{'V2-209':1}});
    expect(battle.setup.spatial?.profiles[barrier.id]).toMatchObject({durability:0,cover:1,traversable:false});
    expect(settlementsMovePreview(battle,'move',{x:4,y:5,z:0}).legal).toBe(false);
    expect(parseSettlementsBattle(JSON.stringify(battle)).setup.board.structures).toContainEqual(barrier);
  });

  it('blocks shots through an active enemy Shield drone and ignores its first hit before Injury',()=>{
    const setup=settlementsDrillSetup(pack,'f01-open'),[unit,opponent]=setup.units;
    unit.position={x:4,y:4,z:0};opponent.position={x:4,y:12,z:0};
    unit.profileSnapshot.loadout=[{equipmentId:'settlements:V2-294',quantity:1}];
    syncLoadouts(setup);
    let battle=startSettlementsBattle(setup,pack,'shield-drone',21);
    battle.devices.push(createDevice(pack.cards.find(card=>card.id==='V2-547')!,{x:4,y:9,z:0},'shield',opponent.id,opponent.teamId,180,1));
    battle=settlementsCommand(battle,{type:'initiative',dice:[20,1]});
    battle=settlementsCommand(battle,{type:'chooseFirst',teamId:unit.teamId});
    battle=settlementsCommand(battle,{type:'activate',actorId:unit.id});
    const weaponId=settlementsWeapons(battle,unit.id,'shoot')[0].id;
    expect(()=>settlementsCommand(battle,{type:'attack',kind:'shoot',targetId:opponent.id,weaponIds:[weaponId]})).toThrow('obscured');
    const declared=settlementsCommand(battle,{type:'attackDevice',mode:'shoot',deviceId:'shield',weaponId});
    const count=settlementsDiceNeeded(declared);
    expect(count).toBeGreaterThan(1);
    const single=settlementsCommand(declared,{type:'deviceAttackDice',dice:[20,...Array(count-1).fill(1)]});
    expect(single.pending).toBeNull();
    expect(single.devices[0].wounds).toBe(1);
    const second=settlementsCommand(declared,{type:'deviceAttackDice',dice:[20,20,...Array(count-2).fill(1)]});
    expect(settlementsDiceNeeded(second)).toBe(1);
    const downed=settlementsCommand(parseSettlementsBattle(JSON.stringify(second)),{type:'deviceAttackDice',dice:[20]});
    expect(downed.devices[0]).toMatchObject({state:'down',wounds:0});
  });

  it('offers one free Riposte after no hits and suppresses a counter to the counter',()=>{
    const setup=settlementsDrillSetup(pack,'melee-contact'),[attacker,defender]=setup.units;
    for(const unit of setup.units)unit.profileSnapshot.loadout=[{equipmentId:'settlements:V2-286',quantity:1},{equipmentId:'settlements:V2-531',quantity:1}];
    syncLoadouts(setup);
    let battle=startSettlementsBattle(setup,pack,'riposte',29);
    const choose=(battle:ReturnType<typeof startSettlementsBattle>,id:string)=>[settlementsWeapons(battle,id,'fight')[0].id];
    battle=settlementsCommand(battle,{type:'initiative',dice:[20,1]});
    battle=settlementsCommand(battle,{type:'chooseFirst',teamId:attacker.teamId});
    battle=settlementsCommand(battle,{type:'activate',actorId:attacker.id});
    battle=settlementsCommand(battle,{type:'attack',kind:'fight',targetId:defender.id,weaponIds:choose(battle,attacker.id)});
    battle=settlementsCommand(battle,{type:'hitDice',dice:Array(settlementsDiceNeeded(battle)).fill(1)});
    battle=settlementsCommand(battle,{type:'injuryDice',dice:[]});
    expect(battle.pending).toMatchObject({kind:'riposte',actorId:defender.id});
    battle=settlementsCommand(parseSettlementsBattle(JSON.stringify(battle)),{type:'riposte',weaponIds:choose(battle,defender.id)});
    expect(battle.fighters[defender.id]).toMatchObject({core:true,move:true});
    battle=settlementsCommand(battle,{type:'hitDice',dice:Array(settlementsDiceNeeded(battle)).fill(1)});
    battle=settlementsCommand(battle,{type:'injuryDice',dice:[]});
    expect(battle.pending).toBeNull();
    expect(battle.actorId).toBe(attacker.id);
  });

  it('links Blade Fury to a new Down and gives the shorter second follow-up without spending Move',()=>{
    const setup=holdTheBlockSetup(pack),[actor]=setup.units,[first,second,third]=setup.units.slice(6);
    setup.board.structures=[];setup.board.elements=[];setup.spatial=undefined;
    actor.position={x:4,y:4,z:0};
    first.position={x:4,y:5.35,z:0};second.position={x:4,y:10,z:0};third.position={x:7,y:11,z:0};
    actor.profileSnapshot.loadout=[{equipmentId:'settlements:V2-286',quantity:1},{equipmentId:'settlements:V2-530',quantity:1}];
    first.stats.wounds=1;second.stats.wounds=1;
    syncLoadouts(setup);
    let battle=startSettlementsBattle(setup,pack,'blade-fury',29);
    battle=settlementsCommand(battle,{type:'initiative',dice:[20,1]});
    battle=settlementsCommand(battle,{type:'chooseFirst',teamId:actor.teamId});
    battle=settlementsCommand(battle,{type:'activate',actorId:actor.id});
    const attack=(targetId:string)=>({targetId,weaponIds:[settlementsWeapons(battle,actor.id,'fight')[0].id],
      defenceId:settlementsWeapons(battle,targetId,'defend')[0].id});
    function downDefender(){
      if(battle.pending?.kind!=='hit')throw Error('Expected melee hit pool');
      const dice=battle.pending.attacks.flatMap(exchange=>[...exchange.dice.map(()=>20),...exchange.defence.map(()=>1)]);
      battle=settlementsCommand(battle,{type:'hitDice',dice});
      battle=settlementsCommand(battle,{type:'injuryDice',dice:Array(settlementsDiceNeeded(battle)).fill(20)});
    }
    battle=settlementsCommand(battle,{type:'attack',kind:'fight',...attack(first.id)});
    downDefender();
    expect(battle.pending).toMatchObject({kind:'bladeFury',step:1,targets:[second.id]});
    battle=settlementsCommand(parseSettlementsBattle(JSON.stringify(battle)),{type:'bladeFury',...attack(second.id),destination:{x:4,y:8.55,z:0}});
    downDefender();
    expect(battle.pending).toMatchObject({kind:'bladeFury',step:2,targets:[third.id]});
    expect(battle.fighters[actor.id]).toMatchObject({move:true,core:false,usedSkills:['V2-530']});
  });

  it('retreats to Heavy cover after melee, without spending the normal Move',()=>{
    const setup=settlementsDrillSetup(pack,'melee-contact'),[actor,defender]=setup.units;
    actor.position={x:10,y:10,z:0};actor.facing=90;defender.position={x:11.5,y:10,z:0};defender.facing=270;
    setup.board.structures.push({...makeStructure(setup.board,'wall',{x:11,y:10.7,w:1,d:5.3}),height:3});
    actor.profileSnapshot.loadout=[{equipmentId:'settlements:V2-286',quantity:1},{equipmentId:'settlements:V2-526',quantity:1}];
    syncLoadouts(setup);
    let battle=startSettlementsBattle(setup,pack,'shadows',21);
    battle=settlementsCommand(battle,{type:'initiative',dice:[20,1]});
    battle=settlementsCommand(battle,{type:'chooseFirst',teamId:actor.teamId});
    battle=settlementsCommand(battle,{type:'activate',actorId:actor.id});
    battle=settlementsCommand(battle,{type:'attack',kind:'fight',targetId:defender.id,weaponIds:[settlementsWeapons(battle,actor.id,'fight')[0].id]});
    battle=settlementsCommand(battle,{type:'hitDice',dice:Array(settlementsDiceNeeded(battle)).fill(1)});
    battle=settlementsCommand(battle,{type:'injuryDice',dice:[]});
    expect(battle.pending?.kind).toBe('shadows');
    const retreat={type:'shadows',observerId:defender.id} as const;
    expect(()=>settlementsCommand(battle,{...retreat,destination:{x:8,y:10,z:0}})).toThrow('Heavy cover');
    battle=settlementsCommand(parseSettlementsBattle(JSON.stringify(battle)),{...retreat,destination:{x:10,y:14,z:0}});
    expect(battle.fighters[actor.id]).toMatchObject({move:true,core:false,hidden:true,usedSkills:['V2-526']});
  });

  it('reverses Stress for Charge defence and rolls immediate Break with full Stress',()=>{
    const setup=settlementsDrillSetup(pack,'f01-open'),[actor,defender]=setup.units;
    defender.profileSnapshot.loadout=[{equipmentId:'settlements:V2-286',quantity:1},{equipmentId:'settlements:V2-537',quantity:1}];
    syncLoadouts(setup);
    let battle=startSettlementsBattle(setup,pack,'about-to-break',21);
    battle.fighters[defender.id].stress=3;
    battle=settlementsCommand(battle,{type:'initiative',dice:[20,1]});
    battle=settlementsCommand(battle,{type:'chooseFirst',teamId:actor.teamId});
    battle=settlementsCommand(battle,{type:'activate',actorId:actor.id});
    battle=settlementsCommand(battle,{type:'charge',targetId:defender.id,weaponIds:[settlementsWeapons(battle,actor.id,'fight')[0].id]});
    battle=settlementsCommand(battle,{type:'chargeMove',destination:{x:10,y:10.45,z:0},dice:[6]});
    expect(battle.pending?.kind==='hit'&&battle.pending.attacks[0].defence[0].modifier).toBe(defender.stats.agi+3);
    battle=settlementsCommand(battle,{type:'hitDice',dice:Array(settlementsDiceNeeded(battle)).fill(1)});
    battle=settlementsCommand(battle,{type:'injuryDice',dice:[]});
    expect(battle.fighters[defender.id].stress).toBe(4);
    const rolled=settlementsCommand(parseSettlementsBattle(JSON.stringify(battle)),{type:'forcedBreak',dice:[1]});
    expect(rolled.fighters[defender.id]).toMatchObject({morale:'bolting',stress:4,usedSkills:['V2-537']});
    expect(rolled.forcedBreak).toBeUndefined();
  });

  it('tracks the Workshop scenarios and separates observed coverage from untested catalogue cards',()=>{
    const control=settlementsDrillSetup(pack,WORKSHOP_CONTROL),[leader]=control.units;
    leader.position={x:12,y:24,z:0};
    let battle=startSettlementsBattle(control,pack,WORKSHOP_CONTROL,12,1);
    battle=settlementsCommand(battle,{type:'initiative',dice:[20,1]});
    battle=settlementsCommand(battle,{type:'chooseFirst',teamId:leader.teamId});
    while(battle.phase==='activation'){
      battle=settlementsCommand(battle,battle.actorId?{type:'endActivation'}:{type:'activate',actorId:activationCandidates(battle)[0].id});
    }
    expect(battle).toMatchObject({phase:'finished',winner:leader.teamId,scores:{[leader.teamId]:1},diagnostic:true});
    const breakout=settlementsDrillSetup(pack,WORKSHOP_BREAKTHROUGH),[runner]=breakout.units;
    let run=startSettlementsBattle(breakout,pack,WORKSHOP_BREAKTHROUGH,12);
    run=settlementsCommand(run,{type:'initiative',dice:[20,1]});
    run=settlementsCommand(run,{type:'chooseFirst',teamId:runner.teamId});
    run=settlementsCommand(run,{type:'activate',actorId:runner.id});
    expect(()=>settlementsCommand(run,{type:'breakthroughExit'})).toThrow('enemy deployment edge');
    run=settlementsCommand(run,{type:'adjudicate',cardId:'V2-454',reason:'Place at the extraction boundary for this test.',cost:'none',
      effects:[{kind:'fighter',id:runner.id,position:{x:7,y:47.4,z:0}}]});
    run=settlementsCommand(run,{type:'breakthroughExit'});
    expect(run.setup.units[0].position).toBeNull();
    expect(run.scores[runner.teamId]).toBe(3);
    const coverage=settlementsCoverage(pack);
    expect(coverage.rows).toHaveLength(276);
    expect(coverage.rows.find(row=>row.ownerId==='V2-454')?.checks.length).toBeGreaterThan(0);
    expect(coverage.rows.find(row=>row.ownerId==='V2-545')?.checks).toEqual([]);
  });

  it('uses Watch Out from an ally’s Core without spending the charged fighter’s ALERT',()=>{
    const setup=holdTheBlockSetup(pack),attacker=setup.units[0],defender=setup.units[6],watcher=setup.units[7];
    setup.board.structures=[];setup.board.elements=[];setup.spatial=undefined;
    attacker.position={x:4,y:3,z:0};defender.position={x:4,y:9,z:0};watcher.position={x:7,y:12,z:0};
    watcher.profileSnapshot.loadout=[{equipmentId:'settlements:V2-521',quantity:1}];
    syncLoadouts(setup);
    let battle=startSettlementsBattle(setup,pack,'watch-out',21);
    battle=settlementsCommand(battle,{type:'initiative',dice:[20,1]});
    battle=settlementsCommand(battle,{type:'chooseFirst',teamId:attacker.teamId});
    battle=settlementsCommand(battle,{type:'activate',actorId:attacker.id});
    battle=settlementsCommand(battle,{type:'charge',targetId:defender.id,weaponIds:[settlementsWeapons(battle,attacker.id,'fight')[0].id]});
    expect(battle.pending).toMatchObject({kind:'reaction',then:'charge'});
    const weaponId=settlementsWeapons(battle,defender.id,'shoot')[0].id;
    expect(()=>settlementsCommand(battle,{type:'reaction',weaponId})).toThrow('no eligible ALERT');
    battle=settlementsCommand(battle,{type:'reaction',weaponId,watchOut:{providerId:watcher.id,resource:'core'}});
    expect(battle.fighters[watcher.id].core).toBe(false);
    expect(battle.fighters[defender.id]).toMatchObject({alert:false,reacted:false,core:true});
    expect(battle.pending).toMatchObject({kind:'hit',charge:{targetId:defender.id}});
  });

  it('keeps a campaign loot transfer, assigned worker and power ledger consistent into a second battle',()=>{
    const setup=holdTheBlockSetup(pack),[looter,worker]=setup.units,casualty=setup.units[7];
    looter.position={x:4,y:4,z:0};
    casualty.position={x:4,y:4+looter.baseDiameter,z:0};
    looter.profileSnapshot.loadout=[];
    casualty.profileSnapshot.loadout=[{equipmentId:'settlements:V2-290',quantity:1}];
    syncLoadouts(setup);
    let battle=startSettlementsBattle(setup,pack,'hold-the-block-core-r1',77);
    battle=settlementsCommand(battle,{type:'initiative',dice:[20,1]});
    battle=settlementsCommand(battle,{type:'chooseFirst',teamId:looter.teamId});
    battle=settlementsCommand(battle,{type:'adjudicate',cardId:'V2-131',reason:'Start with the victim Down for the recorded transfer.',cost:'none',
      effects:[{kind:'fighter',id:casualty.id,wounds:0}]});
    battle=settlementsCommand(battle,{type:'activate',actorId:looter.id});
    battle=settlementsCommand(battle,{type:'loot',targetId:casualty.id,itemId:battle.fighters[casualty.id].weapons[0].id});
    battle=settlementsCommand(battle,{type:'withdraw',teamId:casualty.teamId,agreed:true});
    let campaign=applyDebrief(null,battle);
    const [crew,opposition]=campaign.crews;
    expect(opposition.members.find(member=>member.profile.id===casualty.profileId)?.profile.loadout).toEqual([]);
    expect(crew.stash['settlements:V2-290']).toBeGreaterThan(0);
    expect(campaignStashUsage(crew,pack)).toMatchObject({used:1,capacity:25});
    campaign=recordAftermath(campaign,opposition.id,casualty.profileId,'miss-next','Table chart result');
    campaign=advanceCampaignPhase(campaign);
    campaign=campaignBuild(campaign,crew.id,{name:'Powered store',cost:25,housing:0,output:0,demand:1,ruling:'Agreed test profile',stashSlots:3,workerSlots:1});
    campaign=advanceCampaignPhase(advanceCampaignPhase(campaign));
    campaign=campaignPower(campaign,crew.id,0);
    campaign=campaignAssignWorker(campaign,crew.id,worker.profileId,true,0);
    expect(()=>campaignPower(campaign,crew.id,0)).toThrow('Release the assigned worker');
    expect(campaignStashUsage(campaign.crews[0],pack)).toMatchObject({used:1,capacity:28});
    campaign=advanceCampaignPhase(campaign);
    const library=campaignLibrary(campaign,pack,1000);
    expect(library.profiles.some(profile=>profile.id===worker.profileId||profile.id===casualty.profileId)).toBe(false);
    const nextSetup=setupFromTeams(setup.board,library,library.teams.map(team=>team.id));
    for(const unit of nextSetup.units)unit.position=setup.units.find(original=>original.profileId===unit.profileId)!.position;
    const second=startSettlementsBattle(nextSetup,pack,'campaign-battle',78);
    campaign=applyDebrief(campaign,settlementsCommand(second,{type:'withdraw',teamId:casualty.teamId,agreed:true}));
    expect(campaign.round).toBe(2);
    expect(campaign.completed).toHaveLength(2);
    expect(campaign.crews[0].members.find(member=>member.profile.id===worker.profileId)?.worker).toBe(false);
    expect(campaign.crews[1].members.find(member=>member.profile.id===casualty.profileId)?.availability).toBe('available');
  });

  it.each(['retractable-bridge','pit-cover'])('preserves an occupied %s escape choice across save and reload',fixture=>{
    const setup=settlementsDrillSetup(pack,fixture),[operator,rider]=setup.units;
    let battle=startSettlementsBattle(setup,pack,fixture,72);
    battle=settlementsCommand(battle,{type:'initiative',dice:[19,5]});
    battle=settlementsCommand(battle,{type:'chooseFirst',teamId:operator.teamId});
    battle=settlementsCommand(battle,{type:'activate',actorId:operator.id});
    const interact={type:'interact',featureId:'drill-retractable'} as const;
    const failed=settlementsCommand(battle,{...interact,dice:[1]});
    expect(failed.fighters[operator.id].core).toBe(false);
    expect(failed.pending).toBeNull();
    expect(failed.setup.units[1].position).toEqual(rider.position);
    const operating=settlementsCommand(battle,{...interact,dice:[20]});
    expect(operating.pending?.kind).toBe('retraction');
    const passed=parseSettlementsBattle(JSON.stringify(settlementsCommand(operating,{type:'retractionDice',dice:[20]})));
    expect(passed.setup.spatial?.states['drill-retractable']?.enabled).toBeUndefined();
    const escaped=settlementsCommand(passed,{type:'retractionExits',exits:{[rider.id]:'drill-escape-east'}});
    expect(escaped.setup.spatial?.states['drill-retractable']?.enabled).toBe(false);
    expect(escaped.setup.units[1].position).toEqual({x:fixture==='pit-cover'?12:13,y:8,z:4});
    expect(escaped.pending).toBeNull();
    const falling=parseSettlementsBattle(JSON.stringify(settlementsCommand(operating,{type:'retractionDice',dice:[1]})));
    expect(settlementsDiceNeeded(falling)).toBe(2);
    const landed=settlementsCommand(falling,{type:'machineryDice',dice:[13,12]});
    expect(landed.setup.units[1].position).toEqual({...rider.position,z:0});
    expect(landed.setup.units[1].stats.wounds).toBe(rider.stats.wounds-1);
    expect(landed.setup.spatial?.states['drill-retractable']?.enabled).toBe(false);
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
