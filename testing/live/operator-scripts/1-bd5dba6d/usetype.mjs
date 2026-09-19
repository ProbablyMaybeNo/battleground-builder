const L = ctx.live, P = ctx.live.page, h = ctx.h;
const out = { steps: [] };
const colours = () => P.evaluate(() => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  return {
    typeColour: b.types && b.types.barrier ? b.types.barrier.color : null,
    barriers: b.structures.filter(s => s.type === 'barrier').map(s => ({ name: s.name, colour: s.color ?? null })),
    notice: document.querySelector('.status-notice')?.textContent ?? null,
  };
});
// Record exactly what the inspector offers, so a missing control is distinguishable
// from a control I simply failed to reveal.
const inspectorControls = () => P.evaluate(() => {
  const insp = document.querySelector('.inspector');
  if (!insp) return { present: false };
  return {
    present: true,
    title: insp.querySelector('h3, strong')?.textContent?.trim() ?? null,
    details: [...insp.querySelectorAll('details')].map(d => ({ title: (d.querySelector('summary')?.textContent || '').trim().slice(0, 30), open: d.open })),
    buttons: [...insp.querySelectorAll('button')].map(b => (b.textContent || '').replace(/\s+/g, ' ').trim()).filter(Boolean),
    colourInputs: insp.querySelectorAll('input[type=color]').length,
  };
});

let r = await L.step('Select Barrier 01 and expand Dimensions and appearance', 'The inspector shows the colour controls for the overridden barrier', async p => {
  await h.ensurePanel('Structures panel');
  const onBoard = p.locator('aside[id^="workspace-panel-"] button').filter({ hasText: 'On board' }).first();
  if (await onBoard.count()) { await L.click(onBoard); await p.waitForTimeout(300); }
  const row = p.locator('aside[id^="workspace-panel-"] button').filter({ hasText: 'Barrier 01' }).first();
  await L.click(row);
  await p.waitForTimeout(400);
  const open = await p.evaluate(() => {
    const d = [...document.querySelectorAll('.inspector details')].find(x => /Dimensions/.test(x.querySelector('summary')?.textContent || ''));
    return d ? d.open : null;
  });
  if (open === false) {
    await L.click(p.locator('.inspector summary').filter({ hasText: 'Dimensions' }).first());
    await p.waitForTimeout(350);
  }
});
let ctrl = await inspectorControls();
let c = await colours();
L.observe('Inspector for Barrier 01: title "' + ctrl.title + '", disclosures ' + JSON.stringify(ctrl.details) + ', colour inputs ' + ctrl.colourInputs + ', buttons ' + JSON.stringify(ctrl.buttons) + '. Stored barrier colours ' + JSON.stringify(c.barriers) + '.');
out.steps.push({ label: 'Inspector controls', shot: r.screenshot, controls: ctrl, colours: c });

const useType = P.getByRole('button', { name: 'Use type color', exact: true });
const pf = await h.probe(useType);
out.useTypeProbe = pf;

if (pf.count === 1 && pf.visible) {
  r = await L.step('Click Use type color on the overridden barrier', 'The custom override is dropped and the barrier follows the shared colour', async p => {
    await L.click(useType);
    await p.waitForTimeout(600);
  });
  c = await colours();
  L.observe('After clicking Use type color: barriers ' + JSON.stringify(c.barriers) + '; shared type colour ' + c.typeColour + '; notice "' + c.notice + '".');
  out.steps.push({ label: 'Use type colour clicked', shot: r.screenshot, colours: c });

  r = await L.step('Undo the Use type color change', 'The custom colour returns', async p => {
    await L.click(p.getByRole('button', { name: 'Undo', exact: true }));
    await p.waitForTimeout(500);
  });
  c = await colours();
  L.observe('After undo: barriers ' + JSON.stringify(c.barriers) + '; notice "' + c.notice + '".');
  out.steps.push({ label: 'Undo use type colour', shot: r.screenshot, colours: c });
} else {
  out.useTypeMissing = true;
}

out.final = await colours();
out.diagnostics = L.active.errors;
return out;
