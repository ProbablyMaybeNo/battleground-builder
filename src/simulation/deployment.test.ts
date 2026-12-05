import { beforeEach, describe, expect, it, vi } from 'vitest';
import { emptyBoard, makeStructure } from '../domain/model';
import {
  parseBattleSetup,
  placeUnit,
  previewPlacement,
  deploymentReadiness,
  saveBattleSetup,
  serializeBattleSetup,
  setupFromTeams,
  updateUnitFacing,
  updateUnitStats,
  type BattleSetup,
} from './deployment';
import { createDefaultLibrary, type GameLibrary } from './content';
import { defaultBattleRules, startBattle } from './battleRuntime';
import { statUseRefusal } from './statReferences';

function fixture(): { board: ReturnType<typeof emptyBoard>; library: GameLibrary } {
  const board = emptyBoard(32, 32);
  const road = makeStructure(board, 'road', { x: 0, y: 0, w: 16, d: 4 });
  const water = makeStructure(board, 'water', { x: 4, y: 0, w: 8, d: 8 });
  const woods = makeStructure(board, 'woods', { x: 12, y: 0, w: 8, d: 8 });
  const platform = makeStructure(board, 'platform', { x: 20, y: 20, w: 8, d: 8 }); platform.height = 4;
  const building = makeStructure(board, 'building', { x: 4, y: 20, w: 6, d: 6 });
  board.structures.push(road, water, woods, platform, building);
  const library = createDefaultLibrary();
  library.stats = [{ id: 'move', name: 'Move', min: 0, max: 10 }];
  library.profiles = [{ id: 'scout', name: 'Scout', stats: { move: 4 }, baseDiameter: 2, silhouette: 1, color: '#69d5ff' }];
  library.teams = [{ id: 'blue', name: 'Blue', units: [{ profileId: 'scout', quantity: 2 }] }];
  return { board, library };
}

function makeSetup(): BattleSetup {
  const { board, library } = fixture();
  return setupFromTeams(board, library, ['blue']);
}

function makeEquippedSetup(): BattleSetup {
  const { board, library } = fixture();
  library.equipment = [{
    id: 'rifle',
    name: 'Rifle',
    kind: 'weapon',
    slot: 'weapon',
    slotCost: 1,
    cost: 5,
    requiredTags: ['soldier'],
    statModifiers: { move: 1 },
    notes: '',
  }];
  library.profiles[0] = {
    ...library.profiles[0],
    tags: ['soldier'],
    slots: { weapon: 1 },
    loadout: [{ equipmentId: 'rifle', quantity: 1 }],
    baseCost: 12,
  };
  return setupFromTeams(board, library, ['blue']);
}

