import {describe,it,expect} from 'vitest';
import {addTestLibrary,testLibrary,addTestBoard} from './testContent';
import {rosterSummary,createDefaultLibrary} from './content';
import {setupFromTeams} from './deployment';
import {emptyBoard, sampleBoard} from '../domain/model';
import {parseBoard} from '../domain/persistence';

describe('explicit test content',()=>{
  it('provides two valid equal-cost four-model teams that can enter deployment',()=>{
    const library=testLibrary();
    const summaries=library.teams.map(team=>rosterSummary(library,team));
    expect(summaries.map(s=>s.errors)).toEqual([[],[]]);
    expect(summaries.map(s=>s.modelCount)).toEqual([4,4]);
    expect(summaries[0].points).toBe(summaries[1].points);
    expect(setupFromTeams(sampleBoard(),library,library.teams.map(t=>t.id)).units).toHaveLength(8);
  });
  it('preserves edits and custom records on repeated addition',()=>{
    const original=createDefaultLibrary();original.stats.push({id:'custom',name:'Custom',min:2,max:10});
    const once=addTestLibrary(original);once.teams[0].name='Renamed by user';
    const twice=addTestLibrary(once);
    expect(twice).toEqual(once);
    expect(twice.profiles.every(p=>p.stats.custom===2)).toBe(true);
    expect(original.profiles).toHaveLength(0);
  });
  it('adds valid board examples without replacing existing content or duplicating on repeat',()=>{
    for(const original of [sampleBoard(),emptyBoard(6,6)]) {
      const populated=addTestBoard(original);
      expect(parseBoard(JSON.stringify(populated))).toEqual(populated);
      expect(addTestBoard(populated)).toEqual(populated);
      expect(populated.markers).toHaveLength(5);
      expect(populated.structures.length).toBeGreaterThan(0);
      expect(populated.structures.slice(0,original.structures.length)).toEqual(original.structures);
    }
  });
});
