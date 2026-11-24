import { validateContentDocument, type ContentDocument, type UnitProfile } from './content';
import type { RulesPack } from './rulesPacks';
import { SETTLEMENTS_STATS, settlementsId, settlementsLibrary, weaponProfile } from './settlementsContent';

const GRENADES = new Set(['V2-258','V2-259','V2-502','V2-503']);
const GRADE_NAMES = ['Recruit', 'Fighter', 'Specialist', 'Veteran'];
export const ROSTER_GRADES = GRADE_NAMES.map((name, index) => ({ id: `V2-0${30 + index}`, name }));
export interface SettlementsRosterEntry {
  id: string;
  name: string;
  grade: string;
  stats: Record<string, number>;
  selections: string[];
}
export interface SettlementsRoster {
  crews: {name: string; fighters: SettlementsRosterEntry[]}[];
  rating: number;
}

export function settlementsRosterIssues(pack: RulesPack, fighter: SettlementsRosterEntry, recruitment = true) {
  const grade = pack.cards.find(card => card.id === fighter.grade && card.kind === 'Training grade');
  if (!grade) return ['Select a current training grade.'];
  const issues: string[] = [];
  const p = grade.profile;
  const cards = fighter.selections.map(id => pack.cards.find(card => card.id === id));
  if (cards.some(card => !card)) issues.push('A selected catalogue entry is missing.');
  const selected = cards.filter(card => card !== undefined);
  const statCap = Number(p.starting_stat_maximum), statPool = Number(p.stat_points);
  const stats = SETTLEMENTS_STATS.map(id => fighter.stats[id]);
  if (recruitment&&(stats.some(stat => !Number.isInteger(stat) || stat < 0 || stat > statCap) || stats.reduce((total, stat) => total + stat, 0) > statPool)) issues.push(`Allocate at most ${statPool} points, with a maximum of ${statCap} per Stat.`);
  if (!fighter.name.trim()) issues.push('Name this fighter.');
  const skills = selected.filter(card => card.kind === 'Skill');
  if (skills.length !== new Set(skills.map(card => card.id)).size) issues.push('Select distinct skills.');
  for (const stat of recruitment?SETTLEMENTS_STATS:[]) {
    const allowed = Number(p.starting_skills) ? Math.floor((fighter.stats[stat] ?? 0) / 2) : 0;
    if (skills.filter(card => card.profile.stat === stat.toUpperCase()).length > allowed) issues.push(`${stat.toUpperCase()} allows ${allowed} starting skills.`);
  }
  const weapons = selected.filter(card => card.kind === 'Weapon' && card.id !== 'V2-283').map(weaponProfile);
  const melee = weapons.filter(profile => typeof profile.range !== 'number');
  const ranged = weapons.filter(profile => typeof profile.range === 'number');
  const has = (id: string) => selected.some(card => card.id === id);
  const heavy = weapons.filter(profile => profile.keywords.some(keyword => keyword.id === 'V2-456'));
  if (heavy.length && !has('V2-315') && weapons.length > 1) issues.push(has('V2-500') || has('V2-520') ? 'This Heavy combination depends on an unresolved Harness or Goliath ruling.' : 'Heavy fills both weapon sets.');
  if (weapons.length > 1 && weapons.some(profile => profile.keywords.some(keyword => keyword.id === 'V2-581'))) issues.push('Solo occupies the entire weapon loadout.');
  const shield = has('V2-256');
  const meleeHands = melee.reduce((sum, weapon) => sum + (has('V2-520') ? 1 : weapon.hands), 0);
  if (meleeHands > 2) issues.push('The melee set holds at most two hands of weapons.');
  if (shield && meleeHands >= 2) issues.push('Shield hand assignment with this loadout needs a ruling.');
  if (ranged.length > 1 && !(has('V2-318') && ranged.length === 2 && ranged.every(weapon => weapon.hands === 1)) && !(has('V2-524') && ranged.length === 2 && ranged.some(weapon => weapon.hands === 2))) issues.push('The ranged set holds one weapon unless a skill permits a pair.');
  if (selected.filter(card => card.kind === 'Armour').length > 1) issues.push('A fighter may wear one armour item.');
  const grenades = selected.filter(card => GRENADES.has(card.id)).length;
  const equipment = selected.filter(card => (card.kind === 'Equipment' || card.kind === 'Deployable') && !GRENADES.has(card.id));
  const slots = equipment.reduce((sum, card) => sum + Number(card.profile.slots ?? card.profile.equipment_slots ?? 1), Math.ceil(grenades / 2));
  if (slots > 2 + (has('V2-499') || has('V2-338') ? 1 : 0)) issues.push('This equipment exceeds the fighter’s slot allowance.');
  for (const card of equipment) if (card.kind === 'Deployable' && typeof card.profile.required_skill === 'string' && !skills.some(skill => skill.name === card.profile.required_skill)) issues.push(`${card.name} requires ${card.profile.required_skill}.`);
  if (equipment.filter(card => / drone$/.test(String(card.profile.device_type).toLowerCase())).length > 1) issues.push('An operator controls one drone at a time.');
  if (selected.some(card => !['Skill', 'Weapon', 'Equipment', 'Deployable', 'Armour'].includes(card.kind))) issues.push('Only profile equipment and skills can be selected.');
  return issues;
}

