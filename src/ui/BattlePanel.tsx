import CombatPanel from './CombatPanel';
import {useCombat} from '../state/combat';
import SpatialPanel from './SpatialPanel';
import { useEffect, useRef, useState, useMemo } from 'react';
import { Download, MapPin, Play, RotateCcw, Save, Undo2, Upload, Users } from 'lucide-react';
import { useEditor } from '../state/editor';
import { useBattle } from '../state/battle';
import { Action, NumberField, TextField } from './Controls';
import { readContent } from '../simulation/contentStorage';
import { rosterSummary, profileCost, profileStatBonuses, type ContentDocument } from '../simulation/content';
import {
  parseBattleSetup,
  deploymentReadiness,
  saveBattleSetup,
  serializeBattleSetup,
  setupFromTeams,
  type BattleSetup,
} from '../simulation/deployment';

type SavedSetup = BattleSetup & { name: string; savedAt: string };

const SAVED_SETUPS_KEY = 'nexus.battle.setups.v1';
const sessionNames=new Map<string,string>();

function BattleSetupGuide({hasLibrary,hasTeams,hasSelection}:{hasLibrary:boolean;hasTeams:boolean;hasSelection:boolean}) {
  const openLibrary = () => useEditor.getState().setPanel('content');
  const steps = [
    {label:'Build your library', done:hasLibrary},
    {label:'Choose one or more teams', done:hasSelection},
    {label:'Deploy units on the board', done:false},
    {label:'Configure rules and start', done:false},
  ];
  return <section className="battle-setup-guide" aria-label="Battle setup sequence">
    <div className="section-label">SETUP SEQUENCE</div>
    <ol>{steps.map((step,index)=><li key={step.label} className={step.done?'complete':index===(hasSelection?2:hasLibrary?1:0)?'current':''} aria-current={!step.done&&index===(hasSelection?2:hasLibrary?1:0)?'step':undefined}>
      <span className="battle-step-index" aria-hidden="true">{step.done?'✓':index+1}</span><span>{step.label}</span>
    </li>)}</ol>
    {!hasLibrary && <><p className="hint">Start in the Game library by creating a stat, unit, and team. Your saved content stays available for every battle.</p><Action className="full" onClick={openLibrary}><Users size={15}/>Open game library</Action></>}
    {hasLibrary && !hasTeams && <><p className="hint">Your library has content, but no teams yet. Create a team in the Game library, then return here to select it.</p><Action className="full" onClick={openLibrary}><Users size={15}/>Manage teams in library</Action></>}
    {hasTeams && !hasSelection && <p className="hint">Select at least one team below to unlock battle setup.</p>}
  </section>;
}

function clone<T>(value: T): T {
  return structuredClone(value);
}

function readSavedSetups(): SavedSetup[] {
  try {
    const raw = localStorage.getItem(SAVED_SETUPS_KEY);
    if (!raw) return [];
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return value.flatMap(item => {
      try {
        if (!item || typeof item !== 'object') return [];
        const source = item as Record<string, unknown>;
        const setup = parseBattleSetup(JSON.stringify(source));
        return [{ ...setup, name: typeof source.name === 'string' ? source.name : 'Saved battle', savedAt: typeof source.savedAt === 'string' ? source.savedAt : '' }];
      } catch { return []; }
    });
  } catch { return []; }
}

function persistSavedSetups(setups: SavedSetup[]): void {
  localStorage.setItem(SAVED_SETUPS_KEY, JSON.stringify(setups.slice(0, 40)));
}

