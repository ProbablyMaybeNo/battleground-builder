/** Display text for the log and the toast. Stored events stay as the engine wrote them. */

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/gi;
const DOT_TEAM = /\b[\w-]+\.[\w-]+\.team\b/gi;

/**
 * Replace known unit and team ids with names, then any leftover id shapes.
 * Longer ids are replaced first so a short id cannot eat part of a longer one.
 */
export function presentBattleText(text: string, pairs: ReadonlyArray<readonly [string, string]>): string {
  const usable = pairs.filter(([id, label]) => id.length >= 2 && label.length > 0 && id !== label)
    .sort((a, b) => b[0].length - a[0].length);
  let out = text;
  const marks: string[] = [];
  for (const [id, label] of usable) {
    if (!out.includes(id)) continue;
    const mark = `\u0000${marks.length}\u0000`;
    out = out.split(id).join(mark);
    marks.push(label);
  }
  out = out.replace(/\u0000(\d+)\u0000/g, (_, index: string) => marks[Number(index)] ?? '');
  return out.replace(UUID, 'a unit').replace(DOT_TEAM, 'a team');
}

/** Glyph plus a word, so the toast never uses colour alone. */
export function outcomeCue(summary: string): { glyph: string; word: string } {
  const text = summary.toLowerCase();
  if (/fail|miss|eliminat|destroy|declin/.test(text)) return { glyph: '✗', word: 'Miss' };
  if (/await|pending|contest/.test(text)) return { glyph: '!', word: 'Check' };
  if (/captur|success|resolv|ended|started|hit/.test(text)) return { glyph: '✓', word: 'Done' };
  return { glyph: '–', word: 'Action' };
}
