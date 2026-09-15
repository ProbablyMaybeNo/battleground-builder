import { chromium } from 'playwright';
import { mkdirSync, readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
export const plan = JSON.parse(readFileSync(new URL('./missions.json', import.meta.url), 'utf8'));
const statuses = ['PASSED', 'FAILED', 'BLOCKED'];
const prose = value => typeof value === 'string' && value.trim().length > 0;

export function validatePlan(value) {
  const ids = new Set();
  for (const batch of value.batches) for (const mission of batch.missions) {
    if (!prose(mission.id) || ids.has(mission.id) || !prose(mission.name) || !prose(mission.precondition)
      || !mission.checks?.length || !mission.checks.every(prose)) throw Error('Invalid or duplicate mission: ' + mission.id);
    ids.add(mission.id);
  }
  return ids.size;
}

export function validateOutcome(mission, status, notes) {
  if (!statuses.includes(status) || !prose(notes)) throw Error('An outcome and substantive notes are required.');
  if (status === 'PASSED') {
    if (!mission.interactions.length || mission.interactions.some(s => s.error || !s.after)) throw Error('Failed or uncaptured interactions prevent PASSED.');
    if (mission.interactions.some(s => !prose(s.observed))) throw Error('Every interaction needs an observation.');
    if (mission.checks.some((_, i) => mission.assessments[i]?.status !== 'PASSED')) throw Error('Every checklist item needs an evidenced PASSED assessment.');
    if (mission.errors.length && !prose(mission.errorReview)) throw Error('Review console/network errors before passing.');
  }
}

export class LiveSession {
  constructor(directory, provenance, missionPlan = plan) {
    validatePlan(missionPlan);
    this.directory = directory;
    this.data = { provenance, startedAt: new Date().toISOString(), batches: structuredClone(missionPlan.batches) };
    for (const batch of this.data.batches) for (const m of batch.missions) Object.assign(m, {
      status: 'NOT RUN', interactions: [], assessments: {}, errors: [], notes: '',
    });
    mkdirSync(directory, { recursive: true });
    this.persist();
  }
  event(type, value) {
    appendFileSync(join(this.directory, 'events.jsonl'), JSON.stringify({ at: new Date().toISOString(), type, ...value }) + '\n');
  }
  persist() {
    writeFileSync(join(this.directory, 'report.json'), JSON.stringify(this.data, null, 2) + '\n');
    const lines = ['# Visible browser acceptance', '', `Source: ${this.data.provenance.commit} · ${this.data.provenance.branch}`,
      '', 'NOT RUN and IN PROGRESS are bookkeeping states, not test outcomes. Missing work never counts as a pass.', ''];
    for (const batch of this.data.batches) {
      lines.push(`## ${batch.id} — ${batch.name}`, '');
      for (const m of batch.missions) {
        lines.push(`### ${m.id} — ${m.name} — ${m.status}`, '', `Precondition: ${m.precondition}`, '', m.notes || 'No outcome recorded.', '');
        m.checks.forEach((check, i) => {
          const a = m.assessments[i];
          lines.push(`- ${i + 1}. **${a?.status ?? 'NOT RUN'}** ${check}`, `  - Observed: ${a?.observed ?? 'Not assessed.'}${a ? ` (interaction ${a.interaction})` : ''}`);
        });
        lines.push('');
        for (const s of m.interactions) {
          lines.push(`#### Interaction ${s.number}: ${s.label}`, '', `Expected: ${s.expected}`, '', `Observed: ${s.observed || 'See captured browser state; assessment pending.'}`,
            '', `Action error: ${s.error || 'None'}`, '');
          for (const key of ['before', 'after']) if (s[key]) lines.push(`[${key} screenshot](${s[key]})`, '');
          if (s.dom) lines.push(`[Accessible browser state](${s.dom})`, '');
        }
        if (m.errors.length) lines.push('Browser diagnostics:', '', '```json', JSON.stringify(m.errors, null, 2), '```', '', `Review: ${m.errorReview || 'UNREVIEWED'}`, '');
      }
    }
    writeFileSync(join(this.directory, 'report.md'), lines.join('\n'));
  }
  startMission(id) {
    if (this.active) throw Error('Record the active mission outcome first.');
    const m = this.data.batches.flatMap(b => b.missions).find(m => m.id === id);
    if (!m || m.status !== 'NOT RUN') throw Error('Unknown or already attempted mission. Retests need a new run.');
    this.active = m; m.status = 'IN PROGRESS'; this.event('mission-start', { id }); this.persist();
    return m;
  }
  addMission(batchId, mission) {
    const batch = this.data.batches.find(b => b.id === batchId);
    if (!batch) throw Error('Unknown batch.');
    validatePlan({ batches: [...this.data.batches, { missions: [mission] }] });
    batch.missions.push({ ...mission, status: 'NOT RUN', interactions: [], assessments: {}, errors: [], notes: '' });
    this.event('mission-added', { batchId, mission }); this.persist();
  }
  diagnostic(kind, detail) {
    const entry = { kind, detail, at: new Date().toISOString(), mission: this.active?.id ?? null };
    this.event('browser-diagnostic', entry);
    if (this.active) { this.active.errors.push(entry); this.persist(); }
  }
  async step(label, expected, action) {
    if (!this.active || !prose(label) || !prose(expected)) throw Error('Start a mission and describe the action and expected result.');
    if (this.sourceCheck) {
      try { this.sourceCheck(); }
      catch (error) { this.finishMission('BLOCKED', `Source changed during acceptance: ${error}`); throw error; }
    }
    const m = this.active;
    const s = { number: m.interactions.length + 1, label, expected, at: new Date().toISOString() };
    m.interactions.push(s);
    const prefix = `${m.id}-${String(s.number).padStart(4, '0')}`;
    try {
      await this.page.evaluate(text => { const el = document.querySelector('[data-qa-caption]'); if (el) el.textContent = text; }, `${m.id} · ${label}`);
      const before = `${prefix}-before.png`;
      await this.page.screenshot({ path: join(this.directory, before) });
      s.before = before;
      await action(this.page);
      await this.page.waitForTimeout(this.dwellMs);
    } catch (error) { s.error = String(error); }
    try {
      const path = `${prefix}-after.png`;
      await this.page.screenshot({ path: join(this.directory, path) });
      s.after = path;
      s.dom = `${prefix}-state.yml`;
      writeFileSync(join(this.directory, s.dom), await this.page.locator('body').ariaSnapshot());
    } catch (error) { s.error = [s.error, `Evidence capture: ${error}`].filter(Boolean).join('\n'); }
    this.event('interaction', { mission: m.id, ...s }); this.persist();
    if (s.error) throw Error(s.error);
    return { screenshot: join(this.directory, s.after), state: readFileSync(join(this.directory, s.dom), 'utf8') };
  }
  async click(locator, options = {}) {
    await locator.scrollIntoViewIfNeeded();
    const box = await locator.boundingBox();
    if (!box) throw Error('Target has no visible bounds.');
    await this.page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 20 });
    await locator.click(options);
  }
  observe(observed) {
    const step = this.active?.interactions.at(-1);
    if (!step || !prose(observed)) throw Error('An interaction and observation are required.');
    step.observed = observed; this.event('observation', { mission: this.active.id, interaction: step.number, observed }); this.persist();
  }
  assess(checkNumber, status, observed) {
    const m = this.active;
    if (!m || !Number.isInteger(checkNumber) || !m.checks[checkNumber - 1] || !statuses.includes(status) || !prose(observed)
      || !m.interactions.at(-1)?.after) throw Error('Assessment requires a valid check, outcome, observation and screenshot.');
    m.assessments[checkNumber - 1] = { status, observed, interaction: m.interactions.at(-1).number };
    this.event('assessment', { mission: m.id, checkNumber, ...m.assessments[checkNumber - 1] }); this.persist();
  }
  reviewErrors(notes) {
    if (!this.active || !prose(notes)) throw Error('Explain each diagnostic and whether it was expected.');
    this.active.errorReview = notes; this.event('diagnostic-review', { mission: this.active.id, notes }); this.persist();
  }
  finishMission(status, notes) {
    if (!this.active) throw Error('No active mission.');
    if (status === 'PASSED' && this.sourceCheck) this.sourceCheck();
    validateOutcome(this.active, status, notes);
    this.active.status = status; this.active.notes = notes;
    this.event('mission-finish', { id: this.active.id, status, notes }); this.active = null; this.persist();
  }
  async close() {
    if (this.active) this.finishMission('BLOCKED', 'Session closed before the mission was completed; resume as a new attempt.');
    if (this.context) {
      await this.context.tracing.stop({ path: join(this.directory, 'trace.zip') });
      await this.context.close();
    }
    this.data.endedAt = new Date().toISOString(); this.persist();
  }
}

