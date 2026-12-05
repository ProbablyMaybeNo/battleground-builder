import { describe, expect, it } from 'vitest';
import { readBattleChecks } from './battleChecks';
import { mechanicsPath, parseMechanicsHash } from './mechanicsNav';
import { parseHash } from './workspaceRouting';

describe('mechanic addresses', () => {
  it('round-trips an id and treats anything else as the list', () => {
    expect(parseMechanicsHash(`#${mechanicsPath({ mechanicId: 'a b/c' })}`)).toBe('a b/c');
    for (const hash of ['#mechanics', '#mechanics/', '#library/units/1', '#mechanics/%E0%A4%A']) expect(parseMechanicsHash(hash)).toBeNull();
    expect(parseHash('#mechanics/abc')).toBe('mechanics');
  });

  it('reads stored battle choices defensively', () => {
    for (const raw of [null, '{bad', 'null', '{"attack":4}']) expect(readBattleChecks(raw)).toEqual({});
    expect(readBattleChecks('{"attack":"a","other":"b"}')).toEqual({ attack: 'a' });
  });
});
