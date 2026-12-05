/**
 * Plain-language Library validation. A "field key" is the part of a content path after the entry
 * (`units[0].number`, `weapon.rangeBands[1].max`), so the checks here and the content validator's
 * `$.…` paths land on the same field, and no path is ever shown to a user.
 */
import { ContentValidationError, MAX_TEAM_UNITS, MAX_UNIT_NUMBER, validateContentDocument, type ContentDocument, type EquipmentDefinition, type FactionDefinition, type StatDefinition, type Team, type UnitProfile } from '../../simulation/content';

export type EntryKind = 'stats' | 'factions' | 'equipment' | 'units' | 'teams';
export type Entry = StatDefinition | FactionDefinition | EquipmentDefinition | UnitProfile | Team;
export interface Issue { key: string; label: string; message: string }

export const COLLECTION = { stats: 'stats', factions: 'factions', equipment: 'equipment', units: 'profiles', teams: 'teams' } as const;
export const THING: Record<EntryKind, string> = { stats: 'stat', factions: 'faction', equipment: 'equipment', units: 'unit', teams: 'team' };

export const entriesOf = (content: ContentDocument, kind: EntryKind): Entry[] => (content[COLLECTION[kind]] ?? []) as Entry[];

export function withEntry(content: ContentDocument, kind: EntryKind, entry: Entry): ContentDocument {
  const list = entriesOf(content, kind);
  const isNew = !list.some(item => item.id === entry.id);
  const next = { ...content, [COLLECTION[kind]]: isNew ? [...list, entry] : list.map(item => item.id === entry.id ? entry : item) } as ContentDocument;
  // A new stat starts every unit at its minimum.
  if (kind === 'stats' && isNew) next.profiles = content.profiles.map(profile => ({ ...profile, stats: { ...profile.stats, [entry.id]: (entry as StatDefinition).min } }));
  return next;
}

const nameById = (content: ContentDocument, id: string): string => {
  for (const list of [content.stats, content.factions ?? [], content.equipment ?? [], content.profiles, content.teams]) {
    const found = (list as Array<{ id: string; name: string }>).find(item => item.id === id);
    if (found) return found.name;
  }
  return id;
};

const FIELD_LABELS: Record<string, string> = {
  name: 'Name', min: 'Minimum', max: 'Maximum', color: 'Colour', factionId: 'Faction', pointLimit: 'Point limit',
  baseShape: 'Base shape', baseDiameter: 'Base size', baseDepth: 'Base depth', silhouette: 'Silhouette height', facing: 'Facing', baseCost: 'Base point cost',
  kind: 'Kind', slot: 'Slot name', slotCost: 'Slot cost', cost: 'Item point cost', requiredTags: 'Required unit tags', tags: 'Tags', notes: 'Notes',
  damage: 'Damage', penetration: 'Penetration', ammunition: 'Ammunition', targetShape: 'Target shape', areaSize: 'Area size', coneAngle: 'Cone angle', lineWidth: 'Line width',
};

/** Human label for a field key, e.g. `units[1].quantity` → "Roster row 2 · Quantity". */
export function fieldLabel(content: ContentDocument, key: string): string {
  let match: RegExpMatchArray | null;
  if (!key) return 'This entry';
  if ((match = key.match(/^units\[(\d+)\](?:\.(\w+))?$/))) {
    const field = { profileId: 'Unit', quantity: 'Quantity', number: 'Unit number', squadId: 'Squad' }[match[2] ?? ''];
    return `Roster row ${+match[1] + 1}${field ? ` · ${field}` : ''}`;
  }
  if (key === 'units') return 'Roster';
  if ((match = key.match(/^squads\[(\d+)\](?:\.(\w+))?$/))) return `Squad ${+match[1] + 1}${match[2] ? ` · ${match[2] === 'coherency' ? 'Coherency' : 'Name'}` : ''}`;
  if ((match = key.match(/^loadout\[(\d+)\](?:\.(\w+))?$/))) return `Loadout item ${+match[1] + 1}${match[2] === 'quantity' ? ' · Quantity' : ''}`;
  if ((match = key.match(/^weapon\.rangeBands\[(\d+)\](?:\.(\w+))?$/))) return `Range band ${+match[1] + 1}${match[2] ? ` · ${{ name: 'Name', min: 'Minimum', max: 'Maximum', modifier: 'Modifier' }[match[2]] ?? 'Value'}` : ''}`;
  if (key.startsWith('weapon.check')) return 'Saved attack check';
  if (key.startsWith('weapon.')) return `Weapon · ${FIELD_LABELS[key.slice(7)] ?? 'Value'}`;
  if (key === 'weapon') return 'Weapon profile';
  if ((match = key.match(/^stats\.(.+)$/))) return nameById(content, match[1]);
  if ((match = key.match(/^statModifiers\.(.+)$/))) return `${nameById(content, match[1])} modifier`;
  if ((match = key.match(/^slots\.(.+)$/))) return `“${match[1]}” slot`;
  if (/^(tags|requiredTags)\[\d+\]$/.test(key)) return FIELD_LABELS[key.replace(/\[\d+\]$/, '')];
  return FIELD_LABELS[key] ?? 'A value';
}

