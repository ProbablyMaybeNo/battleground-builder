import { describe, expect, it } from 'vitest';
import { showcaseBattle } from '../../simulation/showcaseBattle';
import { handoffUnitId } from './turnHandoff';
import { outcomeCue, presentBattleText } from './presentBattleText';

describe('live HUD text', () => {
  it('replaces unit and team ids and leaves no uuid or x.y.team id', () => {
    const text = presentBattleText(
      'Team cyan ended. cyan-scout-1 shot 6f1b2c3d-4e5f-4123-8abc-def012345678. marker a.b.team',
      [['cyan', 'Cyan Wardens'], ['cyan-scout-1', 'Warden scout 1']],
    );
    expect(text).toBe('Team Cyan Wardens ended. Warden scout 1 shot a unit. marker a team');
    expect(text).not.toMatch(/[0-9a-f]{8}-/);
    expect(text).not.toMatch(/\.team\b/);
  });

  it('pairs a glyph with a word', () => {
    expect(outcomeCue('Attack failed.')).toEqual({ glyph: '✗', word: 'Miss' });
    expect(outcomeCue('Objective captured.')).toEqual({ glyph: '✓', word: 'Done' });
  });
});

describe('turn handoff', () => {
  it('selects a living unit of the team whose turn it is', () => {
    const runtime = showcaseBattle();
    const first = handoffUnitId(runtime);
    expect(runtime.setup.units.find(unit => unit.id === first)?.teamId).toBe(runtime.teamOrder[0]);
    runtime.turnIndex = 1;
    const second = handoffUnitId(runtime);
    expect(runtime.setup.units.find(unit => unit.id === second)?.teamId).toBe(runtime.teamOrder[1]);
    expect(second).not.toBe(first);
  });
});
