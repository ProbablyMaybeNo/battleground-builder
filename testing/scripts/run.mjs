#!/usr/bin/env node
/**
 * Battleground Builder QA runner.
 *
 *   node testing/scripts/run.mjs [options]
 *
 *     --tier smoke|core|full   which regression tier to execute (default: core)
 *     --missions ID,ID         run exactly these mission IDs, ignoring the tier
 *     --retest                 mark this as a retest, which is what makes a
 *                              repeat failure count against the 3-strike budget
 *     --fresh-server           kill anything on the target port first, then start a
 *                              server guaranteed to be serving the working tree
 *     --no-inherited           skip the inherited Vitest/Python/e2e suites in the
 *                              full tier
 *     --reuse-shared           target the shared dev port instead of QA's own,
 *                              testing whatever another agent already has running
 *
 * Owns run identity, git provenance, dev-server lifecycle, execution, evidence
 * collection, reporting and protocol events. It does not know or care which
 * transports are configured.
 */
import { spawn, spawnSync, execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync, copyFileSync } from 'node:fs';
import { dirname, join, resolve, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { connect } from 'node:net';
import { createEmitter, summaryBlock } from './events.mjs';
import { recordRun, loadAttempts } from './attempts.mjs';
import { writeReports } from './report.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..');          // testing/
const PROJECT = resolve(ROOT, '..');       // repository root
const isWin = process.platform === 'win32';

// ---------------------------------------------------------------- arguments

function parseArgs(argv) {
  const args = { tier: 'core', missions: null, retest: false, freshServer: false, inherited: true, reuseShared: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--tier') args.tier = argv[++i];
    else if (a === '--missions') args.missions = argv[++i].split(',').map(s => s.trim()).filter(Boolean);
    else if (a === '--retest') args.retest = true;
    else if (a === '--fresh-server') args.freshServer = true;
    else if (a === '--no-inherited') args.inherited = false;
    else if (a === '--reuse-shared') args.reuseShared = true;
    else throw new Error(`Unknown option: ${a}`);
  }
  if (!['smoke', 'core', 'full'].includes(args.tier)) throw new Error(`Unknown tier: ${args.tier}`);
  return args;
}

// ---------------------------------------------------------------- provenance

function gitInfo() {
  const git = (...a) => execFileSync('git', a, { cwd: PROJECT, encoding: 'utf8' }).trim();
  try {
    const porcelain = git('status', '--porcelain');
    const dirtyFiles = porcelain ? porcelain.split('\n').filter(Boolean).length : 0;
    return {
      sha: git('rev-parse', 'HEAD'),
      shortSha: git('rev-parse', '--short', 'HEAD'),
      branch: git('rev-parse', '--abbrev-ref', 'HEAD'),
      dirty: dirtyFiles > 0,
      dirtyFiles,
    };
  } catch (err) {
    // Never report a result without commit identity — say so explicitly instead.
    return { sha: 'UNKNOWN', shortSha: 'UNKNOWN', branch: 'UNKNOWN', dirty: true, dirtyFiles: -1, error: String(err.message) };
  }
}

function nextRunId() {
  mkdirSync(join(ROOT, 'reports'), { recursive: true });
  const used = readdirSync(join(ROOT, 'reports'))
    .map(f => /^RUN-(\d{4})\.json$/.exec(f))
    .filter(Boolean)
    .map(m => Number(m[1]));
  const next = used.length ? Math.max(...used) + 1 : 1;
  return `RUN-${String(next).padStart(4, '0')}`;
}

function previousResults() {
  const dir = join(ROOT, 'reports');
  if (!existsSync(dir)) return {};
  const files = readdirSync(dir).filter(f => /^RUN-\d{4}\.json$/.test(f)).sort();
  if (!files.length) return {};
  try {
    const prev = JSON.parse(readFileSync(join(dir, files.at(-1)), 'utf8'));
    return Object.fromEntries(prev.results.map(r => [r.id, r.status]));
  } catch {
    return {};
  }
}

