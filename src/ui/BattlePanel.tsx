import BoardCheck from './BoardCheck';
import CombatPanel from './CombatPanel';
import SettlementsBattlePanel, { SettlementsControls, SettlementsDeploymentControls } from './SettlementsBattlePanel';
import { guidedDeploymentTurn } from '../simulation/settlementsDeployment';
import FormError from './FormError';
import { useSettlementsBattle } from '../state/settlementsBattle';
import { useRulesPacks } from '../state/rulesPacks';
import { GenericPackBattle, StartPackBattle } from './GenericPackBattle';
import {useCombat} from '../state/combat';
import SpatialPanel from './SpatialPanel';
import { useEffect, useRef, useState, useMemo } from 'react';
import { Download, MapPin, Play, RotateCcw, Save, Undo2, Upload, Users } from 'lucide-react';
import { useEditor } from '../state/editor';
import { useBattle } from '../state/battle';
import { Action, NumberField, TextField } from './Controls';
import AccountSaveAction from '../account/AccountSaveAction';
import type {SavedItem} from '../account/cloudSaves';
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

function BattleSetupGuide({hasLibrary,hasTeams}:{hasLibrary:boolean;hasTeams:boolean}) {
  const openLibrary = () => useEditor.getState().setWorkspace('library');
  if(hasTeams)return null;
  return <section className="battle-setup-guide" aria-label="Battle setup sequence">
    <p className="hint">{hasLibrary?'Create a team in your library to begin.':'Create a unit profile and team in your library to begin.'}</p>
    <Action className="full" onClick={openLibrary}><Users size={15}/>{hasLibrary?'Manage teams in library':'Open game library'}</Action>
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
  const [setupView,setSetupView]=useState<'deploy'|'rules'>('deploy');
  const viewNavigation=useRef<HTMLElement>(null);
  useEffect(()=>{viewNavigation.current?.closest('.panel-content')?.scrollTo(0,0);},[setupView]);
  const board = useEditor(s => s.board);
  const battle = useBattle();
  const runtime=useCombat(s=>s.runtime);
  const settlements = useSettlementsBattle();
  const packs = useRulesPacks(state => state.packs);
  const settlementsPacks = packs.filter(pack => pack.runtime === 'settlements');
  const otherSystems = [...new Set(packs.filter(pack => pack.runtime === 'generic').map(pack => pack.id))];
  useEffect(()=>{if(battle.interactionLocked)document.querySelector('.workspace-battle .panel-content')?.scrollTo(0,0);},[battle.interactionLocked]);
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
  const packRef = setup?.rulesPack;
  const deploymentPack = packRef && packs.find(pack => pack.id===packRef.id&&pack.revision===packRef.revision&&pack.sourceHash===packRef.sourceHash);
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
      persistSavedSetups(all); setSavedSetups(all); setSavedId(record.id); setMessage('Battle setup kept in this session. Save it to your account to use it later.');
      battle.save();
    } catch (reason) { setError((reason as Error).message); }
  };

  const restore = (record: SavedSetup) => {
    setBusy(true); setError(''); setMessage('');
    try {
      useCombat.getState().protectEditorBoard();
      useEditor.getState().load(clone(record.board));
      resetEditorForBattle();
      battle.resume(clone(record));
      sessionNames.set(record.id,record.name);setBattleName(record.name); setTeamIds([...record.teamIds]); setSavedId(record.id); setMessage('Saved setup restored.');
    } catch (reason) { setError((reason as Error).message); }
    finally { setBusy(false); }
  };

  useEffect(()=>{
    const onRestore=(event:Event)=>{const item=(event as CustomEvent<SavedItem>).detail;if(item?.itemType!=='battle'||Array.isArray(item.payload))return;try{const setup=parseBattleSetup(JSON.stringify(item.payload));restore({...setup,name:item.name,savedAt:item.createdAt});setMessage(`Loaded ${item.name} into this session.`);}catch(reason){setError((reason as Error).message);}};
    window.addEventListener('bgb:restore-account-item',onRestore);return()=>window.removeEventListener('bgb:restore-account-item',onRestore);
  },[restore]);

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
    useCombat.getState().protectEditorBoard();
    useEditor.getState().load(clone(setup.board));
    resetEditorForBattle();
    battle.resume(clone(setup));
    setMessage('Deployment resumed.');
  };

  if (active && settlements.runtime && battle.interactionLocked) return <SettlementsBattlePanel battle={settlements.runtime}/>;
  if(active&&runtime&&battle.interactionLocked)return <CombatPanel key={runtime.id}/>;
  if (active && setup) return <>
    <nav ref={viewNavigation} className="view-navigation" aria-label="Battle setup views"><button aria-pressed={setupView==='deploy'} onClick={()=>setSetupView('deploy')}>Deploy · {placed}/{units.length}</button><button aria-pressed={setupView==='rules'} onClick={()=>setSetupView('rules')}>Rules &amp; play</button></nav>
    <div hidden={setupView!=='deploy'}>

    <p className="hint"><b>{battleName}</b> · {reserve ? 'Select a unit, arm placement, then click the board.' : 'Deployment complete. Review rules to start.'}</p>
    {setup.rulesPack?.deployment&&<SettlementsDeploymentControls setup={setup}/>}
    <details className="mechanic-result" aria-label="Deployment readiness"><summary>Deployment readiness · {readiness.length ? `${readiness.length} to check` : 'Ready'}</summary>{readiness.length ? <ul>{readiness.map((issue,i)=><li className="hint" key={i}>{issue}</li>)}</ul> : <p className="hint">All models are placed and configured squad coherency checks pass.</p>}<p className="hint">Coherency uses connected squad members within the configured distance. This is a setup check; turn and combat rules come later.</p><BoardCheck board={setup.board}/></details>
    <div className="section-label">ROSTER</div>
    <div className="entity-list deployment-roster">{units.length === 0 && <p className="hint">No units in this setup.</p>}{units.map(unit => <button key={unit.id} className={currentId === unit.id ? 'selected' : ''} onClick={() => selectUnit(unit.id)}><span className="color-dot" style={{ background: factionColor(unit) }}/><span>{setup.content.teams.find(team => team.id === unit.teamId)?.name ?? unit.teamId}<small>{unit.profileSnapshot.name}{squadName(unit) ? ` / ${squadName(unit)}` : ''} · {unit.position ? `Placed · ${unit.position.x}, ${unit.position.y}″` : 'Reserve'}</small></span><MapPin size={13}/></button>)}</div>
    {current && <section className="mechanic-result" aria-label="Selected unit"><div className="section-label">SELECTED UNIT</div><h3>{current.profileSnapshot.name}</h3><Action className="primary full" disabled={!!setup.rulesPack?.deployment&&!current.position&&current.teamId!==guidedDeploymentTurn(setup)} onClick={() => { battle.arm(current.id); setMessage('Placement armed. Click the board to place this unit.'); }}><MapPin size={15}/>Arm placement</Action>{current.position && <Action className="full" disabled={!!setup.rulesPack?.deployment&&setup.rulesPack.deployment.order.at(-1)!==current.id} onClick={() => { battle.removePosition(current.id); battle.select(current.id); }}><Undo2 size={14}/>Return to reserve</Action>}<details><summary>Facing, stats &amp; equipment</summary>
      <div className="property-line"><span>Base</span><b>{current.baseShape==='rectangle' ? `${current.baseDiameter} × ${current.baseDepth ?? current.baseDiameter}″` : `Ø ${current.baseDiameter}″`}</b></div>
      {squadName(current)&&<div className="property-line"><span>Squad</span><b>{squadName(current)}</b></div>}
      <NumberField label="Live facing" value={current.facing??0} min={0} max={359} suffix="°" onChange={degrees=>battle.updateFacing(current.id,degrees)}/>
      <Action className="full" onClick={()=>battle.updateFacing(current.id,((current.facing??0)+90)%360)}><RotateCcw size={14}/>Rotate unit 90°</Action>
      <details><summary>Equipped profile · {profileCost(setup.content,current.profileSnapshot)} points</summary>{(current.profileSnapshot.loadout??[]).map((entry,i)=><p className="hint" key={i}>{entry.quantity} × {setup.content.equipment?.find(e=>e.id===entry.equipmentId)?.name??'Missing item'}</p>)}{Object.entries(profileStatBonuses(setup.content,current.profileSnapshot)).filter(([,bonus])=>bonus!==0).map(([id,bonus])=><p className="hint" key={id}>{setup.content.stats.find(s=>s.id===id)?.name??'Stat'}: {bonus>=0?'+':''}{bonus} equipped bonus</p>)}</details>
      {Object.entries(current.stats).map(([statId, value]) => { const definition = setup.content.stats.find(stat => stat.id === statId); return <NumberField key={statId} label={definition?.name ?? statId} value={value} min={definition?.min ?? 0} max={definition?.max ?? 120} onChange={next => battle.updateStats(current.id, { [statId]: next })}/>; }) }</details></section>}
    <Action className="full" onClick={()=>setSetupView('rules')}>Review rules</Action></div><div hidden={setupView!=='rules'}>
    {deploymentPack?.runtime==='settlements' ? <><Action disabled={readiness.length > 0} onClick={() => settlements.startPlaced(deploymentPack)}>Start Settlements battle</Action><FormError message={settlements.error}/></> :
      deploymentPack ? <StartPackBattle pack={deploymentPack} setup={setup} ready={readiness.length === 0}/> : packRef ?
      <p className="hint">Install {packRef.id} revision {packRef.revision} with the matching source hash through Library to use this deployment.</p> : <CombatPanel/>}
    <details><summary>Advanced movement and terrain checks</summary><SpatialPanel/></details>
    </div><details><summary>Setup files</summary><div className="button-pair"><Action onClick={save}><Save size={14}/>Keep setup in session</Action><AccountSaveAction itemType="battle" label="Save battle setup to account" name={battleName.trim()||'Untitled battle'} payload={{...clone(setup),name:battleName.trim()||'Untitled battle'}}/><Action onClick={() => exportSetup(setup, battleName)}><Download size={14}/>Export</Action></div></details>

    {message && <p className="hint" role="status">{message}</p>}<p className="hint">{battle.message}</p>{error && <p className="hazard-note" role="alert">{error}</p>}
  </>;

  return <>
    {settlementsPacks.length > 0 && <SettlementsControls releases={settlementsPacks}/>}
    {otherSystems.map(id => <GenericPackBattle key={id} releases={packs.filter(pack => pack.id === id)}/>)}
    <BattleSetupGuide hasLibrary={Boolean(library?.profiles.length || library?.teams.length)} hasTeams={teams.length > 0}/>

    {teams.length > 0 ? <><div className="section-label">TEAMS / CHOOSE ONE OR MORE</div><div className="entity-list">{teams.map(team => <button key={team.id} className={teamIds.includes(team.id) ? 'selected' : ''} aria-pressed={teamIds.includes(team.id)} onClick={() => setTeamIds(current => current.includes(team.id) ? current.filter(id => id !== team.id) : [...current, team.id])}><Users size={16}/><span>{team.name}<small>{team.units.reduce((total, member) => total + member.quantity, 0)} units · {library ? rosterSummary(library,team).points : 0} points{team.pointLimit!==undefined?` / ${team.pointLimit}`:""}</small></span></button>)}</div></> : null}
    {rosterErrors.length>0&&<div className="hazard-note" aria-label="Roster issues">{rosterErrors.map((issue,i)=><p key={i}>{issue}</p>)}</div>}
    <TextField label="Battle name" value={battleName} onChange={setBattleName}/>
    <Action className="primary full" disabled={!library || !teamIds.length || rosterErrors.length>0} onClick={begin}><Play size={15}/>Begin setup</Action>
    {(!library || !teamIds.length || rosterErrors.length>0)&&<p className="hint">{rosterErrors.length?'Resolve the roster issues above to begin.':teams.length?'Select at least one team above to begin.':'Choose or create a team to begin.'}</p>}
    {battle.setup && <Action className="full" disabled={busy} onClick={resumeCurrent}><RotateCcw size={14}/>Resume current setup</Action>}
    <details className="battle-utilities" open={Boolean(runtime)}><summary>Demos and saved battles</summary><CombatPanel/></details>
    <details><summary>Session setups &amp; files</summary>
    {savedSetups.length > 0 ? <><label className="field"><span>Session setup</span><select aria-label="Session setup" value={savedId} onChange={event => setSavedId(event.target.value)}><option value="">Choose a setup</option>{savedSetups.map(record => <option key={record.id} value={record.id}>{record.name}</option>)}</select></label><Action className="full" disabled={!savedId || busy} onClick={() => { const record = savedSetups.find(item => item.id === savedId); if (record) restore(record); }}><Save size={14}/>Restore session setup</Action></> : <p className="hint">Session setups appear here after you keep a deployment in this session.</p>}
    <div className="button-pair"><Action onClick={() => { const record = savedSetups.find(item => item.id === savedId); if (record) exportSetup(record, record.name); }} disabled={!savedId}><Download size={14}/>Export</Action><Action onClick={() => importInput.current?.click()}><Upload size={14}/>Import</Action></div>
    <input ref={importInput} className="sr-only" type="file" accept=".json,application/json" aria-label="Import battle setup" onChange={event => { const file = event.target.files?.[0]; if (file) void importFile(file); }}/>
    </details>{message && <p className="hint" role="status">{message}</p>}{error && <p className="hazard-note" role="alert">{error}</p>}
  </>;
}
