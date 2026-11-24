import { validateContentDocument, type ContentDocument, type EquipmentDefinition, type StatDefinition } from './content';
import type { RulesCard, RulesPack } from './rulesPacks';

export const SETTLEMENTS_STATS = ['str', 'dex', 'agi', 'int', 'nrv'] as const;
export type SettlementsStat = typeof SETTLEMENTS_STATS[number];
export const settlementsId = (owner: string) => `settlements:${owner}`;

export interface WeaponProfile {
  id: string;
  name: string;
  dice: number | 'Auto';
  damage: number;
  range: 'melee' | 'thrown' | number;
  hands: number;
  slots: number;
  keywords: {id: string; label: string; value?: number}[];
}

export function weaponProfile(card: RulesCard): WeaponProfile {
  const p = card.profile;
  const range = p.range === 'Melee' ? 'melee' : p.range === 'STR × 2 inches / Melee' ? 'thrown' :
    typeof p.range === 'string' && /^\d+(?:\.\d+)? inches$/.test(p.range) ? parseFloat(p.range) : NaN;
  if (card.kind !== 'Weapon' || (p.dice !== 'Auto' && (!Number.isInteger(p.dice) || Number(p.dice) < 1 || Number(p.dice) > 30)) ||
      !Number.isInteger(p.damage) || Number(p.damage) < 0 || Number(p.damage) > 6 || Number.isNaN(range) ||
      ![1, 2].includes(Number(p.hands)) || ![0, 1, 2].includes(Number(p.weapon_slots)) || !Array.isArray(p.keywords)) {
    throw Error(`${card.id} has an invalid weapon profile.`);
  }
  const keywords = p.keywords.map((keyword: unknown) => {
    const k = keyword as WeaponProfile['keywords'][number] | null;
    if (!k || typeof k.id !== 'string' || typeof k.label !== 'string' ||
        (k.value !== undefined && (!Number.isFinite(k.value) || k.value < 0))) throw Error(`${card.id} has an invalid weapon keyword.`);
    return k;
  });
  return { id: card.id, name: card.name, dice: p.dice as WeaponProfile['dice'], damage: Number(p.damage),
    range, hands: Number(p.hands), slots: Number(p.weapon_slots), keywords };
}

export function settlementsLibrary(pack: RulesPack): ContentDocument {
  const cards = new Map(pack.cards.map(card => [card.id, card]));
  const definitions = [...SETTLEMENTS_STATS, 'move', 'wounds', 'armour'];
  const stats: StatDefinition[] = definitions.map((key, index) => {
    const card = cards.get(`V2-${457 + index}`);
    if (card?.kind !== 'Stat') throw Error(`Missing Settlements characteristic ${key.toUpperCase()}.`);
    return { id: key, name: card.name.replace(/ characteristic$/i, ''), min: 0, max: key === 'move' ? 60 : key === 'wounds' ? 4 : 6 };
  });
  const equipment: EquipmentDefinition[] = [];
  for (const card of pack.cards) {
    const kind = card.kind === 'Weapon' ? 'weapon' : card.kind === 'Armour' ? 'armor' : card.kind === 'Skill' ? 'skill' :
      ['Equipment', 'Deployable'].includes(card.kind) ? 'equipment' : null;
    if (!kind) continue;
    const p = card.profile;
    const weapon = kind === 'weapon' ? weaponProfile(card) : null;
    if (weapon?.keywords.some(keyword => cards.get(keyword.id)?.kind !== 'Weapon keyword')) throw Error(`${card.id} links to a missing weapon keyword.`);
    if (kind !== 'skill' && (typeof p.credits !== 'number' || !Number.isInteger(p.credits) || p.credits < 0)) throw Error(`${card.id} has no usable Credit cost.`);
    equipment.push({ id: settlementsId(card.id), name: card.name, kind, slot: '', slotCost: 0,
      cost: typeof p.credits === 'number' ? p.credits : 0, requiredTags: [], statModifiers: {}, notes: card.summary,
      tags: [card.kind, typeof p.access === 'string' ? p.access : ''].filter(Boolean) });
  }
  return validateContentDocument({ schema: 'nexus.game_library', version: 1, id: pack.id, name: pack.name, stats, profiles: [], equipment, teams: [] });
}
