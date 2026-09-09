import { describe, expect, it } from 'vitest';
import { battleExample } from './battleExample';
import { defaultBattleRules, startBattle } from './battleRuntime';
import { validateRuntimeFields } from './battleRuntimeValidation';

function runtime() { const setup = battleExample(); return startBattle(setup, defaultBattleRules(setup), 7); }

describe('strict battle runtime field validation', () => {
  it('accepts a clean saved runtime', () => expect(() => validateRuntimeFields(runtime())).not.toThrow());
  it('rejects action map omissions and unknown ammo keys', () => {
    const value = runtime(); delete value.actions[value.setup.units[0].id];
    expect(() => validateRuntimeFields(value)).toThrow(/actions/);
    const other = runtime(); other.ammunition['ghost:weapon'] = 1;
    expect(() => validateRuntimeFields(other)).toThrow(/ammunition/);
  });
  it('rejects inconsistent health/elimination and event sequence data', () => {
    const value = runtime(); value.setup.units[0].stats.health = 0;
    expect(() => validateRuntimeFields(value)).toThrow(/health/);
    const event = runtime(); event.events[0].seq = 4;
    expect(() => validateRuntimeFields(event)).toThrow(/events/);
  });
  it('rejects invalid authored rules and objective references', () => {
    const value = runtime(); value.rules.damage = -1;
    expect(() => validateRuntimeFields(value)).toThrow(/rule/);
    const objective = runtime(); objective.rules.objectiveId = 'missing';
    expect(() => validateRuntimeFields(objective)).toThrow(/objective/);
  });
});