// ---------------------------------------------------------------- dev server

function portOpen(port, host = '127.0.0.1', timeout = 1200) {
  return new Promise(res => {
    const socket = connect({ port, host });
    const done = ok => { socket.destroy(); res(ok); };
    socket.setTimeout(timeout);
    socket.once('connect', () => done(true));
    socket.once('timeout', () => done(false));
    socket.once('error', () => done(false));
  });
}

async function waitForPort(port, ms) {
  const deadline = Date.now() + ms;
  while (Date.now() < deadline) {
    if (await portOpen(port)) return true;
    await new Promise(r => setTimeout(r, 400));
  }
  return false;
}

function killPort(port) {
  if (!isWin) { spawnSync('bash', ['-lc', `fuser -k ${port}/tcp || true`]); return; }
  const out = spawnSync('netstat', ['-ano'], { encoding: 'utf8' }).stdout ?? '';
  const pids = new Set();
  for (const line of out.split('\n')) {
    if (line.includes(`:${port}`) && line.includes('LISTENING')) {
      const pid = line.trim().split(/\s+/).pop();
      if (pid && pid !== '0') pids.add(pid);
    }
  }
  for (const pid of pids) spawnSync('taskkill', ['/PID', pid, '/F', '/T'], { encoding: 'utf8' });
}

/**
 * QA runs on its own port by default.
 *
 * The machine is shared with a development agent that runs its own dev server
 * and its own Playwright suite. Reusing that server would make provenance
 * unprovable, and killing it would destroy another agent's work in progress.
 * An isolated port avoids both: QA always starts the server it tests, so the
 * build under test is provably the current working tree.
 */
async function ensureServer(config, args, runId) {
  const port = args.reuseShared ? config.sharedDevPort : config.qaPort;
  const baseUrl = `http://127.0.0.1:${port}`;
  const logPath = join(ROOT, 'logs', `${runId}-dev-server.log`);
  mkdirSync(join(ROOT, 'logs'), { recursive: true });

  const alreadyUp = await portOpen(port);

  if (alreadyUp && !args.freshServer) {
    return {
      mode: 'reused', port, baseUrl, child: null, logPath: null,
      warning: args.reuseShared
        ? 'Reusing the shared dev server. QA did not start it and cannot prove it is serving the tested commit.'
        : 'A server was already listening on the QA port. QA did not start it and cannot prove it is serving the tested commit.',
    };
  }

  if (alreadyUp && args.freshServer) killPort(port);

  // shell: true is required on Windows — Node will not spawn the npm .cmd shim
  // directly. The command has no metacharacters, so nothing needs quoting.
  const child = spawn(`npm run dev -- --port ${port} --strictPort`, {
    cwd: PROJECT, stdio: ['ignore', 'pipe', 'pipe'], shell: true, windowsHide: true,
  });
  let log = '';
  child.stdout.on('data', d => { log += d; });
  child.stderr.on('data', d => { log += d; });

  const ready = await waitForPort(port, 60_000);
  writeFileSync(logPath, log);

  if (!ready) {
    try { child.kill(); } catch { /* already gone */ }
    return { mode: 'failed', port, baseUrl, child: null, logPath, warning: `The dev server did not start on port ${port} within 60 seconds.` };
  }
  return { mode: 'started', port, baseUrl, child, logPath, warning: null };
}

// ---------------------------------------------------------------- execution

function selectMissions(registry, args) {
  if (args.missions) {
    const byId = new Map(registry.missions.map(m => [m.id, m]));
    const missing = args.missions.filter(id => !byId.has(id));
    if (missing.length) throw new Error(`Unknown mission id(s): ${missing.join(', ')}`);
    return args.missions.map(id => byId.get(id));
  }
  return registry.missions.filter(m => m.tiers.includes(args.tier));
}

