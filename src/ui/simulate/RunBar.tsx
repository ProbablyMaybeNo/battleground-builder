import { Play } from 'lucide-react';
import { useRulesets } from './RulesetsProvider';

export interface Progress { done: number; total: number }
export default function RunBar({ progress, hint, cancel, run, partial, failure }: {
  partial?: { completed: number; total: number }; failure: string;
  progress?: Progress; hint?: string; cancel: () => void; run: () => void;
}) {
  const { setup, updateSetup, mode, skirmishSetup, updateSkirmishSetup } = useRulesets();
  const skirmish = mode === 'full_skirmish';
  const { spread, runsPerVariant: runs } = setup;
  const count = spread.variants.length;
  const format = (n: number) => n.toLocaleString('en-US');
  const quantity = !failure && (hint || (runs === 100 && !spread.enabled)) ? 'simulations' : spread.enabled
    ? `${count} × ${format(runs)} = ${format(count * runs)}` : format(runs);
  const action = skirmish ? `Run ${format(skirmishSetup.matches)} Matches` : `${failure ? 'Try again' : 'Run'} ${quantity}`;
  return <footer className={skirmish ? 'sim-run sk-run' : 'sim-run'}>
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
      <div className="sim-line" role="group" aria-label={skirmish ? 'Matches' : 'Simulations per variant'}>
        <span>{skirmish ? 'Matches' : 'Simulations'}</span>
        {([10, 100, 1000] as const).map(n => <button type="button" key={n}
          aria-pressed={n === (skirmish ? skirmishSetup.matches : runs)}
          onClick={() => skirmish ? updateSkirmishSetup({ matches: n }) : updateSetup({ runsPerVariant: n })}>{format(n)}</button>)}
      </div>
      <button className="sim-start" disabled={!!hint} aria-describedby={hint ? 'sim-run-hint' : undefined}>
        <Play size={15} fill="currentColor" aria-hidden="true"/> {action}
      </button>
    </form>}
  </footer>;
}
