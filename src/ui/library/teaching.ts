/** What each category is and why it matters, shown while it is empty. */
import type { EntryKind } from './validation';

export const TEACHING: Record<EntryKind, { what: string; why: string }> = {
  stats: { what: 'A stat is a number every unit carries, such as Health, Armor or Move.', why: 'Start here: units, equipment and checks all read stats.' },
  factions: { what: 'A faction is a named group with a label colour.', why: 'It lets you tag units and teams that share extra rules. It is optional.' },
  equipment: { what: 'Equipment is anything a unit can carry: weapons, armour, kit and abilities.', why: 'It adds points, stat bonuses and weapon profiles to the units that carry it.' },
  units: { what: 'A unit is one model’s profile: stats, token size and loadout.', why: 'Teams are built from units, and battles place them on the board.' },
  teams: { what: 'A team is a roster of units with its own colour and unit numbers.', why: 'You need a team before you can deploy a battle.' },
};
