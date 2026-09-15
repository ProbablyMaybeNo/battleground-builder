// Exercises only a synthetic browser page. Never navigates to the application.
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { startLiveSession } from './session.mjs';

const missionPlan = { purpose: 'Harness calibration only — no application acceptance', batches: [{ id: 'CAL', name: 'Harness calibration', missions: [{
  id: 'CAL-01', name: 'Visible browser and evidence plumbing', precondition: 'Synthetic HTML only',
  checks: ['Visible browser loads synthetic page', 'Paced click changes the visible output', 'Keyboard input and evidence capture work'],
}] }] };
const live = await startLiveSession({ missionPlan });
try {
  live.startMission('CAL-01');
  const html = '<h1>QA harness calibration — not Battleground Builder</h1><button onclick="document.querySelector(\'output\').textContent=\'Clicked\'">Example button</button><output>Ready</output><label>Example input<input></label>';
  await live.step('Open synthetic calibration page', 'Calibration heading is visible', p => p.goto('data:text/html;charset=utf-8,' + encodeURIComponent(html)));
  assert.equal(await live.page.getByRole('heading').isVisible(), true);
  live.observe('The synthetic calibration page is visible in headed Chrome.');
  live.assess(1, 'PASSED', 'Heading rendered; application was not opened.');
  await live.step('Move test cursor and click Example button', 'Visible output becomes Clicked', p => live.click(p.getByRole('button', { name: 'Example button' })));
  assert.equal(await live.page.locator('output').innerText(), 'Clicked');
  live.observe('The button changed the visible output from Ready to Clicked.');
  live.assess(2, 'PASSED', 'Recorded pointer travel and click reached the button.');
  await live.step('Enter sample text', 'The input displays calibration', p => p.getByLabel('Example input').fill('calibration'));
  assert.equal(await live.page.getByLabel('Example input').inputValue(), 'calibration');
  live.observe('The input displays calibration and before/after screenshots were written.');
  live.assess(3, 'PASSED', 'Typed text is visible and every interaction has evidence.');
  live.finishMission('PASSED', 'Synthetic browser calibration only; no application functionality tested.');
} finally { await live.close(); }
assert.ok(existsSync(join(live.directory, 'trace.zip')));
assert.ok(readdirSync(join(live.directory, 'video')).some(f => f.endsWith('.webm')));
assert.equal(readdirSync(live.directory).filter(f => f.endsWith('.png')).length, 6);
console.log('Harness calibration passed:', live.directory);
