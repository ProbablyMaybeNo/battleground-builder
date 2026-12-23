import type { SimulationRunResult } from '../../simulation/simulateV2/types';
import { matches, variables } from '../../simulation/simulateV2/variants';

export function comparisonLabel({ setup, mechanics }: SimulationRunResult) {
  return setup.spread.enabled ? variables(mechanics).find(o => matches(o, setup.spread.target))?.label : undefined;
}

function field(value: string | number) {
  if (typeof value === 'number') return String(value);
  // Keep user-authored names from being interpreted as spreadsheet formulas.
  const safe = /^\s*[=+@-]/.test(value) ? "'" + value : value;
  return /[",\r\n]/.test(safe) ? '"' + safe.replaceAll('"', '""') + '"' : safe;
}

export function reportCsv(result: SimulationRunResult) {
  const { id, completedAt, board, seed, partial, variants } = result;
  const rows: (string | number)[][] = [[
    'run_id', 'completed_at', 'board', 'width_in', 'depth_in', 'seed', 'completed', 'total',
    'variable', 'variant', 'value', 'runs', 'attempts', 'pass_rate', 'net_outcome_rate', 'win_rate',
    'mean', 'min', 'max', 'p10', 'p50', 'p90', 'step', 'mechanic', 'passes', 'step_pass_rate',
  ]];
  const done = variants.reduce((sum, v) => sum + v.runs, 0);
  const metadata = [id, completedAt, board.name, board.width, board.depth, seed, done, partial?.total ?? done,
    comparisonLabel(result) ?? 'Baseline'];
  for (const v of variants) {
    const { mean, min, max, p10, p50, p90 } = v.outcome;
    const summary = [...metadata, v.id, v.value, v.runs, v.attempts, v.passRate, v.netOutcomeRate, v.winRate,
      mean, min, max, p10, p50, p90];
    for (const step of v.funnel) rows.push([...summary, step.stepIndex + 1, step.label, step.passes, step.passRate]);
  }
  return rows.map(row => row.map(field).join(',')).join('\r\n') + '\r\n';
}

export function downloadReport(result: SimulationRunResult) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([reportCsv(result)], { type: 'text/csv;charset=utf-8' }));
  link.download = 'balance-report-' + result.completedAt.slice(0, 10) + '.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
