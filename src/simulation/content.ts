/**
 * Generic, portable game content for the Phase 2 force builder.
 *
 * IDs are the bindings between definitions. Display names are deliberately
 * independent from those IDs, so a stat can be renamed without changing a
 * profile's values or a team's roster.
 */

export const GAME_LIBRARY_SCHEMA = 'nexus.game_library' as const;
export const GAME_LIBRARY_VERSION = 1 as const;
export const MAX_CONTENT_ENTRIES = 10_000 as const;
export const MAX_TEAM_UNITS = 10_000 as const;
export const MAX_UNIT_NUMBER = 99 as const;

export interface StatDefinition {
 id: string;
 name: string;
 min: number;
 max: number;
}

export type EquipmentKind = 'weapon' | 'armor' | 'equipment' | 'skill' | 'ability' | 'status';

import type {Mechanic} from './mechanics';
import type {StatBinding} from './statBindings';
import {AdvancedValidationError, validateAdvanced} from './advancedValidation';

export interface FactionDefinition {
 id: string;
 name: string;
 color: string;
}

export interface SquadDefinition {
 id: string;
 name: string;
 coherency: number | null;
}

export interface WeaponRangeBand {
 name: string;
 min: number;
 max: number;
 modifier: number;
}

export type WeaponTargetShape = 'single' | 'circle' | 'cone' | 'line';

export interface WeaponDefinition {
 /** A private copy of the saved check used by this weapon, or null for no check. */
 check: Mechanic | null;
 rangeBands: WeaponRangeBand[];
 damage: number;
 penetration: number;
 ammunition: number | null;
 targetShape: WeaponTargetShape;
 areaSize: number;
 /** Optional cone opening angle in degrees; required by a future cone resolver when authored. */
 coneAngle?: number;
 /** Optional line width in inches; required by a future line resolver when authored. */
 lineWidth?: number;
}

/** A reusable item that can be attached to a unit profile. */
export interface EquipmentDefinition {
 id: string;
 name: string;
 kind: EquipmentKind;
 /** Empty string means the item does not consume a profile slot. */
 slot: string;
 slotCost: number;
 cost: number;
 requiredTags: string[];
 statModifiers: Record<string, number>;
 notes: string;
 tags?: string[];
 weapon?: WeaponDefinition;
}

export interface UnitLoadoutEntry {
 equipmentId: string;
 quantity: number;
}

export interface UnitProfile {
 id: string;
 name: string;
 stats: Record<string, number>;
 /** Diameter of the model's gameplay base, in board inches. */
 baseDiameter: number;
 /** Height of the model's gameplay silhouette, in board inches. */
 silhouette: number;
 color: string;
 factionId?: string;
 baseShape?: 'circle' | 'rectangle';
 baseDepth?: number;
 facing?: number;
 tags?: string[];
 slots?: Record<string, number>;
 loadout?: UnitLoadoutEntry[];
 baseCost?: number;
}

export interface TeamUnit {
 profileId: string;
 quantity: number;
 squadId?: string;
 /** Roster number (1–99) of this entry's first model. Unset means automatic; see rosterIdentity.ts. */
 number?: number;
}

export interface Team {
 id: string;
 name: string;
 units: TeamUnit[];
 factionId?: string;
 pointLimit?: number;
 squads?: SquadDefinition[];
 /** Roster colour (six digit hex). Unset means the preset swatch for the roster's position. */
 color?: string;
}

export interface ContentDocument {
 schema: typeof GAME_LIBRARY_SCHEMA;
 version: typeof GAME_LIBRARY_VERSION;
 id: string;
 name: string;
 stats: StatDefinition[];
 profiles: UnitProfile[];
 teams: Team[];
 equipment?: EquipmentDefinition[];
 factions?: FactionDefinition[];
}

/** Generic simulation name for the same portable content document. */
export type GameLibrary = ContentDocument;
export type TeamDefinition = Team;
export type TeamMember = TeamUnit;

/** A mutable battle-side copy of a saved profile. */
export interface UnitInstance {
 id: string;
 teamId: string;
 profileId: string;
 profileSnapshot: UnitProfile;
 stats: Record<string, number>;
 baseDiameter: number;
 silhouette: number;
 color: string;
 baseShape?: 'circle' | 'rectangle';
 baseDepth?: number;
 facing?: number;
 squadId?: string;
}

export interface RosterSummary {
 points: number;
 modelCount: number;
 errors: string[];
}

export type ContentValidationCode =
 | 'invalid_library'
 | 'invalid_value'
 | 'invalid_range'
 | 'duplicate_id'
 | 'invalid_reference';

/** Validation errors include a JSON-like path for form-level diagnostics. */
export class ContentValidationError extends Error {
 readonly code: ContentValidationCode;
 readonly path: string;

 constructor(code: ContentValidationCode, path: string, message: string) {
  super(`${path}: ${message}`);
  this.name = 'ContentValidationError';
  this.code = code;
  this.path = path;
 }
}

function fail(code: ContentValidationCode, path: string, message: string): never {
 throw new ContentValidationError(code, path, message);
}

