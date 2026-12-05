import { useRef, useState } from 'react';
import { describeRulesUpdate, downloadRulesPack, MAX_RULES_PACK_BYTES, parseRulesPack, type RulesCard, type RulesPack } from '../simulation/rulesPacks';
import { settlementsLibrary } from '../simulation/settlementsContent';
import { useEditor } from '../state/editor';
import { useRulesPacks } from '../state/rulesPacks';
import { useBattle } from '../state/battle';
import { bounds, markerColors, uid, type RulesBinding } from '../domain/model';
import { Action, NumberField } from './Controls';
import FormError from './FormError';
import { stripPaths } from './library/validation';
import { COMPACTOR, CONVEYOR, CRANE, hatchEnds, JUNCTION_BOX, RETRACTABLE, SERVICE_HATCH, terrainControlLimits, terrainControls, terrainPosition } from '../simulation/settlementsTerrain';
import { craneLinks } from '../simulation/settlementsMachines';
import SettlementsCrewBuilder from './SettlementsCrewBuilder';
import SettlementsQuickChecks from './SettlementsQuickChecks';
import { settlementsCardReadiness } from '../simulation/settlementsSupport';
import type { Mechanic } from '../simulation/mechanics';

export function PackInstaller() {
  const { packs, install } = useRulesPacks();
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<RulesPack | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  async function choose(load: () => Promise<string>, immediate = false) {
    setBusy(true); setError(''); setMessage(''); setPending(null);
    try {
      const pack = parseRulesPack(await load());
      if (pack.runtime === 'settlements') settlementsLibrary(pack);
      if (immediate && !packs.some(existing => existing.id === pack.id)) {
        await install(pack); setMessage(`${pack.name} revision ${pack.revision} installed.`);
      } else setPending(pack);
    } catch (reason) { setError((reason as Error).message); }
    finally { setBusy(false); }
  }
  const diff = pending ? describeRulesUpdate(packs.find(pack => pack.id === pending.id) ?? null, pending) : null;
  return <details>
    <summary>Game systems</summary>
    <div className="button-pair">
      <Action disabled={busy} onClick={() => void choose(async () => {
        const response = await fetch(`${import.meta.env.BASE_URL}rules/settlements.json`);
        if (!response.ok) throw Error('The bundled Settlements pack is unavailable.');
        return response.text();
      }, true)}>Use Settlements</Action>
      <Action disabled={busy} onClick={() => input.current?.click()}>Import rules pack</Action>
    </div>
    <input ref={input} type="file" accept=".json,application/json" className="sr-only" aria-label="Rules pack file" onChange={event => {
      const file = event.target.files?.[0]; event.target.value = '';
      if (file) void choose(async () => {
        if (file.size > MAX_RULES_PACK_BYTES) throw Error('Choose a rules pack under 8 MB.');
        return file.text();
      });
    }}/>
    {pending && diff && <section className="mechanic-result" aria-label="Rules pack preview">
      <h3>{pending.name} · Revision {pending.revision}</h3>
      <p>{pending.cards.length} cards · {diff.added.length} added · {diff.changed.length} changed · {diff.removed.length} removed</p>
      {diff.changed.length + diff.removed.length > 0 && <p className="hint">{[...diff.changed, ...diff.removed].join(', ')}</p>}
      <Action disabled={busy} onClick={async () => {
        setBusy(true); setError('');
        try { await install(pending); setMessage(`${pending.name} revision ${pending.revision} installed.`); setPending(null); }
        catch (error) { setError((error as Error).message); }
        finally { setBusy(false); }
      }}>Install revision {pending.revision}</Action>
    </section>}
    {packs.map(pack => <div key={`${pack.id}@${pack.revision}`} className="property-line">
      <span>{pack.name} · r{pack.revision}</span>
      <Action onClick={() => downloadRulesPack(pack)}>Export pack</Action>
    </div>)}
    {message && <p role="status">{message}</p>}
    <FormError message={error&&stripPaths(error)}/>
  </details>;
}

type Area = 'library' | 'mechanics' | 'objects' | 'structures';
const isBoardCard = (card: RulesCard) => ['Interactive terrain', 'Terrain', 'Deployable', 'Board object'].includes(card.kind);

export function RulesPackSections({ area }: {area: Area}) {
  const packs = useRulesPacks(state => state.packs);
  const systems = [...new Set(packs.map(pack => pack.id))];
  return <>{systems.map(id => <RulesPackSection key={id} releases={packs.filter(pack => pack.id === id)} area={area}/>)}
    {area === 'objects' && systems.includes('settlements') && <TerrainControlLinks/>}</>;
}

