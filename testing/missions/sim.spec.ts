import { test, expect, BATTLE_RUNTIME_KEY, type Nexus } from '../support/nexus';
import type { Page } from '@playwright/test';

/**
 * Battle runtime missions.
 *
 * These drive the application's own demo battle so the fixture is the one the
 * product ships, not a hand-built runtime object QA invented.
 */

interface Runtime {
  round: number;
  turnIndex: number;
  teamOrder: string[];
  eliminated: string[];
  actions: Record<string, number>;
  activation: { unitIds: string[]; completed: string[] } | null;
  setup: { units: { id: string; teamId: string; stats: Record<string, number> }[] };
}

async function startDemo(nexus: Nexus, page: Page, mode = 'alternating-unit') {
  await nexus.open();
  await nexus.openPanel('Battle');
  await page.getByText('Demos and saved battles', { exact: true }).click();
  await page.getByLabel('Demo turn structure', { exact: true }).selectOption(mode);
  await page.getByRole('button', { name: 'Run demo battle', exact: true }).click();
}

async function snapshot(nexus: Nexus, page: Page): Promise<Runtime> {
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  return nexus.storage<Runtime>(BATTLE_RUNTIME_KEY);
}

async function activate(page: Page, unitId: string) {
  await page.getByLabel('Active unit', { exact: true }).selectOption(unitId);
  await page.getByRole('button', { name: 'Activate unit', exact: true }).click();
}

async function attack(page: Page, targetId: string) {
  await page.getByLabel('Target', { exact: true }).selectOption(targetId);
  const rolls = page.getByRole('textbox', { name: 'Rolls', exact: true });
  await rolls.fill('6');
  await rolls.press('Tab');
  await page.getByRole('button', { name: 'Ranged attack', exact: true }).click();
}

const health = (r: Runtime, id: string) => r.setup.units.find(u => u.id === id)!.stats.health;

test('[SIM-001] An eliminated unit cannot act and leaves the activation queue', async ({ nexus, page }) => {
  await startDemo(nexus, page);

  const initial = await snapshot(nexus, page);
  const attackers = initial.setup.units.filter(u => u.teamId === initial.teamOrder[0]);
  const defenders = initial.setup.units.filter(u => u.teamId === initial.teamOrder[1]);
  expect(attackers.length, 'demo battle provides attackers').toBeGreaterThanOrEqual(2);
  expect(defenders.length, 'demo battle provides defenders').toBeGreaterThanOrEqual(2);

  const victim = defenders[0].id;
  expect(health(initial, victim), 'victim starts alive').toBeGreaterThan(0);
  expect(initial.eliminated, 'nothing is eliminated at the start').toEqual([]);

  await page.locator('summary').filter({ hasText: 'Manual dice entry' }).click();

  // Grind the victim down using the ordinary activation order. Bounded so a
  // stuck UI fails the mission rather than looping forever.
  let current: Runtime = initial;
  let activations = 0;
  const order = [attackers[0].id, defenders[1].id, attackers[1].id];

  outer: for (const actor of order) {
    if (activations++ > 6) break;
    const actorIsAttacker = attackers.some(a => a.id === actor);
    await activate(page, actor);

    if (actorIsAttacker) {
      for (let shot = 0; shot < 4; shot++) {
        // The target must be chosen before the attack control reports its
        // enabled state; checking first reads a permanently disabled button.
        await page.getByLabel('Target', { exact: true }).selectOption(victim);
        const button = page.getByRole('button', { name: 'Ranged attack', exact: true });
        if (await button.isDisabled()) break;
        await attack(page, victim);
        current = await snapshot(nexus, page);
        if (health(current, victim) <= 0) break outer;
      }
    }
    await page.getByRole('button', { name: 'End activation', exact: true }).click();
  }

  current = await snapshot(nexus, page);
  expect(health(current, victim), 'the victim was reduced to zero health').toBe(0);
  expect(current.eliminated, 'a unit at zero health is recorded as eliminated').toContain(victim);

  // The core claim: an eliminated unit must not be able to act.
  //
  // This asserts the outcome, not a proxy for it. The unit remains listed in
  // the Active unit selector after elimination; that is a presentation choice
  // the specification does not rule on, and QA does not invent a requirement
  // for it. What matters is that selecting it cannot produce an activation.
  await page.getByRole('button', { name: 'End activation', exact: true }).click();

  await page.getByLabel('Active unit', { exact: true }).selectOption(victim);
  await expect(
    page.getByRole('button', { name: 'Activate unit', exact: true }),
    'an eliminated unit cannot be activated',
  ).toBeDisabled();

  const afterAttempt = await snapshot(nexus, page);
  expect(afterAttempt.activation?.unitIds ?? [], 'no activation is opened for an eliminated unit')
    .not.toContain(victim);
  expect(health(afterAttempt, victim), 'the eliminated unit is still at zero health').toBe(0);

  // Push through to the next round and confirm it stays out of the queue.
  for (let i = 0; i < 6; i++) {
    const end = page.getByRole('button', { name: 'End activation', exact: true });
    const next = await snapshot(nexus, page);
    if (next.round > 1) break;
    const remaining = next.setup.units
      .filter(u => !next.eliminated.includes(u.id))
      .filter(u => !(next.activation?.completed ?? []).includes(u.id));
    if (!remaining.length) break;
    if (await end.isEnabled()) { await end.click(); continue; }
    await activate(page, remaining[0].id);
    await end.click();
  }

  const nextRound = await snapshot(nexus, page);
  expect(nextRound.eliminated, 'elimination persists across the round boundary').toContain(victim);
  expect(nextRound.activation?.completed ?? [], 'the eliminated unit is not queued to act again')
    .not.toContain(victim);
  expect(health(nextRound, victim), 'the eliminated unit does not recover health at the round boundary').toBe(0);

  nexus.expectNoPageErrors();
});

