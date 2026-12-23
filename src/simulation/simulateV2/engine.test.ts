import { describe, expect, it } from 'vitest';
import { emptyBoard, makeStructure } from '../../domain/model';
import { resolveDice, triggered } from './dice';
import { runSimulation } from './engine';
import { seededRandom } from './rng';
import { clearPath, spawnUnits } from './spatial';
import { diceTypes, type Mechanic, type Modifier, type SequenceSetup } from './types';
import { override, spreadFor, variables } from './variants';

const mechanic: Mechanic = { id: 'hit', name: 'Hit', isCore: true, diceCount: 2, diceType: 'd6',
  rollMode: 'sum', target: { kind: 'gte', value: 7 }, modifiers: [] };
const board = emptyBoard(24, 18);
board.markers.push({ id: 'obj', name: 'Objective', type: 'objective', x: 11, y: 8, w: 2, d: 2, color: '#ffeeaa', notes: '' });
const setup: SequenceSetup = {
  rulesetId: 'r', mode: 'mechanic_test', boardRef: { source: 'local', id: 'b' },
  sequence: [{ mechanicId: 'hit', activeModifierIds: [], onPass: 'stop' }],
  spread: spreadFor(variables([mechanic])[0], [2, 7, 13]), runsPerVariant: 10,
  testUnits: (['A', 'B'] as const).map(team => ({
    id: team, name: team, team, count: 3, moveInches: 6, rangeInches: 18, hp: 2,
  })),
};
const config = { board, setup, mechanics: [mechanic], seed: 42 };
const ctx = { board, attacker: { x: 1, y: 4 }, target: { x: 11, y: 4 }, stats: { skill: 4 } };
function roll(faces: number[], patch: Partial<Mechanic> = {}, ...modifiers: Modifier[]) {
  return resolveDice({ ...mechanic, ...patch, modifiers }, ctx, () => (faces.shift()! - .5) / 6);
}

describe('mechanic resolution', () => {
  it.each(diceTypes)('rolls the full range of %s', diceType => {
    const m = { ...mechanic, diceType };
    expect(resolveDice(m, ctx, () => 0).rolls).toEqual([1, 1]);
    expect(resolveDice(m, ctx, () => .99999).rolls).toEqual(Array(2).fill(Number(diceType.slice(1))));
  });
  it('resolves all modes and target kinds, including opposed ties', () => {
    expect(roll([2, 5])).toMatchObject({ value: 7, passed: true });
    expect(roll([2, 5], { rollMode: 'keep_highest', target: { kind: 'none' } })).toMatchObject({ value: 5, passed: true });
    const target = { kind: 'lte_stat', statId: 'Skill' } as const;
    expect(roll([2, 5], { rollMode: 'keep_lowest', target })).toMatchObject({ value: 2, passed: true });
    expect(roll([2, 5], { rollMode: 'pool', target }).passed).toBe(true);
    expect(roll([4, 5], { rollMode: 'count_successes', target: { kind: 'gte', value: 4 } }).value).toBe(2);
    expect(roll([2, 3, 4, 1], { target: { kind: 'opposed' } }).passed).toBe(false);
    expect(roll([2, 3, 4, 2], { target: { kind: 'opposed' } }).passed).toBe(true);
  });
  it('applies all seven modifier types to the relevant rolls', () => {
    const id = 'x';
    expect(roll([3, 3], {}, { id, type: 'flat_bonus', value: 1 }).passed).toBe(true);
    expect(roll([3, 3], {}, { id, type: 'target_shift', delta: -1 }).passed).toBe(true);
    expect(roll([1, 4, 5], {}, { id, type: 'extra_dice', count: 1, keep: 'highest' }).value).toBe(9);
    expect(roll([1, 4, 1, 3], {}, { id, type: 'reroll', condition: 'ones', maxRerolls: 2 }).value).toBe(7);
    expect(roll([2, 4, 3, 6], {}, { id, type: 'advantage', keep: 'lowest' }).value).toBe(6);
    expect(roll([6, 1, 6, 2], {}, { id, type: 'exploding', on: 'max' }).value).toBe(15);
    expect(roll([6, 1], {}, { id, type: 'auto_pass_fail', outcome: 'fail', onNatural: 1 }).passed).toBe(false);
  });
  it('uses actual footprint distance and strict range thresholds', () => {
    const terrain = makeStructure(board, 'wall', { x: 3, y: 2, w: 2, d: 5 });
    const engagement = { ...ctx, board: { ...board, structures: [terrain] } };
    const near = { kind: 'near_terrain', tag: 'Wall', withinInches: 2 } as const;
    expect(triggered(near, engagement)).toBe(true);
    expect(triggered({ ...near, withinInches: 1.99 }, engagement)).toBe(false);
    expect(triggered({ ...near, tag: 'woods' }, engagement)).toBe(false);
    expect(triggered({ kind: 'range_gt', inches: 10 }, ctx)).toBe(false);
    expect(triggered({ kind: 'range_gt', inches: 9 }, ctx)).toBe(true);
    expect(triggered({ kind: 'always' }, ctx)).toBe(true);
  });
  it('overrides only the targeted step, including a modifier and its trigger', () => {
    const m: Mechanic = { ...mechanic, modifiers: [{ id: 'x', type: 'flat_bonus', value: 1, trigger: { kind: 'range_gt', inches: 9 } }] };
    const steps = [m, m];
    const changed = override(steps, { stepIndex: 1, path: 'modifier:x.value' }, -1);
    expect(changed[1].modifiers[0]).toMatchObject({ value: -1 });
    expect(changed[0]).toEqual(m);
    expect(override(steps, { stepIndex: 0, path: 'modifier:x.trigger.inches' }, 4)[0].modifiers[0].trigger).toMatchObject({ inches: 4 });
    expect(override(steps, { stepIndex: 0, path: 'diceType' }, 'd20')[0].diceType).toBe('d20');
    expect(m.modifiers[0]).toMatchObject({ value: 1, trigger: { inches: 9 } });
  });
});

