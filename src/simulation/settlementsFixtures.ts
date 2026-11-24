import { emptyBoard, makeStructure, markerColors, type Board } from '../domain/model';
import { setupFromTeams } from './deployment';
import { defaultSpatialConfig } from './spatialGeometry';
import { SETTLEMENTS_STATS, settlementsId, settlementsLibrary } from './settlementsContent';
import type { RulesPack } from './rulesPacks';
import { rosterToLibrary } from './settlementsRoster';

const profiles = [
  { name: 'Mara', rank: 'Veteran', stats: [2, 2, 0, 0, 3], gear: [293, 254, 257, 314, 316, 346] },
  { name: 'Juno', rank: 'Specialist', stats: [0, 0, 4, 0, 1], gear: [286, 255, 257, 329, 330] },
  { name: 'Pike', rank: 'Fighter', stats: [0, 2, 0, 0, 1], gear: [294, 254, 258, 258] },
  { name: 'Vale', rank: 'Fighter', stats: [0, 2, 0, 0, 1], gear: [293, 254, 258, 258] },
  { name: 'Reed', rank: 'Fighter', stats: [0, 1, 0, 2, 0], gear: [293, 254, 257] },
  { name: 'Ash', rank: 'Fighter', stats: [2, 0, 0, 0, 1], gear: [511, 255] },
] as const;

export const HOLD_THE_BLOCK = 'hold-the-block-core-r1';
export const HOLD_THE_BLOCK_NOTE = 'Based on the November starter packet, with preset deployments, Juno’s AGI/INT order aligned to the owning skills, and shields omitted pending the hand-slot ruling.';

export function holdTheBlockBoard(): Board {
  const board = emptyBoard(48, 48);
  board.name = 'Hold the Block';
  const buildings = [[6,10,4,6],[38,32,4,6],[20,8,8,6],[20,34,8,6],[38,10,4,6],[6,32,4,6],
    [15,17,4,4],[29,27,4,4],[29,17,4,4],[15,27,4,4]];
  const barriers = [[8,19,4,1],[36,28,4,1],[22,19,4,1],[22,28,4,1]];
  for (const [index, [x, y, w, d]] of buildings.entries()) {
    const structure = makeStructure(board, 'container', { x, y, w, d });
    board.structures.push({ ...structure, id: `block-building-${index + 1}`, height: 3 });
  }
  for (const [index, [x, y, w, d]] of barriers.entries()) {
    board.structures.push({ ...makeStructure(board, 'barrier', { x, y, w, d }), id: `block-barrier-${index + 1}` });
  }
  for (const [index, center] of [12, 24, 36].entries()) board.markers.push({
    id: `block-objective-${index + 1}`, name: `Objective ${index + 1}`, type: 'objective',
    x: center - 3, y: 21, w: 6, d: 6, color: markerColors.objective, notes: '',
  });
  for (const [index, y] of [0, 42].entries()) board.markers.push({
    id: `block-zone-${index + 1}`, name: `Deployment ${index + 1}`, type: 'deployment',
    x: 0, y, w: 48, d: 6, color: markerColors.deployment, notes: '',
  });
  return board;
}