function RulesPackSection({ releases, area }: {releases: RulesPack[]; area: Area}) {
  const [revision, setRevision] = useState<number>();
  const pack = releases.find(pack => pack.revision === revision) ?? releases[0];
  const [search, setSearch] = useState('');
  const [kind, setKind] = useState('');
  const [selected, setSelected] = useState('');
  const [open, setOpen] = useState(false);
  const candidates = pack.cards.filter(card => area === 'library' ? card.kind !== 'Rule' : area === 'mechanics' ? card.kind === 'Rule' :
    area==='structures'?['Interactive terrain','Terrain','Structure'].includes(card.kind):isBoardCard(card));
  const kinds = [...new Set(candidates.map(card => card.kind))].sort();
  const query = search.trim().toLowerCase();
  const cards = candidates.filter(card => (!kind || card.kind === kind) && (!query || `${card.id} ${card.name} ${card.kind} ${card.summary}`.toLowerCase().includes(query)));
  const current = cards.find(card => card.id === selected);
  return <details onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>{pack.name} · {area === 'library' ? 'Catalogue' : area === 'mechanics' ? 'Rules & mechanics' : area==='structures'?'Terrain profiles':'Board profiles'} · {candidates.length}</summary>
    {open && <>
      <label className="field"><span>Rules revision</span><select value={pack.revision} onChange={e => setRevision(Number(e.target.value))}>
        {releases.map(release => <option key={release.revision}>{release.revision}</option>)}
      </select></label>
      {area === 'mechanics' && pack.definition && <div className="button-pair">{pack.definition.mechanics.map(entry=>{
        const definition=entry.value as Mechanic|undefined;
        return definition?.schema==='nexus.mechanic'?<Action key={entry.id} onClick={()=>useRulesPacks.setState({testCheck:{mechanic:definition,pack}})}>Test {entry.name}</Action>:null;
      })}</div>}
      {area === 'mechanics' && pack.runtime === 'settlements' && <SettlementsQuickChecks/>}
      {area==='library'&&pack.runtime==='generic'&&pack.library&&<details><summary>Game library · {pack.library.profiles.length} profiles · {pack.library.teams.length} teams</summary>
        {pack.library.stats.map(stat=><div className="property-line" key={stat.id}><span>{stat.name}</span><b>{stat.min}–{stat.max}</b></div>)}
        {pack.library.profiles.map(profile=><div className="property-line" key={profile.id}><span>{profile.name}</span><b>Unit profile</b></div>)}
        {pack.library.equipment?.map(item=><div className="property-line" key={item.id}><span>{item.name}</span><b>{item.kind}</b></div>)}
        {pack.library.teams.map(team=><div className="property-line" key={team.id}><span>{team.name}</span><b>{team.units.length} roster entries</b></div>)}
      </details>}
      <label className="field"><span>Search {pack.name}</span><input value={search} onChange={event => setSearch(event.target.value)}/></label>
      {kinds.length > 1 && <label className="field"><span>Type</span><select value={kind} onChange={e => setKind(e.target.value)}><option value="">All types</option>{kinds.map(value => <option key={value}>{value}</option>)}</select></label>}
      {cards.length ? <label className="field"><span>{area === 'mechanics' ? 'Rule' : 'Profile'}</span><select aria-label={area === 'mechanics' ? 'Rule' : 'Profile'} value={current?.id ?? ''} onChange={e => setSelected(e.target.value)}>
        <option value="">Choose from {cards.length} entries</option>{cards.map(card => <option key={card.id} value={card.id}>{card.name} · {card.id}</option>)}
      </select></label> : <p className="hint">No matching entries.</p>}
      {current && <section className="mechanic-result" aria-label={`${current.name} details`}>
        <h3>{current.name}</h3>
        <p className="hint">{current.id} · {current.status}{typeof current.profile.credits === 'number' ? ` · ${current.profile.credits} Credits` : ''}</p>
        {pack.runtime==='settlements'&&<p className="hint">{settlementsCardReadiness(current)}</p>}
        <p>{current.summary}</p>
        <details><summary>Read rule text</summary><div style={{ whiteSpace: 'pre-wrap' }}>{current.text}</div><p className="hint">{current.path}</p></details>
        {(area === 'objects'||area==='structures') && <BindCard pack={pack} card={current}/>}
      </section>}
      {area === 'library' && pack.runtime === 'settlements' && <SettlementsCrewBuilder key={pack.revision} pack={pack}/>}
    </>}
  </details>;
}

