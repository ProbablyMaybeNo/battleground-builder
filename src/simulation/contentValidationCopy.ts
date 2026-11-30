/**
 * User-facing copy for library validation failures.
 *
 * ContentValidationError.message stays `$.path: technical detail` so existing
 * diagnostics and tests keep the raw path. Editors show `message` instead,
 * and keep that raw string only in a collapsed developer detail.
 */

import { GAME_LIBRARY_SCHEMA } from './content';

export const CHANGES_NOT_SAVED_BANNER = 'Changes not saved—fix the highlighted error.';

export type LibraryValidationCollection = 'library' | 'stats' | 'factions' | 'profiles' | 'teams' | 'equipment';

export interface LibraryValidationNotice {
  /** Plain-language sentence. Empty when there is nothing to show. */
  message: string;
  /** Raw path and technical detail. Empty when the message is already the whole story. */
  detail: string;
  /** Keys the open editor can mark invalid. */
  fields: readonly string[];
  collection: LibraryValidationCollection | null;
  /** True when this came from library validation, including a file that is not JSON. */
  validation: boolean;
  /** Stat id when a saved unit value falls outside that stat's allowed range. */
  dependentStatId?: string;
}

const EMPTY_NOTICE: LibraryValidationNotice = { message: '', detail: '', fields: [], collection: null, validation: false };

export interface ValidationNameSource {
  profiles?: readonly { name?: string }[];
  stats?: readonly { id: string; name?: string }[];
}

export function libraryValidationNotice(error: unknown, library?: ValidationNameSource): LibraryValidationNotice {
  const raw = error instanceof Error ? error.message : typeof error === 'string' ? error : '';
  if (!raw) return EMPTY_NOTICE;
  if (raw === 'That file is not valid JSON.') {
    return { message: raw, detail: '', fields: ['schema'], collection: 'library', validation: true };
  }
  const split = splitValidationMessage(raw);
  if (!split) return { message: raw, detail: '', fields: [], collection: null, validation: false };
  const located = locate(split.path, split.technical);
  const message = friendlyMessage(split.path, split.technical, library);
  const dependent = split.path.match(/^\$\.profiles\[\d+\]\.stats\.([^.]+)$/);
  return {
    message,
    detail: raw === message ? '' : raw,
    fields: located.fields,
    collection: located.collection,
    validation: true,
    ...(dependent && split.technical.startsWith('must be between ') ? { dependentStatId: dependent[1] } : {}),
  };
}

export function highlightedFieldKeys(
  kind: 'stats' | 'factions' | 'units' | 'teams' | 'equipment',
  notice: LibraryValidationNotice,
  editingStatId?: string,
): ReadonlySet<string> {
  const collection = kind === 'units' ? 'profiles' : kind;
  if (notice.collection === collection) return new Set(notice.fields);
  if (kind === 'stats' && notice.dependentStatId && notice.dependentStatId === editingStatId) return new Set(['min', 'max']);
  return new Set();
}

function splitValidationMessage(value: string): { path: string; technical: string } | null {
  if (!value.startsWith('$')) return null;
  const separator = value.indexOf(': ');
  if (separator <= 0) return null;
  return { path: value.slice(0, separator), technical: value.slice(separator + 2) };
}

function locate(path: string, technical: string): { collection: LibraryValidationCollection; fields: string[] } {
  if (path === '$' || path === '$.schema' || path === '$.version' || path === '$.id' || path === '$.name') {
    const fields = path === '$.schema' || path === '$' ? ['schema'] : path === '$.name' ? ['name'] : [];
    return { collection: 'library', fields };
  }
  const stat = path.match(/^\$\.stats\[\d+\](?:\.(name|min|max))?$/);
  if (stat) {
    if (stat[1]) return { collection: 'stats', fields: [stat[1]] };
    if (technical === 'min must be less than or equal to max') return { collection: 'stats', fields: ['min', 'max'] };
    return { collection: 'stats', fields: [] };
  }
  const faction = path.match(/^\$\.factions\[\d+\](?:\.(name|color|id))?$/);
  if (faction) return { collection: 'factions', fields: faction[1] && faction[1] !== 'id' ? [faction[1]] : [] };
  const profile = path.match(/^\$\.profiles\[\d+\](?:\.(.*))?$/);
  if (profile) return { collection: 'profiles', fields: profileFields(profile[1] ?? '', technical) };
  const equipment = path.match(/^\$\.equipment\[\d+\](?:\.(.*))?$/);
  if (equipment) return { collection: 'equipment', fields: equipmentFields(equipment[1] ?? '') };
  const team = path.match(/^\$\.teams\[\d+\](?:\.(.*))?$/);
  if (team) return { collection: 'teams', fields: teamFields(team[1] ?? '') };
  return { collection: 'library', fields: [] };
}

