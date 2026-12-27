import type { Board } from '../../domain/model';
import { seededRandom } from './rng';
import { battlefield, playRun } from './spatial';
import type { Heatmap, Mechanic, ReplayEvent, SequenceSetup, MechanicTestResult, VariantResult } from './types';
import { activeSteps, override } from './variants';

interface Config { board: Board; setup: SequenceSetup; mechanics: Mechanic[]; seed: number }
interface Options { signal?: AbortSignal; keepPartial?: boolean; onProgress?: (completed: number, total: number) => void }

const layers = { move: 'movement', hit: 'hits', kill: 'kills', objective: 'objectives' } as const;

export function grids(board: Board) {
  // At most 32 cells on the longest axis. Store nonzero cells by zero-based grid coordinates.
  const cellInches = Math.ceil(Math.max(board.width, board.depth) / 32);
  const columns = Math.ceil(board.width / cellInches), rows = Math.ceil(board.depth / cellInches);
  const counts = new Map(Object.values(layers).map(layer => [layer, new Uint32Array(columns * rows)]));
  function record({ type, x, y }: ReplayEvent) {
    const col = Math.min(columns - 1, Math.floor(x / cellInches));
    const row = Math.min(rows - 1, Math.floor(y / cellInches));
    counts.get(layers[type])![row * columns + col]++;
  }
  function finish(): Heatmap[] {
    return Array.from(counts, ([layer, values]) => {
      const cells: Heatmap['cells'] = [];
      values.forEach((count, i) => { if (count) cells.push({ x: i % columns, y: Math.floor(i / columns), count }); });
      return { layer, cellInches, columns, rows, cells };
    });
  }
  return { record, finish };
}

function distribution(values: number[]) {
  values.sort((a, b) => a - b);
  const percentile = (p: number) => values[Math.round((values.length - 1) * p)];
  return {
    mean: values.reduce((sum, n) => sum + n, 0) / values.length, min: values[0], max: values.at(-1)!,
    p10: percentile(.1), p50: percentile(.5), p90: percentile(.9),
  };
}

function callout(variants: VariantResult[]) {
  const ranked = [...variants].sort((a, b) => b.passRate - a.passRate);
  const best = ranked[0], worst = ranked.at(-1)!;
  if (!best.attempts && variants.every(v => !v.attempts)) return 'No engagements. Check deployment, obstacles, movement and range.';
  if (variants.some(v => !v.attempts)) return 'Some variants had no engagements. Check range and line of sight before comparing rates.';
  if (ranked.length === 1) return `The full sequence passed in ${(best.passRate * 100).toFixed(1)}% of ${best.attempts} attacks.`;
  if (best.passRate === worst.passRate) return 'All variants had the same full-sequence pass rate.';
  return `Variant ${best.id} passed the full sequence ${((best.passRate - worst.passRate) * 100).toFixed(1)} percentage points more often than ${worst.id}.`;
}

function yieldTurn() {
  return new Promise<void>(resolve => {
    // Use the browser task queue to avoid nested timer delays. Node's worker
    // channels can overtake cancellation timers queued by onProgress.
    if (typeof self === 'undefined' || typeof self.MessageChannel === 'undefined') {
      setTimeout(resolve, 0);
      return;
    }
    const { port1, port2 } = new self.MessageChannel();
    port1.onmessage = () => {
      port1.close();
      port2.close();
      resolve();
    };
    port2.postMessage(0);
  });
}

export async function runSimulation({ board, setup, mechanics, seed }: Config, { signal, onProgress, keepPartial }: Options = {}): Promise<MechanicTestResult> {
  signal?.throwIfAborted();
  const base = activeSteps(setup.sequence, mechanics);
  if (!base.length) throw Error('Add a step to the sequence.');
  const field = battlefield(board, setup.testUnits);
  if (!field.spawn.some(u => u.team === 'A') || !field.spawn.some(u => u.team === 'B')) throw Error('Add units to both teams.');
  const { spread, runsPerVariant: runs } = setup;
  const choices = spread.enabled ? spread.variants : [{ id: 'A', value: 'Baseline' } as const];
  const total = choices.length * runs;
  const variants: VariantResult[] = [];
  let done = 0;
  onProgress?.(0, total);
  await yieldTurn();
  let start = performance.now();
  for (const { id, value } of choices) {
    const steps = value === 'Baseline' ? base : override(base, spread.target!, value);
    const passes = steps.map(() => 0);
    const heat = grids(board);
    let attempts = 0, wins = 0;
    const rates: number[] = [], samples: VariantResult['samples'] = [];
    for (let index = 0; index < runs; index++) {
      if (signal?.aborted && keepPartial && done > 0) break;
      signal?.throwIfAborted();
      const run = playRun(field, steps, seededRandom(seed + index), passes, heat.record, index === 0);
      if (index === 0) samples.push({ index, turns: run.frames.length - 1, frames: run.frames });
      attempts += run.attempts;
      if (run.won) wins++;
      rates.push(run.hits / (run.attempts || 1));
      done++;
      if (done % 25 === 0 || done === total || performance.now() - start >= 12) {
        onProgress?.(done, total);
        if (signal?.aborted && keepPartial) break;
        signal?.throwIfAborted();
        if (done !== total) await yieldTurn();
        start = performance.now();
      }
    }
    if (!rates.length) break;
    const funnel = steps.map(({ name: label }, stepIndex) => ({
      label, stepIndex, passes: passes[stepIndex], passRate: passes[stepIndex] / (attempts || 1),
    }));
    const passRate = funnel.at(-1)!.passRate;
    variants.push({ id, value, runs: rates.length, attempts, passRate, netOutcomeRate: passRate, winRate: wins / rates.length,
      outcome: distribution(rates), funnel, heatmap: heat.finish(), samples });
    if (signal?.aborted && keepPartial) break;
  }
  return { seed, ...(done < total && { partial: { completed: done, total } }), setup: structuredClone(setup), mechanics: structuredClone(base),
    board: { name: board.name, width: board.width, depth: board.depth }, variants, callout: callout(variants) };
}
