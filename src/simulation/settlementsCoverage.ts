import type { RulesPack } from './rulesPacks';
import type { SettlementsBatchResult } from './settlementsBatch';
import { settlementsCardReadiness } from './settlementsSupport';

interface Evidence {
  owners: string[];
  arrangement: string;
  checked: string;
  workshop?: string;
}

const verifiedSourceHash='f95431c4e564414393f2ed23c6c747b9d4d100cfc5d76cde07a08deda1ca7c47';
const evidence: Evidence[] = [
  {owners:['V2-044'],arrangement:'Two authored zones or the opposing default edges',checked:'Tie, winning zone choice, losing crew first, alternating placement and reload'},
  {owners:['V2-065','V2-097','V2-114'],arrangement:'Opposing fighters with clear sight and a legal shot',checked:'Those declaring Return Fire roll and apply simultaneous outcomes'},
  {owners:['V2-082','V2-521'],arrangement:'Charged fighter and eligible Watcher',checked:'Provider Core pays for a shot before Charge movement'},
  {owners:['V2-513','V2-568'],arrangement:'Magnum or Harpoon gun and an obstacle on the forced path',
    checked:'Builder ruling uses Damage +4 minus Armour, resumes pending Injury, and Pins both conscious fighters without damage on unit contact'},
  {owners:['V2-184','V2-186','V2-084'],arrangement:'Rectangular retractable deck with marked ends',checked:'AGI success at a marked end or Falling Injury, with pending save and resume',workshop:'test_terrain.py'},
  {owners:['V2-187','V2-176'],arrangement:'Crane, two cable points, cargo and linked terminal',checked:'Separate collect/move/drop, legal cable, one AGI escape or Injury and one-inch clearance',workshop:'test_terrain.py'},
  {owners:['V2-195','V2-176'],arrangement:'Straight rectangular belt and an authored end',checked:'Cargo and scatter moves, reverse, safe stop, Fall and one Crush escape',workshop:'test_terrain.py'},
  {owners:['V2-196','V2-176'],arrangement:'Enclosure, two linked interior walls and terminal',checked:'Close, clear casualties, resume pending Crush and restore wall positions',workshop:'test_terrain.py'},
  {owners:['V2-199'],arrangement:'Hatch with two marked ends',checked:'Blocked while shut, half-speed travel after opening'},
  {owners:['V2-209','V2-049'],arrangement:'Fighter and legal axis-aligned ground or platform footprint',checked:'One Core, durable cover, obstructed standing position rejected and save preserved',workshop:'test_barricade.py'},
  {owners:['V2-262','V2-078'],arrangement:'Standing base and one-storey ledge',checked:'Permanent route, no roll, legal Move remaining after deployment',workshop:'test_tools.py'},
  {owners:['V2-342','V2-524'],arrangement:'Two friendly recipients and two ranged weapon instances',checked:'Failed NRV, stored choice, conversion, two attacks and a third rejected',workshop:'test_support_battle.py'},
  {owners:['V2-523'],arrangement:'Return Fire with a newly Downed enemy',checked:'ALERT waits for end reactions, survives reload, and is lost if the shooter goes Down first'},
  {owners:['V2-065','V2-248','V2-308','V2-585'],arrangement:'A declared target with ALERT and another fighter on the shot line or in the footprint',
    checked:'Only the declared target can Return Fire. A grappler cannot hold ALERT and redirects area exposure to the captive once.'},
  {owners:['V2-073','V2-139','V2-584'],arrangement:'Break on both crews, forced flight to the edge, and Whip against Spear',
    checked:'Either crew can roll first, edge contact withdraws the unit, and Entangle locks only the target'},
  {owners:['V2-525','V2-536'],arrangement:'Visible unactivated friendly and two recipients',checked:'Follow immediately, two Moves, Stress after use and opponent resumes',workshop:'test_support_battle.py'},
  {owners:['V2-530','V2-531'],arrangement:'Melee miss or a second visible enemy near a Down',checked:'Free Riposte without a counter loop, Blade Fury at 6″ then 3″'},
  {owners:['V2-526','V2-154'],arrangement:'An immediate melee retreat beside a sheltering wall',checked:'Visible retreat rejected without Heavy cover, valid retreat grants conditional Hide and preserves Move',workshop:'test_shadows.py'},
  {owners:['V2-537','V2-139'],arrangement:'A stressed fighter receiving a Charge',checked:'Stress reversed for defence, then full Stress for the saved immediate Break',workshop:'test_skills_actions.py'},
  {owners:['V2-202','V2-220','V2-547'],arrangement:'Shield drone between a shooter and a fighter',checked:'Blocks enemy shots, ignores one hit, then takes saved Injury and goes Down'},
  {owners:['V2-354','V2-454'],arrangement:'Workshop Control and Breakthrough fixtures',checked:'Uncontested points and voluntary extraction at opposing edge'},
  {owners:['V2-131','V2-556','V2-561','V2-562','V2-564','V2-566'],arrangement:'Two completed battles with a loot transfer and worker assignment',
    checked:'Single ownership, powered storage, worker excluded from next battle and eligibility restored afterwards'},
];

export function settlementsCoverage(pack:RulesPack,results:SettlementsBatchResult[]=[]){
  const verified=pack.sourceHash===verifiedSourceHash?evidence:[];
  return {
    schema:'nexus.settlements_coverage',version:1,revision:pack.revision,sourceHash:pack.sourceHash,
    rows:pack.cards.map(card=>{
      const checks=verified.filter(check=>check.owners.includes(card.id)).map(({arrangement,checked,workshop})=>({arrangement,checked,workshop}));
      return {ownerId:card.id,name:card.name,kind:card.kind,source:card.path,sha256:card.sha256,
        support:settlementsCardReadiness(card),checks,
        diagnosticEventCount:results.reduce((total,result)=>total+(result.ownerEvents[card.id]??0),0)};
    }),
  };
}