function profileFields(rest: string, technical: string): string[] {
  if (!rest) return [];
  if (rest === 'name' || rest === 'color' || rest === 'baseDiameter' || rest === 'silhouette' || rest === 'baseCost' || rest === 'baseDepth' || rest === 'facing' || rest === 'baseShape') return [rest];
  if (rest === 'factionId') return ['faction'];
  if (rest === 'tags' || rest.startsWith('tags[')) return ['tags'];
  if (rest.startsWith('stats.')) return [`stats:${rest.slice('stats.'.length)}`];
  if (rest.startsWith('slots.')) return [`slots:${rest.slice('slots.'.length)}`];
  const loadout = rest.match(/^loadout\[(\d+)\](?:\.(quantity|equipmentId))?$/);
  if (loadout) {
    const fields = [loadout[2] === 'quantity' ? `loadout:${loadout[1]}:quantity` : `loadout:${loadout[1]}`];
    const used = technical.match(/^uses \S+ (.+) slots but only \S+ are available$/);
    if (used) fields.push(`slots:${used[1]}`);
    return fields;
  }
  return [];
}

function equipmentFields(rest: string): string[] {
  if (!rest) return [];
  if (rest === 'name' || rest === 'cost' || rest === 'slot' || rest === 'slotCost' || rest === 'kind' || rest === 'notes') return [rest];
  if (rest === 'requiredTags' || rest === 'tags' || rest.startsWith('requiredTags[') || rest.startsWith('tags[')) return [rest.startsWith('tags') ? 'tags' : 'requiredTags'];
  if (rest.startsWith('statModifiers.')) return [`modifier:${rest.slice('statModifiers.'.length)}`];
  return [];
}

function teamFields(rest: string): string[] {
  if (!rest) return [];
  if (rest === 'name' || rest === 'pointLimit') return [rest];
  if (rest === 'factionId') return ['faction'];
  const member = rest.match(/^units\[(\d+)\](?:\.(quantity|profileId|squadId))?$/);
  if (member) return [member[2] === 'quantity' ? `units:${member[1]}:quantity` : `units:${member[1]}`];
  const squad = rest.match(/^squads\[(\d+)\](?:\.(name|coherency|id))?$/);
  if (squad) {
    if (squad[2] === 'name') return [`squads:${squad[1]}:name`];
    if (squad[2] === 'coherency') return [`squads:${squad[1]}:coherency`];
    return [`squads:${squad[1]}`];
  }
  return [];
}

function friendlyMessage(path: string, technical: string, library?: ValidationNameSource): string {
  if ((path.endsWith('.name') || path === '$.name') && technical === 'expected a non-empty string') return 'Name is required.';
  if (technical === 'min must be less than or equal to max') return 'Minimum must be less than or equal to maximum.';
  if (path === '$.schema' || technical === `expected "${GAME_LIBRARY_SCHEMA}"` || (path === '$' && technical === 'expected an object')) return 'This is not a Battleground Builder library.';
  if (path === '$.version' || /^expected version \d+$/.test(technical)) return 'This library version is not supported.';
  if (technical.startsWith('invalid JSON')) return 'That file is not valid JSON.';
  if (technical === 'slot name must be non-empty') return 'Slot name is required.';
  if (technical.startsWith('missing slot capacity')) {
    const slot = path.split('.slots.')[1];
    return slot ? `Add a "${slot}" slot before using this equipment.` : 'This unit is missing a slot for that equipment.';
  }
  const used = technical.match(/^uses (\S+) (.+) slots but only (\S+) are available$/);
  if (used) return `This loadout uses ${used[1]} ${used[2]} slots, but only ${used[3]} are available.`;
  if (technical === 'expected a non-empty string') return 'This value is required.';
  if (technical === 'expected a finite number') return 'Enter a finite number.';
  if (technical === 'must be greater than or equal to zero') return 'This value must be zero or greater.';
  if (technical === 'must be greater than zero') return 'This value must be greater than zero.';
  if (technical === 'expected a six digit hex color') return 'Enter a six-digit hex color.';
  const between = technical.match(/^must be between (.+) and (.+)$/);
  const profileStat = path.match(/^\$\.profiles\[(\d+)\]\.stats\.([^.]+)$/);
  if (between && profileStat) {
    const statId = profileStat[2];
    const unitName = library?.profiles?.[Number(profileStat[1])]?.name?.trim();
    const statName = library?.stats?.find(stat => stat.id === statId)?.name?.trim() || statId;
    const subject = unitName ? `${unitName}'s ${statName}` : `A saved unit's ${statName}`;
    return `${subject} must be between ${between[1]} and ${between[2]}.`;
  }
  if (between) return `This value must be between ${between[1]} and ${between[2]}.`;
  const sentence = technical.charAt(0).toUpperCase() + technical.slice(1);
  return sentence.endsWith('.') ? sentence : `${sentence}.`;
}
