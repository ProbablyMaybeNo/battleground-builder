import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { LiveSession, plan, validatePlan } from './session.mjs';

const fixture = { batches: [{ id: 'T01', name: 'Harness only', missions: [
  { id: 'T01-01', name: 'Capture one interaction', precondition: 'Synthetic harness test', checks: ['Visible outcome matches expected result'] },
] }] };
function session(t) {
  const directory = mkdtempSync(join(tmpdir(), 'battleground-live-harness-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const s = new LiveSession(directory, { commit: 'harness-only', branch: 'harness-only' }, fixture);
  s.page = {
    evaluate: async () => {}, waitForTimeout: async () => {},
    screenshot: async ({ path }) => writeFileSync(path, 'synthetic unit-test evidence'),
    locator: () => ({ ariaSnapshot: async () => '- button "Example"' }),
  };
  s.startMission('T01-01');
  return s;
}
test('mission catalogue is unique and retains the initial coverage', () => assert.ok(validatePlan(plan) >= 82));
test('unexecuted and unassessed work cannot pass', t => {
  const s = session(t);
  assert.throws(() => s.finishMission('PASSED', 'Not actually tested'), /uncaptured/);
  assert.throws(() => s.assess(1, 'PASSED', 'No screenshot'), /screenshot/);
});
test('passing result preserves before/after screenshots, observation and checklist evidence', async t => {
  const s = session(t);
  await s.step('Click Example', 'Example opens', async () => {});
  s.observe('Example opened'); s.assess(1, 'PASSED', 'Example opened visibly'); s.finishMission('PASSED', 'Checked the visible result');
  const saved = JSON.parse(readFileSync(join(s.directory, 'report.json')));
  assert.equal(saved.batches[0].missions[0].status, 'PASSED');
  assert.match(readFileSync(join(s.directory, 'report.md'), 'utf8'), /before screenshot/);
  assert.match(readFileSync(join(s.directory, 'events.jsonl'), 'utf8'), /mission-finish/);
  assert.throws(() => s.startMission('T01-01'), /already attempted/);
});
test('failed action captures evidence and cannot be relabelled passed', async t => {
  const s = session(t);
  await assert.rejects(s.step('Broken action', 'Should open', async () => { throw Error('Application did not respond'); }));
  assert.ok(s.active.interactions[0].after);
  s.assess(1, 'PASSED', 'Attempt to mislabel');
  assert.throws(() => s.finishMission('PASSED', 'Wrong'), /Failed/);
  s.finishMission('FAILED', 'Application did not respond to the action');
});
test('capture failure prevents a pass and never publishes a nonexistent screenshot link', async t => {
  const s = session(t); s.page.screenshot = async () => { throw Error('Browser closed'); };
  await assert.rejects(s.step('Click', 'Visible result', async () => {}));
  assert.equal(s.active.interactions[0].before, undefined);
  assert.equal(s.active.interactions[0].after, undefined);
  s.finishMission('BLOCKED', 'Browser was unavailable');
});
test('console diagnostics require explicit review even after the checklist passed', async t => {
  const s = session(t);
  await s.step('Click', 'Visible result', async () => {}); s.observe('Result appeared'); s.assess(1, 'PASSED', 'Result appeared');
  s.diagnostic('warning', 'Known dependency deprecation');
  assert.throws(() => s.finishMission('PASSED', 'All done'), /Review/);
  s.reviewErrors('Dependency warning only; no application error or failed request');
  s.finishMission('PASSED', 'Visible result verified with diagnostic reviewed');
});
test('new missions preserve uniqueness and remain untested until executed', t => {
  const s = session(t);
  assert.throws(() => s.addMission('T01', fixture.batches[0].missions[0]), /duplicate/);
  s.addMission('T01', { ...fixture.batches[0].missions[0], id: 'T01-02' });
  assert.equal(s.data.batches[0].missions[1].status, 'NOT RUN');
});
test('source drift blocks the current mission before another interaction', async t => {
  const s = session(t); s.sourceCheck = () => { throw Error('Changed source'); };
  await assert.rejects(s.step('Click', 'Visible result', async () => {}), /Changed source/);
  assert.equal(s.data.batches[0].missions[0].status, 'BLOCKED');
});
test('closing an incomplete session records a blocked outcome', async t => {
  const s = session(t); await s.close();
  assert.equal(s.data.batches[0].missions[0].status, 'BLOCKED');
});
