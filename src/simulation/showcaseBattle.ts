import {emptyBoard, makeStructure, type StructureKind} from '../domain/model';
import {createBuildingPresetPlan} from '../domain/buildingPresets';
import {createDefaultLibrary} from './content';
import {setupFromTeams} from './deployment';
import {defaultSpatialConfig} from './spatialGeometry';
import {defaultBattleRules, startBattle} from './battleRuntime';
import {createAutomation, defaultPlayerPolicy} from './automationTypes';
import type {BattleRules} from './battleRuntimeTypes';

export const SHOWCASE_BRIEF = 'Relay Outpost · Cyan Wardens vs Amber Raiders. Capture the central relay 3 times or eliminate the opposing squad. After 6 rounds, the highest score wins; equal scores draw. Choose Run to watch, Step to inspect one action, or set a team to Human to take control.';

/** User-facing demo, deliberately separate from the small regression-test fixture. */
export function showcaseBattle(mode: BattleRules['turnMode'] = 'team') {
  const board = emptyBoard(24, 24);
  board.name = 'Relay Outpost — demonstration battle';
  for (const [x, y, name] of [[1, 1, 'Warden watchhouse'], [17, 17, 'Raider watchhouse']] as const) {
    const plan = createBuildingPresetPlan(board, 'basic', {x, y, w:6, d:6}, false, 2);
    plan.structure.name = name;
    board.structures.push(plan.structure);
    board.elements.push(...plan.elements);
  }
  const terrain: Array<[StructureKind, string, number, number, number, number]> = [
    ['ruins', 'North-east ruins', 18, 1, 5, 2],
    ['ruins', 'South-west ruins', 1, 21, 5, 2],
    ['container', 'North cargo', 19, 5, 3, 2],
    ['container', 'South cargo', 2, 17, 3, 2],
    ['barrier', 'North relay cover', 10, 7, 4, 1],
    ['barrier', 'South relay cover', 10, 16, 4, 1],
  ];
  for (const [type, name, x, y, w, d] of terrain) {
    const structure = makeStructure(board, type, {x, y, w, d});
    structure.name = name;
    board.structures.push(structure);
  }
  board.markers.push(
    {id:'showcase-relay', name:'Central relay · capture for 1 point', type:'objective', x:11, y:11, w:2, d:2, color:'#ff9867', notes:'Capture while within 2 inches and uncontested. First to 3 points wins.'},
    {id:'showcase-cyan', name:'Cyan approach', type:'deployment', x:2, y:9, w:4, d:6, color:'#68e8ee', notes:'Three Wardens start here.'},
    {id:'showcase-amber', name:'Amber approach', type:'deployment', x:18, y:9, w:4, d:6, color:'#f1d873', notes:'Three Raiders start here.'},
  );
  const content = createDefaultLibrary();
  content.stats = [{id:'health', name:'Health', min:0, max:10}, {id:'armor', name:'Armor', min:0, max:5}, {id:'move', name:'Move', min:0, max:12}];
  for (const [team, color] of [['cyan', '#68e8ee'], ['amber', '#f1d873']] as const) {
    content.profiles.push(
      {id:`${team}-scout`, name:`${team === 'cyan' ? 'Warden' : 'Raider'} scout`, stats:{health:2, armor:0, move:6}, baseDiameter:1, silhouette:1.2, color},
      {id:`${team}-guard`, name:`${team === 'cyan' ? 'Warden' : 'Raider'} guard`, stats:{health:3, armor:1, move:4}, baseDiameter:1, silhouette:1.5, color},
    );
    content.teams.push({id:team, name:team === 'cyan' ? 'Cyan Wardens' : 'Amber Raiders', units:[{profileId:`${team}-scout`, quantity:2}, {profileId:`${team}-guard`, quantity:1}]});
  }
  if (mode === 'alternating-squad') {
    for (const team of content.teams) {
      team.squads = [{id:`${team.id}-patrol`, name:'Patrol', coherency:null}];
      for (const member of team.units) member.squadId = `${team.id}-patrol`;
    }
  }
  const setup = setupFromTeams(board, content, ['cyan', 'amber']);
  setup.units.forEach((unit, index) => { unit.position = {x:unit.teamId === 'cyan' ? 4 : 20, y:10 + (index % 3) * 2, z:0}; });
  setup.spatial = defaultSpatialConfig(board);
  const rules = defaultBattleRules(setup);
  Object.assign(rules, {armorStatId:'armor', movementStatId:'move', turnMode:mode, initiativeStatId:'move', objectiveId:'showcase-relay', objectivePoints:3, roundLimit:6, rangedRange:10, damage:2});
  rules.attack.name = 'Rifle / close combat · 4+ to hit';
  rules.hacking.name = 'Terminal check · 4+ to succeed';
  const runtime = startBattle(setup, rules, 42);
  runtime.automation = createAutomation(runtime);
  for (const team of runtime.teamOrder) runtime.automation.teams[team] = defaultPlayerPolicy();
  runtime.automation.maxRounds = 6;
  runtime.automation.delayMs = 1000;
  runtime.automation.message = 'Demo ready. Run watches both teams; Step resolves one action.';
  return runtime;
}
