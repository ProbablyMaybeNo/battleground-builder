import { clearTerrainRay } from './visibility';
import type { UnitPosition } from './deployment';
import type { SettlementsBattle } from './settlementsBattle';
import { defaultSpatialConfig } from './spatialGeometry';

export interface SmokeScreen {id: string; x: number; y: number; diameter: number; expires: number}

export const AREA_EQUIPMENT = {
  'V2-258': { name: 'Smoke grenade', diameter: 5, effect: 'smoke' },
  'V2-259': { name: 'Frag grenade', diameter: 3, effect: 'injury' },
  'V2-502': { name: 'Flashbang', diameter: 3, effect: 'stun' },
  'V2-503': { name: 'Tear-gas grenade', diameter: 5, effect: 'gas' },
  'V2-260': { name: 'Molotov cocktail', diameter: 3, effect: 'fire' },
} as const;

export function terrainRay(battle: SettlementsBattle, start: UnitPosition, end: UnitPosition) {
  return clearTerrainRay(battle.setup, battle.setup.spatial ?? defaultSpatialConfig(battle.setup.board), start, end);
}

export function smokeOnLine(screens: SmokeScreen[], start: UnitPosition, end: UnitPosition) {
  let cover = false;
  for (const screen of screens) {
    const radius = screen.diameter / 2;
    const inside = (p: UnitPosition) => Math.hypot(p.x - screen.x, p.y - screen.y) <= radius;
    if (inside(start) || inside(end)) { cover = true; continue; }
    const dx = end.x - start.x, dy = end.y - start.y;
    const along = ((screen.x - start.x) * dx + (screen.y - start.y) * dy) / (dx * dx + dy * dy || 1);
    if (along > 0 && along < 1 && Math.hypot(start.x + dx * along - screen.x, start.y + dy * along - screen.y) <= radius) return {blocked:true, cover};
  }
  return {blocked:false,cover};
}

export function blastTargets(battle: SettlementsBattle, center: UnitPosition, diameter: number) {
  return battle.setup.units.filter(unit => {
    if (!unit.position || Math.abs(unit.position.z - center.z) > 3 ||
      Math.hypot(unit.position.x - center.x, unit.position.y - center.y) > diameter / 2 + unit.baseDiameter / 2) return false;
    return terrainRay(battle, {...center, z:center.z + .051}, {...unit.position,z:unit.position.z + .1});
  });
}

// The rounded footprint uses the flamer dimensions recorded in the Workshop decision addendum.
export function templateTargets(battle: SettlementsBattle, actorId: string, origin: UnitPosition, aim: UnitPosition) {
  const dx = aim.x - origin.x, dy = aim.y - origin.y, dz = aim.z - origin.z, length = Math.hypot(dx, dy, dz);
  return battle.setup.units.filter(unit => {
    if (unit.id === actorId || !unit.position || !length) return false;
    const point = { ...unit.position, z:unit.position.z + unit.silhouette / 2 };
    const a = ((point.x-origin.x)*dx+(point.y-origin.y)*dy+(point.z-origin.z)*dz) / length;
    const fat = Math.min(6.5, Math.max(.5, a));
    const radius = .5 + (fat - .5) / 6 + unit.baseDiameter / 2;
    return a >= -unit.baseDiameter / 2 && a <= 8 + unit.baseDiameter / 2 &&
      Math.hypot(point.x-origin.x-dx/length*fat,point.y-origin.y-dy/length*fat,point.z-origin.z-dz/length*fat) <= radius &&
      terrainRay(battle,origin,point);
  });
}
