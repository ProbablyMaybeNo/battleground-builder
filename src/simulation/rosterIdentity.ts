/** Roster colour and unit numbers: the stored overrides plus the defaults used when they are unset. */
import { MAX_UNIT_NUMBER, type Team } from './content';

/** The same six swatches as `--team-preset-1..6` in tokens.css (user data, so stored as hex). */
export const TEAM_PRESET_COLORS = ['#4DA3FF', '#D9B38C', '#FFFFFF', '#FFC24D', '#B388FF', '#5CE1E6'] as const;
export const TEAM_PRESET_NAMES = ['Blue', 'Sand', 'White', 'Gold', 'Lavender', 'Teal'] as const;

export const presetColor = (rosterIndex: number): string => TEAM_PRESET_COLORS[Math.max(0, rosterIndex) % TEAM_PRESET_COLORS.length];

/** The roster's own colour, else the preset for its position. Faction colour plays no part. */
export const rosterColor = (team: Pick<Team, 'color'>, rosterIndex: number): string => team.color ?? presetColor(rosterIndex);

/**
 * One list of model numbers per roster entry, in roster order.
 * An entry's `number` belongs to its first model; every other model takes the lowest free number
 * (continuing upwards from the entry's own number when it has one). `null` = no number left (over 99 models).
 */
export function rosterNumbers(team: Pick<Team, 'units'>): Array<Array<number | null>> {
  const used = new Set<number>();
  for (const entry of team.units) if (entry.number !== undefined && entry.quantity > 0) used.add(entry.number);
  const lowestFree = (after: number) => {
    for (let value = after + 1; value <= MAX_UNIT_NUMBER; value += 1) if (!used.has(value)) return value;
    return null;
  };
  return team.units.map(entry => {
    const numbers: Array<number | null> = [];
    let previous = 0;
    for (let model = 0; model < entry.quantity; model += 1) {
      let value: number | null;
      if (model === 0 && entry.number !== undefined) value = entry.number;
      else value = (entry.number === undefined ? null : lowestFree(previous)) ?? lowestFree(0);
      if (value !== null) { used.add(value); previous = value; }
      numbers.push(value);
    }
    return numbers;
  });
}

/** Split a multi-model entry into single-model entries so each model can be numbered on its own. */
export function splitRosterEntry(team: Team, index: number): Team['units'] {
  const entry = team.units[index];
  if (!entry || entry.quantity < 2) return team.units;
  const singles = Array.from({ length: entry.quantity }, (_, model) => {
    const { number, ...rest } = entry;
    return { ...rest, quantity: 1, ...(model === 0 && number !== undefined ? { number } : {}) };
  });
  return [...team.units.slice(0, index), ...singles, ...team.units.slice(index + 1)];
}

export const duplicateRosterName = (teams: readonly Team[], team: Pick<Team, 'id' | 'name'>): boolean => {
  const name = team.name.trim().toLocaleLowerCase();
  return name.length > 0 && teams.some(other => other.id !== team.id && other.name.trim().toLocaleLowerCase() === name);
};