// Invoked through the Playwright CLI entry point rather than the `npx` shim:
// Node refuses to spawn .cmd files without a shell, and running it through a
// shell would mangle the grep regex and any path containing a space.
const PLAYWRIGHT_CLI = join(PROJECT, 'node_modules', '@playwright', 'test', 'cli.js');

function runPlaywright(missions, jsonPath, baseUrl, configPath = join(ROOT, 'playwright.config.ts'), grepIds = true) {
  const args = [PLAYWRIGHT_CLI, 'test', '--config', configPath];
  if (grepIds) args.push('--grep', `\\[(${missions.map(m => m.id).join('|')})\\]`);

  const result = spawnSync(process.execPath, args, {
    cwd: PROJECT,
    encoding: 'utf8',
    // PLAYWRIGHT_BASE_URL is what the application's own config reads, so the
    // inherited suite is pointed at the QA server too rather than a shared one.
    env: { ...process.env, QA_JSON_REPORT: jsonPath, QA_BASE_URL: baseUrl, PLAYWRIGHT_BASE_URL: baseUrl },
    maxBuffer: 64 * 1024 * 1024,
    windowsHide: true,
  });
  if (result.error) throw new Error(`Could not launch Playwright: ${result.error.message}`);
  return { exitCode: result.status, stdout: result.stdout ?? '', stderr: result.stderr ?? '' };
}

function flattenSpecs(node, out = []) {
  for (const spec of node.specs ?? []) out.push(spec);
  for (const suite of node.suites ?? []) flattenSpecs(suite, out);
  return out;
}

const STATUS_MAP = { passed: 'PASS', failed: 'FAIL', timedOut: 'FAIL', interrupted: 'FAIL', skipped: 'SKIPPED' };

function collectEvidence(runId, missionId, attachments) {
  const dir = join(ROOT, 'screenshots', runId);
  const saved = [];
  const parsed = { consoleErrors: [], pageErrors: [], httpErrors: [], failedRequests: [] };

  const MAX_EVIDENCE_BYTES = 8 * 1024 * 1024;

  for (const a of attachments ?? []) {
    // Playwright traces can run to hundreds of megabytes on a timed-out test.
    // They stay in test-results/ for local inspection; copying them into the
    // committed evidence tree is not useful and breaks the remote's file cap.
    if ((a.name ?? '').includes('trace')) { saved.push(`(trace retained locally, not copied: ${a.path ?? 'inline'})`); continue; }

    let bytes = null;
    if (a.path && existsSync(a.path)) bytes = readFileSync(a.path);
    else if (a.body) bytes = Buffer.from(a.body, 'base64');
    if (!bytes) continue;
    if (bytes.length > MAX_EVIDENCE_BYTES) {
      saved.push(`(oversized attachment omitted: ${a.name}, ${(bytes.length / 1048576).toFixed(1)} MB)`);
      continue;
    }

    mkdirSync(dir, { recursive: true });
    const name = `${missionId}-${basename(a.name ?? 'attachment')}`;
    const target = join(dir, name);
    writeFileSync(target, bytes);
    saved.push(`testing/screenshots/${runId}/${name}`);

    if ((a.name ?? '').includes('qa-evidence')) {
      try { Object.assign(parsed, JSON.parse(bytes.toString('utf8'))); } catch { /* keep the file, skip parsing */ }
    }
  }
  return { saved, parsed };
}

