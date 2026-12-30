import { ArrowDown, ArrowUp, X } from 'lucide-react';
import { useRef, useState, type ReactNode } from 'react';
import type { TestSequenceStep } from '../../simulation/simulateV2/types';
import { useRulesets, useRulesetsDrawer } from './RulesetsProvider';
import { diceSummary, effectSummary, triggerSummary } from './summaries';

// `inline` opens in the flow instead of floating, for short notes that must not cover the controls below.
function Picker({ label, inline, children }: { label: string; inline?: boolean; children: ReactNode }) {
  const [show, setShow] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  function close() { setShow(false); button.current?.focus(); }
  return <div className="sim-picker" onBlur={e => {
    if (!e.currentTarget.contains(e.relatedTarget)) setShow(false);
  }} onKeyDown={e => {
    if (e.key === 'Escape') close();
    if (!['ArrowDown', 'ArrowUp'].includes(e.key)) return;
    e.preventDefault();
    if (!show) { setShow(true); return; }
    const choices = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('.sim-options :is(button,input)'));
    const i = choices.indexOf(document.activeElement as HTMLElement);
    choices[(i + (e.key === 'ArrowDown' ? 1 : -1) + choices.length) % choices.length]?.focus();
  }}>
    <button ref={button} aria-expanded={show} onClick={() => setShow(!show)}>{label}</button>
    {show && <div className={inline ? 'sim-options sim-options-inline' : 'sim-options'} role="group" aria-label={label} onClick={e => {
      if ((e.target as Element).closest('button')) close();
    }}>{children}</div>}
  </div>;
}

export default function TestSequence() {
  const { setup, rulesets, storageOk, updateSetup } = useRulesets();
  const drawer = useRulesetsDrawer();
  const { sequence, spread } = setup;
  const ruleset = rulesets.find(r => r.id === setup.rulesetId)!;
  function change(next: TestSequenceStep[]) {
    const target = spread.target;
    const index = target ? next.indexOf(sequence[target.stepIndex]) : -1;
    updateSetup({ sequence: next, spread: { ...spread, target: target && index >= 0 ? { ...target, stepIndex: index } : null } });
  }
  function move(i: number, to: number) {
    const next = [...sequence];
    [next[i], next[to]] = [next[to], next[i]];
    change(next);
    requestAnimationFrame(() => document.getElementById('sim-step-' + to)?.focus());
  }
  return <section className="sim-sequence" aria-labelledby="sim-sequence-title">
    <div className="sim-line"><h2 id="sim-sequence-title">3 · Test Sequence</h2>
      <small>{sequence.length} {sequence.length === 1 ? 'step' : 'steps'}</small></div>
    {!storageOk && <p role="alert">⚠ Changes will only last until reload.</p>}
    {!sequence.length && <p>Choose a mechanic to start. Chain steps to test what happens after a pass.</p>}
    <ol>{sequence.map((step, i) => {
      const m = ruleset.mechanics.find(m => m.id === step.mechanicId)!;
      const ids = step.activeModifierIds;
      function toggle(id: string) {
        const activeModifierIds = ids.includes(id) ? ids.filter(other => other !== id) : [...ids, id];
        updateSetup({ sequence: sequence.map(s => s === step ? { ...s, activeModifierIds } : s) });
      }
      return <li key={i} id={'sim-step-' + i} tabIndex={-1}>
        {i > 0 && <small className="sim-link">↓ if pass</small>}
        <div className="sim-step">
          <b>{i + 1}</b>
          <div className="sim-description">
            <strong title={m.name}>{m.name}</strong>
            <small title={diceSummary(m)}>{diceSummary(m)}</small>
          </div>
          <button aria-label={'Move up step ' + (i + 1)} disabled={!i} onClick={() => move(i, i - 1)}><ArrowUp size={15}/></button>
          <button aria-label={'Move down step ' + (i + 1)} disabled={i === sequence.length - 1} onClick={() => move(i, i + 1)}><ArrowDown size={15}/></button>
          <button aria-label={'Remove step ' + (i + 1)}
            onClick={() => change(sequence.filter(s => s !== step))}><X size={15}/></button>
        </div>
        <div className="sim-mods" data-empty={!m.modifiers.length}>
          {m.modifiers.filter(mod => ids.includes(mod.id)).map(mod =>
            <button key={mod.id} title={triggerSummary(mod.trigger)} onClick={() => toggle(mod.id)}>
              {mod.label} {effectSummary(mod)} ×
            </button>)}
          <Picker label="+ Mod" inline={!m.modifiers.length}>
            {!m.modifiers.length && <>
              <p>No modifiers yet.</p>
              <button onClick={() => {
                // The drawer restores focus to a node that may have re-rendered, so hand it back to this step's + Mod.
                drawer.dialog.current?.addEventListener('close', () => requestAnimationFrame(() => {
                  const step = document.getElementById('sim-step-' + i);
                  (step?.querySelector<HTMLElement>('.sim-picker > button') ?? step)?.focus();
                }), { once: true });
                drawer.open('edit_mechanic', ruleset.id, m.id);
              }}>Add modifier in Rulesets</button>
            </>}
            {m.modifiers.map(mod => <label key={mod.id}>
              <input type="checkbox" checked={ids.includes(mod.id)} onChange={() => toggle(mod.id)}/>
              {[mod.label, effectSummary(mod), triggerSummary(mod.trigger)].filter(Boolean).join(' · ')}
            </label>)}
          </Picker>
        </div>
      </li>;
    })}</ol>
    <div className="sim-actions">
      {ruleset.mechanics.length > 0 && <Picker label="+ Add Next Step">
        {ruleset.mechanics.map(m => <button key={m.id} onClick={() => change([...sequence,
          { mechanicId: m.id, activeModifierIds: m.modifiers.map(mod => mod.id), onPass: 'stop' }])}>{m.name}</button>)}
      </Picker>}
      <button onClick={() => drawer.open('new', ruleset.id)}>+ New Mechanic</button>
    </div>
  </section>;
}
