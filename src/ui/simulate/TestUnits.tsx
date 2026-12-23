import { useRulesets, useRulesetsDrawer } from './RulesetsProvider';

export default function TestUnits() {
  const { setup } = useRulesets();
  const drawer = useRulesetsDrawer();
  return <section className="sim-roster">
    <div className="sim-line"><h2>5 · Test Units</h2>
      <button onClick={() => drawer.open('units', setup.rulesetId)}>Edit in Ruleset</button>
    </div>
    {(['A', 'B'] as const).map(team => {
      const units = setup.testUnits.filter(u => u.team === team);
      const count = units.reduce((n, u) => n + u.count, 0);
      return <div className="sim-roster-row" key={team} data-team={team}>
        <strong>Team {team}</strong>
        {Array.from({ length: Math.min(count, 3) }, (_, i) => <b key={i}>{i + 1}</b>)}
        {count > 3 && <small>…{count}</small>}
        <div>{units.length ? units.map(u => <span key={u.id} title={u.name}>{u.count}× {u.name}</span>) : 'No units'}</div>
      </div>;
    })}
  </section>;
}
