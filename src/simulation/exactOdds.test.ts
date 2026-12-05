import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { pythonCommand } from '../../server/simulationRuntime.mjs';
import { exactOdds, type ExactOdds } from './exactOdds';
import { defaultMechanic, mechanicSpec, type Mechanic } from './mechanics';

const make = (patch: Partial<Mechanic>): Mechanic => ({ ...defaultMechanic(), ...patch });
const chance = (patch: Partial<Mechanic>) => { const odds = exactOdds(make(patch)); if (odds.status !== 'exact') throw Error(JSON.stringify(odds)); return odds.chance; };

/** Runs the real engine once for every possible sequence of die faces, weighting each by its likelihood. */
const WALK = `
import sys,json
sys.path.insert(0,'simulation/vendor')
from sim_core.resolution import resolve
class Walk:
    def __init__(self,path): self.path,self.at,self.weight=path,0,1.0
    def randint(self,low,high):
        if self.at==len(self.path): self.path.append([0,high-low+1])
        value=low+self.path[self.at][0]; self.at+=1; self.weight/=high-low+1; return value
def odds(spec):
    path,total=[],0.0
    while True:
        rng=Walk(path); result=resolve(spec,rng=rng); total+=rng.weight*result.success
        del path[rng.at:]
        while path and path[-1][0]==path[-1][1]-1: path.pop()
        if not path: return total
        path[-1][0]+=1
print(json.dumps([odds(spec) for spec in json.load(sys.stdin)]))
`;

describe('exact odds', () => {
  it('gives hand-checkable chances', () => {
    expect(chance({})).toBeCloseTo(0.5);
    expect(chance({ sides: 20, target: 15 })).toBeCloseTo(0.3);
    expect(chance({ count: 2, target: 8 })).toBeCloseTo(15 / 36);
    expect(chance({ sides: 20, target: 21, autoPassHighest: true })).toBeCloseTo(0.05);
    expect(chance({ count: 3, mode: 'count_successes', poolThreshold: 5, target: 1 })).toBeCloseTo(1 - (2 / 3) ** 3);
    expect(chance({ goal: 'opposed' })).toBeCloseTo(15 / 36);
  });

  it('agrees with the dice engine on every supported rule', () => {
    const cases: Array<Partial<Mechanic>> = [
      { count: 3, target: 12, modifier: 2, rerollOnes: true },
      { count: 2, target: 9, explodeMax: true, rerollOnes: true },
      { count: 3, mode: 'keep_highest', target: 5, explodeMax: true },
      { count: 3, mode: 'keep_lowest', goal: '<', target: 3, rerollOnes: true },
      { count: 3, mode: 'count_successes', poolThreshold: 4, target: 2, explodeMax: true, rerollOnes: true },
      { target: 7, modifier: 1, autoFailLowest: true, autoPassHighest: true, rerollOnes: true, explodeMax: true },
      { count: 2, goal: 'opposed', modifier: 1, defenderCount: 2, defenderSides: 4, defenderModifier: 2, ties: 'attacker' },
      { count: 2, goal: '!=', target: 7 }, { count: 2, goal: '==', target: 7 }, { goal: '<=', target: 2, modifier: -1 },
    ];
    const { command, args } = pythonCommand();
    const run = spawnSync(command, [...args, '-c', WALK], { input: JSON.stringify(cases.map(patch => mechanicSpec(make(patch)))), encoding: 'utf8' });
    expect(run.status, run.error?.message ?? run.stderr).toBe(0);
    const engine = JSON.parse(run.stdout) as number[];
    cases.forEach((patch, index) => expect(chance(patch), JSON.stringify(patch)).toBeCloseTo(engine[index], 9));
  }, 60000);

  it('splits the histogram into passes and fails that add up to one', () => {
    const odds = exactOdds(make({ count: 2, target: 8 })) as Extract<ExactOdds, { status: 'exact' }>;
    expect(odds.scores.map(entry => entry.score)).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(odds.scores.reduce((total, entry) => total + entry.pass + entry.fail, 0)).toBeCloseTo(1);
    expect(odds.scores.filter(entry => entry.pass > 0)[0].score).toBe(8);
  });

  it('hands costly and advanced checks to the estimate, and names invalid ones', () => {
    expect(exactOdds(make({ sides: 1_000_000 })).status).toBe('estimate');
    expect(exactOdds(make({ count: 20, sides: 1000 })).status).toBe('estimate');
    expect(exactOdds(make({ advanced: { faces: [1, 2, 3] } })).status).toBe('estimate');
    expect(exactOdds(make({ advanced: { modifiers: undefined } })).status).toBe('exact');
    expect(exactOdds(make({ mode: 'count_successes', count: 2, target: 5 })).status).toBe('invalid');
  });

  it('recalculates the largest accepted checks quickly', () => {
    const start = performance.now();
    exactOdds(make({ count: 20, sides: 100 }));
    exactOdds(make({ count: 8, sides: 100, explodeMax: true, goal: 'opposed', defenderCount: 8, defenderSides: 100 }));
    expect(performance.now() - start).toBeLessThan(1000);
  });
});