export function holdTheBlockRoster(pack: RulesPack) {
  const library = settlementsLibrary(pack);
  const ids = ['north-watch', 'south-watch'];
  for (const [side, id] of ids.entries()) {
    const team = { id, name: side === 0 ? 'North Watch' : 'South Watch', units: [] as {profileId: string; quantity: number}[] };
    for (const profile of profiles) {
      const gear = profile.gear.map(owner => `V2-${owner}`);
      const armour = pack.cards.find(card => gear.includes(card.id) && card.kind === 'Armour');
      const grade = pack.cards.find(card => card.kind === 'Training grade' && card.name === `${profile.rank} grade`);
      if (!armour || !grade) throw Error(`${profile.name} needs an armour and training grade card.`);
      const profileId = `${id}-${profile.name.toLowerCase()}`;
      library.profiles.push({ id: profileId, name: profile.name, color: side === 0 ? '#68e8ee' : '#ffa96b',
        facing: side === 0 ? 0 : 180, baseShape: 'circle', baseDiameter: 28 / 25.4, silhouette: 2,
        stats: { ...Object.fromEntries(SETTLEMENTS_STATS.map((stat, index) => [stat, profile.stats[index]])),
          move: 6 + Number(armour.profile.move_modifier ?? 0) + (gear.includes('V2-329') ? 2 : 0),
          wounds: gear.includes('V2-314') ? 2 : 1, armour: Number(armour.profile.armour) },
        tags: [profile.rank.toLowerCase(), ...(profile.name === 'Mara' ? ['leader'] : [])],
        baseCost: Number(grade.profile.credits), loadout: gear.map(owner => ({ equipmentId: settlementsId(owner), quantity: 1 })) });
      team.units.push({ profileId, quantity: 1 });
    }
    library.teams.push(team);
  }
  return library;
}

export function holdTheBlockSetup(pack: RulesPack, customBoard?: Board) {
  const board = customBoard ?? holdTheBlockBoard();
  const library = holdTheBlockRoster(pack);
  const setup = setupFromTeams(board, library, library.teams.map(team => team.id));
  if (!customBoard) for (const [index, fighter] of setup.units.entries()) {
    fighter.position = { x: 7 + (index % 6) * 6.8, y: index < 6 ? 4 : 44, z: 0 };
  }
  setup.spatial = defaultSpatialConfig(board);
  return setup;
}

export const SETTLEMENTS_DRILLS = [
  { id:'f01-open', name:'F01 · Open shot' }, { id:'f01-light', name:'F01 · Light cover' }, { id:'f01-heavy', name:'F01 · Heavy cover' },
  { id:'f02-reaction', name:'F02 · Reaction choice' }, { id:'f03-recovery', name:'F03 · Recovery' },
  { id:'melee-normal', name:'Sword + Club vs Claymore · Approach' }, { id:'melee-contact', name:'Sword + Club vs Claymore · Contact' },
  { id:'dual-swords', name:'Two Swords vs Claymore · Contact' },
  { id:'grapple-throw', name:'Grapple and Throw · Contact' },
  { id:'vertical-route', name:'Vertical route · Climb and drop' },
  { id:'linked-machinery', name:'Linked machinery · Lift and security door' },
  { id:'service-hatch', name:'Service hatch · Half-speed passage' },
] as const;