test('[SIM-002] Save and resume mid-activation preserves action points, health and pending state', async ({ nexus, page }) => {
  await startDemo(nexus, page);

  const initial = await snapshot(nexus, page);
  const attacker = initial.setup.units.find(u => u.teamId === initial.teamOrder[0])!;
  const target = initial.setup.units.find(u => u.teamId === initial.teamOrder[1])!;
  const startingHealth = health(initial, target.id);

  await activate(page, attacker.id);
  await page.locator('summary').filter({ hasText: 'Manual dice entry' }).click();
  await attack(page, target.id);

  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  const paused = await snapshot(nexus, page);

  expect(paused.actions[attacker.id], 'the attack consumed an action').toBeGreaterThanOrEqual(1);
  expect(health(paused, target.id), 'the attack did damage').toBeLessThan(startingHealth);
  expect(paused.activation?.unitIds, 'the activation is recorded as in progress').toContain(attacker.id);

  await page.reload();
  await expect(page.locator('canvas')).toBeVisible();
  await nexus.openPanel('Battle');
  await page.getByText('Demos and saved battles', { exact: true }).click();
  await page.getByRole('button', { name: 'Load saved battle', exact: true }).click();

  const restored = await snapshot(nexus, page);
  expect(restored, 'the whole runtime after reload and load is identical to the saved state').toEqual(paused);

  // Resuming must continue the activation, not restart it or refund anything.
  await page.getByRole('button', { name: 'Resume', exact: true }).click();

  const resumed = await snapshot(nexus, page);
  expect(resumed.actions[attacker.id], 'resuming does not refund the spent action')
    .toBe(paused.actions[attacker.id]);
  expect(health(resumed, target.id), 'resuming does not heal the damaged unit')
    .toBe(health(paused, target.id));
  expect(resumed.round, 'resuming does not advance the round').toBe(paused.round);
  expect(resumed.activation?.unitIds, 'the same activation is still current').toEqual(paused.activation?.unitIds);

  await page.getByRole('button', { name: 'End activation', exact: true }).click();
  const ended = await snapshot(nexus, page);
  expect(ended.activation?.completed, 'the resumed activation can be completed normally')
    .toContain(attacker.id);
  expect(health(ended, target.id), 'ending the activation does not undo the damage')
    .toBe(health(paused, target.id));

  nexus.expectNoPageErrors();
});