function plainDetail(content: ContentDocument, detail: string): string {
  let match: RegExpMatchArray | null;
  if (detail === 'expected a non-empty string') return 'Enter a value.';
  if (detail === 'expected a finite number') return 'Enter a number.';
  if (detail === 'must be greater than or equal to zero') return 'Must be 0 or more.';
  if (detail.startsWith('must be greater than zero')) return detail.includes('180') ? 'Must be more than 0 and at most 180.' : 'Must be more than 0.';
  if ((match = detail.match(/^expected (?:an integer|a whole number) greater than or equal to (\d+)/))) return `Enter a whole number of at least ${match[1]}.`;
  if (detail === 'max must be greater than min') return 'Maximum must be greater than minimum.';
  if (detail === 'overlaps another range band') return 'This range overlaps another range band.';
  if (detail === 'expected a six digit hex color') return 'Enter a colour as # followed by six hex digits.';
  if (detail.startsWith('duplicate id')) return 'Two entries share the same internal ID.';
  if ((match = detail.match(/^duplicate tag "(.*)"$/))) return `The tag “${match[1]}” is listed twice.`;
  if ((match = detail.match(/^references missing (\w+) "([^"]*)"/))) return `Points to a ${match[1] === 'profile' ? 'unit' : match[1]} that is not in this library.`;
  if ((match = detail.match(/^requires missing profile tag "(.*)"$/))) return `This item needs the unit tag “${match[1]}”.`;
  if ((match = detail.match(/^missing slot capacity for equipment "(.*)"$/))) return `Add a slot capacity for ${nameById(content, match[1])}.`;
  const plain = detail.replace(/"([^"]+)"/g, (_, id: string) => `“${nameById(content, id)}”`);
  return `${plain.charAt(0).toUpperCase()}${plain.slice(1)}${/[.!?]$/.test(plain) ? '' : '.'}`;
}

/** Remove any `$.…` path from a message that is about to be shown. */
export const stripPaths = (message: string): string => message.replace(/\$(?:\.[\w-]+|\[\d+\])*(?::\s*|\s+)?/g, '').trim() || 'Something in this file is not valid.';

export function describeContentError(content: ContentDocument, error: ContentValidationError): { kind: EntryKind | null; index: number; key: string; label: string; message: string; sentence: string } {
  const detail = error.message.slice(error.path.length + 2);
  const match = error.path.match(/^\$\.(stats|factions|equipment|profiles|teams)(?:\[(\d+)\])?\.?(.*)$/);
  if (!match) {
    const label = error.path === '$.name' ? 'Library name' : 'Library file';
    const message = error.path === '$.schema' ? 'This is not a Battleground Builder library.' : error.path === '$.version' ? 'This library was written by a different version.' : plainDetail(content, detail);
    return { kind: null, index: -1, key: '', label, message, sentence: `${label}: ${message}` };
  }
  const kind = (match[1] === 'profiles' ? 'units' : match[1]) as EntryKind;
  const index = match[2] === undefined ? -1 : Number(match[2]);
  const key = match[3];
  const entry = index < 0 ? undefined : entriesOf(content, kind)[index];
  const owner = `${THING[kind].charAt(0).toUpperCase()}${THING[kind].slice(1)}${entry?.name ? ` “${entry.name}”` : index < 0 ? '' : ` ${index + 1}`}`;
  const label = fieldLabel(content, key);
  const message = plainDetail(content, detail);
  return { kind, index, key, label, message, sentence: key ? `${owner}, ${label}: ${message}` : `${owner}: ${message}` };
}