describe('deployment foundation', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', { getItem: vi.fn(() => null), setItem: vi.fn() });
  });

  it('captures independent exact board and content snapshots', () => {
    const { board, library } = fixture();
    const boardBefore = JSON.stringify(board);
    const contentBefore = JSON.stringify(library);
    const setup = setupFromTeams(board, library, ['blue']);
    expect(JSON.stringify(board)).toBe(boardBefore);
    expect(JSON.stringify(library)).toBe(contentBefore);
    board.name = 'edited later';
    library.profiles[0].stats.move = 1;
    expect(setup.board.name).toBe('Untitled sector');
    expect(setup.content.profiles[0].stats.move).toBe(4);
    expect(setup.units).toHaveLength(2);
    expect(setup.units[0].position).toBeNull();
  });

  it('keeps the circular base fully inboard and rejects solid structures', () => {
    const setup = makeSetup();
    const unitId = setup.units[0].id;
    expect(previewPlacement(setup, unitId, 1, 16).error).toBeNull();
    const invalidGhost = previewPlacement(setup, unitId, 0.99, 16);
    expect(invalidGhost.error).toMatch(/inside the board/);
    expect(invalidGhost.position).toEqual({ x: 0.99, y: 16, z: 0 });
    expect(previewPlacement(setup, unitId, 7, 23).error).toMatch(/solid structures/);
  });

  it('allows overlap with ground terrain and derives the top of a full platform', () => {
    const setup = makeSetup();
    const unitId = setup.units[0].id;
    const ground = previewPlacement(setup, unitId, 6, 3);
    expect(ground.error).toMatch(/blocked geometry/);
    expect(ground.position?.z).toBe(0);
    const platform = previewPlacement(setup, unitId, 24, 24);
    expect(platform.error).toBeNull();
    expect(platform.position).toEqual({ x: 24, y: 24, z: 4 });
    expect(previewPlacement(setup, unitId, 20.5, 24).error).toMatch(/supporting platform/);
  });

  it('rejects same-elevation base collisions while allowing distinct elevations', () => {
    let setup = makeSetup();
    const [first, second] = setup.units;
    setup = placeUnit(setup, first.id, 16, 16);
    expect(previewPlacement(setup, second.id, 16.9, 16).error).toMatch(/overlap/);
    expect(previewPlacement(setup, second.id, 24, 24).error).toBeNull();
  });

  it('keeps live stats and instances independent', () => {
    const setup = makeSetup();
    const changed = updateUnitStats(setup, setup.units[0].id, { move: 9 });
    expect(changed.units[0].stats.move).toBe(9);
    expect(changed.units[1].stats.move).toBe(4);
    expect(changed.units[0].profileSnapshot.stats.move).toBe(4);
    expect(setup.units[0].stats.move).toBe(4);
  });

  it('round-trips a saved setup and rejects an oversized or corrupt payload', () => {
    const setup = makeSetup();
    const raw = serializeBattleSetup(setup);
    expect(parseBattleSetup(raw)).toEqual(setup);
    saveBattleSetup(setup);
    expect((localStorage.setItem as ReturnType<typeof vi.fn>).mock.calls[0][0]).toBe('nexus.battle.setup.v1');
    expect(() => parseBattleSetup('{"schema":"nexus.battle_setup"}')).toThrow(/Invalid battle setup/);
    expect(() => parseBattleSetup('x'.repeat(5_000_001))).toThrow(/5 MB/);
  });

  it('round-trips equipped snapshots and rejects a tampered loadout while preserving base stats', () => {
    const setup = makeEquippedSetup();
    expect(setup.units[0].stats.move).toBe(4);
    expect(setup.units[0].profileSnapshot.loadout).toEqual([{ equipmentId: 'rifle', quantity: 1 }]);
    const restored = parseBattleSetup(serializeBattleSetup(setup));
    expect(restored).toEqual(setup);

    restored.units[0].stats.move = 9;
    expect(restored.units[1].stats.move).toBe(4);
    expect(restored.units[0].profileSnapshot.stats.move).toBe(4);

    const tampered = structuredClone(setup);
    tampered.units[0].profileSnapshot.loadout![0].quantity = 2;
    expect(() => parseBattleSetup(JSON.stringify(tampered))).toThrow(/profileSnapshot\.loadout.*does not match/);
  });

  it('rejects a saved position whose elevation or profile binding was tampered with', () => {
    const setup = placeUnit(makeSetup(), makeSetup().units[0].id, 24, 24);
    const wrongElevation = structuredClone(setup);
    wrongElevation.units[0].position!.z = 0;
    expect(() => parseBattleSetup(JSON.stringify(wrongElevation))).toThrow(/position/);

    const wrongProfile = makeSetup();
    wrongProfile.units[0].profileId = 'different-profile';
    expect(() => parseBattleSetup(JSON.stringify(wrongProfile))).toThrow(/profileId|unit ID/);
  });

  it('uses the rotated rectangle footprint for placement and platform support', () => {
    const board = emptyBoard(32, 32);
    const platform = makeStructure(board, 'platform', { x: 22, y: 8, w: 6, d: 6 }); platform.height = 4; board.structures.push(platform);
    const library = createDefaultLibrary();
    library.stats = [{ id: 'move', name: 'Move', min: 0, max: 10 }];
    library.profiles = [{ id: 'vehicle', name: 'Vehicle', stats: { move: 4 }, baseDiameter: 4, baseDepth: 2, baseShape: 'rectangle', silhouette: 1, color: '#69d5ff', facing: 0 }];
    library.teams = [{ id: 'red', name: 'Red', units: [{ profileId: 'vehicle', quantity: 1 }] }];
    let setup = setupFromTeams(board, library, ['red']);
    const id = setup.units[0].id;
    expect(previewPlacement(setup, id, 24.5, 10.5).error).toBeNull();
    setup = placeUnit(setup, id, 24.5, 10.5);
    setup = updateUnitFacing(setup, id, 90);
    expect(setup.units[0].facing).toBe(90);
    expect(setup.units[0].position?.z).toBe(4);
  });

  it('rejects a rotation that collides with a solid structure', () => {
    const board = emptyBoard(24, 24);
    board.structures.push(makeStructure(board, 'building', { x: 9, y: 10, w: 2, d: 4 }));
    const library = createDefaultLibrary();
    library.stats = [{ id: 'move', name: 'Move', min: 0, max: 10 }];
    library.profiles = [{ id: 'vehicle', name: 'Vehicle', stats: { move: 4 }, baseDiameter: 4, baseDepth: 2, baseShape: 'rectangle', silhouette: 1, color: '#69d5ff' }];
    library.teams = [{ id: 'red', name: 'Red', units: [{ profileId: 'vehicle', quantity: 1 }] }];
    let setup = setupFromTeams(board, library, ['red']);
    const id = setup.units[0].id;
    expect(() => placeUnit(setup, id, 10, 8.5)).toThrow(/blocked geometry/);
  });

  it('deploys an unstored stat at its minimum and leaves the library profile sparse', () => {
    const { board, library } = fixture();
    library.stats.push({ id: 'health', name: 'Health', min: 0, max: 10 }, { id: 'grit', name: 'Grit', min: 2, max: 10 });
    library.profiles[0].stats = { move: 4, health: 3 };
    library.teams.push({ id: 'red', name: 'Red', units: [{ profileId: 'scout', quantity: 1 }] });
    const libraryBefore = JSON.stringify(library);
    let setup = setupFromTeams(board, library, ['blue', 'red']);
    expect(JSON.stringify(library)).toBe(libraryBefore);
    expect(library.profiles[0].stats).toEqual({ move: 4, health: 3 });
    expect(statUseRefusal(library, 'grit')).toBeNull();
    expect(setup.content.profiles[0].stats).toEqual({ move: 4, health: 3, grit: 2 });
    expect(setup.units.every(unit => unit.stats.grit === 2 && unit.profileSnapshot.stats.grit === 2)).toBe(true);
    for (const [index, unit] of setup.units.entries()) setup = placeUnit(setup, unit.id, 2 + index * 4, 16);
    const rules = defaultBattleRules(setup);
    rules.turnMode = 'initiative-unit';
    rules.initiativeStatId = 'grit';
    const runtime = startBattle(setup, rules, 1);
    expect(runtime.setup.units.every(unit => unit.stats.grit === 2 && unit.stats.health === 3)).toBe(true);
    const droppedStoredStat = structuredClone(setup);
    delete droppedStoredStat.units[0].profileSnapshot.stats.move;
    expect(() => parseBattleSetup(JSON.stringify(droppedStoredStat))).toThrow(/profileSnapshot/);
  });

  it('reports squad reserves and disconnected coherency by squad name', () => {
    const { board, library } = fixture();
    library.teams[0] = { ...library.teams[0], squads: [{ id: 'alpha', name: 'Alpha', coherency: 1.5 }], units: [{ profileId: 'scout', quantity: 2, squadId: 'alpha' }] };
    let setup = setupFromTeams(board, library, ['blue']);
    expect(deploymentReadiness(setup)).toEqual(expect.arrayContaining(['Place every model before starting the battle.', 'Alpha: place every squad member before starting the battle.']));
    setup = placeUnit(setup, setup.units[0].id, 18.5, 18.5);
    setup = placeUnit(setup, setup.units[1].id, 22.5, 18.5);
    expect(deploymentReadiness(setup).some(issue => issue.startsWith('Alpha:'))).toBe(true);
  });
});
