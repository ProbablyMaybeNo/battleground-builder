import { useState } from 'react';
import type { RulesPack } from '../simulation/rulesPacks';
import { SETTLEMENTS_STATS } from '../simulation/settlementsContent';
import { readRoster, ROSTER_GRADES, saveRoster, settlementsRosterIssues, type SettlementsRoster, type SettlementsRosterEntry } from '../simulation/settlementsRoster';
import { Action, NumberField, TextField } from './Controls';
import FormError from './FormError';

function fighter(grade: string, name: string): SettlementsRosterEntry {
  return { id: crypto.randomUUID(), name, grade, selections: [], stats: Object.fromEntries(SETTLEMENTS_STATS.map(stat => [stat, 0])) };
}

export default function SettlementsCrewBuilder({ pack }: {pack: RulesPack}) {
  const [roster, setRoster] = useState<SettlementsRoster>(() => {
    try { const saved = readRoster(pack); if (saved) return saved; } catch { /* Open a fresh local draft. */ }
    return { rating:750, crews:[{name:'Crew A',fighters:[fighter('V2-033','Leader A')]},{name:'Crew B',fighters:[fighter('V2-033','Leader B')]}] };
  });
  const [side, setSide] = useState(0);
  const [selected, setSelected] = useState('');
  const [category, setCategory] = useState('Weapon');
  const [item, setItem] = useState('');
  const [error, setError] = useState(''), [saved, setSaved] = useState(false);
  const crew = roster.crews[side];
  const current = crew.fighters.find(model => model.id === selected) ?? crew.fighters[0];
  const issues = current ? settlementsRosterIssues(pack, current) : [];
  function changeCrew(next: typeof crew) {
    setRoster({ ...roster, crews: roster.crews.map((entry, index) => index === side ? next : entry) });
    setSaved(false); setError('');
  }
  function changeFighter(patch: Partial<SettlementsRosterEntry>) {
    changeCrew({ ...crew, fighters: crew.fighters.map(entry => entry.id === current.id ? { ...entry, ...patch } : entry) });
  }
  return <details><summary>Settlements · Crew builder</summary>
    <NumberField label="Agreed Crew Rating" value={roster.rating} max={10000} onChange={rating => { setRoster({...roster,rating}); setSaved(false); }}/>
    <div className="button-pair">{roster.crews.map((entry,index) => <button className="action" key={index} aria-pressed={side === index} onClick={() => { setSide(index); setSelected(''); }}>{entry.name}</button>)}</div>
    <TextField label="Crew name" value={crew.name} onChange={name => changeCrew({...crew,name})}/>
    <label className="field"><span>Fighter</span><select value={current?.id ?? ''} onChange={e => setSelected(e.target.value)}>
      {!current && <option value="">No fighters</option>}{crew.fighters.map(entry => <option key={entry.id} value={entry.id}>{entry.name}</option>)}</select></label>
    <div className="button-pair"><Action disabled={crew.fighters.length >= 50} onClick={() => {
      const added = fighter('V2-031',`Fighter ${crew.fighters.length + 1}`);
      changeCrew({...crew,fighters:[...crew.fighters,added]}); setSelected(added.id);
    }}>Add fighter</Action><Action disabled={!current} onClick={() => changeCrew({...crew,fighters:crew.fighters.filter(entry => entry.id !== current.id)})}>Remove fighter</Action></div>
    {current && <div className="mechanic-result">
      <TextField label="Fighter name" value={current.name} onChange={name => changeFighter({name})}/>
      <label className="field"><span>Training grade</span><select value={current.grade} onChange={e => changeFighter({grade:e.target.value})}>{ROSTER_GRADES.map(grade => <option key={grade.id} value={grade.id}>{grade.name}</option>)}</select></label>
      <div className="field-grid">{SETTLEMENTS_STATS.map(stat => <NumberField key={`${current.id}-${stat}`} label={stat.toUpperCase()} value={current.stats[stat]} max={6} onChange={value => changeFighter({stats:{...current.stats,[stat]:value}})}/>)}</div>
      <label className="field"><span>Gear and skill type</span><select value={category} onChange={e => { setCategory(e.target.value); setItem(''); }}>{['Weapon','Equipment','Armour','Skill','Deployable'].map(kind => <option key={kind}>{kind}</option>)}</select></label>
      <label className="field"><span>Catalogue entry</span><select value={item} onChange={e => setItem(e.target.value)}><option value="">Choose</option>{pack.cards.filter(card => card.kind === category && card.id !== 'V2-283').map(card => <option key={card.id} value={card.id}>{card.name}{typeof card.profile.credits === 'number' ? ` · ${card.profile.credits} Cr` : ''}</option>)}</select></label>
      <Action disabled={!item} onClick={() => changeFighter({selections:[...current.selections,item]})}>Equip entry</Action>
      {current.selections.map((id,index) => <div className="property-line" key={`${id}-${index}`}><span>{pack.cards.find(card => card.id === id)?.name ?? id}</span><Action onClick={() => changeFighter({selections:current.selections.filter((_,offset) => index !== offset)})}>Remove</Action></div>)}
      {issues.length > 0 && <ul>{issues.map(issue => <li key={issue}>{issue}</li>)}</ul>}
    </div>}
    <Action onClick={() => { try { saveRoster(pack,roster); setError(''); setSaved(true); } catch (reason) { setError((reason as Error).message); } }}>Save both crews</Action>
    <FormError message={error}/>{saved && <p role="status">Crews saved. Deploy them from the Settlements Battle section.</p>}
  </details>;
}
