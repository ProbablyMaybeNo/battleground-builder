# Visible, mission-led acceptance

Prepared September 14, 2026. **The full application acceptance run has not started. Wait for Ross to say begin.**

Use `missions.json`: 82 initial missions, 17 feature batches, 246 checklist items. This is a starting inventory, not a claim that every possible rule combination can be exhausted. At each panel and modal, enumerate every control from its visible/accessibility state; add missions for uncovered controls and discovered edge cases. Include normal, empty, invalid, disabled, cancelled and persisted states where applicable.

## Run protocol

1. Freeze a clean commit and start a dedicated production preview from that checkout: `npm run build`, then `npm run preview -- --host 127.0.0.1 --port 5231 --strictPort`. Record its source commit. Do not reuse an unidentified server or kill another task's server. The Vite preview is necessary for the Python simulation bridge; a generic static file server is insufficient.
2. Open a persistent Node session, import `startLiveSession` from this directory, and call it. It launches **visible Chrome**, with a fresh run-specific profile, trace/video recording, 250 ms action pacing and 900 ms observation pauses. Increase pauses if Ross wants more time. It leaves the browser blank until the first recorded mission navigates.
3. Work serially, one mission at a time. Announce the mission before starting it. Wrap **each individual interaction** in `live.step`: click, edit, select, toggle, key action, hover, drag, scroll, upload, download trigger, resize or navigation. Do not put a whole journey inside one callback. Low-level mouse movement frames within one drag are one interaction. Capture screenshots before and after every interaction, plus an accessibility snapshot afterward.
4. Use `live.click(locator)` for visible pointer travel to click targets. For board drags, use Playwright mouse movement, down, move with intermediate steps, and up inside a single labelled drag step. The yellow ring is the **browser test cursor**, not the Windows system pointer. The operator reviews the actual visible result and the captured image; DOM or storage values alone cannot establish visual correctness.
5. After each interaction record `live.observe(...)`; after each predefined check record `live.assess(checkNumber, 'PASSED'|'FAILED'|'BLOCKED', observation)`. Observations must describe actual results, not repeat the expected behaviour. Finish the mission with its status and useful notes. Unstarted missions remain NOT RUN; interrupted missions become BLOCKED. A pass requires all checklist items, successful screenshots, observations, and explicit review of diagnostics.
6. Never edit application code, refresh visual references, retry until green, or discard evidence during the acceptance campaign. Log a reproducible defect with expected versus observed behaviour, affected feature, severity, screenshot sequence, console/network evidence and dependency impact. Continue independent missions. Dependent missions become BLOCKED. Fixes and retests require a separate recorded pass.
7. At each batch boundary provide a brief progress update and check the coverage inventory. Add discovered missions using `live.addMission(batchId, {id, name, precondition, checks})`; IDs must be new and permanent. Capture which original mission led to the addition in the precondition/notes. Summarize all batches at the end, including unresolved defects and every NOT RUN or BLOCKED item.
8. Call `live.close()` to finalize video and trace. Reports and append-only events survive ordinary interruptions because each action is persisted immediately. A crashed browser/agent may leave an unfinalized trace/video; existing PNGs, JSON and events remain. Start a new attempt after a crash and link it to the prior run. Physical reboot, storage fault injection and true offline tests need explicit setup and must be BLOCKED when that setup is unavailable; a page reload does not substitute for them.

## Operator example (after authorization)

In a persistent Node REPL, import using the absolute project path:

```js
var { startLiveSession } = await import('file:///D:/AI-Workstation/Battleground%20builder/testing/live/session.mjs');
var live = await startLiveSession();
live.startMission('L01-01');
await live.step('Open production app', 'The editor loads visibly', p => p.goto('http://127.0.0.1:5231'));
// Inspect the returned screenshot and browser state before writing an observation.
live.observe('Write what actually appeared, including any defects.');
// Continue every interaction and assess each of the three mission checks.
// live.assess(1, 'PASSED', 'Evidence-backed observation');
// live.finishMission('PASSED', 'Summary of the completed mission');
```

Locator names must come from the current page. Use real UI authoring or explicit imported test files. Do not silently seed internal stores to bypass the user journey. Read-only storage inspection can corroborate evidence but cannot replace visible checks. For a large paste/import capture the before and after states; it need not screenshot every character.

The observer should watch without clicking or typing into the controlled browser mid-action. Ask the operator to pause before taking over, so unexpected input does not invalidate the evidence. Panel inventories and mission progress updates make long batches followable.

## Evidence and limits

Each run writes `test-results/live/<timestamp>/report.md`, `report.json`, `events.jsonl`, before/after PNGs, accessible state files, downloads, `trace.zip`, video and a private browser profile. Reports contain all missions grouped into batches, not only failures. These are ignored scratch outputs while running, preserving a clean source checkout. At completion copy the report and selected evidence into a versioned acceptance folder, excluding browser profiles and machine-local temporary files, then commit the evidence separately.

Do not assert the entire app passed while any planned or newly discovered control is untested. Finite user journeys do not certify every combination of game rules, every browser/GPU, or balance. The first campaign targets Chrome on this Windows workstation; multiple viewport sizes and reference systems are planned explicitly. The full campaign will require multiple batches and can span sessions.

Harness-only tests: `node --test testing/live/session.test.mjs`. Existing automated suites remain separate and unchanged: `npm test`, `npm run test:e2e`, and `npx playwright test --config=testing/playwright.config.ts`.

Browser plumbing can be checked separately with `node testing/live/calibrate.mjs` from a clean checkout. It opens a labelled synthetic page in visible Chrome and verifies screenshot, trace and video capture; it never opens the application or counts as an application acceptance mission.
