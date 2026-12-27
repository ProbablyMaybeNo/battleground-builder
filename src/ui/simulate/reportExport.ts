import type { MechanicTestRun, SkirmishResult, SimulationRunResult } from '../../simulation/simulateV2/types';
import { matches, variables } from '../../simulation/simulateV2/variants';

export function comparisonLabel({ setup, mechanics }: MechanicTestRun) {
  return setup.spread.enabled ? variables(mechanics).find(o => matches(o, setup.spread.target))?.label : undefined;
}

function field(value: string | number) {
  if (typeof value === 'number') return String(value);
  // Keep user-authored names from being interpreted as spreadsheet formulas.
  const safe = /^\s*[=+@-]/.test(value) ? "'" + value : value;
  return /[",\r\n]/.test(safe) ? '"' + safe.replaceAll('"', '""') + '"' : safe;
}

const runHeaders = ['run_id', 'completed_at', 'board', 'width_in', 'depth_in', 'seed', 'completed', 'total'];

function csv(rows: (string | number)[][]) {
  return rows.map(row => row.map(field).join(',')).join('\r\n') + '\r\n';
}

export function reportCsv(result: MechanicTestRun) {
  const { id, completedAt, board, seed, partial, variants } = result;
  const rows: (string | number)[][] = [[
    ...runHeaders,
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
  return csv(rows);
}

// The store stamps engine results with the run ID and completion time.
type ExportableSkirmish = SkirmishResult & Partial<Pick<SimulationRunResult, 'id' | 'completedAt'>>;

export function skirmishReportCsv(result: ExportableSkirmish): string {
  const { id, completedAt, board, seed, skirmish, setup } = result;
  const metadata = [id ?? '', completedAt ?? '', board.name, board.width, board.depth, seed, skirmish.matches, setup.matches];
  return csv([
    [...runHeaders, 'match_index', 'swapped_sides', 'first_team', 'winner', 'ended_by', 'rounds_played',
      'team_a_vp', 'team_b_vp', 'team_a_objective_vp', 'team_b_objective_vp', 'team_a_kill_vp', 'team_b_kill_vp',
      'team_a_surviving', 'team_b_surviving', 'team_a_damage', 'team_b_damage'],
    ...skirmish.records.map(r => [...metadata, r.matchIndex, String(r.swappedSides), r.firstTeam, r.winner,
      r.endedBy, r.roundsPlayed, r.teamAVp, r.teamBVp, r.teamAObjectiveVp, r.teamBObjectiveVp,
      r.teamAKillVp, r.teamBKillVp, r.teamASurviving, r.teamBSurviving, r.teamADamage, r.teamBDamage]),
  ]);
}

function downloadCsv(contents: string, filename: string) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([contents], { type: 'text/csv;charset=utf-8' }));
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export function downloadReport(result: MechanicTestRun) {
  downloadCsv(reportCsv(result), 'balance-report-' + result.completedAt.slice(0, 10) + '.csv');
}

export function downloadSkirmishReport(result: ExportableSkirmish): void {
  downloadCsv(skirmishReportCsv(result), 'skirmish-report-' + (result.completedAt?.slice(0, 10) ?? result.seed) + '.csv');
}
