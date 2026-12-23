import { useEffect, useRef } from 'react';
import { matches, variables } from '../../simulation/simulateV2/variants';
import { useRulesets } from './RulesetsProvider';

const percent = (n: number) => (n * 100).toFixed(1) + '%';

export default function ReportSummary() {
  const { last, resultSaved } = useRulesets();
  const comparison = last?.setup.spread.enabled
    ? variables(last.mechanics).find(o => matches(o, last.setup.spread.target)) : undefined;
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, []);
  return <section className="sim-report">
    <header><h1 ref={heading} tabIndex={-1}>Balance Report</h1>
      <button onClick={() => { location.hash = 'simulate'; }}>Back to Setup</button></header>
    {!last ? <p>Run a Mechanic Test to see the results here.</p> : <>
      {!resultSaved && <p role="alert">⚠ Browser storage unavailable. This report will only last until reload.</p>}
      <p>{last.board.name} · {last.variants.length * last.setup.runsPerVariant} runs · {last.mechanics.map(m => m.name).join(' → ')}</p>
      {comparison && <p>Comparing {comparison.label} · A is the baseline</p>}
      <p className="sim-callout">{last.callout}</p>
      <div className="sim-results">
        {last.variants.map(v => <article key={v.id}>
          <h2>Variant {v.id} · {v.value}</h2>
          <strong>{percent(v.passRate)}</strong> passed
          <table>
            <caption>Step funnel · {v.attempts} attacks</caption>
            <thead><tr><th>Step</th><th>Passes</th><th>Rate</th></tr></thead>
            <tbody>{v.funnel.map(f => <tr key={f.stepIndex}><th>{f.label}</th>
              <td>{f.passes}</td><td>{percent(f.passRate)}</td></tr>)}</tbody>
            <tfoot><tr><th colSpan={2}>Net Outcome</th><td>{percent(v.netOutcomeRate)}</td></tr></tfoot>
          </table>
        </article>)}
      </div>
    </>}
  </section>;
}