function TerrainControlLinks() {
  const board = useEditor(state => state.board);
  const active = useBattle(state => state.active);
  const [controlId, setControlId] = useState('');
  const controls = board.markers.filter(marker => marker.type === 'terminal'||marker.rules?.systemId==='settlements'&&[JUNCTION_BOX,SERVICE_HATCH].includes(marker.rules.cardId));
  if (!controls.length) return null;
  const control = controls.find(marker => marker.id === controlId) ?? controls[0];
  const origin = terrainPosition(board, control);
  const limits=terrainControlLimits(control);
  const hatch=control.rules?.cardId===SERVICE_HATCH;
  const features = hatch?board.markers.filter(marker=>marker.type==='poi'&&!marker.rules):[...board.elements, ...board.structures, ...board.markers].filter(feature => feature.rules?.systemId === 'settlements' && feature.type !== 'terminal'&&
    feature.id!==control.id&&(control.rules?.cardId!==JUNCTION_BOX||feature.rules.cardId!==JUNCTION_BOX));
  const valid = terrainControls(board, control);
  const links = control.rulesLinks ?? [];
  return <details><summary>Settlements control links</summary>
    <label className="field"><span>Control</span><select value={control.id} onChange={e => setControlId(e.target.value)}>{controls.map(marker => <option key={marker.id} value={marker.id}>{marker.name}</option>)}</select></label>
    <p className="hint">{hatch?(hatchEnds(board,control)?'Passage ends are mapped.':'Link two unbound point-of-interest markers at opposite ends, no more than 3 inches apart.'):
      `Link up to ${limits.count} features within ${limits.range} inches. ${valid.length} valid links.`}</p>
    {features.map(feature => {
      const point = terrainPosition(board, feature);
      const distance = Math.hypot(point.x - origin.x, point.y - origin.y, point.z - origin.z);
      const linked = links.includes(feature.id);
      return <label className="property-line" key={feature.id}><span>{feature.name} · {distance.toFixed(1)}″</span><input type="checkbox" checked={linked}
        disabled={active || (!linked && (distance > limits.range || links.length >= limits.count))} onChange={event => useEditor.getState().patchMarker(control.id, { rulesLinks: event.target.checked ? [...links, feature.id] : links.filter(id => id !== feature.id) })}/></label>;
    })}
  </details>;
}