function runInherited(baseUrl) {
  const suites = [];
  const record = (name, command, r) => {
    const output = `${r.stdout ?? ''}${r.stderr ?? ''}`;
    const tail = output.trim().split('\n').filter(Boolean).slice(-4).join(' · ').slice(0, 400).replace(/\|/g, '\\|');
    suites.push({
      name, command,
      status: r.error ? 'BLOCKED' : r.status === 0 ? 'PASS' : 'FAIL',
      detail: r.error ? `could not run: ${r.error.message}` : tail || `exit ${r.status}`,
    });
  };
  // `shell: true` is required on Windows for the npm/py launchers; neither of
  // these commands contains shell metacharacters, so quoting is not a concern.
  const shellRun = (command) =>
    spawnSync(command, { cwd: PROJECT, encoding: 'utf8', shell: true, maxBuffer: 64 * 1024 * 1024, windowsHide: true });

  record('Domain unit tests (Vitest)', 'npm test', shellRun('npm test'));
  record(
    'Python engine contracts',
    isWin ? 'py -3.13 -m unittest discover -s simulation -p "test_*.py"' : 'python3 -m unittest discover -s simulation -p "test_*.py"',
    shellRun(isWin
      ? 'py -3.13 -m unittest discover -s simulation -p "test_*.py"'
      : 'python3 -m unittest discover -s simulation -p "test_*.py"'),
  );

  const inheritedJson = join(ROOT, 'reports', '.inherited-playwright.json');
  let r;
  try {
    r = runPlaywright([], inheritedJson, baseUrl, join(PROJECT, 'playwright.config.ts'), false);
  } catch (err) {
    r = { error: err, status: null, stdout: '', stderr: '' };
  }
  record('Inherited browser suite (e2e/)', 'npx playwright test', r);
  return suites;
}

