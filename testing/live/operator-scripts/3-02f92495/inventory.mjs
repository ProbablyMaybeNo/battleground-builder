// Offline control inventory from the frozen worktree's UI source, reconciled against the campaign record (packet + report.json).
import fs from 'node:fs'; import path from 'node:path';
const UI = 'D:/AI-Workstation/Battleground-builder-live-qa/src/ui';
const RUN = 'D:/AI-Workstation/Battleground-builder-live-qa/test-results/live/2026-09-16T18-01-59-539Z/report.json';
const PACKET = 'D:/AI-Workstation/Battleground builder/testing/live/MISSION-PACKET-2026-09-15.md';
const corpus = (fs.readFileSync(PACKET, 'utf8') + '\n' + fs.readFileSync(RUN, 'utf8')).toLowerCase().replace(/\\"/g, '"').replace(/&amp;/g, '&');
const inv = {};
for (const f of fs.readdirSync(UI).filter(x => x.endsWith('.tsx'))) {
  const s = fs.readFileSync(path.join(UI, f), 'utf8');
  const found = new Set();
  for (const m of s.matchAll(/aria-label="([^"{}$]{2,80})"/g)) found.add(m[1]);
  for (const m of s.matchAll(/\blabel="([^"{}$]{2,80})"/g)) found.add(m[1]);
  for (const m of s.matchAll(/<summary>([^<{}]{2,80})<\/summary>/g)) found.add(m[1].trim());
  for (const m of s.matchAll(/>([A-Z][A-Za-z0-9 ,'&;\/\-]{2,60})<\/(Action|button)>/g)) found.add(m[1].trim());
  for (const m of s.matchAll(/\/>([A-Z][A-Za-z0-9 ,'&;\/\-]{2,60})<\/(Action|button)>/g)) found.add(m[1].trim());
  const items = [...found].map(t => t.replace(/&amp;/g, '&')).filter(t => !/^(Close|Toggle )/.test(t));
  const uncovered = items.filter(t => !corpus.includes(t.toLowerCase()));
  inv[f] = { total: items.length, uncovered };
}
const total = Object.values(inv).reduce((a, v) => a + v.total, 0), unc = Object.values(inv).reduce((a, v) => a + v.uncovered.length, 0);
console.log(JSON.stringify({ total, uncovered: unc, files: Object.fromEntries(Object.entries(inv).filter(([, v]) => v.uncovered.length).map(([k, v]) => [k, v.uncovered])) }, null, 1));