function BindCard({ pack, card }: {pack: RulesPack; card: RulesCard}) {
  const board = useEditor(state => state.board);
  const selection = useEditor(state => state.selected);
  const active = useBattle(state => state.active);
  const isConveyor=pack.id==='settlements'&&card.id===CONVEYOR;
  const isCrane=pack.id==='settlements'&&card.id===CRANE;
  const isCompactor=pack.id==='settlements'&&card.id===COMPACTOR;
  const retractable=pack.id==='settlements'&&RETRACTABLE.has(card.id);
  const entities = isConveyor||retractable?board.structures.filter(structure=>structure.type==='platform'&&structure.parts.length===1):
    isCompactor?board.structures.filter(structure=>structure.type==='building'&&structure.parts.length===1&&structure.floors===1):
    isCrane?board.markers.filter(marker=>marker.type==='poi'):[...board.structures, ...board.elements, ...board.markers];
  const selected = entities.find(entity => entity.id === selection[0]);
  const [target, setTarget] = useState('');
  const entity = entities.find(entity => entity.id === target) ?? selected;
  const rules:RulesBinding = { systemId: pack.id, cardId: card.id };
  const bound=entity?.rules?.systemId===pack.id&&entity.rules.cardId===card.id?entity:null;
  const boundPlatform=bound&&'parts'in bound?bound:null;
  const crane=isCrane&&bound&&'w'in bound?bound:null;
  const compactor=isCompactor?boundPlatform:null;
  const belt=isConveyor?boundPlatform:null;
  const params=belt?.rules?.parameters;
  const profileSize=belt?bounds(belt):null;
  const beltAxis=params?.axis==='y'||params?.axis!=='x'&&profileSize&&profileSize.d>profileSize.w?'y':'x';
  function bind(profile:RulesBinding=rules,links?:string[]) {
    if (!entity||active) return;
    const change = <T extends {id: string}>(entries: T[]) => entries.map(item => item.id === entity.id ? { ...item, rules:profile,...(links?{rulesLinks:links}:{}) } : item);
    useEditor.getState().commit(board => ({ ...board, structures: change(board.structures), elements: change(board.elements), markers: change(board.markers) }), `${card.name} bound to ${entity.name}.`);
  }
  return <>
    <label className="field"><span>Board object</span><select value={entity?.id ?? ''} onChange={event => setTarget(event.target.value)}>
      <option value="">Choose an existing object</option>{entities.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
    </select></label>
    <div className="button-pair">
      <Action disabled={active || !entity} onClick={()=>bind(bound?.rules,bound?undefined:[])}>Attach profile</Action>
      {!isConveyor&&!retractable&&!isCompactor&&<Action disabled={active} onClick={() => {
        const id = uid();
        const editor = useEditor.getState();
        const x = Math.max(0, Math.min(board.width - 1, editor.cursor?.x ?? Math.floor(board.width / 2)));
        const y = Math.max(0, Math.min(board.depth - 1, editor.cursor?.y ?? Math.floor(board.depth / 2)));
        if (editor.commit(board => ({ ...board, markers: [...board.markers, { id, x, y, w: 1, d: 1,
          name: card.name, type: 'poi', color: markerColors.poi, notes: '', rules }] }), `${card.name} marker added.`)) editor.select([id]);
      }}>Add profile marker</Action>}
    </div>
    {entity?.rules && <p className="hint">Attached profile · {entity.rules.systemId} / {entity.rules.cardId}</p>}
    {belt&&profileSize&&<>
      <label className="field"><span>Belt axis</span><select value={beltAxis} disabled={active} onChange={event=>bind({...rules,parameters:{...params,axis:event.target.value}})}><option value="x">Across the X axis</option><option value="y">Across the Y axis</option></select></label>
      {(['low','high'] as const).map(end=>{
        const endKey=`${end}End`,depthKey=`${end}CrushDepth`,type=params?.[endKey];
        const length=beltAxis==='x'?profileSize.w:profileSize.d;
        const savedDepth=params?.[depthKey],depth=typeof savedDepth==='number'&&savedDepth>0&&savedDepth<length?savedDepth:length/4;
        return <div key={end}>
          <label className="field"><span>{end==='low'?'Low belt end':'High belt end'}</span><select value={type==='fall'||type==='crush'?type:'stop'} disabled={active} onChange={event=>bind({...rules,parameters:{...params,[endKey]:event.target.value,[depthKey]:depth}})}><option value="stop">Safe stop</option><option value="fall">Fall</option><option value="crush">Crush</option></select></label>
          {type==='crush'&&!active&&<NumberField label={end==='low'?'Low Crush zone depth':'High Crush zone depth'} value={depth} min={.05} max={length-.05} step={.05} suffix="IN" onChange={value=>bind({...rules,parameters:{...params,[depthKey]:value}})}/>}
        </div>;
      })}
    </>}
    {retractable&&boundPlatform&&<details><summary>Escape ends</summary>
      <p className="hint">Link two Point of Interest markers on opposite ends at the height of the deck.</p>
      {board.markers.filter(marker=>marker.type==='poi').map(marker=>{
        const linked=boundPlatform.rulesLinks??[];
        return <label className="property-line" key={marker.id}><span>{marker.name} · {marker.elevation??0}″ high</span><input type="checkbox" checked={linked.includes(marker.id)}
          disabled={active||(!linked.includes(marker.id)&&(linked.length>=2||Math.abs((marker.elevation??0)-boundPlatform.height)>.001))}
          onChange={event=>bind(boundPlatform.rules,event.target.checked?[...linked,marker.id]:linked.filter(id=>id!==marker.id))}/></label>;
      })}
    </details>}
    {crane&&<details><summary>Cable and cargo</summary>
      <p className="hint">{craneLinks(board,crane)?'Cable and cargo are linked.':'Link two unbound Point of Interest markers for the cable and one loot marker for the cargo.'}</p>
      {board.markers.filter(marker=>marker.type==='loot'||marker.type==='poi'&&!marker.rules).map(marker=>{
        const links=crane.rulesLinks??[],linked=links.includes(marker.id);
        const sameKind=board.markers.filter(item=>item.type===marker.type&&links.includes(item.id)).length;
        return <label className="property-line" key={marker.id}><span>{marker.name} · {marker.elevation??0}″ high</span><input type="checkbox" checked={linked}
          disabled={active||!linked&&sameKind>=(marker.type==='loot'?1:2)}
          onChange={event=>bind(crane.rules,event.target.checked?[...links,marker.id]:links.filter(id=>id!==marker.id))}/></label>;
      })}
    </details>}
    {compactor&&<details><summary>Moving walls</summary>
      <p className="hint">Link two parallel interior walls that span the enclosure.</p>
      {board.elements.filter(element=>element.parentId===compactor.id&&element.type==='wall'&&element.placement==='interior').map(wall=>{
        const links=compactor.rulesLinks??[],linked=links.includes(wall.id);
        return <label className="property-line" key={wall.id}><span>{wall.name}</span><input type="checkbox" checked={linked}
          disabled={active||!linked&&links.length>=2}
          onChange={event=>bind(compactor.rules,event.target.checked?[...links,wall.id]:links.filter(id=>id!==wall.id))}/></label>;
      })}
    </details>}
    <p className="hint">{isConveyor?'Attach to a rectangular platform. Set the loot marker elevation to the top of the platform to load it.':
      retractable?'Attach to a rectangular platform. Link escape ends before retracting under fighters.':
      isCrane?'Position the crane at cable height directly over the cargo. Link a terminal to operate it from the ground.':
      isCompactor?'Place a terminal outside the enclosure to operate its linked walls.':
      'Profile markers identify the rule. Mechanics that need a doorway, track, hazard or other geometry require a matching object.'}</p>
  </>;
}