export function settlementsDrillSetup(pack: RulesPack, fixture: string) {
  const drill = SETTLEMENTS_DRILLS.find(item => item.id === fixture);
  if (!drill) throw Error('Unknown Settlements drill.');
  const board = emptyBoard(18,16);
  board.name = drill.name;
  board.markers.push({id:'drill-objective',name:'Control area',type:'objective',x:7,y:5,w:6,d:6,color:markerColors.objective,notes:''});
  const dual=fixture==='dual-swords';
  const grappling=fixture==='grapple-throw';
  const melee = fixture.startsWith('melee')||dual;
  const library = grappling ? rosterToLibrary(pack,{rating:220,crews:[
    {name:'Grapplers',fighters:[{id:'grappler',name:'Grappler',grade:'V2-033',stats:{str:4,dex:0,agi:1,int:0,nrv:2},selections:['V2-308','V2-310','V2-286']}]},
    {name:'Defenders',fighters:[{id:'defender',name:'Defender',grade:'V2-033',stats:{str:2,dex:2,agi:1,int:0,nrv:2},selections:['V2-293']}]},
  ]}) : melee ? rosterToLibrary(pack,{rating:220,crews:[
    { name:dual?'Two Swords':'Sword + Club', fighters:[{id:'swords',name:'Sword bearer',grade:'V2-033',stats:{str:2,dex:0,agi:2,int:0,nrv:3},selections:['V2-286',dual?'V2-286':'V2-511','V2-254']}] },
    { name:'Claymore', fighters:[{id:'claymore',name:'Claymore bearer',grade:'V2-033',stats:{str:2,dex:0,agi:2,int:0,nrv:3},selections:['V2-570','V2-254']}] },
  ]}) : holdTheBlockRoster(pack);
  if (!melee&&!grappling) for (const [side,team] of library.teams.entries()) team.units = fixture === 'f03-recovery' && side === 0 ? [team.units[4],team.units[2]] : [team.units[0]];
  const setup = setupFromTeams(board,library,library.teams.map(team => team.id));
  if (fixture === 'f01-light' || fixture === 'f01-heavy') {
    const cover = makeStructure(board,'barrier',{x:8,y:8,w:4,d:.25});
    cover.height = fixture === 'f01-light' ? .65 : 1.45;
    setup.board.structures.push(cover);
  }
  if (fixture === 'vertical-route') {
    setup.board.structures.push({...makeStructure(board,'platform',{x:9,y:4,w:3,d:3}),id:'drill-ledge',name:'Low ledge',height:1});
  }
  if (fixture === 'linked-machinery') {
    const building={...makeStructure(board,'building',{x:12,y:5,w:4,d:4}),id:'drill-control-room',name:'Control room'};
    setup.board.structures.push(building,{...makeStructure(board,'platform',{x:6,y:5,w:3,d:3}),
      id:'drill-lift',name:'Service lift',rules:{systemId:'settlements',cardId:'V2-183'}});
    setup.board.elements.push({id:'drill-security',name:'Security door',type:'doorway',parentId:building.id,floor:1,
      x:2,y:0,side:'north',width:1.5,rules:{systemId:'settlements',cardId:'V2-181'}});
    setup.board.markers.push({id:'drill-console',name:'Lift controls',type:'terminal',x:9.5,y:2.5,w:1,d:1,
      color:markerColors.terminal,notes:'Linked to the service lift, security door and smoke outlet.',rulesLinks:['drill-lift','drill-security','drill-vent']},
      {id:'drill-junction',name:'Junction box',type:'poi',x:9,y:2.5,w:.75,d:1,color:markerColors.poi,
        notes:'Cuts power to the security door and smoke outlet.',rules:{systemId:'settlements',cardId:'V2-198'},rulesLinks:['drill-security','drill-vent']},
      {id:'drill-vent',name:'Smoke outlet',type:'poi',x:8.5,y:4,w:1,d:1,color:markerColors.poi,
        notes:'Powered smoke outlet.',rules:{systemId:'settlements',cardId:'V2-192'}});
  }
  if(fixture==='service-hatch'){
    setup.board.structures.push(makeStructure(board,'wall',{x:8,y:4,w:4,d:1}));
    const marker=(id:string,name:string,y:number)=>({id,name,type:'poi' as const,x:9.75,y:y-.25,w:.5,d:.5,color:markerColors.poi,notes:''});
    setup.board.markers.push({...marker('drill-hatch','Service hatch',4.5),rules:{systemId:'settlements',cardId:'V2-199'},rulesLinks:['hatch-south','hatch-north']},
      marker('hatch-south','South passage end',3),marker('hatch-north','North passage end',6));
  }
  for (const [index,unit] of setup.units.entries()) {
    const first = unit.teamId === setup.teamIds[0];
    const y = fixture === 'melee-contact'||dual||grappling ? first ? 7.3 : 8.7 : first ? 3 : 12;
    unit.position = {x:10,y,z:0};
    if (fixture === 'f03-recovery' && index === 1) unit.position = {x:10+unit.baseDiameter,y:3,z:0};
    unit.facing = first ? 0 : 180;
  }
  setup.spatial = defaultSpatialConfig(setup.board);
  return setup;
}
