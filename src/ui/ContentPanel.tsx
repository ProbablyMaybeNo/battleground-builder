import LibraryValidationMessage, { LIBRARY_VALIDATION_ERROR_ID } from './LibraryValidationMessage';
import SavedItemsList from '../account/SavedItemsList';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Copy, Download, Pencil, Plus, Save, Trash2, Upload } from 'lucide-react';
import { Action, NumberField, TextField } from './Controls';
import { EquipmentEditor, UnitLoadoutEditor } from './EquipmentEditor';
import AuthoringDialog from './AuthoringDialog';
import {
  downloadContent,
  createEmptyContent,
  parseContentJSON,
  readContent,
  saveContent,
  type ContentDocument,
  type StatDefinition,
  type Team,
  type UnitProfile,
} from '../simulation/contentStorage';
import { rosterSummary, type EquipmentDefinition, type FactionDefinition } from '../simulation/content';
import { CHANGES_NOT_SAVED_BANNER, highlightedFieldKeys, libraryValidationNotice } from '../simulation/contentValidationCopy';
import { addTestLibrary, addTestBoard } from '../simulation/testContent';
import { referenceMechanics, type Mechanic } from '../simulation/mechanics';
import { readRecords, saveRecord } from '../simulation/storage';
import { useEditor } from '../state/editor';
import { useBattle } from '../state/battle';
import AccountSaveAction from '../account/AccountSaveAction';
import type {SavedItem} from '../account/cloudSaves';
import { PackInstaller, RulesPackSections } from './RulesPackSections';

type ContentTab = 'stats' | 'factions' | 'units' | 'teams' | 'equipment';
type BaseShape = 'circle' | 'rectangle';
type Faction = FactionDefinition;
type AuthoringUnit = UnitProfile;
type AuthoringTeam = Team;
type AuthoringContent = ContentDocument;

const id = (prefix: string) => `${prefix}-${crypto.randomUUID()}`;
const newStat = (): StatDefinition => ({ id: id('stat'), name: 'New stat', min: 0, max: 10 });
const newFaction = (): Faction => ({ id: id('faction'), name: 'New faction', color: '#68e8ee' });
const newUnit = (): AuthoringUnit => ({ id: id('unit'), name: 'New unit profile', stats: {}, baseDiameter: 1, silhouette: 1, color: '#68e8ee', tags: [], slots: {}, loadout: [], baseCost: 0, baseShape: 'circle', facing: 0 });
const newTeam = (): AuthoringTeam => ({ id: id('team'), name: 'New team', units: [], squads: [] });
const newEquipment = (): EquipmentDefinition => ({ id: id('equipment'), name: 'New equipment', kind: 'equipment', slot: '', slotCost: 0, cost: 0, requiredTags: [], statModifiers: {}, notes: '' });
const MAX_TEMPLATE_NAME_LENGTH = 200;

function copyName(name: string, existingNames: Iterable<string>): string {
  const names = new Set(existingNames);
  const makeCandidate = (suffix: string) => `${name.slice(0, MAX_TEMPLATE_NAME_LENGTH - suffix.length)}${suffix}`;
  let candidate = makeCandidate(' Copy');
  let copyNumber = 2;
  while (names.has(candidate)) {
    const suffix = ` Copy ${copyNumber}`;
    candidate = makeCandidate(suffix);
    copyNumber += 1;
  }
  return candidate;
}

// Drafts live outside the panel so closing the sidebar cannot cancel the final edit.
// Writes are serialized and always re-check the latest revision before completing.
let sessionDraft: ContentDocument | null = null;
let draftRevision = 0;
let persistedRevision = 0;
let draftSavePromise: Promise<void> | null = null;
let draftError = '';
let activeLibraryCategory = 'Stats';
export function showLibraryStats(){activeLibraryCategory='Stats';}
const libraryUiState: { search: string; collapsed: Record<string, boolean>; queries: Record<string, string> } = { search: '', collapsed: {}, queries: {} };

function queueDraftSave(value: ContentDocument): Promise<void> {
  sessionDraft = structuredClone(value);
  draftRevision += 1;
  draftError = '';
  if (!draftSavePromise) {
    draftSavePromise = (async () => {
      while (persistedRevision < draftRevision && sessionDraft) {
        const revision = draftRevision;
        const target = structuredClone(sessionDraft);
        try { await saveContent(target); }
        catch (reason) {
          draftError = (reason as Error).message;
          // If a newer edit arrived while this write was failing, try that latest draft once.
          if (revision !== draftRevision) continue;
          throw reason;
        }
        persistedRevision = revision;
      }
    })().finally(() => { draftSavePromise = null; });
  }
  return draftSavePromise;
}