export function rosterToLibrary(pack: RulesPack, roster: SettlementsRoster): ContentDocument {
  if (!Number.isInteger(roster.rating) || roster.rating < 0 || roster.crews.length !== 2) throw Error('A test roster needs an agreed Credit limit and two crews.');
  const library = settlementsLibrary(pack);
  for (const [index, crew] of roster.crews.entries()) {
    const id = `settlements-crew-${index + 1}`;
    const team = { id, name: crew.name, pointLimit: roster.rating, units: [] as {profileId: string; quantity: number}[] };
    if (crew.fighters.length > 50 || crew.fighters.filter(fighter => fighter.grade === 'V2-033').length !== 1) throw Error(`${crew.name} needs exactly one starting Veteran and no more than 50 fighters.`);
    if (crew.fighters.filter(fighter => ['V2-030','V2-031'].includes(fighter.grade)).length < 2 * crew.fighters.filter(fighter => fighter.grade === 'V2-032').length) throw Error(`${crew.name} needs two Recruits or Fighters per Specialist.`);
    let rating = 0;
    for (const fighter of crew.fighters) {
      const issues = settlementsRosterIssues(pack, fighter);
      if (issues.length) throw Error(`${fighter.name}: ${issues.join(' ')}`);
      const grade = pack.cards.find(card => card.id === fighter.grade)!;
      const equipment = fighter.selections.map(id => pack.cards.find(card => card.id === id)!);
      const armour = equipment.find(card => card.kind === 'Armour');
      const heavy = equipment.some(card => card.kind === 'Weapon' && weaponProfile(card).keywords.some(keyword => keyword.id === 'V2-456'));
      const has = (id: string) => fighter.selections.includes(id);
      const leader = fighter.grade === 'V2-033';
      const profile: UnitProfile = {
        id: `${id}-${fighter.id}`, name: fighter.name, baseShape: 'circle', baseDiameter: 28 / 25.4,
        silhouette: 2, facing: index === 0 ? 0 : 180, color: index === 0 ? '#68e8ee' : '#ffa96b',
        stats: { ...Object.fromEntries(SETTLEMENTS_STATS.map(stat => [stat, fighter.stats[stat]])),
          armour: Number(armour?.profile.armour ?? 0), wounds: 1 + Number(has('V2-314')),
          move: 6 + Number(armour?.profile.move_modifier ?? 0) + 2 * Number(has('V2-329')) - 2 * Number(heavy && !has('V2-315') && !has('V2-500')) },
        tags: [grade.name.split(' ')[0].toLowerCase(), ...(leader ? ['leader'] : [])], baseCost: Number(grade.profile.credits),
        loadout: [...new Set(fighter.selections)].map(id => ({equipmentId: settlementsId(id), quantity: fighter.selections.filter(other => other === id).length})),
      };
      library.profiles.push(profile);
      team.units.push({ profileId: profile.id, quantity: 1 });
      rating += (profile.baseCost ?? 0) + equipment.reduce((sum, card) => sum + Number(card.profile.credits ?? 0), 0);
    }
    if (rating > roster.rating) throw Error(`${crew.name} is ${rating - roster.rating} Credits over the agreed limit.`);
    library.teams.push(team);
  }
  return validateContentDocument(library);
}

const rosterKey = (pack: RulesPack) => `nexus.settlements.rosters.${pack.revision}`;
export function saveRoster(pack: RulesPack, roster: SettlementsRoster) {
  rosterToLibrary(pack, roster);
  localStorage.setItem(rosterKey(pack), JSON.stringify(roster));
}

export function loadRoster(pack: RulesPack) {
  const saved = readRoster(pack);
  return saved ? rosterToLibrary(pack, saved) : null;
}

export function readRoster(pack: RulesPack): SettlementsRoster | null {
  const saved = localStorage.getItem(rosterKey(pack));
  return saved ? JSON.parse(saved) as SettlementsRoster : null;
}
