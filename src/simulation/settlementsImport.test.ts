import { describe, expect, it } from 'vitest';
import { parseSettlementsBattle } from './settlementsBattle';

describe('Settlements battle import errors', () => {
  it('describes a non-JSON file without a JavaScript syntax error', () => {
    expect(() => parseSettlementsBattle('xx')).toThrow('That file is not valid JSON.');
    try {
      parseSettlementsBattle('xx');
    } catch (error) {
      expect(error).toBeInstanceOf(Error);
      expect((error as Error).message).not.toMatch(/Unexpected token|SyntaxError/);
    }
  });

  it('keeps the version message for JSON that is not a Settlements battle', () => {
    expect(() => parseSettlementsBattle('{"foo":1}')).toThrow('Expected a Settlements battle version 1.');
  });

  it('still refuses a file over 8 MB before parsing it', () => {
    expect(() => parseSettlementsBattle('x'.repeat(8_000_001))).toThrow('Choose a Settlements battle under 8 MB.');
  }, 15_000);
});