export async function startLiveSession({ baseURL = 'http://127.0.0.1:5231', width = 1440, height = 900, dwellMs = 900, missionPlan = plan } = {}) {
  const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim();
  if (git('status', '--porcelain')) throw Error('Start from a clean checkout. Do not mix live acceptance with edits.');
  const url = new URL(baseURL);
  if (!['127.0.0.1', 'localhost'].includes(url.hostname)) throw Error('Use the dedicated local acceptance server.');
  const id = new Date().toISOString().replace(/[:.]/g, '-');
  const directory = join(ROOT, 'test-results', 'live', id);
  const session = new LiveSession(directory, { commit: git('rev-parse', 'HEAD'), branch: git('branch', '--show-current'), baseURL, width, height, purpose: missionPlan.purpose ?? 'Application acceptance' }, missionPlan);
  session.sourceCheck = () => {
    if (git('rev-parse', 'HEAD') !== session.data.provenance.commit || git('branch', '--show-current') !== session.data.provenance.branch || git('status', '--porcelain')) {
      throw Error('The branch, commit or working tree no longer matches the run provenance.');
    }
  };
  session.dwellMs = dwellMs;
  session.context = await chromium.launchPersistentContext(join(directory, 'profile'), {
    channel: 'chrome', headless: false, slowMo: 250, viewport: { width, height },
    recordVideo: { dir: join(directory, 'video'), size: { width, height } },
  });
  await session.context.tracing.start({ screenshots: true, snapshots: true, sources: false });
  await session.context.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => {
      const cursor = document.createElement('div');
      cursor.style.cssText = 'position:fixed;width:18px;height:18px;border:3px solid #ffce39;border-radius:50%;pointer-events:none;z-index:2147483647;transform:translate(-50%,-50%);box-shadow:0 0 3px black;';
      cursor.setAttribute('aria-hidden', 'true');
      const caption = document.createElement('div'); caption.dataset.qaCaption = '';
      caption.style.cssText = 'position:fixed;bottom:2px;left:32%;max-width:45%;padding:3px 8px;background:#111;color:#ffce39;font:12px monospace;pointer-events:none;z-index:2147483647;';
      caption.setAttribute('aria-hidden', 'true'); caption.textContent = 'QA observation window';
      document.body.append(cursor, caption);
      document.addEventListener('pointermove', e => { cursor.style.left = e.clientX + 'px'; cursor.style.top = e.clientY + 'px'; }, true);
      document.addEventListener('pointerdown', () => cursor.style.background = '#ffce3966', true);
      document.addEventListener('pointerup', () => cursor.style.background = 'transparent', true);
    });
  });
  session.page = session.context.pages()[0] ?? await session.context.newPage();
  session.page.setDefaultTimeout(10000);
  const listen = page => {
    page.on('console', m => { if (['error', 'warning'].includes(m.type())) session.diagnostic(m.type(), m.text()); });
    page.on('pageerror', e => session.diagnostic('exception', e.message));
    page.on('requestfailed', r => session.diagnostic('network', `${r.url()} ${r.failure()?.errorText}`));
    page.on('response', r => { if (r.status() >= 400) session.diagnostic('http', `${r.status()} ${r.url()}`); });
    page.on('download', async download => {
      const file = `${Date.now()}-${download.suggestedFilename().replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      try { await download.saveAs(join(directory, file)); session.event('download', { file }); }
      catch (e) { session.diagnostic('download', String(e)); }
    });
  };
  session.context.pages().forEach(listen); session.context.on('page', listen);
  // Deliberately leave about:blank. The first recorded mission performs navigation.
  return session;
}
