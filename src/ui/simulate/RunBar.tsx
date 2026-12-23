import { Play } from 'lucide-react';
import { useRulesets } from './RulesetsProvider';

export interface Progress { done: number; total: number }
export default function RunBar({ progress, hint, cancel, run, partial, failure }: {
  partial?: { completed: number; total: number }; failure: string;
  progress?: Progress; hint?: string; cancel: () => void; run: () => void;
}) {
  const { setup, updateSetup } = useRulesets();
  const { spread, runsPerVariant: runs } = setup;
  const count = spread.variants.length;
  const format = (n: number) => n.toLocaleString('en-US');
  return <footer className="sim-run">
    {progress ? <>
      <div className="sim-line"><strong>Running… {progress.done}/{progress.total}</strong>
        <button autoFocus onClick={cancel}>Cancel</button></div>
      <progress role="progressbar" aria-label="Simulation progress" max={progress.total} value={progress.done}/>
    </> : <form id="sim-run-form" onSubmit={e => { e.preventDefault(); if (!hint) run(); }}>
      {partial && <button type="button" onClick={() => { location.hash = 'simulate/report'; }}>
        Stopped at {partial.completed}/{partial.total} · View partial report
      </button>}
      {failure && <p role="alert">{failure}</p>}
      {hint && <p id="sim-run-hint">{hint}</p>}
      <div className="sim-line" role="group" aria-label="Simulations per variant">
        <span>Simulations</span>
        {([10, 100, 1000] as const).map(n => <button type="button" key={n}
          aria-pressed={n === runs} onClick={() => updateSetup({ runsPerVariant: n })}>{format(n)}</button>)}
      </div>
      <button className="sim-start" disabled={!!hint} aria-describedby={hint ? 'sim-run-hint' : undefined}>
        <Play size={15} fill="currentColor" aria-hidden="true"/> {failure ? 'Try again' : 'Run'} {hint ? 'simulations' : spread.enabled
          ? `${count} × ${format(runs)} = ${format(count * runs)}` : format(runs)}
      </button>
    </form>}
  </footer>;
}
