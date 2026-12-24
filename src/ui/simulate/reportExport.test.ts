import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Spread } from './BalanceReport';
import { describe, expect, it } from 'vitest';
import { emptyBoard } from '../../domain/model';
import { runSimulation } from '../../simulation/simulateV2/engine';
import type { Heatmap, Mechanic, SequenceSetup } from '../../simulation/simulateV2/types';
import { spreadFor, variables } from '../../simulation/simulateV2/variants';
import { normalizedCells } from './heatmap';
import { reportCsv } from './reportExport';

describe('balance report', () => {
  async function sampleResult() {
    const board = emptyBoard(24, 18);
    board.name = 'Sector "9", west';
    const first: Mechanic = { id: 'hit', name: 'To\r\nHit', isCore: true, diceCount: 1,
      diceType: 'd6', rollMode: 'sum', target: { kind: 'gte', value: 3 }, modifiers: [] };
    const mechanics = [first, { ...first, id: 'second', name: '=Wound', isCore: false }];
    const setup: SequenceSetup = {
      rulesetId: 'r', mode: 'mechanic_test', boardRef: { source: 'local', id: 'board' },
      sequence: mechanics.map(m => ({ mechanicId: m.id, onPass: 'next', activeModifierIds: [] })),
      spread: spreadFor(variables(mechanics)[0], [3, 4]), runsPerVariant: 10,
      testUnits: (['A', 'B'] as const).map(team => ({
        id: team, name: team, team, count: 1, moveInches: 6, rangeInches: 18, hp: 2,
      })),
    };
    return { ...await runSimulation({ board, setup, mechanics, seed: 42 }),
      id: 'test', completedAt: '2026-12-22T00:00:00Z' };
  }

  it('labels each spread button with its outcome and marks the inspected variant', async () => {
    const result = await sampleResult();
    const html = renderToStaticMarkup(createElement(Spread, { result, inspected: result.variants[1], inspect: () => {} }));
    expect(html).toMatch(/<button type="button" aria-pressed="false" aria-label="Inspect Variant A \(3\), net outcome [\d.]+%"/);
    expect(html).toMatch(/<button type="button" aria-pressed="true" aria-label="Inspect Variant B \(4\), net outcome [\d.]+%"/);
  });

  it('exports deterministic, rectangular CSV with escaped names and raw rates per variant and step', async () => {
    const result = await sampleResult();
    const csv = reportCsv(result);
    expect(reportCsv(result)).toBe(csv);
    expect(csv).toContain('"Sector ""9"", west"');
    expect(csv).toContain('"To\r\nHit"');
    expect(csv).toContain(",'=Wound,");
    const [header, ...rows] = csv.replaceAll('"Sector ""9"", west"', 'board').replaceAll('"To\r\nHit"', 'hit').split('\r\n');
    expect(header).toBe('run_id,completed_at,board,width_in,depth_in,seed,completed,total,variable,variant,value,runs,attempts,pass_rate,net_outcome_rate,win_rate,mean,min,max,p10,p50,p90,step,mechanic,passes,step_pass_rate');
    expect(rows.pop()).toBe('');
    expect(rows).toHaveLength(4);
    rows.forEach((row, i) => {
      const fields = row.split(',');
      const variant = result.variants[Math.floor(i / 2)];
      expect(fields).toHaveLength(header.split(',').length);
      expect(fields.slice(5, 12)).toEqual(['42', '20', '20', 'Step 1 · Target Number', variant.id, String(variant.value), '10']);
      expect(Number(fields[14])).toBe(variant.netOutcomeRate);
      expect(Number(fields[22])).toBe(1 + i % 2);
      expect(Number(fields.at(-1))).toBe(variant.funnel[i % 2].passRate);
    });
  });

  it('normalizes each sparse grid by its peak and clips the last cell to the board', () => {
    const map: Heatmap = { layer: 'kills', cellInches: 2, columns: 3, rows: 2, cells: [] };
    expect(normalizedCells(map, 5, 3)).toEqual([]);
    map.cells = [{ x: 0, y: 0, count: 4 }, { x: 2, y: 1, count: 1 }];
    expect(normalizedCells(map, 5, 3)).toEqual([
      { left: 0, right: 2, top: 0, bottom: 2, intensity: 1 },
      { left: 4, right: 5, top: 2, bottom: 3, intensity: .25 },
    ]);
  });
});
