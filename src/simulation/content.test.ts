import {describe, expect, it} from 'vitest';
import {
 createDefaultLibrary,
 instantiateTeam,
 parseLibrary,
 serializeLibrary,
 validateContentDocument,
 type GameLibrary,
} from './content';

function fixture(): GameLibrary {
 const library = createDefaultLibrary();
 library.id = 'library.test';
 library.name = 'Custom test system';
 library.stats.push({id: 'speed', name: 'Move', min: 0, max: 10});
 library.profiles.push({
  id: 'scout',
  name: 'Scout',
  stats: {speed: 0},
  baseDiameter: 1,
  silhouette: 1,
  color: '#69d5ff',
 });
 library.teams.push({id: 'blue', name: 'Blue team', units: [{profileId: 'scout', quantity: 2}]});
 return library;
}

describe('generic game content foundation', () => {
 it('keeps stat bindings stable when the display name changes', () => {
  const library = fixture();
  library.stats[0].name = 'Movement';

  const checked = validateContentDocument(library);
  expect(checked.stats[0]).toEqual({id: 'speed', name: 'Movement', min: 0, max: 10});
  expect(checked.profiles[0].stats).toEqual({speed: 0});
  expect(instantiateTeam(checked, 'blue')[0].stats.speed).toBe(0);
 });

 it('rejects a profile value that points to a deleted stat', () => {
  const library = fixture();
  library.stats = [];

  expect(() => validateContentDocument(library)).toThrow(/profiles\[0\]\.stats\.speed.*missing stat/);
 });

 it('rejects a team unit that points to a deleted profile', () => {
  const library = fixture();
  library.profiles = [];

  expect(() => validateContentDocument(library)).toThrow(/teams\[0\]\.units\[0\]\.profileId.*missing profile/);
 });

 it('accepts zero-valued stats without treating them as missing', () => {
  expect(() => validateContentDocument(fixture())).not.toThrow();
 });

 it('rejects non-finite ranges and duplicate definition IDs', () => {
  const nonFinite = fixture();
  nonFinite.stats[0].max = Number.POSITIVE_INFINITY;
  expect(() => validateContentDocument(nonFinite)).toThrow(/finite number/);

  const duplicate = fixture();
  duplicate.profiles.push({...duplicate.profiles[0]});
  expect(() => validateContentDocument(duplicate)).toThrow(/duplicate id/);
 });

 it('creates deeply independent instances and profile snapshots', () => {
  const library = fixture();
  const instances = instantiateTeam(library, 'blue');

  instances[0].stats.speed = 6;
  instances[0].profileSnapshot.stats.speed = 9;
  instances[0].profileSnapshot.name = 'Changed live snapshot';

  expect(instances).toHaveLength(2);
  expect(instances[1].stats.speed).toBe(0);
  expect(instances[1].profileSnapshot.stats.speed).toBe(0);
  expect(instances[1].profileSnapshot.name).toBe('Scout');
  expect(library.profiles[0].stats.speed).toBe(0);
  expect(library.profiles[0].name).toBe('Scout');
 });

 it('round-trips as portable versioned JSON', () => {
  const library = fixture();
  const restored = parseLibrary(serializeLibrary(library));

  expect(restored).toEqual(library);
  restored.profiles[0].stats.speed = 4;
  expect(library.profiles[0].stats.speed).toBe(0);
 });
 it('gives repeated roster entries distinct instance IDs and bounds team size',()=>{
  const library=fixture();library.teams[0].units.push({profileId:'scout',quantity:2});
  const instances=instantiateTeam(library,'blue');expect(new Set(instances.map(u=>u.id)).size).toBe(4);
  library.teams[0].units[0].quantity=10001;expect(()=>instantiateTeam(library,'blue')).toThrow(/exceed/);
 });
 it('rejects invalid silhouette and color data',()=>{
  const library=fixture();library.profiles[0].silhouette=0;expect(()=>validateContentDocument(library)).toThrow();
  library.profiles[0].silhouette=1;library.profiles[0].color='not-a-color';expect(()=>validateContentDocument(library)).toThrow();
 });
});


it('normalizes legacy circular depth while preserving rectangle dimensions', () => {
 const library=fixture();library.profiles[0].baseShape='circle';library.profiles[0].baseDepth=2;
 const checked=validateContentDocument(library);
 expect(checked.profiles[0].baseDepth).toBeUndefined();
 expect(instantiateTeam(checked,'blue')[0].profileSnapshot.baseDepth).toBeUndefined();
 expect(library.profiles[0].baseDepth).toBe(2);
 library.profiles[0].baseShape='rectangle';
 expect(validateContentDocument(library).profiles[0].baseDepth).toBe(2);
});