function exportSetup(setup: BattleSetup, name: string): void {
  const raw = serializeBattleSetup(setup);
  const url = URL.createObjectURL(new Blob([raw], { type: 'application/json' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${name.trim().replace(/[^\w-]+/g, '-').toLowerCase() || 'battle-setup'}.json`;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function BattlePanel() {
  const board = useEditor(s => s.board);
  const battle = useBattle();
  const runtime=useCombat(s=>s.runtime);
  const [library, setLibrary] = useState<ContentDocument | null>(null);
  const [teamIds, setTeamIds] = useState<string[]>([]);
  const [battleName, setBattleName] = useState(()=>{const id=useBattle.getState().setup?.id;return id?(sessionNames.get(id)??readSavedSetups().find(s=>s.id===id)?.name??'Untitled battle'):'Untitled battle';});
  const [savedSetups, setSavedSetups] = useState<SavedSetup[]>([]);
  const [savedId, setSavedId] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const importInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setSavedSetups(readSavedSetups());
    let mounted = true;
    readContent().then(value => { if (mounted) { setLibrary(value); setTeamIds(value.teams.slice(0, 2).map(team => team.id)); } }).catch(reason => { if (mounted) setError((reason as Error).message); });
    return () => { mounted = false; };
  }, []);

  const setup = battle.setup;
  const units = setup?.units ?? [];
  const active = battle.active && !!setup;
  const currentId = battle.selectedId;
  const current = units.find(unit => unit.id === currentId) ?? null;
  const placed = units.filter(unit => unit.position !== null).length;
  const reserve = units.length - placed;
  const teams = library?.teams ?? [];
  const readiness = useMemo(() => active && setup ? deploymentReadiness(setup) : [], [active, setup]);
  const rosterErrors = library ? teams.filter(t => teamIds.includes(t.id)).flatMap(t => rosterSummary(library,t).errors.map(e => `${t.name}: ${e}`)) : [];
  const squadName = (unit: typeof units[number]) => setup?.content.teams.find(t => t.id === unit.teamId)?.squads?.find(s => s.id === unit.squadId)?.name;
  const factionColor = (unit: typeof units[number]) => setup?.content.factions?.find(f => f.id === unit.profileSnapshot.factionId)?.color ?? unit.color;

  const selectUnit = (id: string) => { battle.select(id); };
  const resetEditorForBattle = () => useEditor.setState({ mode: 'select', selected: [], elementParent: null });
  const begin = () => {
    if (!library) { setError('Game library is still loading.'); return; }
    if (!teamIds.length) { setError('Choose at least one team to begin setup.'); return; }
    setError(''); setMessage('');
    try {
      const next = setupFromTeams(clone(board), clone(library), teamIds);
      resetEditorForBattle();
      battle.begin(next.board, next.content, next.teamIds);
      const result = useBattle.getState();
      if (result.active&&result.setup){sessionNames.set(result.setup.id,battleName);setMessage('Setup ready. Select a unit, then arm placement on the board.');}
      else setError(result.message);
    } catch (reason) { setError((reason as Error).message); }
  };

  const save = () => {
    if (!setup) return;
    try {
      const next = clone(setup);
      saveBattleSetup(next);
      const record: SavedSetup = { ...next, name: battleName.trim() || 'Untitled battle', savedAt: new Date().toISOString() };
      const all = [record, ...savedSetups.filter(item => item.id !== record.id)];
      persistSavedSetups(all); setSavedSetups(all); setSavedId(record.id); setMessage('Battle setup saved with its board and live unit state.');
      battle.save();
    } catch (reason) { setError((reason as Error).message); }
  };

  const restore = (record: SavedSetup) => {
    setBusy(true); setError(''); setMessage('');
    try {
      useEditor.getState().load(clone(record.board));
      resetEditorForBattle();
      battle.resume(clone(record));
      sessionNames.set(record.id,record.name);setBattleName(record.name); setTeamIds([...record.teamIds]); setSavedId(record.id); setMessage('Saved setup restored.');
    } catch (reason) { setError((reason as Error).message); }
    finally { setBusy(false); }
  };

  const importFile = async (file: File) => {
    setBusy(true); setError(''); setMessage('');
    try {
      if (file.size > 5_000_000) throw Error('Choose a setup file under 5 MB.');
      const imported = parseBattleSetup(await file.text());
      const record: SavedSetup = { ...imported, name: 'Imported battle', savedAt: new Date().toISOString() };
      const all = [record, ...savedSetups.filter(item => item.id !== record.id)];
      persistSavedSetups(all); setSavedSetups(all); restore(record);
    } catch (reason) { setError((reason as Error).message); }
    finally { setBusy(false); if (importInput.current) importInput.current.value = ''; }
  };

  const resumeCurrent = () => {
    if (!setup) return;
    useEditor.getState().load(clone(setup.board));
    resetEditorForBattle();
    battle.resume(clone(setup));
    setMessage('Deployment resumed.');
  };

  if(active&&runtime&&battle.interactionLocked)return <CombatPanel/>;
  if (active && setup) return <>
    <section className="battle-setup-guide" aria-label="Deployment next step"><div className="section-label">{reserve ? 'DEPLOY YOUR UNITS' : 'CONFIGURE YOUR BATTLE'}</div><p className="hint">{reserve ? `${reserve} of ${units.length} units remain in reserve. Select a unit from the roster, click Arm placement, then click a legal position on the board.` : 'All units are placed. Review deployment readiness, then choose your battle rules below and click Start battle.'}</p><p className="hint">Use the red Back to board editor button on the board to leave setup.</p></section>
    <div className="property-line"><span>Battle</span><b>{battleName}</b></div>
    <div className="field-grid"><div className="property-line"><span>Placed</span><b>{placed.toString().padStart(2, '0')}</b></div><div className="property-line"><span>Reserve</span><b>{reserve.toString().padStart(2, '0')}</b></div></div>
    <details className="mechanic-result" aria-label="Deployment readiness"><summary>Deployment readiness · {readiness.length ? `${readiness.length} to check` : 'Ready'}</summary>{readiness.length ? <ul>{readiness.map((issue,i)=><li className="hint" key={i}>{issue}</li>)}</ul> : <p className="hint">All models are placed and configured squad coherency checks pass.</p>}<p className="hint">Coherency uses connected squad members within the configured distance. This is a setup check; turn and combat rules come later.</p></details>
    <div className="section-label">ROSTER</div>
    <div className="entity-list">{units.length === 0 && <p className="hint">No units in this setup.</p>}{units.map(unit => <button key={unit.id} className={currentId === unit.id ? 'selected' : ''} onClick={() => selectUnit(unit.id)}><span className="color-dot" style={{ background: factionColor(unit) }}/><span>{setup.content.teams.find(team => team.id === unit.teamId)?.name ?? unit.teamId}<small>{unit.profileSnapshot.name}{squadName(unit) ? ` / ${squadName(unit)}` : ''} · {unit.position ? `Placed · ${unit.position.x}, ${unit.position.y}″` : 'Reserve'}</small></span><MapPin size={13}/></button>)}</div>
    {current && <section className="mechanic-result" aria-label="Selected unit"><div className="section-label">SELECTED UNIT</div><h3>{current.profileSnapshot.name}</h3>
      <div className="property-line"><span>Base</span><b>{current.baseShape==='rectangle' ? `${current.baseDiameter} × ${current.baseDepth ?? current.baseDiameter}″` : `Ø ${current.baseDiameter}″`}</b></div>
      {squadName(current)&&<div className="property-line"><span>Squad</span><b>{squadName(current)}</b></div>}
      <NumberField label="Live facing" value={current.facing??0} min={0} max={359} suffix="°" onChange={degrees=>battle.updateFacing(current.id,degrees)}/>
      <Action className="full" onClick={()=>battle.updateFacing(current.id,((current.facing??0)+90)%360)}><RotateCcw size={14}/>Rotate unit 90°</Action>
      <details><summary>Equipped profile · {profileCost(setup.content,current.profileSnapshot)} points</summary>{(current.profileSnapshot.loadout??[]).map((entry,i)=><p className="hint" key={i}>{entry.quantity} × {setup.content.equipment?.find(e=>e.id===entry.equipmentId)?.name??'Missing item'}</p>)}{Object.entries(profileStatBonuses(setup.content,current.profileSnapshot)).filter(([,bonus])=>bonus!==0).map(([id,bonus])=><p className="hint" key={id}>{setup.content.stats.find(s=>s.id===id)?.name??'Stat'}: {bonus>=0?'+':''}{bonus} equipped bonus</p>)}</details>
      {Object.entries(current.stats).map(([statId, value]) => { const definition = setup.content.stats.find(stat => stat.id === statId); return <NumberField key={statId} label={definition?.name ?? statId} value={value} min={definition?.min ?? 0} max={definition?.max ?? 120} onChange={next => battle.updateStats(current.id, { [statId]: next })}/>; }) }<Action className="primary full" onClick={() => { battle.arm(current.id); setMessage('Placement armed. Click the board to place this unit.'); }}><MapPin size={15}/>Arm placement</Action>{current.position && <Action className="full" onClick={() => { battle.removePosition(current.id); battle.select(current.id); }}><Undo2 size={14}/>Return to reserve</Action>}</section>}
    <CombatPanel/>
    <details><summary>Advanced movement and terrain checks</summary><SpatialPanel/></details>
    <div className="divider"/><div className="button-pair"><Action onClick={save}><Save size={14}/>Save setup</Action><Action onClick={() => exportSetup(setup, battleName)}><Download size={14}/>Export</Action></div>

    {message && <p className="hint" role="status">{message}</p>}<p className="hint">{battle.message}</p>{error && <p className="hazard-note" role="alert">{error}</p>}
  </>;

  return <>
    <BattleSetupGuide hasLibrary={Boolean(library?.profiles.length || library?.teams.length)} hasTeams={teams.length > 0} hasSelection={teamIds.length > 0}/>
    <p className="hint">Choose saved teams, then begin deployment on the board already open in the editor.</p>
    {teams.length > 0 ? <><div className="section-label">TEAMS / CHOOSE ONE OR MORE</div><div className="entity-list">{teams.map(team => <button key={team.id} className={teamIds.includes(team.id) ? 'selected' : ''} aria-pressed={teamIds.includes(team.id)} onClick={() => setTeamIds(current => current.includes(team.id) ? current.filter(id => id !== team.id) : [...current, team.id])}><Users size={16}/><span>{team.name}<small>{team.units.reduce((total, member) => total + member.quantity, 0)} units · {library ? rosterSummary(library,team).points : 0} points{team.pointLimit!==undefined?` / ${team.pointLimit}`:""}</small></span></button>)}</div></> : <p className="hint">Create teams in the Game library first.</p>}
    {rosterErrors.length>0&&<div className="hazard-note" aria-label="Roster issues">{rosterErrors.map((issue,i)=><p key={i}>{issue}</p>)}</div>}
    <TextField label="Battle name" value={battleName} onChange={setBattleName}/>
    <Action className="primary full" disabled={!library || !teamIds.length || rosterErrors.length>0} onClick={begin}><Play size={15}/>Begin setup</Action>
    {(!library || !teamIds.length || rosterErrors.length>0)&&<p className="hint">{rosterErrors.length?'Resolve the roster issues above to begin.':teams.length?'Select at least one team above to begin.':'Create a team in the Game library to begin.'}</p>}
    {battle.setup && <Action className="full" disabled={busy} onClick={resumeCurrent}><RotateCcw size={14}/>Resume current setup</Action>}
    <CombatPanel/>
    <div className="divider"/><div className="section-label">SAVED SETUPS</div>
    {savedSetups.length > 0 ? <><label className="field"><span>Saved battle</span><select aria-label="Saved battle" value={savedId} onChange={event => setSavedId(event.target.value)}><option value="">Choose a setup</option>{savedSetups.map(record => <option key={record.id} value={record.id}>{record.name}</option>)}</select></label><Action className="full" disabled={!savedId || busy} onClick={() => { const record = savedSetups.find(item => item.id === savedId); if (record) restore(record); }}><Save size={14}/>Restore saved setup</Action></> : <p className="hint">Saved setups appear here after you save a deployment.</p>}
    <div className="button-pair"><Action onClick={() => { const record = savedSetups.find(item => item.id === savedId); if (record) exportSetup(record, record.name); }} disabled={!savedId}><Download size={14}/>Export</Action><Action onClick={() => importInput.current?.click()}><Upload size={14}/>Import</Action></div>
    <input ref={importInput} className="sr-only" type="file" accept=".json,application/json" aria-label="Import battle setup" onChange={event => { const file = event.target.files?.[0]; if (file) void importFile(file); }}/>
    {message && <p className="hint" role="status">{message}</p>}{error && <p className="hazard-note" role="alert">{error}</p>}
  </>;
}