describe('seeded spatial runs', () => {
  it('is repeatable across batch boundaries and compares paired variants', async () => {
    const first = await runSimulation(config);
    expect(await runSimulation(config)).toEqual(first);
    expect(seededRandom(42)()).not.toEqual(seededRandom(43)());
    expect(first.variants.map(v => v.passRate)).toEqual([1, expect.any(Number), 0]);
    expect(first.callout).toContain('100.0 percentage points');
    expect(mechanic.target).toEqual({ kind: 'gte', value: 7 });
    const duplicate = spreadFor(variables([mechanic])[0], [7, 7]);
    const { variants } = await runSimulation({ ...config, setup: { ...setup, spread: duplicate } });
    expect(variants[0]).toEqual({ ...variants[1], id: 'A' });
  });
  it('gates each step on the previous pass and skips overrides with compare off', async () => {
    const sequence = [...Array(3)].map((_, i) => ({ ...setup.sequence[0], onPass: i === 2 ? 'stop' as const : 'next' as const }));
    const { variants } = await runSimulation({ ...config, setup: { ...setup, sequence, spread: { ...setup.spread, enabled: false } } });
    expect(variants).toHaveLength(1);
    const { funnel, attempts, passRate } = variants[0];
    expect(funnel).toHaveLength(3);
    expect(funnel[0].passes).toBeLessThan(attempts);
    expect(funnel[1].passes).toBeLessThan(funnel[0].passes);
    expect(funnel[2].passes).toBeLessThan(funnel[1].passes);
    expect(passRate).toBe(funnel[2].passes / attempts);
  });
  it('uses deployment rectangles and blocks movement and attacks through walls', async () => {
    const b = { ...board, markers: [2, 20].map(x => ({ ...board.markers[0], x, type: 'deployment' as const })) };
    const units = spawnUnits(b, setup.testUnits);
    expect(units.map(u => u.number)).toEqual([1, 2, 3, 1, 2, 3]);
    expect(units.map(u => u.x)).toEqual([3, 3, 3, 21, 21, 21]);
    const wall = { x: 12, y: 0, w: .25, d: 18 };
    expect(clearPath(units[0], units[3], [wall])).toBe(false);
    const result = await runSimulation({ ...config, board: { ...b, structures: [makeStructure(b, 'wall', wall)] } });
    expect(result.variants[0].attempts).toBe(0);
    for (const frame of result.variants[0].samples[0].frames)
      for (const u of frame.units) expect(u.x < 12).toBe(u.team === 'A');
  });
  it('aggregates bounded sparse grids and snapshots HP, elimination and events', async () => {
    const { variants } = await runSimulation(config);
    const { heatmap, samples } = variants[0];
    expect(heatmap.map(h => h.layer).sort()).toEqual(['hits', 'kills', 'movement', 'objectives']);
    for (const layer of heatmap) {
      expect(layer.cells.length).toBeGreaterThan(0);
      for (const cell of layer.cells) {
        expect(cell.x).toBeLessThan(layer.columns);
        expect(cell.y).toBeLessThan(layer.rows);
        expect(cell.count).toBeGreaterThan(0);
      }
    }
    const { frames, turns } = samples[0];
    expect(frames).toHaveLength(turns + 1);
    expect(frames[0].units.every(u => u.alive)).toBe(true);
    expect(frames.at(-1)!.units.some(u => !u.alive && u.hp === 0)).toBe(true);
    for (const frame of frames) for (const p of [...frame.units, ...frame.events]) {
      expect(p.x >= 0 && p.x <= board.width && p.y >= 0 && p.y <= board.depth).toBe(true);
    }
  });
  it('yields and aborts without returning a partial result', async () => {
    const controller = new AbortController();
    const progress: number[] = [];
    await expect(runSimulation(config, { signal: controller.signal, onProgress(done) {
      progress.push(done);
      if (done) setTimeout(() => controller.abort(), 0);
    } })).rejects.toMatchObject({ name: 'AbortError' });
    expect(progress[0]).toBe(0);
    expect(progress.at(-1)).toBeLessThan(30);
  });
});
