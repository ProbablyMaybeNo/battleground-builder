import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// tokens-build.json is the source of truth for the palette; tokens.css must carry the same values.
const dir = new URL('.', import.meta.url);
const css = readFileSync(new URL('tokens.css', dir), 'utf8');
const json = JSON.parse(readFileSync(new URL('tokens-build.json', dir), 'utf8')) as Record<string, string>;

const declared = new Map<string, string>();
for (const match of css.matchAll(/--([a-z0-9-]+)\s*:\s*([^;]+);/gi)) declared.set(match[1], match[2].trim().toUpperCase());

// Approved gap tokens (Ross, 2026-11-30). They are chrome tokens too, but are not in tokens-build.json.
const approved: Record<string, string> = {
  'surface-raised': '#141414', 'field-bg': '#1A1A1A', 'control-border': '#6E6E6E', 'hover-bg': '#1F1F1F',
  'disabled-text': '#6E6E6E', 'disabled-border': '#3A3A3A', 'danger-fill': '#FF1F35', 'on-danger': '#000000',
  'team-preset-1': '#4DA3FF', 'team-preset-2': '#D9B38C', 'team-preset-3': '#FFFFFF',
  'team-preset-4': '#FFC24D', 'team-preset-5': '#B388FF', 'team-preset-6': '#5CE1E6',
};

describe('design tokens', () => {
  it('tokens.css declares every tokens-build.json token with the same value', () => {
    for (const [name, value] of Object.entries(json)) expect(declared.get(name), `--${name}`).toBe(value.toUpperCase());
  });

  it('tokens.css declares only JSON tokens and the approved gap tokens', () => {
    const allowed = new Set([...Object.keys(json), ...Object.keys(approved)]);
    expect([...declared.keys()].filter(name => !allowed.has(name))).toEqual([]);
    for (const [name, value] of Object.entries(approved)) expect(declared.get(name), `--${name}`).toBe(value);
  });

  it('chrome stylesheets use no literal hex colours and no importance flags', () => {
    const files = ['styles.css', 'components.css', 'battleFeed.css', '../account/account.css'];
    expect(readdirSync(dir).filter(name => /\.css$/.test(name) && !name.startsWith('tokens')).sort()).toEqual(['battleFeed.css', 'components.css', 'styles.css']);
    for (const file of files) {
      const text = readFileSync(new URL(file, dir), 'utf8');
      expect(text.match(/#[0-9a-f]{3,8}\b/gi) ?? [], file).toEqual([]);
      expect(text.includes('!' + 'important'), file).toBe(false);
    }
  });
});