function isRecord(value: unknown): value is Record<string, unknown> {
 return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function requiredString(value: unknown, path: string): string {
 if (typeof value !== 'string' || value.trim().length === 0) {
  fail('invalid_value', path, 'expected a non-empty string');
 }
 return value;
}

function finiteNumber(value: unknown, path: string): number {
 if (typeof value !== 'number' || !Number.isFinite(value)) {
  fail('invalid_value', path, 'expected a finite number');
 }
 return value;
}

function integerAtLeast(value: unknown, minimum: number, path: string): number {
 const number = finiteNumber(value, path);
 if (!Number.isInteger(number) || number < minimum) {
  fail('invalid_value', path, `expected an integer greater than or equal to ${minimum}`);
 }
 return number;
}

function arrayAt(value: unknown, path: string): unknown[] {
 if (!Array.isArray(value)) fail('invalid_library', path, 'expected an array');
 if (value.length > MAX_CONTENT_ENTRIES) fail('invalid_value', path, `cannot contain more than ${MAX_CONTENT_ENTRIES} entries`);
 return value;
}

function objectAt(value: unknown, path: string): Record<string, unknown> {
 if (!isRecord(value)) fail('invalid_library', path, 'expected an object');
 return value;
}

function uniqueId(id: string, seen: Set<string>, path: string): void {
 if (seen.has(id)) fail('duplicate_id', path, `duplicate id "${id}"`);
 seen.add(id);
}

function cloneStats(stats: Record<string, number>): Record<string, number> {
 return Object.fromEntries(Object.entries(stats));
}

function cloneOptionalProfileFields(profile: UnitProfile): Pick<UnitProfile, 'factionId' | 'baseShape' | 'baseDepth' | 'facing' | 'tags' | 'slots' | 'loadout' | 'baseCost'> {
 const clone: Pick<UnitProfile, 'factionId' | 'baseShape' | 'baseDepth' | 'facing' | 'tags' | 'slots' | 'loadout' | 'baseCost'> = {};
 if (profile.factionId !== undefined) clone.factionId = profile.factionId;
 if (profile.baseShape !== undefined) clone.baseShape = profile.baseShape;
 if (profile.baseDepth !== undefined) clone.baseDepth = profile.baseDepth;
 if (profile.facing !== undefined) clone.facing = profile.facing;
 if (profile.tags !== undefined) clone.tags = [...profile.tags];
 if (profile.slots !== undefined) clone.slots = Object.fromEntries(Object.entries(profile.slots));
 if (profile.loadout !== undefined) clone.loadout = profile.loadout.map(entry => ({...entry}));
 if (profile.baseCost !== undefined) clone.baseCost = profile.baseCost;
 return clone;
}

function cloneProfile(profile: UnitProfile): UnitProfile {
 return {
  id: profile.id,
  name: profile.name,
  stats: cloneStats(profile.stats),
  baseDiameter: profile.baseDiameter,
  silhouette: profile.silhouette,
  color: profile.color,
 ...cloneOptionalProfileFields(profile),
 };
}

function text(value: unknown, path: string, allowEmpty = false): string {
 if (typeof value !== 'string' || (!allowEmpty && value.trim().length === 0)) {
  fail('invalid_value', path, allowEmpty ? 'expected a string' : 'expected a non-empty string');
 }
 return value;
}

function parseTags(value: unknown, path: string): string[] {
 const seen = new Set<string>();
 return arrayAt(value, path).map((tag, index) => {
  const parsed = text(tag, `${path}[${index}]`);
  if (seen.has(parsed)) fail('duplicate_id', `${path}[${index}]`, `duplicate tag "${parsed}"`);
  seen.add(parsed);
  return parsed;
 });
}

function parseNonNegativeNumber(value: unknown, path: string): number {
 const number = finiteNumber(value, path);
 if (number < 0) fail('invalid_range', path, 'must be greater than or equal to zero');
 return number;
}

function parseSlots(value: unknown, path: string): Record<string, number> {
 const object = objectAt(value, path);
 const slots: Record<string, number> = {};
 for (const [slot, rawCapacity] of Object.entries(object)) {
  if (slot.trim().length === 0) fail('invalid_value', `${path}.${slot}`, 'slot name must be non-empty');
  slots[slot] = parseNonNegativeNumber(rawCapacity, `${path}.${slot}`);
 }
 return slots;
}

function parseColor(value: unknown, path: string): string {
 const color = requiredString(value, path);
 if (!/^#[\da-f]{6}$/i.test(color)) fail('invalid_value', path, 'expected a six digit hex color');
 return color;
}

function parseOptionalFacing(value: unknown, path: string): number {
 const facing = finiteNumber(value, path);
 if (facing < 0 || facing >= 360) fail('invalid_range', path, 'must be greater than or equal to zero and less than 360');
 return facing;
}

function parseMechanic(value: unknown, path: string, statDefinitions: Map<string, StatDefinition>): Mechanic {
 const object = objectAt(value, path);
 if (object.schema !== 'nexus.mechanic') fail('invalid_library', `${path}.schema`, 'expected "nexus.mechanic"');
 if (object.version !== 1) fail('invalid_library', `${path}.version`, 'expected version 1');
 const id = requiredString(object.id, `${path}.id`);
 const name = requiredString(object.name, `${path}.name`);
 const sides = integerAtLeast(object.sides, 2, `${path}.sides`);
 if (sides > 1_000_000) fail('invalid_range', `${path}.sides`, 'cannot exceed 1000000');
 const count = integerAtLeast(object.count, 1, `${path}.count`);
 if (count > 20) fail('invalid_range', `${path}.count`, 'cannot exceed 20');
 const mode = requiredString(object.mode, `${path}.mode`);
 if (mode !== 'sum' && mode !== 'keep_highest' && mode !== 'keep_lowest' && mode !== 'count_successes') fail('invalid_value', `${path}.mode`, 'expected a supported dice mode');
 const modifier = finiteNumber(object.modifier, `${path}.modifier`);
 const goal = requiredString(object.goal, `${path}.goal`);
 if (goal !== '>=' && goal !== '>' && goal !== '==' && goal !== '<=' && goal !== '<' && goal !== '!=' && goal !== 'opposed') fail('invalid_value', `${path}.goal`, 'expected a supported comparison');
 const target = finiteNumber(object.target, `${path}.target`);
 const poolThreshold = finiteNumber(object.poolThreshold, `${path}.poolThreshold`);
 const defenderSides = integerAtLeast(object.defenderSides, 2, `${path}.defenderSides`);
 if (defenderSides > 1_000_000) fail('invalid_range', `${path}.defenderSides`, 'cannot exceed 1000000');
 const defenderCount = integerAtLeast(object.defenderCount, 1, `${path}.defenderCount`);
 if (defenderCount > 20) fail('invalid_range', `${path}.defenderCount`, 'cannot exceed 20');
 const defenderModifier = finiteNumber(object.defenderModifier, `${path}.defenderModifier`);
 const ties = requiredString(object.ties, `${path}.ties`);
 if (ties !== 'attacker' && ties !== 'defender') fail('invalid_value', `${path}.ties`, 'expected attacker or defender');
 if (typeof object.rerollOnes !== 'boolean') fail('invalid_value', `${path}.rerollOnes`, 'expected a boolean');
 if (typeof object.explodeMax !== 'boolean') fail('invalid_value', `${path}.explodeMax`, 'expected a boolean');
 const autoFailLowest = object.autoFailLowest === undefined ? false : object.autoFailLowest;
 const autoPassHighest = object.autoPassHighest === undefined ? false : object.autoPassHighest;
 if (typeof autoFailLowest !== 'boolean') fail('invalid_value', `${path}.autoFailLowest`, 'expected a boolean');
 if (typeof autoPassHighest !== 'boolean') fail('invalid_value', `${path}.autoPassHighest`, 'expected a boolean');
 let bindings: StatBinding[] | undefined;
 if (object.bindings !== undefined) {
  bindings = arrayAt(object.bindings, `${path}.bindings`).map((rawBinding, index) => {
   const bindingPath = `${path}.bindings[${index}]`;
   const binding = objectAt(rawBinding, bindingPath);
   const source = requiredString(binding.source, `${bindingPath}.source`);
   if (source !== 'actor' && source !== 'target') fail('invalid_value', `${bindingPath}.source`, 'expected actor or target');
   const statId = requiredString(binding.statId, `${bindingPath}.statId`);
   if (!statDefinitions.has(statId)) fail('invalid_reference', `${bindingPath}.statId`, `references missing stat "${statId}"`);
   const applyTo = requiredString(binding.applyTo, `${bindingPath}.applyTo`);
   if (applyTo !== 'modifier' && applyTo !== 'target' && applyTo !== 'count' && applyTo !== 'defenderModifier') fail('invalid_value', `${bindingPath}.applyTo`, 'expected a supported bound field');
   const multiplier = finiteNumber(binding.multiplier, `${bindingPath}.multiplier`);
   if (mode === 'count_successes' && applyTo === 'modifier') fail('invalid_value', `${bindingPath}.applyTo`, 'success pools cannot bind a result modifier');
   if (goal === 'opposed' && applyTo === 'target') fail('invalid_value', `${bindingPath}.applyTo`, 'opposed checks cannot bind a target number');
   if (goal !== 'opposed' && applyTo === 'defenderModifier') fail('invalid_value', `${bindingPath}.applyTo`, 'opponent modifiers require an opposed check');
   return {source, statId, applyTo, multiplier};
  });
  if (bindings.length > 16) fail('invalid_value', `${path}.bindings`, 'cannot contain more than 16 bindings');
 }
 if (mode === 'count_successes') {
  if (goal !== '>=') fail('invalid_value', `${path}.goal`, 'success pools require an at-least goal');
  if (!Number.isInteger(target) || target < 1 || target > count) fail('invalid_range', `${path}.target`, 'required successes must be a whole number from 1 to the dice count');
 }
 let advanced: Mechanic['advanced'];
 if (object.advanced !== undefined) {
  try {
   advanced = validateAdvanced(object.advanced, statDefinitions.keys());
  } catch (error) {
   if (error instanceof AdvancedValidationError) {
    const suffix = error.path.replace(/^\$\.advanced/, '');
    const detail = error.message.replace(/^\$\.advanced(?:: |\.[^:]+: )?/, '');
    fail('invalid_value', `${path}.advanced${suffix}`, detail);
   }
   throw error;
  }
  if (advanced.defender !== undefined && goal !== 'opposed') fail('invalid_value', `${path}.advanced.defender`, 'independent defender dice require an opposed check');
 }
 if (advanced?.faces === undefined) {
  if (!Number.isInteger(poolThreshold) || poolThreshold < 1) fail('invalid_value', `${path}.poolThreshold`, 'expected a whole number greater than or equal to 1');
  if (mode === 'count_successes' && poolThreshold > sides) fail('invalid_range', `${path}.poolThreshold`, `cannot exceed dice sides ${sides}`);
 }
 if ((autoFailLowest || autoPassHighest) && (mode !== 'sum' || count !== 1 || goal === 'opposed' || advanced?.faces)) fail('invalid_value', path, 'automatic lowest/highest face rules require one standard die on a non-opposed check');
 return {schema: 'nexus.mechanic', version: 1, id, name, sides, count, mode, modifier: mode === 'count_successes' ? 0 : modifier, goal, target, poolThreshold, defenderSides, defenderCount, defenderModifier, ties, rerollOnes: object.rerollOnes, explodeMax: object.explodeMax, ...(object.autoFailLowest === undefined ? {} : {autoFailLowest}), ...(object.autoPassHighest === undefined ? {} : {autoPassHighest}), ...(bindings === undefined ? {} : {bindings}), ...(advanced === undefined ? {} : {advanced})};
}

function parseWeapon(value: unknown, path: string, statDefinitions: Map<string, StatDefinition>): WeaponDefinition {
 const object = objectAt(value, path);
 const check = object.check === null ? null : parseMechanic(object.check, `${path}.check`, statDefinitions);
 const rangeBands = arrayAt(object.rangeBands, `${path}.rangeBands`).map((rawBand, index) => {
  const bandPath = `${path}.rangeBands[${index}]`;
  const band = objectAt(rawBand, bandPath);
  const name = requiredString(band.name, `${bandPath}.name`);
  const min = parseNonNegativeNumber(band.min, `${bandPath}.min`);
  const max = parseNonNegativeNumber(band.max, `${bandPath}.max`);
  if (max <= min) fail('invalid_range', bandPath, 'max must be greater than min');
  const modifier = finiteNumber(band.modifier, `${bandPath}.modifier`);
  return {name, min, max, modifier};
 });
 for (let i = 0; i < rangeBands.length; i += 1) {
  for (let j = i + 1; j < rangeBands.length; j += 1) {
   if (rangeBands[i].min < rangeBands[j].max && rangeBands[j].min < rangeBands[i].max) fail('invalid_range', `${path}.rangeBands[${j}]`, 'overlaps another range band');
  }
 }
 const damage = parseNonNegativeNumber(object.damage, `${path}.damage`);
 const penetration = parseNonNegativeNumber(object.penetration, `${path}.penetration`);
 const ammunition = object.ammunition === null ? null : integerAtLeast(object.ammunition, 0, `${path}.ammunition`);
 const targetShape = requiredString(object.targetShape, `${path}.targetShape`);
 if (targetShape !== 'single' && targetShape !== 'circle' && targetShape !== 'cone' && targetShape !== 'line') fail('invalid_value', `${path}.targetShape`, 'expected single, circle, cone or line');
 const areaSize = parseNonNegativeNumber(object.areaSize, `${path}.areaSize`);
 if (targetShape !== 'single' && areaSize <= 0) fail('invalid_range', `${path}.areaSize`, 'must be greater than zero for area targets');
 const coneAngle = object.coneAngle === undefined ? undefined : finiteNumber(object.coneAngle, `${path}.coneAngle`);
 if (coneAngle !== undefined && (coneAngle <= 0 || coneAngle > 180)) fail('invalid_range', `${path}.coneAngle`, 'must be greater than zero and less than or equal to 180');
 const lineWidth = object.lineWidth === undefined ? undefined : finiteNumber(object.lineWidth, `${path}.lineWidth`);
 if (lineWidth !== undefined && lineWidth <= 0) fail('invalid_range', `${path}.lineWidth`, 'must be greater than zero');
 return {check, rangeBands, damage, penetration, ammunition, targetShape, areaSize, ...(coneAngle === undefined ? {} : {coneAngle}), ...(lineWidth === undefined ? {} : {lineWidth})};
}

function parseEquipment(value: unknown, path: string, seen: Set<string>, statDefinitions: Map<string, StatDefinition>): EquipmentDefinition {
 const object = objectAt(value, path);
 const id = requiredString(object.id, `${path}.id`);
 uniqueId(id, seen, `${path}.id`);
 const name = requiredString(object.name, `${path}.name`);
 const kindValue = requiredString(object.kind, `${path}.kind`);
 if (kindValue !== 'weapon' && kindValue !== 'armor' && kindValue !== 'equipment' && kindValue !== 'skill' && kindValue !== 'ability' && kindValue !== 'status') {
  fail('invalid_value', `${path}.kind`, 'expected weapon, armor, equipment, skill, ability or status');
 }
 const slot = text(object.slot, `${path}.slot`, true);
 const slotCost = parseNonNegativeNumber(object.slotCost, `${path}.slotCost`);
 const cost = parseNonNegativeNumber(object.cost, `${path}.cost`);
 const requiredTags = parseTags(object.requiredTags, `${path}.requiredTags`);
 const rawModifiers = objectAt(object.statModifiers, `${path}.statModifiers`);
 const statModifiers: Record<string, number> = {};
 for (const [statId, rawModifier] of Object.entries(rawModifiers)) {
  const modifierPath = `${path}.statModifiers.${statId}`;
  if (!statDefinitions.has(statId)) fail('invalid_reference', modifierPath, `references missing stat "${statId}"`);
  statModifiers[statId] = finiteNumber(rawModifier, modifierPath);
 }
 const notes = text(object.notes, `${path}.notes`, true);
 const tags = object.tags === undefined ? undefined : parseTags(object.tags, `${path}.tags`);
 if (object.weapon !== undefined && kindValue !== 'weapon') fail('invalid_value', `${path}.weapon`, 'weapon details are only allowed for equipment of kind weapon');
 const weapon = object.weapon === undefined ? undefined : parseWeapon(object.weapon, `${path}.weapon`, statDefinitions);
 return {id, name, kind: kindValue, slot, slotCost, cost, requiredTags, statModifiers, notes, ...(tags === undefined ? {} : {tags}), ...(weapon === undefined ? {} : {weapon})};
}

function parseStat(value: unknown, path: string, seen: Set<string>): StatDefinition {
 const object = objectAt(value, path);
 const id = requiredString(object.id, `${path}.id`);
 uniqueId(id, seen, `${path}.id`);
 const name = requiredString(object.name, `${path}.name`);
 const min = finiteNumber(object.min, `${path}.min`);
 const max = finiteNumber(object.max, `${path}.max`);
 if (min > max) fail('invalid_range', path, 'min must be less than or equal to max');
 return {id, name, min, max};
}

function parseProfile(value: unknown, path: string, seen: Set<string>, statDefinitions: Map<string, StatDefinition>, equipmentDefinitions: Map<string, EquipmentDefinition>): UnitProfile {
 const object = objectAt(value, path);
 const id = requiredString(object.id, `${path}.id`);
 uniqueId(id, seen, `${path}.id`);
 const name = requiredString(object.name, `${path}.name`);
 const statValues = objectAt(object.stats, `${path}.stats`);
 const stats: Record<string, number> = {};
 for (const [statId, rawValue] of Object.entries(statValues)) {
  const statPath = `${path}.stats.${statId}`;
  const definition = statDefinitions.get(statId);
  if (!definition) fail('invalid_reference', statPath, `references missing stat "${statId}"`);
  const number = finiteNumber(rawValue, statPath);
  if (number < definition.min || number > definition.max) {
   fail('invalid_range', statPath, `must be between ${definition.min} and ${definition.max}`);
  }
  stats[statId] = number;
 }
 const baseDiameter = finiteNumber(object.baseDiameter, `${path}.baseDiameter`);
 const silhouette = finiteNumber(object.silhouette, `${path}.silhouette`);
 if (baseDiameter <= 0) fail('invalid_range', `${path}.baseDiameter`, 'must be greater than zero');
 if (silhouette <= 0) fail('invalid_range', `${path}.silhouette`, 'must be greater than zero');
 const color = parseColor(object.color, `${path}.color`);
 const profile: UnitProfile = {id, name, stats, baseDiameter, silhouette, color};
 if (object.factionId !== undefined) profile.factionId = requiredString(object.factionId, `${path}.factionId`);
 if (object.baseShape !== undefined) {
  const baseShape = requiredString(object.baseShape, `${path}.baseShape`);
  if (baseShape !== 'circle' && baseShape !== 'rectangle') fail('invalid_value', `${path}.baseShape`, 'expected circle or rectangle');
  profile.baseShape = baseShape;
 }
 if (object.baseDepth !== undefined) {
  const baseDepth = finiteNumber(object.baseDepth, `${path}.baseDepth`);
  if (baseDepth <= 0) fail('invalid_range', `${path}.baseDepth`, 'must be greater than zero');
  // Older authoring saved a default depth even for circles. Normalize that unused field.
  if (profile.baseShape === 'rectangle') profile.baseDepth = baseDepth;
 }
 if (object.facing !== undefined) profile.facing = parseOptionalFacing(object.facing, `${path}.facing`);
 if (object.tags !== undefined) profile.tags = parseTags(object.tags, `${path}.tags`);
 if (object.slots !== undefined) profile.slots = parseSlots(object.slots, `${path}.slots`);
 if (object.loadout !== undefined) {
  const slotUsage: Record<string, number> = {};
  profile.loadout = arrayAt(object.loadout, `${path}.loadout`).map((entry, index) => {
   const loadoutPath = `${path}.loadout[${index}]`;
   const loadoutObject = objectAt(entry, loadoutPath);
   const equipmentId = requiredString(loadoutObject.equipmentId, `${loadoutPath}.equipmentId`);
   const equipment = equipmentDefinitions.get(equipmentId);
   if (!equipment) fail('invalid_reference', `${loadoutPath}.equipmentId`, `references missing equipment "${equipmentId}"`);
   const quantity = integerAtLeast(loadoutObject.quantity, 1, `${loadoutPath}.quantity`);
   if (quantity > MAX_CONTENT_ENTRIES) fail('invalid_value', `${loadoutPath}.quantity`, `cannot exceed ${MAX_CONTENT_ENTRIES}`);
   const tags = new Set(profile.tags ?? []);
   for (const requiredTag of equipment.requiredTags) {
    if (!tags.has(requiredTag)) fail('invalid_reference', `${loadoutPath}.equipmentId`, `requires missing profile tag "${requiredTag}"`);
   }
   if (equipment.slot.length > 0) {
    if (!profile.slots || !Object.prototype.hasOwnProperty.call(profile.slots, equipment.slot)) {
     fail('invalid_reference', `${path}.slots.${equipment.slot}`, `missing slot capacity for equipment "${equipment.id}"`);
    }
    const used = quantity * equipment.slotCost;
    if (!Number.isFinite(used)) fail('invalid_value', `${loadoutPath}.quantity`, 'slot usage must be finite');
    const capacity = profile.slots[equipment.slot];
    const totalUsed = (slotUsage[equipment.slot] ?? 0) + used;
    if (!Number.isFinite(totalUsed)) fail('invalid_value', `${loadoutPath}.quantity`, 'slot usage total must be finite');
    slotUsage[equipment.slot] = totalUsed;
    if (totalUsed > capacity) fail('invalid_range', `${loadoutPath}.quantity`, `uses ${totalUsed} ${equipment.slot} slots but only ${capacity} are available`);
   }
   return {equipmentId, quantity};
  });
 }
 if (object.baseCost !== undefined) profile.baseCost = parseNonNegativeNumber(object.baseCost, `${path}.baseCost`);
 return profile;
}

function parseTeam(value: unknown, path: string, seen: Set<string>, profiles: Map<string, UnitProfile>, factions: Map<string, FactionDefinition>): Team {
 const object = objectAt(value, path);
 const id = requiredString(object.id, `${path}.id`);
 uniqueId(id, seen, `${path}.id`);
 const name = requiredString(object.name, `${path}.name`);
 const factionId = object.factionId === undefined ? undefined : requiredString(object.factionId, `${path}.factionId`);
 if (factionId !== undefined && !factions.has(factionId)) fail('invalid_reference', `${path}.factionId`, `references missing faction "${factionId}"`);
 const pointLimit = object.pointLimit === undefined ? undefined : parseNonNegativeNumber(object.pointLimit, `${path}.pointLimit`);
 let squads: SquadDefinition[] | undefined;
 const squadMap = new Map<string, SquadDefinition>();
 if (object.squads !== undefined) {
  squads = arrayAt(object.squads, `${path}.squads`).map((rawSquad, index) => {
   const squadPath = `${path}.squads[${index}]`;
   const squadObject = objectAt(rawSquad, squadPath);
   const squadId = requiredString(squadObject.id, `${squadPath}.id`);
   uniqueId(squadId, seen, `${squadPath}.id`);
   const squadName = requiredString(squadObject.name, `${squadPath}.name`);
   const coherency = squadObject.coherency === null ? null : parseNonNegativeNumber(squadObject.coherency, `${squadPath}.coherency`);
   const squad = {id: squadId, name: squadName, coherency};
   squadMap.set(squad.id, squad);
   return squad;
  });
 }
 const color = object.color === undefined ? undefined : parseColor(object.color, `${path}.color`);
 const numbers = new Set<number>();
 let totalQuantity = 0;
 const units = arrayAt(object.units, `${path}.units`).map((unit, index) => {
  const memberPath = `${path}.units[${index}]`;
  const memberObject = objectAt(unit, memberPath);
  const profileId = requiredString(memberObject.profileId, `${memberPath}.profileId`);
  if (!profiles.has(profileId)) fail('invalid_reference', `${memberPath}.profileId`, `references missing profile "${profileId}"`);
  const quantity = integerAtLeast(memberObject.quantity, 0, `${memberPath}.quantity`);
  if (quantity > MAX_CONTENT_ENTRIES) fail('invalid_value', `${memberPath}.quantity`, `cannot exceed ${MAX_CONTENT_ENTRIES}`);
  totalQuantity += quantity;
  if (totalQuantity > MAX_TEAM_UNITS) fail('invalid_value', `${path}.units`, `total quantity cannot exceed ${MAX_TEAM_UNITS}`);
  const squadId = memberObject.squadId === undefined ? undefined : requiredString(memberObject.squadId, `${memberPath}.squadId`);
  if (squadId !== undefined && !squadMap.has(squadId)) fail('invalid_reference', `${memberPath}.squadId`, `references missing squad "${squadId}" in this team`);
  const number = memberObject.number === undefined ? undefined : integerAtLeast(memberObject.number, 1, `${memberPath}.number`);
  if (number !== undefined) {
   if (number > MAX_UNIT_NUMBER) fail('invalid_range', `${memberPath}.number`, `must be between 1 and ${MAX_UNIT_NUMBER}`);
   if (numbers.has(number)) fail('invalid_value', `${memberPath}.number`, `unit number ${number} is already used in this roster`);
   numbers.add(number);
  }
  return {profileId, quantity, ...(squadId === undefined ? {} : {squadId}), ...(number === undefined ? {} : {number})};
 });
 return {id, name, units, ...(factionId === undefined ? {} : {factionId}), ...(pointLimit === undefined ? {} : {pointLimit}), ...(squads === undefined ? {} : {squads}), ...(color === undefined ? {} : {color})};
}

/** Return a new, empty library ready for custom game content. */
export function createDefaultLibrary(): GameLibrary {
 return {
  schema: GAME_LIBRARY_SCHEMA,
  version: GAME_LIBRARY_VERSION,
  id: 'library.default',
  name: 'New game library',
  stats: [],
  profiles: [],
  teams: [],
 };
}

/** Validate and clone unknown data into the mutable library shape. */
export function validateContentDocument(value: unknown): ContentDocument {
 const root = objectAt(value, '$');
 if (root.schema !== GAME_LIBRARY_SCHEMA) fail('invalid_library', '$.schema', `expected "${GAME_LIBRARY_SCHEMA}"`);
 if (root.version !== GAME_LIBRARY_VERSION) fail('invalid_library', '$.version', `expected version ${GAME_LIBRARY_VERSION}`);
 const id = requiredString(root.id, '$.id');
 const name = requiredString(root.name, '$.name');
 const rawStats = arrayAt(root.stats, '$.stats');
 const allIds = new Set<string>();
 const factions = root.factions === undefined
  ? undefined
  : arrayAt(root.factions, '$.factions').map((rawFaction, index) => {
   const factionPath = `$.factions[${index}]`;
   const factionObject = objectAt(rawFaction, factionPath);
   const factionId = requiredString(factionObject.id, `${factionPath}.id`);
   uniqueId(factionId, allIds, `${factionPath}.id`);
   return {id: factionId, name: requiredString(factionObject.name, `${factionPath}.name`), color: parseColor(factionObject.color, `${factionPath}.color`)};
  });
 const factionMap = new Map((factions ?? []).map(faction => [faction.id, faction]));
 const stats = rawStats.map((stat, index) => parseStat(stat, `$.stats[${index}]`, allIds));
 const definitions = new Map(stats.map(stat => [stat.id, stat]));
 const equipment = root.equipment === undefined
  ? undefined
  : arrayAt(root.equipment, '$.equipment').map((entry, index) => parseEquipment(entry, `$.equipment[${index}]`, allIds, definitions));
 const equipmentMap = new Map((equipment ?? []).map(entry => [entry.id, entry]));
 const profiles = arrayAt(root.profiles, '$.profiles').map((profile, index) => parseProfile(profile, `$.profiles[${index}]`, allIds, definitions, equipmentMap));
 const profileMap = new Map(profiles.map(profile => [profile.id, profile]));
 for (const [index, profile] of profiles.entries()) {
  if (profile.factionId !== undefined && !factionMap.has(profile.factionId)) fail('invalid_reference', `$.profiles[${index}].factionId`, `references missing faction "${profile.factionId}"`);
 }
 const teams = arrayAt(root.teams, '$.teams').map((team, index) => parseTeam(team, `$.teams[${index}]`, allIds, profileMap, factionMap));
 return {
  schema: GAME_LIBRARY_SCHEMA,
  version: GAME_LIBRARY_VERSION,
  id,
  name,
  stats,
  profiles,
  teams,
  ...(equipment === undefined ? {} : {equipment}),
  ...(factions === undefined ? {} : {factions}),
 };
}

/** Instantiate a team into independent live values and saved-profile snapshots. */
export function instantiateTeam(library: GameLibrary, teamId: string): UnitInstance[] {
 const checked = validateContentDocument(library);
 const team = checked.teams.find(candidate => candidate.id === teamId);
 if (!team) fail('invalid_reference', 'teamId', `references missing team "${teamId}"`);
 const profiles = new Map(checked.profiles.map(profile => [profile.id, profile]));
 const instances: UnitInstance[] = [];
 let unitNumber = 0;
 for (let memberIndex = 0; memberIndex < team.units.length; memberIndex += 1) {
  const member = team.units[memberIndex];
  const profile = profiles.get(member.profileId);
  if (!profile) fail('invalid_reference', `teams.${team.id}`, `references missing profile "${member.profileId}"`);
   for (let index = 0; index < member.quantity; index += 1) {
   unitNumber += 1;
   instances.push({
    id: `${team.id}:unit:${unitNumber}:${profile.id}`,
    teamId: team.id,
    profileId: profile.id,
    profileSnapshot: cloneProfile(profile),
    stats: cloneStats(profile.stats),
    baseDiameter: profile.baseDiameter,
    silhouette: profile.silhouette,
    color: profile.color,
    ...(profile.baseShape === undefined ? {} : {baseShape: profile.baseShape}),
    ...(profile.baseDepth === undefined ? {} : {baseDepth: profile.baseDepth}),
    ...(profile.facing === undefined ? {} : {facing: profile.facing}),
    ...(member.squadId === undefined ? {} : {squadId: member.squadId}),
   });
  }
 }
 return instances;
}

/** Return roster totals and non-blocking readiness diagnostics for a team. */
export function rosterSummary(content: GameLibrary, team: Team | string): RosterSummary {
 const resolvedTeam = typeof team === 'string'
  ? content.teams.find(candidate => candidate.id === team)
  : team;
 if (!resolvedTeam) return {points: 0, modelCount: 0, errors: [`Missing team "${typeof team === 'string' ? team : team.id}".`]};
 const profiles = new Map(content.profiles.map(profile => [profile.id, profile]));
 const factions = new Map((content.factions ?? []).map(faction => [faction.id, faction]));
 const factionId = resolvedTeam.factionId;
 const factionName = factionId === undefined ? undefined : factions.get(factionId)?.name ?? factionId;
 let points = 0;
 let modelCount = 0;
 const errors: string[] = [];
 for (const member of resolvedTeam.units) {
  if (!Number.isInteger(member.quantity) || member.quantity < 0) {
   errors.push(`Invalid quantity for profile "${member.profileId}".`);
   continue;
  }
  const profile = profiles.get(member.profileId);
  if (!profile) {
   errors.push(`Missing profile "${member.profileId}".`);
   continue;
  }
  modelCount += member.quantity;
  try {
   points += profileCost(content, profile) * member.quantity;
  } catch (error) {
   const detail = error instanceof Error ? error.message : 'invalid profile cost';
   errors.push(`Unable to cost profile "${profile.name}": ${detail}`);
  }
  if (factionId !== undefined && profile.factionId !== factionId) {
   errors.push(`Profile "${profile.name}" does not match roster faction "${factionName}".`);
  }
 }
 if (!Number.isFinite(points)) errors.push("Roster point total must be finite.");
 if (resolvedTeam.pointLimit !== undefined && points > resolvedTeam.pointLimit) {
  errors.push(`Roster exceeds point limit (${points} > ${resolvedTeam.pointLimit}).`);
 }
 return {points, modelCount, errors};
}

function resolveProfile(content: GameLibrary, profile: UnitProfile | string): {profile: UnitProfile; equipment: Map<string, EquipmentDefinition>} {
 const profileId = typeof profile === 'string' ? profile : profile.id;
 const resolved = typeof profile === 'string'
  ? content.profiles.find(candidate => candidate.id === profileId)
  : content.profiles.some(candidate => candidate.id === profileId) ? profile : undefined;
 if (!resolved) fail('invalid_reference', 'profile', `references missing profile "${profileId}"`);
 return {profile: resolved, equipment: new Map((content.equipment ?? []).map(entry => [entry.id, entry]))};
}

/** Sum the configured item modifiers without changing a unit's base stats. */
export function profileStatBonuses(content: GameLibrary, profile: UnitProfile | string): Record<string, number> {
 const resolved = resolveProfile(content, profile);
 const bonuses: Record<string, number> = {};
 for (const [index, loadout] of (resolved.profile.loadout ?? []).entries()) {
  const equipment = resolved.equipment.get(loadout.equipmentId);
  if (!equipment) fail('invalid_reference', `profile.loadout[${index}].equipmentId`, `references missing equipment "${loadout.equipmentId}"`);
  for (const [statId, modifier] of Object.entries(equipment.statModifiers)) {
   const total = (bonuses[statId] ?? 0) + modifier * loadout.quantity;
   if (!Number.isFinite(total)) fail('invalid_value', `profile.loadout[${index}]`, 'stat bonus total must be finite');
   bonuses[statId] = total;
  }
 }
 return bonuses;
}

/** Return the base profile cost plus the configured cost of each loadout item. */
export function profileCost(content: GameLibrary, profile: UnitProfile | string): number {
 const resolved = resolveProfile(content, profile);
 let total = resolved.profile.baseCost ?? 0;
 for (const [index, loadout] of (resolved.profile.loadout ?? []).entries()) {
  const equipment = resolved.equipment.get(loadout.equipmentId);
  if (!equipment) fail('invalid_reference', `profile.loadout[${index}].equipmentId`, `references missing equipment "${loadout.equipmentId}"`);
  const itemCost = equipment.cost * loadout.quantity;
  if (!Number.isFinite(itemCost)) fail('invalid_value', `profile.loadout[${index}]`, 'item cost total must be finite');
  total += itemCost;
  if (!Number.isFinite(total)) fail('invalid_value', `profile.loadout[${index}]`, 'profile cost total must be finite');
 }
 return total;
}

/** Encode validated content as portable JSON. */
export function serializeLibrary(library: GameLibrary): string {
 return JSON.stringify(validateContentDocument(library));
}

/** Decode and validate portable JSON content. */
export function parseLibrary(json: string): GameLibrary {
 let value: unknown;
 try {
  value = JSON.parse(json) as unknown;
 } catch (error) {
  const detail = error instanceof Error ? error.message : 'invalid JSON';
  fail('invalid_library', '$', `invalid JSON (${detail})`);
 }
 return validateContentDocument(value);
}

/** Backwards-compatible generic names used by simulation callers. */
export const validateLibrary = validateContentDocument;
export const createDefaultContentDocument = createDefaultLibrary;
export const serializeContentDocument = serializeLibrary;
export const parseContentDocument = parseLibrary;