export default function ContentPanel() {
  const battleActive = useBattle(state => state.active);
  const [content, setContent] = useState<AuthoringContent>(() => createEmptyContent() as AuthoringContent);
  const contentRef=useRef(content);contentRef.current=content;
  const [selected, setSelected] = useState<Record<ContentTab, string>>({ stats: '', factions: '', units: '', teams: '', equipment: '' });
  const [busy, setBusy] = useState(true);
  const [unsaved, setUnsaved] = useState(() => Boolean(sessionDraft && persistedRevision < draftRevision));
  const [message, setMessage] = useState('');
  const [error, setError] = useState(draftError);
  const [saveAttempt,setSaveAttempt]=useState(0);
  const [editing, setEditing] = useState<{ kind: ContentTab; id: string; isNew: boolean; draft: any } | null>(null);
  const [closedDrafts, setClosedDrafts] = useState<Record<string, any>>({});
  const [category, setCategory] = useState(activeLibraryCategory);
  const [librarySearch, setLibrarySearch] = useState(libraryUiState.search);
  const importInput = useRef<HTMLInputElement>(null);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  useEffect(()=>{
    const restore=(event:Event)=>{
      const item=(event as CustomEvent<SavedItem>).detail;
      const kindByType={stat:'stats',faction:'factions',unit:'units',team:'teams',equipment:'equipment'} as const;
      const kind=kindByType[item?.itemType as keyof typeof kindByType];
      if(!kind||!item.payload||Array.isArray(item.payload))return;
      const entry=item.payload as {id?:string;name?:string};
      if(typeof entry.id!=='string'||typeof entry.name!=='string')return;
      const key={stats:'stats',factions:'factions',units:'profiles',teams:'teams',equipment:'equipment'}[kind] as 'stats'|'factions'|'profiles'|'teams'|'equipment';
      const current=contentRef.current,next={...structuredClone(current),[key]:[...(current[key] as unknown[]??[]).filter(value=>(value as {id?:string}).id!==entry.id),entry]} as AuthoringContent;
      try{parseContentJSON(JSON.stringify(next));sessionDraft=next;setUnsaved(true);void queueDraftSave(next);contentRef.current=next;setContent(next);select(kind as ContentTab,entry.id);setCategory(({stats:'Stats',factions:'Factions',units:'Units',teams:'Teams',equipment:'Equipment'} as const)[kind]);setMessage(`Loaded ${item.name} into this session’s library.`);}
      catch(reason){setError((reason as Error).message);}
    };
    window.addEventListener('bgb:restore-account-item',restore);
    return()=>window.removeEventListener('bgb:restore-account-item',restore);
  },[]);

  useEffect(() => {
    let active = true;
    const loadRevision = draftRevision;
    readContent().then(value => {
      if (!active) return;
      // A draft may have been edited while the read was in flight. It wins over the stale database read.
      const loaded = sessionDraft && draftRevision >= loadRevision ? structuredClone(sessionDraft) : value;
      setContent(loaded as AuthoringContent);
      setUnsaved(Boolean(sessionDraft && persistedRevision < draftRevision));
      const authored = loaded as AuthoringContent;
      setSelected({ stats: authored.stats[0]?.id ?? '', factions: authored.factions?.[0]?.id ?? '', units: authored.profiles[0]?.id ?? '', teams: authored.teams[0]?.id ?? '', equipment: authored.equipment?.[0]?.id ?? '' });
    }).catch(reason => { if (active) setError((reason as Error).message); }).finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, []);

  const persistDraft = (next: ContentDocument) => {
    setUnsaved(true);
    setError('');
    void queueDraftSave(next).then(() => {
      if (mounted.current) {
        setError('');
        if (persistedRevision === draftRevision) setUnsaved(false);
      }
    }).catch(reason => { if (mounted.current) setError((reason as Error).message); });
  };

  const select = (kind: ContentTab, value: string) => setSelected(current => ({ ...current, [kind]: value }));
  const save = async (next: AuthoringContent = content, success = 'Added to this session’s library. Subscribe to save it online.') => {
    setSaveAttempt(value=>value+1);
    setBusy(true); setError(''); setMessage('');
    try {
      parseContentJSON(JSON.stringify(next));
      await queueDraftSave(next);
      setContent(structuredClone(next)); setUnsaved(false); setMessage(success);
    }
    catch (reason) { setError((reason as Error).message); return false; }
    finally { setBusy(false); }
    return true;
  };
  const add = (kind: ContentTab) => {
    const entry = kind === 'stats' ? newStat() : kind === 'factions' ? newFaction() : kind === 'units' ? { ...newUnit(), stats: Object.fromEntries(content.stats.map(stat => [stat.id, stat.min])) } : kind === 'teams' ? newTeam() : newEquipment();
    const draftKey = `new:${kind}`;
    const draft = closedDrafts[draftKey] ?? entry;
    setEditing({ kind, id: draft.id, isNew: true, draft });
    setError(''); setMessage('');
  };
  const openEditor = (kind: ContentTab, entryId: string) => {
    const source = kind === 'stats' ? content.stats.find(entry => entry.id === entryId) : kind === 'factions' ? (content.factions ?? []).find(entry => entry.id === entryId) : kind === 'units' ? content.profiles.find(entry => entry.id === entryId) : kind === 'teams' ? content.teams.find(entry => entry.id === entryId) : (content.equipment ?? []).find(entry => entry.id === entryId);
    if (source) { select(kind, entryId); setEditing({ kind, id: entryId, isNew: false, draft: closedDrafts[`${kind}:${entryId}`] ?? structuredClone(source) }); }
  };
  const updateEditing = (patch: any) => setEditing(current => current ? { ...current, draft: { ...current.draft, ...patch } } : current);
  const saveEditing = async () => {
    if (!editing) return;
    const entry = editing.draft;
    let next = content;
    if (editing.kind === 'stats') next = { ...content, stats: editing.isNew ? [...content.stats, entry] : content.stats.map(item => item.id === entry.id ? entry : item), profiles: editing.isNew ? content.profiles.map(profile => ({ ...profile, stats: { ...profile.stats, [entry.id]: entry.min } })) : content.profiles };
    else if (editing.kind === 'factions') next = { ...content, factions: editing.isNew ? [...(content.factions ?? []), entry] : (content.factions ?? []).map(item => item.id === entry.id ? entry : item) };
    else if (editing.kind === 'units') next = { ...content, profiles: editing.isNew ? [...content.profiles, entry] : content.profiles.map(item => item.id === entry.id ? entry : item) };
    else if (editing.kind === 'teams') next = { ...content, teams: editing.isNew ? [...content.teams, entry] : content.teams.map(item => item.id === entry.id ? entry : item) };
    else next = { ...content, equipment: editing.isNew ? [...(content.equipment ?? []), entry] : (content.equipment ?? []).map(item => item.id === entry.id ? entry : item) };
    const saved = await save(next);
    if (saved) { select(editing.kind, entry.id); setClosedDrafts(current => { const next = { ...current }; delete next[editing.isNew ? `new:${editing.kind}` : `${editing.kind}:${editing.id}`]; return next; }); setEditing(null); }
  };
  const remove = (kind: ContentTab, entryId: string) => {
    let next = content;
    if (kind === 'stats') {
      const usedByCheck = content.equipment?.some(item => {
        const check=item.weapon?.check;
        return check?.bindings?.some(binding=>binding.statId===entryId)||check?.advanced?.rules?.some(rule=>
          rule.conditions.some(condition=>(condition.source==='actor'||condition.source==='target')&&condition.key===entryId)||
          rule.costs.some(cost=>cost.key===entryId)||rule.effects.some(effect=>effect.operation!=='status'&&effect.key===entryId));
      });
      if (content.profiles.some(profile => Object.prototype.hasOwnProperty.call(profile.stats, entryId)) || content.equipment?.some(item => Object.prototype.hasOwnProperty.call(item.statModifiers, entryId)) || usedByCheck) { setError('This stat is used by a profile, equipment item, or weapon check. Remove those references first.'); return; }
      next = { ...content, stats: content.stats.filter(entry => entry.id !== entryId) };
    } else if (kind === 'factions') {
      if (content.profiles.some(profile => profile.factionId === entryId) || content.teams.some(team => team.factionId === entryId)) { setError('This faction is used by a unit or team. Remove those references first.'); return; }
      next = { ...content, factions: (content.factions ?? []).filter(entry => entry.id !== entryId) };
    } else if (kind === 'units') {
      if (content.teams.some(team => team.units.some(member => member.profileId === entryId))) { setError('This unit profile is used by a team. Remove it from the team first.'); return; }
      next = { ...content, profiles: content.profiles.filter(entry => entry.id !== entryId) };
    } else if (kind === 'teams') next = { ...content, teams: content.teams.filter(entry => entry.id !== entryId) };
    else {
      if (content.profiles.some(profile => profile.loadout?.some(entry => entry.equipmentId === entryId))) { setError('This equipment is used by a unit profile. Remove it from the loadout first.'); return; }
      next = { ...content, equipment: (content.equipment ?? []).filter(entry => entry.id !== entryId) };
    }
    const collection = kind === 'stats' ? next.stats : kind === 'factions' ? (next.factions ?? []) : kind === 'units' ? next.profiles : kind === 'teams' ? next.teams : (next.equipment ?? []);
    setContent(next); persistDraft(next); select(kind, collection[0]?.id ?? ''); setMessage('Template removed.');
  };
  const duplicate = (kind: Exclude<ContentTab, 'stats' | 'factions'>) => {
    if (busy) return;
    if (kind === 'units') {
      const source = content.profiles.find(entry => entry.id === selected.units);
      if (!source) return;
      const clone = structuredClone(source);
      clone.id = id('unit');
      clone.name = copyName(source.name, content.profiles.map(entry => entry.name));
      const next = { ...content, profiles: [...content.profiles, clone] };
      setContent(next); persistDraft(next); select(kind, clone.id); setEditing({ kind, id: clone.id, isNew: false, draft: clone }); setMessage('Unit template duplicated.');
      return;
    }
    if (kind === 'teams') {
      const source = content.teams.find(entry => entry.id === selected.teams);
      if (!source) return;
      const clone = structuredClone(source) as AuthoringTeam;
      clone.id = id('team');
      clone.name = copyName(source.name, content.teams.map(entry => entry.name));
      const squadIdMap = new Map((clone.squads ?? []).map(squad => [squad.id, id('squad')]));
      clone.squads = clone.squads?.map(squad => ({ ...squad, id: squadIdMap.get(squad.id) ?? id('squad') }));
      clone.units = clone.units.map(member => ({ ...member, squadId: member.squadId ? squadIdMap.get(member.squadId) : undefined }));
      const next = { ...content, teams: [...content.teams, clone] };
      setContent(next); persistDraft(next); select(kind, clone.id); setEditing({ kind, id: clone.id, isNew: false, draft: clone }); setMessage('Team template duplicated.');
      return;
    }
    const source = (content.equipment ?? []).find(entry => entry.id === selected.equipment);
    if (!source) return;
    const clone = structuredClone(source);
    clone.id = id('equipment');
    clone.name = copyName(source.name, (content.equipment ?? []).map(entry => entry.name));
    const next = { ...content, equipment: [...(content.equipment ?? []), clone] };
    setContent(next); persistDraft(next); select(kind, clone.id); setEditing({ kind, id: clone.id, isNew: false, draft: clone }); setMessage('Equipment template duplicated.');
  };

  const importFile = async (file: File) => {
    setBusy(true); setError(''); setMessage('');
    try {
      const imported = parseContentJSON(await file.text());
      await queueDraftSave(imported);
      const authored = imported as AuthoringContent;
      setContent(authored); setUnsaved(false); setSelected({ stats: authored.stats[0]?.id ?? '', factions: authored.factions?.[0]?.id ?? '', units: authored.profiles[0]?.id ?? '', teams: authored.teams[0]?.id ?? '', equipment: authored.equipment?.[0]?.id ?? '' });
      setMessage('Validated and imported content library.');
    } catch (reason) { setError((reason as Error).message); }
    finally { setBusy(false); if (importInput.current) importInput.current.value = ''; }
  };

  const addExamples = async () => {
    setBusy(true); setError(''); setMessage('');
    try {
      const next = addTestLibrary(content);
      await queueDraftSave(next);
      setContent(next); setUnsaved(false);
      const saved = await readRecords<Mechanic>('mechanics');
      for (const mechanic of referenceMechanics()) {
        if (!saved.some(item => item.id === mechanic.id)) await saveRecord('mechanics', mechanic);
      }
      const editor = useEditor.getState();
      const board = addTestBoard(editor.board);
      if (JSON.stringify(board) !== JSON.stringify(editor.board) && !editor.commit(() => board, 'Test board examples added. Undo available.')) {
        throw Error(`Library and checks added. Board examples could not be saved: ${useEditor.getState().notice}`);
      }
      setMessage('Test content ready: Team Alpha, Team Bravo, library entries, checks and board objects.');
    } catch (reason) { setError((reason as Error).message); }
    finally { setBusy(false); }
  };
  const equipment = content.equipment ?? [];
  const noticeLibrary = !editing ? content : editing.kind === 'stats'
    ? { ...content, stats: editing.isNew ? [...content.stats, editing.draft] : content.stats.map(stat => stat.id === editing.draft.id ? editing.draft : stat) }
    : editing.kind === 'units'
      ? { ...content, profiles: editing.isNew ? [...content.profiles, editing.draft] : content.profiles.map(profile => profile.id === editing.id ? editing.draft : profile) }
      : content;
  const notice = libraryValidationNotice(error, noticeLibrary);
  const invalidFields = editing ? highlightedFieldKeys(editing.kind, notice, editing.kind === 'stats' ? editing.draft.id : undefined) : undefined;
  const showValidationBanner = notice.validation && notice.message.length > 0;
  return <>
    {sessionStorage.getItem('bgb:return-to-mechanic')==='1'&&<div className="mechanic-return"><p className="hint">Your unfinished mechanic is ready to resume after you create a stat.</p><Action onClick={()=>useEditor.getState().setPanel('mechanics')}>Return to mechanic draft</Action></div>}
    <PackInstaller/>
    <RulesPackSections area="library"/>
    <TextField label="Search library" value={librarySearch} onChange={value => { libraryUiState.search = value; libraryUiState.queries[category] = value; setLibrarySearch(value); }} />
    <nav className="library-categories" aria-label="Library categories">{[['Units', content.profiles.length], ['Teams', content.teams.length], ['Equipment', equipment.length], ['Stats', content.stats.length], ['Factions', (content.factions ?? []).length]].map(([name, count]) => <button type="button" key={name} aria-pressed={category === name} onClick={() => { activeLibraryCategory = String(name); setCategory(String(name)); const query = libraryUiState.queries[String(name)] ?? ''; setLibrarySearch(query); libraryUiState.search = query; }}>{name} <small>{count}</small></button>)}</nav>
    <div className="content-overview" aria-label="Content library overview">
      <LibrarySection hidden={category !== "Stats"} label="Stats" filterText={librarySearch} entries={content.stats} selected={selected.stats} busy={busy} onAdd={() => add('stats')} onSelect={value => select('stats', value)} onEdit={value => openEditor('stats', value)} onRemove={value => remove('stats', value)} renderDetails={entry => <div className="property-line"><span>Allowed range</span><b>{entry.min} to {entry.max}</b></div>} />
      <LibrarySection hidden={category !== "Factions"} label="Factions" filterText={librarySearch} entries={content.factions ?? []} selected={selected.factions} busy={busy} onAdd={() => add('factions')} onSelect={value => select('factions', value)} onEdit={value => openEditor('factions', value)} onRemove={value => remove('factions', value)} renderDetails={entry => <div className="property-line"><span>Faction color</span><b style={{ color: entry.color }}>{entry.color}</b></div>} />
      <LibrarySection hidden={category !== "Units"} label="Units" filterText={librarySearch} entries={content.profiles} selected={selected.units} busy={busy} onAdd={() => add('units')} onSelect={value => select('units', value)} onEdit={value => openEditor('units', value)} onRemove={value => remove('units', value)} onDuplicate={() => duplicate('units')} renderDetails={entry => <><div className="property-line"><span>Base cost</span><b>{entry.baseCost ?? 0} pts</b></div>{content.stats.map(stat => <div className="property-line" key={stat.id}><span>{stat.name}</span><b>{entry.stats[stat.id] ?? stat.min}</b></div>)}</>} />
      <LibrarySection hidden={category !== "Teams"} label="Teams" filterText={librarySearch} entries={content.teams} selected={selected.teams} busy={busy} onAdd={() => add('teams')} onSelect={value => select('teams', value)} onEdit={value => openEditor('teams', value)} onRemove={value => remove('teams', value)} onDuplicate={() => duplicate('teams')} renderDetails={entry => <><div className="property-line"><span>Roster entries</span><b>{entry.units.length}</b></div>{entry.units.map((member: any, index: number) => <div className="property-line" key={`${member.profileId}-${index}`}><span>{content.profiles.find(profile => profile.id === member.profileId)?.name ?? 'Unknown profile'}</span><b>×{member.quantity}</b></div>)}</>} />
      <LibrarySection hidden={category !== "Equipment"} label="Equipment" filterText={librarySearch} entries={equipment} selected={selected.equipment} busy={busy} onAdd={() => add('equipment')} onSelect={value => select('equipment', value)} onEdit={value => openEditor('equipment', value)} onRemove={value => remove('equipment', value)} onDuplicate={() => duplicate('equipment')} renderDetails={entry => <><div className="property-line"><span>Type</span><b>{entry.kind}</b></div>{Object.entries(entry.statModifiers ?? {}).map(([statId, value]) => <div className="property-line" key={statId}><span>{content.stats.find(stat => stat.id === statId)?.name ?? statId}</span><b>{Number(value) >= 0 ? '+' : ''}{String(value)}</b></div>)}</>} />
    </div>
    <details className="library-files"><summary>Library files</summary>
    <div className="button-pair">
      <Action disabled={busy} onClick={() => save()}><Save size={14} />Keep library in session</Action>
      <AccountSaveAction itemType="content_library" name="Content library" payload={content as unknown as Record<string,unknown>} label="Save library to account" />
      <Action disabled={busy} onClick={() => { try { downloadContent(content); setMessage('Content library exported.'); setError(''); } catch (reason) { setError((reason as Error).message); } }}><Download size={14} />Export JSON</Action>
    </div>
    <Action className="full" disabled={busy} invalid={notice.fields.includes('schema')} errorId={LIBRARY_VALIDATION_ERROR_ID} onClick={() => importInput.current?.click()}><Upload size={14} />Import JSON</Action>
    <input ref={importInput} className="sr-only" type="file" accept="application/json,.json" aria-label="Import content JSON" onChange={event => { const file = event.target.files?.[0]; if (file) void importFile(file); }} />
    </details>
    <details><summary>Test content</summary>
      <p className="hint">Two teams, library examples, saved checks and board objects. Adds missing examples; keeps existing content.</p>
      <Action disabled={busy || battleActive} onClick={() => void addExamples()}>Add test content</Action>
      {battleActive && <p className="hint">Return to board editing to add examples.</p>}
    </details>
    {editing && <AuthoringDialog compact={editing.kind === 'stats' || editing.kind === 'factions'} title={`${editing.isNew ? 'New' : 'Edit'} ${editing.kind === 'stats' ? 'Stat' : editing.kind === 'factions' ? 'Faction' : editing.kind === 'units' ? 'Unit' : editing.kind === 'teams' ? 'Team' : 'Equipment'}`} onClose={() => { setClosedDrafts(current => ({ ...current, [editing.isNew ? `new:${editing.kind}` : `${editing.kind}:${editing.id}`]: editing.draft })); setEditing(null); }}><div className="authoring-form">{editing.kind === 'stats' && <StatsEditor showList={false} stats={content.stats} selected={editing.id} stat={editing.draft} busy={busy} onAdd={() => {}} onSelect={() => {}} onRemove={() => {}} onChange={updateEditing} invalidFields={invalidFields} />}{editing.kind === 'factions' && <FactionsEditor showList={false} factions={content.factions ?? []} selected={editing.id} faction={editing.draft} busy={busy} onAdd={() => {}} onSelect={() => {}} onRemove={() => {}} onChange={updateEditing} invalidFields={invalidFields} />}{editing.kind === 'units' && <UnitsEditor showList={false} content={{ ...content, profiles: editing.isNew ? [...content.profiles, editing.draft] : content.profiles.map(item => item.id === editing.id ? editing.draft : item) }} units={content.profiles} factions={content.factions ?? []} equipment={equipment} stats={content.stats} selected={editing.id} unit={editing.draft} busy={busy} onAdd={() => {}} onSelect={() => {}} onRemove={() => {}} onDuplicate={() => {}} onChange={updateEditing} invalidFields={invalidFields} />}{editing.kind === 'teams' && <TeamsEditor showList={false} content={{ ...content, teams: editing.isNew ? [...content.teams, editing.draft] : content.teams.map(item => item.id === editing.id ? editing.draft : item) }} factions={content.factions ?? []} teams={content.teams} units={content.profiles} selected={editing.id} team={editing.draft} busy={busy} onAdd={() => {}} onSelect={() => {}} onRemove={() => {}} onDuplicate={() => {}} onChange={updateEditing} invalidFields={invalidFields} />}{editing.kind === 'equipment' && <EquipmentEditor editorOnly items={equipment} stats={content.stats} selected={editing.id} item={editing.draft} busy={busy} onAdd={() => {}} onSelect={() => {}} onRemove={() => {}} onChange={updateEditing} invalidFields={invalidFields} />}<div className="button-pair"><Action onClick={() => void saveEditing()} disabled={busy}>Save</Action><Action onClick={() => { setClosedDrafts(current => ({ ...current, [editing.isNew ? `new:${editing.kind}` : `${editing.kind}:${editing.id}`]: editing.draft })); setEditing(null); }}>Close</Action>{editing && <LibraryValidationMessage notice={notice} attempt={saveAttempt} banner={showValidationBanner}/>}</div></div></AuthoringDialog>}
    {unsaved && !showValidationBanner && <p className="hint" role="status">{draftError || error ? CHANGES_NOT_SAVED_BANNER : 'Saving changes locally…'}</p>}
    {message && <p className="hint" role="status">{message}</p>}
    {!editing && <LibraryValidationMessage notice={notice} banner={showValidationBanner}/>}
    <p className="hint">Use saved teams in Battle.</p>
    <SavedItemsList types={{Units:['unit'],Teams:['team'],Equipment:['equipment'],Stats:['stat'],Factions:['faction']}[category] as ('unit'|'team'|'equipment'|'stat'|'faction')[]} title={`Saved ${category.toLowerCase()}`}/>
    <SavedItemsList types={['content_library']} title="Saved libraries"/>
  </>;
}

function LibrarySection({ hidden, label, entries, filterText = '', selected, busy, onAdd, onSelect, onEdit, onRemove, onDuplicate, renderDetails }: { hidden?: boolean; label: string; entries: Array<{ id: string; name: string }>; filterText?: string; selected: string; busy: boolean; onAdd: () => void; onSelect: (id: string) => void; onEdit: (id: string) => void; onRemove: (id: string) => void; onDuplicate?: () => void; renderDetails: (entry: any) => ReactNode }) {
  const visibleEntries = entries.filter(entry => entry.name.toLocaleLowerCase().includes(filterText.trim().toLocaleLowerCase()));
  const simple = label === 'Stats' || label === 'Factions';
  const current = visibleEntries.find(entry => entry.id === selected);
  const summary = (entry: any) => label === 'Stats' ? `${entry.min}–${entry.max}` : label === 'Factions' ? entry.color : label === 'Units' ? `${entry.baseCost ?? 0} pts` : label === 'Teams' ? `${entry.units.reduce((n: number, unit: any) => n + unit.quantity, 0)} models` : entry.kind;
  return <section hidden={hidden} className="library-section dense-library" aria-labelledby={`library-${label.toLowerCase()}`}>
    <div className="catalog-head" id={`library-${label.toLowerCase()}`}><h3>{label} <small>{entries.length}</small></h3><button className="icon-button" type="button" data-tone="positive" aria-label={`New ${label === 'Equipment' ? 'equipment' : label.slice(0, -1)}`} title={`Add ${label.toLowerCase()}`} disabled={busy} onClick={onAdd}><Plus size={16} /></button></div>
    <div className="entity-list" role="group" aria-label={`${label} in this library`}>
      {visibleEntries.length === 0 && <p className="hint" role="status">{entries.length ? 'No matches. Clear the search to see all items.' : `No ${label.toLowerCase()} yet. Use + to add one.`}</p>}
      {visibleEntries.map(entry => <div className={`compact-library-row ${entry.id === selected && !simple ? 'active' : ''}`} key={entry.id}>
        <button className="compact-library-name" type="button" aria-label={entry.name} aria-pressed={simple ? undefined : entry.id === selected} onClick={() => simple ? onEdit(entry.id) : onSelect(entry.id === selected ? '' : entry.id)}>{entry.name}</button>
        <span className="compact-library-summary">{summary(entry)}</span>
        <AccountSaveAction compactIconOnly itemType={{Stats:'stat',Factions:'faction',Units:'unit',Teams:'team',Equipment:'equipment'}[label] as 'stat'|'faction'|'unit'|'team'|'equipment'} name={entry.name} payload={entry as unknown as Record<string,unknown>}/>
        <button className="icon-button" type="button" title={`Edit ${entry.name}`} aria-label={`Edit ${entry.name}`} disabled={busy} onClick={() => onEdit(entry.id)}><Pencil size={15}/></button>
        <button className="icon-button" type="button" data-tone="negative" title={`Delete ${entry.name}`} aria-label={`Delete ${entry.name}`} disabled={busy} onClick={() => onRemove(entry.id)}><Trash2 size={15}/></button>
      </div>)}
    </div>
    {!simple && current && <section className="library-preview" role="region" aria-label={`${current.name} details`}><h4>{current.name}</h4>{renderDetails(current)}{onDuplicate && <Action disabled={busy} onClick={onDuplicate}><Copy size={14}/>Duplicate</Action>}</section>}
  </section>;
}

function TemplateList({ label, entries, selected, onAdd, onSelect, onRemove, onDuplicate, busy }: { label: string; entries: Array<{ id: string; name: string; info?: string }>; selected: string; onAdd: () => void; onSelect: (id: string) => void; onRemove: () => void; onDuplicate?: () => void; busy: boolean }) {
  if (!onAdd) return null;
  return <>
    <div className="catalog-head">Saved {label}</div>
    <div className="entity-list" aria-label={`Saved ${label}`}>
      {entries.length === 0 && <p className="hint">No saved {label.toLowerCase()} yet.</p>}
      {entries.map(entry => <div className={`catalog-row ${entry.id === selected ? 'active' : ''}`} key={entry.id}><button className="catalog-pick" aria-label={entry.name} onClick={() => onSelect(entry.id)} aria-pressed={entry.id === selected}><span>{entry.name}</span>{entry.info && <small>{entry.info}</small>}</button><button className="catalog-edit" onClick={() => onSelect(entry.id)}>Edit</button>{entry.id === selected && <button className="icon-button" aria-label={`Delete ${entry.name}`} disabled={busy} onClick={onRemove}><Trash2 size={15} /></button>}</div>)}
    </div>
    <Action className="full" disabled={busy} onClick={onAdd}><Plus size={14} />New {label === 'Equipment' ? 'equipment' : label.slice(0, -1)}</Action>
    {onDuplicate && <Action className="full" disabled={busy || !selected} onClick={onDuplicate}><Copy size={14} />Duplicate {label === 'Equipment' ? 'equipment' : label.slice(0, -1)}</Action>}
  </>;
}

function StatsEditor({ showList = true, stats, selected, stat, busy, onAdd, onSelect, onRemove, onChange, invalidFields }: { showList?: boolean; stats: StatDefinition[]; selected: string; stat?: StatDefinition; busy: boolean; onAdd: () => void; onSelect: (id: string) => void; onRemove: () => void; onChange: (patch: Partial<StatDefinition>) => void; invalidFields?: ReadonlySet<string> }) {
  
  return <>{showList && <TemplateList label="Stats" entries={stats} selected={selected} onAdd={onAdd} onSelect={onSelect} onRemove={onRemove} busy={busy} />}{stat && <section className="mechanic-result"><div className="section-label">STAT DEFINITION</div><TextField label="Stat name" value={stat.name} invalid={invalidFields?.has('name')} errorId={LIBRARY_VALIDATION_ERROR_ID} onChange={name => onChange({ name })} /><div className="field-grid"><NumberField label="Minimum" value={stat.min} min={-1000000} max={1000000} invalid={invalidFields?.has('min')} errorId={LIBRARY_VALIDATION_ERROR_ID} onChange={min => onChange({ min })} /><NumberField label="Maximum" value={stat.max} min={-1000000} max={1000000} invalid={invalidFields?.has('max')} errorId={LIBRARY_VALIDATION_ERROR_ID} onChange={max => onChange({ max })} /></div><p className="hint">Renaming a stat keeps existing unit values connected.</p></section>}</>;
}

function FactionsEditor({ showList = true, factions, selected, faction, busy, onAdd, onSelect, onRemove, onChange, invalidFields }: { showList?: boolean; factions: Faction[]; selected: string; faction?: Faction; busy: boolean; onAdd: () => void; onSelect: (id: string) => void; onRemove: () => void; onChange: (patch: Partial<Faction>) => void; invalidFields?: ReadonlySet<string> }) {
  
  return <>{showList && <TemplateList label="Factions" entries={factions} selected={selected} onAdd={onAdd} onSelect={onSelect} onRemove={onRemove} busy={busy} />}{faction && <section className="mechanic-result"><div className="section-label">FACTION / SAVED TEMPLATE</div><TextField label="Faction name" value={faction.name} invalid={invalidFields?.has('name')} errorId={LIBRARY_VALIDATION_ERROR_ID} onChange={name => onChange({ name })} /><label className={`field${invalidFields?.has('color') ? ' field-invalid' : ''}`}><span>Faction color</span><input aria-label="Faction color" aria-invalid={invalidFields?.has('color') || undefined} aria-errormessage={invalidFields?.has('color') ? LIBRARY_VALIDATION_ERROR_ID : undefined} type="color" value={faction.color} onChange={event => onChange({ color: event.target.value })} /></label><p className="hint">Profiles and teams can reference this faction. A referenced faction cannot be deleted.</p></section>}</>;
}

function UnitsEditor({ showList = true, content, units, factions, equipment, stats, selected, unit, busy, onAdd, onSelect, onRemove, onDuplicate, onChange, invalidFields }: { showList?: boolean; content: AuthoringContent; units: AuthoringUnit[]; factions: Faction[]; equipment: EquipmentDefinition[]; stats: StatDefinition[]; selected: string; unit?: AuthoringUnit; busy: boolean; onAdd: () => void; onSelect: (id: string) => void; onRemove: () => void; onDuplicate: () => void; onChange: (patch: Partial<AuthoringUnit>) => void; invalidFields?: ReadonlySet<string> }) {
  
  return <>{showList && <TemplateList label="Units" entries={units} selected={selected} onAdd={onAdd} onSelect={onSelect} onRemove={onRemove} onDuplicate={onDuplicate} busy={busy} />}{unit && <section className="authoring-columns"><div className="editor-section"><div className="section-label">UNIT PROFILE / SAVED TEMPLATE</div><TextField label="Profile name" value={unit.name} invalid={invalidFields?.has('name')} errorId={LIBRARY_VALIDATION_ERROR_ID} onChange={name => onChange({ name })} />{factions.length > 0 && <label className={`field${invalidFields?.has('faction') ? ' field-invalid' : ''}`}><span>Faction</span><select aria-label="Unit faction" aria-invalid={invalidFields?.has('faction') || undefined} aria-errormessage={invalidFields?.has('faction') ? LIBRARY_VALIDATION_ERROR_ID : undefined} value={unit.factionId ?? ''} onChange={event => onChange({ factionId: event.target.value || undefined })}><option value="">No faction</option>{factions.map(faction => <option key={faction.id} value={faction.id}>{faction.name}</option>)}</select></label>}{stats.length === 0 ? <p className="hint">Define a stat first. Unit values will appear here.</p> : <><div className="section-label">STAT VALUES</div><div className="field-grid">{stats.map(stat => <NumberField key={stat.id} label={stat.name} value={unit.stats[stat.id]} min={stat.min} max={stat.max} invalid={invalidFields?.has(`stats:${stat.id}`)} errorId={LIBRARY_VALIDATION_ERROR_ID} onChange={value => onChange({ stats: { ...unit.stats, [stat.id]: value } })} />)}</div></>}<details><summary>Token appearance</summary><label className={`field${invalidFields?.has('baseShape') ? ' field-invalid' : ''}`}><span>Base shape</span><select aria-label="Base shape" aria-invalid={invalidFields?.has('baseShape') || undefined} aria-errormessage={invalidFields?.has('baseShape') ? LIBRARY_VALIDATION_ERROR_ID : undefined} value={unit.baseShape ?? 'circle'} onChange={event => onChange({ baseShape: event.target.value as BaseShape, baseDepth: event.target.value === 'rectangle' ? unit.baseDepth ?? unit.baseDiameter : undefined })}><option value="circle">Circle</option><option value="rectangle">Rectangle</option></select></label><div className="field-grid"><NumberField label={unit.baseShape === 'rectangle' ? 'Base width' : 'Base diameter'} value={unit.baseDiameter} min={0.1} max={120} step={0.1} suffix="in" invalid={invalidFields?.has('baseDiameter')} errorId={LIBRARY_VALIDATION_ERROR_ID} onChange={baseDiameter => onChange({ baseDiameter })} />{unit.baseShape === 'rectangle' && <NumberField label="Base depth" value={unit.baseDepth ?? unit.baseDiameter} min={0.1} max={120} step={0.1} suffix="in" invalid={invalidFields?.has('baseDepth')} errorId={LIBRARY_VALIDATION_ERROR_ID} onChange={baseDepth => onChange({ baseDepth })} />}</div><NumberField label="Silhouette height" value={unit.silhouette} min={0.1} max={120} step={0.1} suffix="in" invalid={invalidFields?.has('silhouette')} errorId={LIBRARY_VALIDATION_ERROR_ID} onChange={silhouette => onChange({ silhouette })} /><NumberField label="Facing" value={unit.facing ?? 0} min={0} max={359} step={1} suffix="°" invalid={invalidFields?.has('facing')} errorId={LIBRARY_VALIDATION_ERROR_ID} onChange={facing => onChange({ facing: facing % 360 })} /><label className={`field${invalidFields?.has('color') ? ' field-invalid' : ''}`}><span>Token color</span><input aria-label="Token color" aria-invalid={invalidFields?.has('color') || undefined} aria-errormessage={invalidFields?.has('color') ? LIBRARY_VALIDATION_ERROR_ID : undefined} type="color" value={unit.color} onChange={event => onChange({ color: event.target.value })} /></label></details></div><div className="editor-section"><UnitLoadoutEditor unit={unit} equipment={equipment} stats={stats} content={content} invalidFields={invalidFields} onChange={onChange} /><p className="hint">Circle bases use the diameter. Rectangle bases use width and depth. Token color is used when no faction color is available. Facing is saved in degrees.</p></div></section>}</>;
}

function TeamsEditor({ showList = true, content, factions, teams, units, selected, team, busy, onAdd, onSelect, onRemove, onDuplicate, onChange, invalidFields }: { showList?: boolean; content: AuthoringContent; factions: Faction[]; teams: AuthoringTeam[]; units: AuthoringUnit[]; selected: string; team?: AuthoringTeam; busy: boolean; onAdd: () => void; onSelect: (id: string) => void; onRemove: () => void; onDuplicate: () => void; onChange: (patch: Partial<AuthoringTeam>) => void; invalidFields?: ReadonlySet<string> }) {
  
  const addMember = () => { if (units[0]) onChange({ units: [...(team?.units ?? []), { profileId: units[0].id, quantity: 1 }] }); };
  const addSquad = () => { if (team) onChange({ squads: [...(team.squads ?? []), { id: id('squad'), name: `Squad ${(team.squads?.length ?? 0) + 1}`, coherency: null }] }); };
  const summary = team ? rosterSummary(content, team) : null;
  return <>{showList && <TemplateList label="Teams" entries={teams} selected={selected} onAdd={onAdd} onSelect={onSelect} onRemove={onRemove} onDuplicate={onDuplicate} busy={busy} />}{team && <section className="authoring-columns"><div className="editor-section"><div className="section-label">TEAM / SAVED TEMPLATE</div><TextField label="Team name" value={team.name} invalid={invalidFields?.has('name')} errorId={LIBRARY_VALIDATION_ERROR_ID} onChange={name => onChange({ name })} />{factions.length > 0 && <label className={`field${invalidFields?.has('faction') ? ' field-invalid' : ''}`}><span>Faction</span><select aria-label="Team faction" aria-invalid={invalidFields?.has('faction') || undefined} aria-errormessage={invalidFields?.has('faction') ? LIBRARY_VALIDATION_ERROR_ID : undefined} value={team.factionId ?? ''} onChange={event => onChange({ factionId: event.target.value || undefined })}><option value="">No faction</option>{factions.map(faction => <option key={faction.id} value={faction.id}>{faction.name}</option>)}</select></label>}<label className="toggle-row"><span>Point limit enabled</span><input aria-label="Point limit enabled" type="checkbox" checked={team.pointLimit !== undefined} onChange={event => onChange({ pointLimit: event.target.checked ? (team.pointLimit ?? 0) : undefined })} /></label>{team.pointLimit !== undefined && <NumberField label="Point limit" value={team.pointLimit} min={0} max={100000000} step={1} invalid={invalidFields?.has('pointLimit')} errorId={LIBRARY_VALIDATION_ERROR_ID} onChange={pointLimit => onChange({ pointLimit })} />}<details><summary>Squads &amp; coherency ({team.squads?.length ?? 0})</summary>{(team.squads ?? []).map((squad, index) => <div key={squad.id} style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 8, alignItems: 'end', marginBottom: 8 }}><TextField label={`Squad ${index + 1} name`} value={squad.name} invalid={invalidFields?.has(`squads:${index}:name`)} errorId={LIBRARY_VALIDATION_ERROR_ID} onChange={name => onChange({ squads: (team.squads ?? []).map(entry => entry.id === squad.id ? { ...entry, name } : entry) })} /><button className="icon-button" aria-label={`Remove ${squad.name}`} disabled={team.units.some(member => member.squadId === squad.id)} title={team.units.some(member => member.squadId === squad.id) ? 'Unassign roster rows before removing this squad' : undefined} onClick={() => onChange({ squads: (team.squads ?? []).filter(entry => entry.id !== squad.id) })}><Trash2 size={15} /></button><NumberField label={`Squad ${index + 1} coherency`} value={squad.coherency ?? 0} min={0} max={120} step={0.1} suffix="in" invalid={invalidFields?.has(`squads:${index}:coherency`)} errorId={LIBRARY_VALIDATION_ERROR_ID} onChange={coherency => onChange({ squads: (team.squads ?? []).map(entry => entry.id === squad.id ? { ...entry, coherency } : entry) })} /></div>)}<Action className="full" disabled={busy} onClick={addSquad}><Plus size={14} />Add squad</Action></details></div><div className="editor-section"><div className="section-label">UNIT PROFILES / ROSTER</div>{team.units.length === 0 && <p className="hint">{units.length ? 'Add profiles to define this team roster.' : 'Create a unit profile in the Library first, then return here to add it to this team.'}</p>}{team.units.map((member, index) => { const profile = units.find(unit => unit.id === member.profileId); return <div key={`${member.profileId}-${index}`} className="roster-edit-row"><label className={`field${invalidFields?.has(`units:${index}`) ? ' field-invalid' : ''}`}><span>Profile {index + 1}</span><select aria-label={`Team profile ${index + 1}`} aria-invalid={invalidFields?.has(`units:${index}`) || undefined} aria-errormessage={invalidFields?.has(`units:${index}`) ? LIBRARY_VALIDATION_ERROR_ID : undefined} value={member.profileId} onChange={event => onChange({ units: team.units.map((entry, i) => i === index ? { ...entry, profileId: event.target.value } : entry) })}>{units.map(unit => <option key={unit.id} value={unit.id}>{unit.name}</option>)}</select></label><button className="icon-button" aria-label={`Remove ${profile?.name ?? 'profile'} from team`} onClick={() => onChange({ units: team.units.filter((_, i) => i !== index) })}><Trash2 size={15} /></button><div className="roster-quantity"><NumberField label={team.units.length === 1 ? 'Quantity' : `Quantity ${index + 1}`} value={member.quantity} min={1} max={10000} invalid={invalidFields?.has(`units:${index}:quantity`)} errorId={LIBRARY_VALIDATION_ERROR_ID} onChange={quantity => onChange({ units: team.units.map((entry, i) => i === index ? { ...entry, quantity } : entry) })} /></div>{(team.squads ?? []).length > 0 && <label className="field" style={{ gridColumn: '1 / -1' }}><span>Squad assignment</span><select aria-label={`Squad assignment ${index + 1}`} value={member.squadId ?? ''} onChange={event => onChange({ units: team.units.map((entry, i) => i === index ? { ...entry, squadId: event.target.value || undefined } : entry) })}><option value="">Unassigned</option>{(team.squads ?? []).map(squad => <option key={squad.id} value={squad.id}>{squad.name}</option>)}</select></label>}</div>; })}<Action className="full" disabled={busy || units.length === 0} onClick={addMember}><Plus size={14} />Add unit profile</Action>{summary && <section className="mechanic-result" aria-label="Roster summary"><div className="section-label">ROSTER SUMMARY</div><div className="property-line"><span>Models</span><b>{summary.modelCount}</b></div><div className="property-line"><span>Points</span><b>{summary.points}</b></div>{team.pointLimit !== undefined && <div className="property-line"><span>Budget</span><b>{team.pointLimit}</b></div>}{summary.errors.map(error => <p className="hazard-note" key={error}>{error}</p>)}</section>}<p className="hint">Coherency is a readiness diagnostic. The first member of a squad can still be placed independently.</p></div></section>}</>;
}