// ---------------------------------------------------------------- main

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const config = JSON.parse(readFileSync(join(ROOT, 'config.json'), 'utf8'));
  const registry = JSON.parse(readFileSync(join(ROOT, 'registry.json'), 'utf8'));
  const pkg = JSON.parse(readFileSync(join(PROJECT, 'package.json'), 'utf8'));

  const emit = createEmitter(config, ROOT);
  const runId = nextRunId();
  const git = gitInfo();
  const previous = previousResults();
  const attemptsBefore = loadAttempts(ROOT);

  let missions = selectMissions(registry, args);

  // Phase 9: a mission already escalated is not auto-retested.
  const suppressed = [];
  if (args.retest) {
    missions = missions.filter(m => {
      if (attemptsBefore[m.id]?.humanReviewRequired) { suppressed.push(m.id); return false; }
      return true;
    });
  }

  const startedAt = new Date().toISOString();
  const started = Date.now();

  await emit('TEST_RUNNING', {
    runId, commit: git.shortSha, branch: git.branch, tier: args.tier,
    missionCount: missions.length,
    summary: `TEST_RUNNING\nRun: ${runId}\nCommit: ${git.shortSha}\nTier: ${args.tier}\nMissions: ${missions.length}`,
  });

  const server = await ensureServer(config, args, runId);

  let playwright = { exitCode: null, stdout: '', stderr: '' };
  let specs = [];
  const jsonPath = join(ROOT, 'reports', `.${runId}-playwright.json`);

  if (server.mode === 'failed') {
    // Everything is BLOCKED, not FAILED — the application was never reached.
    console.error('Dev server unavailable; every mission will be reported BLOCKED.');
  } else if (missions.length) {
    playwright = runPlaywright(missions, jsonPath, server.baseUrl);
    if (existsSync(jsonPath)) {
      try { specs = flattenSpecs(JSON.parse(readFileSync(jsonPath, 'utf8'))); } catch { specs = []; }
    }
  }

  // Map Playwright specs back onto registry missions by their [ID] tag.
  const byMission = new Map();
  for (const spec of specs) {
    const id = /\[([A-Z]{2,4}-\d{3})\]/.exec(spec.title)?.[1];
    if (id) byMission.set(id, spec);
  }

  const results = missions.map(m => {
    const spec = byMission.get(m.id);
    const attempt = spec?.tests?.[0]?.results?.at(-1);

    let status = 'BLOCKED';
    let error = null;
    let durationMs = 0;
    let evidence = [];
    let parsed = { consoleErrors: [], pageErrors: [], httpErrors: [], failedRequests: [] };

    if (server.mode === 'failed') {
      error = server.warning;
    } else if (!spec || !attempt) {
      error = 'The mission is registered but produced no Playwright result. Reported BLOCKED rather than omitted.';
    } else {
      status = STATUS_MAP[attempt.status] ?? 'BLOCKED';
      durationMs = attempt.duration ?? 0;
      error = attempt.error?.message ?? attempt.errors?.map(e => e.message).join('\n\n') ?? null;
      const collected = collectEvidence(runId, m.id, attempt.attachments);
      evidence = collected.saved;
      parsed = { ...parsed, ...collected.parsed };
    }

    const headline = status === 'PASS'
      ? m.name
      : (error ?? 'No detail captured.').split('\n').map(s => s.trim()).filter(Boolean)[0]?.slice(0, 180) ?? m.name;

    return {
      id: m.id, name: m.name, system: m.system, severity: m.severity, spec: m.spec,
      purpose: m.purpose, preconditions: m.preconditions, steps: m.steps, expected: m.expected,
      covers: m.covers ?? [],
      status, previousStatus: previous[m.id] ?? null,
      headline, error, durationMs, evidence,
      consoleErrors: parsed.consoleErrors, pageErrors: parsed.pageErrors,
      httpErrors: parsed.httpErrors, failedRequests: parsed.failedRequests,
    };
  });

  for (const id of suppressed) {
    results.push({
      id, name: registry.missions.find(m => m.id === id)?.name ?? id,
      system: registry.missions.find(m => m.id === id)?.system ?? 'Unknown',
      severity: registry.missions.find(m => m.id === id)?.severity ?? 'HIGH',
      spec: '', purpose: '', preconditions: [], steps: [], expected: '', covers: [],
      status: 'SKIPPED', previousStatus: previous[id] ?? null,
      headline: 'Suppressed from auto-retest: already flagged HUMAN_REVIEW_REQUIRED.',
      error: null, durationMs: 0, evidence: [],
      consoleErrors: [], pageErrors: [], httpErrors: [], failedRequests: [],
    });
  }

  const inherited = args.inherited && args.tier === 'full' && server.mode !== 'failed' ? runInherited(server.baseUrl) : [];

  const totals = { total: results.length, PASS: 0, FAIL: 0, BLOCKED: 0, SKIPPED: 0 };
  for (const r of results) totals[r.status]++;

  const { escalated } = recordRun(ROOT, { runId, commit: git.shortSha, results, isRetest: args.retest });

  const run = {
    runId, startedAt, finishedAt: new Date().toISOString(), durationMs: Date.now() - started,
    project: config.project, appVersion: pkg.version ?? 'unknown',
    tier: args.tier, isRetest: args.retest,
    git,
    server: { mode: server.mode, port: server.port, baseUrl: server.baseUrl, warning: server.warning },
    playwrightExitCode: playwright.exitCode,
    totals, results, inherited, escalated,
    event: escalated.length ? 'HUMAN_REVIEW_REQUIRED' : 'TEST_RUN_COMPLETE',
    summary: '',
  };
  run.summary = summaryBlock(run);

  writeReports(ROOT, run);
  writeFileSync(join(ROOT, 'state', 'last-run.json'),
    `${JSON.stringify({ runId, commit: git.sha, finishedAt: run.finishedAt, totals }, null, 2)}\n`);

  await emit(run.event, {
    runId, commit: git.shortSha, branch: git.branch, tier: args.tier,
    totals, failed: results.filter(r => r.status === 'FAIL').map(r => r.id),
    blocked: results.filter(r => r.status === 'BLOCKED').map(r => r.id),
    escalated, report: `testing/reports/${runId}.md`,
    summary: run.summary,
  });

  // Killing the shell child does not reap the Vite grandchild it spawned, so
  // tear the QA server down by port. Only ever a port QA started itself.
  if (server.mode === 'started') {
    try { server.child?.kill(); } catch { /* already gone */ }
    killPort(server.port);
  }

  process.exitCode = totals.FAIL > 0 || totals.BLOCKED > 0 ? 1 : 0;
}

main().catch(err => {
  console.error(err);
  process.exitCode = 2;
});
