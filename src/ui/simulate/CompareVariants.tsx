import { diceTypes, type VariantValue } from '../../simulation/simulateV2/types';
import { activeSteps, matches, nextValue, spreadFor, validValue, variables } from '../../simulation/simulateV2/variants';
import { useRulesets } from './RulesetsProvider';

export default function CompareVariants() {
  const { setup, rulesets, updateSetup } = useRulesets();
  const ruleset = rulesets.find(r => r.id === setup.rulesetId)!;
  const options = variables(activeSteps(setup.sequence, ruleset.mechanics));
  const { enabled, target, variants } = setup.spread;
  const index = options.findIndex(o => matches(o, target));
  const option = options[index];
  const values = variants.map(v => v.value);
  const apply = (values: VariantValue[]) => updateSetup({ spread: spreadFor(option, values) });
  const warnings = variants.flatMap(({ id, value }, i) => {
    const duplicate = values.indexOf(value);
    return duplicate < i ? [<p className="sim-warning" key={id}>{id} · ⚠ Same value as {variants[duplicate].id}</p>] : [];
  });
  return <section className="sim-compare" tabIndex={-1} aria-label="Compare Variants">
    <div className="sim-line">
      <h2>4 · Compare Variants</h2>
      <button role="switch" aria-label="Compare Variants" aria-checked={enabled} disabled={!option}
        onClick={() => updateSetup({ spread: { ...setup.spread, enabled: !enabled } })}>{enabled ? 'ON' : 'OFF'}</button>
    </div>
    {enabled && option && <>
      <label className="sim-variable">Variable
        <select value={index} onChange={e => updateSetup({ spread: spreadFor(options[Number(e.target.value)]) })}>
          {options.map((o, i) => <option key={i} value={i}>{o.label}</option>)}
        </select>
      </label>
      <div className="sim-tiles">
        {variants.map(({ id, value }, i) => {
          const change = (value: VariantValue) => apply(values.map((v, j) => i === j ? value : v));
          const label = 'Variant ' + id;
          return <div key={id} className="sim-tile">
            <strong>{id}</strong>
            <button aria-label={'Remove variant ' + id} disabled={values.length === 2}
              onClick={() => apply(values.filter((_, j) => i !== j))}>×</button>
            {typeof value === 'string' ? <select aria-label={label} value={value}
              onChange={e => change(e.target.value as typeof value)}>
              {diceTypes.map(d => <option key={d}>{d}</option>)}
            </select> : <input key={option.stepIndex + option.path + values.length} aria-label={label}
              type="number" required form="sim-run-form" defaultValue={value} step={option.integer ? 1 : 'any'}
              min={option.min} max={option.max} onChange={e => {
                if (validValue(option, e.target.valueAsNumber)) change(e.target.valueAsNumber);
              }}/>}
          </div>;
        })}
      </div>
      <p className="variant-error" role="alert">⚠ Enter a valid {option.integer ? 'whole number' : 'number'}{option.min !== undefined && ' of at least ' + option.min}{option.max !== undefined && ' and at most ' + option.max}.</p>
      {warnings}
      <div className="sim-line">
        <small>A = baseline</small>
        <small className={values.length === 5 ? 'sim-warning' : ''}>{values.length}/5 max</small>
        <button disabled={values.length === 5} onClick={() => apply([...values, nextValue(option, values)])}>+ Add Variant</button>
      </div>
    </>}
  </section>;
}