/** Any thrown value → a sentence for the user. `content` is the document that was being validated, when known. */
export function plainError(reason: unknown, content: ContentDocument): string {
  if (reason instanceof ContentValidationError) return describeContentError(content, reason).sentence;
  return stripPaths(reason instanceof Error ? reason.message : String(reason));
}

type Add = (key: string, message: string) => void;
const needName = (add: Add, key: string, value: string, what: string) => { if (!value.trim()) add(key, `Give this ${what} a name.`); };
const needNumber = (add: Add, key: string, value: number | null | undefined, test: (n: number) => boolean, message: string) => {
  if (typeof value !== 'number' || !Number.isFinite(value)) add(key, 'Enter a number.');
  else if (!test(value)) add(key, message);
};
const zeroOrMore = (n: number) => n >= 0;
const whole = (min: number, max: number) => (n: number) => Number.isInteger(n) && n >= min && n <= max;

/** Everything wrong with a draft, each tied to a field. `content` is the saved library, without the draft. */
export function validateDraft(content: ContentDocument, kind: EntryKind, draft: Entry): Issue[] {
  const found: Array<{ key: string; message: string; label?: string }> = [];
  const add: Add = (key, message) => { if (!found.some(issue => issue.key === key)) found.push({ key, message }); };
  needName(add, 'name', draft.name, THING[kind]);
  if (kind === 'stats') {
    const stat = draft as StatDefinition;
    needNumber(add, 'min', stat.min, () => true, '');
    needNumber(add, 'max', stat.max, n => !(n < stat.min), 'Maximum must be at least the minimum.');
    const outside = content.profiles.find(profile => { const value = profile.stats[stat.id]; return value !== undefined && (value < stat.min || value > stat.max); });
    if (outside) add(outside.stats[stat.id] < stat.min ? 'min' : 'max', `${outside.name} has ${outside.stats[stat.id]}, which is outside this range. Change that unit first.`);
  } else if (kind === 'factions') {
    if (!/^#[\da-f]{6}$/i.test((draft as FactionDefinition).color)) add('color', 'Enter a colour as # followed by six hex digits.');
  } else if (kind === 'equipment') {
    const item = draft as EquipmentDefinition;
    needNumber(add, 'cost', item.cost, zeroOrMore, 'Must be 0 or more.');
    needNumber(add, 'slotCost', item.slotCost, zeroOrMore, 'Must be 0 or more.');
    for (const [statId, value] of Object.entries(item.statModifiers)) needNumber(add, `statModifiers.${statId}`, value, () => true, '');
    const weapon = item.weapon;
    if (weapon) {
      weapon.rangeBands.forEach((band, index) => {
        const base = `weapon.rangeBands[${index}]`;
        needName(add, `${base}.name`, band.name, 'range band');
        needNumber(add, `${base}.min`, band.min, zeroOrMore, 'Must be 0 or more.');
        needNumber(add, `${base}.max`, band.max, n => n > band.min, 'Maximum must be greater than minimum.');
        needNumber(add, `${base}.modifier`, band.modifier, () => true, '');
        if (weapon.rangeBands.slice(0, index).some(other => other.min < band.max && band.min < other.max)) add(`${base}.min`, 'This range overlaps an earlier range band.');
      });
      needNumber(add, 'weapon.damage', weapon.damage, zeroOrMore, 'Must be 0 or more.');
      needNumber(add, 'weapon.penetration', weapon.penetration, zeroOrMore, 'Must be 0 or more.');
      if (weapon.ammunition !== null) needNumber(add, 'weapon.ammunition', weapon.ammunition, whole(0, Number.MAX_SAFE_INTEGER), 'Enter a whole number of 0 or more.');
      if (weapon.targetShape !== 'single') needNumber(add, 'weapon.areaSize', weapon.areaSize, n => n > 0, 'Must be more than 0.');
      if (weapon.targetShape === 'cone') needNumber(add, 'weapon.coneAngle', weapon.coneAngle ?? 60, n => n > 0 && n <= 180, 'Must be more than 0 and at most 180.');
      if (weapon.targetShape === 'line') needNumber(add, 'weapon.lineWidth', weapon.lineWidth ?? 1, n => n > 0, 'Must be more than 0.');
    }
  } else if (kind === 'units') {
    const unit = draft as UnitProfile;
    needNumber(add, 'baseCost', unit.baseCost ?? 0, zeroOrMore, 'Must be 0 or more.');
    needNumber(add, 'baseDiameter', unit.baseDiameter, n => n > 0, 'Must be more than 0.');
    if (unit.baseShape === 'rectangle') needNumber(add, 'baseDepth', unit.baseDepth ?? unit.baseDiameter, n => n > 0, 'Must be more than 0.');
    needNumber(add, 'silhouette', unit.silhouette, n => n > 0, 'Must be more than 0.');
    needNumber(add, 'facing', unit.facing ?? 0, n => n >= 0 && n < 360, 'Must be from 0 to 359.');
    for (const stat of content.stats) needNumber(add, `stats.${stat.id}`, unit.stats[stat.id] ?? stat.min, n => n >= stat.min && n <= stat.max, `Allowed range is ${stat.min} to ${stat.max}.`);
    const slots = unit.slots ?? {};
    for (const [name, capacity] of Object.entries(slots)) needNumber(add, `slots.${name}`, capacity, zeroOrMore, 'Must be 0 or more.');
    const used: Record<string, number> = {};
    (unit.loadout ?? []).forEach((entry, index) => {
      const item = content.equipment?.find(candidate => candidate.id === entry.equipmentId);
      needNumber(add, `loadout[${index}].quantity`, entry.quantity, whole(1, 10000), 'Enter a whole number from 1 to 10000.');
      if (!item) { add(`loadout[${index}].equipmentId`, 'Choose an item that is in this library.'); return; }
      const missing = item.requiredTags.filter(tag => !(unit.tags ?? []).includes(tag));
      if (missing.length) add(`loadout[${index}].equipmentId`, `${item.name} needs the unit tag ${missing.map(tag => `“${tag}”`).join(', ')}.`);
      if (!item.slot) return;
      if (!Object.hasOwn(slots, item.slot)) { add(`loadout[${index}].equipmentId`, `${item.name} needs a “${item.slot}” slot. Add that slot capacity.`); return; }
      used[item.slot] = (used[item.slot] ?? 0) + entry.quantity * item.slotCost;
      if (used[item.slot] > slots[item.slot]) add(`loadout[${index}].quantity`, `Uses ${used[item.slot]} “${item.slot}” slots but only ${slots[item.slot]} are available.`);
    });
  } else {
    const team = draft as Team;
    if (team.pointLimit !== undefined) needNumber(add, 'pointLimit', team.pointLimit, zeroOrMore, 'Must be 0 or more.');
    if (team.color !== undefined && !/^#[\da-f]{6}$/i.test(team.color)) add('color', 'Enter a colour as # followed by six hex digits.');
    (team.squads ?? []).forEach((squad, index) => {
      needName(add, `squads[${index}].name`, squad.name, 'squad');
      if (squad.coherency !== null) needNumber(add, `squads[${index}].coherency`, squad.coherency, zeroOrMore, 'Must be 0 or more.');
    });
    team.units.forEach((entry, index) => {
      needNumber(add, `units[${index}].quantity`, entry.quantity, whole(0, 10000), 'Enter a whole number from 1 to 10000.');
      if (entry.number === undefined) return;
      if (!whole(1, MAX_UNIT_NUMBER)(entry.number)) add(`units[${index}].number`, `Use a whole number from 1 to ${MAX_UNIT_NUMBER}.`);
      else {
        const other = team.units.findIndex((candidate, i) => i !== index && candidate.number === entry.number);
        if (other >= 0) add(`units[${index}].number`, `Number ${entry.number} is also used by roster row ${other + 1}. Each unit needs its own number.`);
      }
    });
    if (team.units.reduce((sum, entry) => sum + (entry.quantity || 0), 0) > MAX_TEAM_UNITS) add('units', `A roster can hold up to ${MAX_TEAM_UNITS} models.`);
  }
  // The content validator is the final word: anything the checks above missed still gets a plain sentence.
  if (!found.length) {
    const next = withEntry(content, kind, draft);
    try { validateContentDocument(next); }
    catch (reason) {
      if (!(reason instanceof ContentValidationError)) found.push({ key: '', label: 'This entry', message: stripPaths((reason as Error).message) });
      else {
        const info = describeContentError(next, reason);
        const own = info.kind === kind && entriesOf(next, kind)[info.index]?.id === draft.id;
        found.push(own ? { key: info.key, message: info.message, label: info.label } : { key: '', label: 'Library', message: info.sentence });
      }
    }
  }
  return found.map(issue => ({ key: issue.key, message: issue.message, label: issue.label ?? fieldLabel(content, issue.key) }));
}
