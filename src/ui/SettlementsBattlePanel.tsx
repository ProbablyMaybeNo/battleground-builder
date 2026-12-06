import { useRef, useState } from 'react';
import { activationCandidates, CHEM_STATS, commandingPresence, settlementsAreaOptions, settlementsAttackAvailable, settlementsCancellations, settlementsDeviceOptions, settlementsDeviceTargets, settlementsDiceNeeded, settlementsEyesRecipients, settlementsFollowOptions, settlementsHasAlert, settlementsLootOptions, settlementsRangedChoices, settlementsWatchOut, settlementsWeapons, STRUCTURE_COLLISION_DAMAGE, type SettlementsBattle, type SettlementsCommand, type SettlementsRulingEffect } from '../simulation/settlementsBattle';
import { HOLD_THE_BLOCK_NOTE, SETTLEMENTS_DRILLS, WORKSHOP_BREAKTHROUGH } from '../simulation/settlementsFixtures';
import type { RulesPack } from '../simulation/rulesPacks';
import type { BattleSetup, UnitPosition } from '../simulation/deployment';
import { deploymentWinner, guidedDeploymentTurn, settlementsDeploymentZones } from '../simulation/settlementsDeployment';
import { CLIMBING_GEAR, FOLDING_BARRICADE } from '../simulation/settlementsFieldTools';
import { useBattle } from '../state/battle';
import { useEditor } from '../state/editor';
import { useSettlementsBattle } from '../state/settlementsBattle';
import { useSpatial } from '../state/spatial';
import { Action, NumberField } from './Controls';
import FormError from './FormError';
import { COMPACTOR, CONVEYOR, CRANE, GUIDED_TERRAIN, JUNCTION_BOX, MOVING_TERRAIN, RETRACTABLE, SERVICE_HATCH, terrainControls, terrainPosition } from '../simulation/settlementsTerrain';
import SettlementsCampaignPanel from './SettlementsCampaignPanel';

function useDice() {
  const [dice, setDice] = useState('');
  return { dice, setDice, faces: dice.trim() ? dice.trim().split(/[\s,]+/).map(Number) : undefined };
}

/** Starting a Settlements playtest: offered on Battle home and inside a running Settlements battle's files. */
export function SettlementsStart({ releases }: {releases: RulesPack[]}) {
  const { begin, drill, error } = useSettlementsBattle();
  const board = useEditor(state => state.board);
  const [revision, setRevision] = useState<number>();
  const [seed, setSeed] = useState(42);
  const [fixture, setFixture] = useState<string>(SETTLEMENTS_DRILLS[0].id);
  const [offhand,setOffhand]=useState(false);
  const pack = releases.find(pack => pack.revision === revision) ?? releases[0];
  return <details>
    <summary>Settlements · Guided playtest</summary>
    <label className="field"><span>Rules revision</span><select value={pack.revision} onChange={e => setRevision(Number(e.target.value))}>{releases.map(release => <option key={release.revision}>{release.revision}</option>)}</select></label>
    <NumberField label="Dice seed" value={seed} min={0} max={4294967295} onChange={setSeed}/>
    <Action className="full" onClick={() => begin(pack, seed)}>Play Hold the Block</Action>
    <Action className="full" onClick={() => begin(pack, seed, board)}>Deploy on current board</Action>
    <Action className="full" onClick={() => begin(pack, seed, board, true)}>Deploy saved Settlements crews</Action>
    <p className="hint">{HOLD_THE_BLOCK_NOTE}</p>
    <label className="field"><span>Mechanic test</span><select value={fixture} onChange={e => setFixture(e.target.value)}>{SETTLEMENTS_DRILLS.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
    {fixture==='dual-swords'&&<label className="property-line"><span>Test full off-hand ATK variant</span><input type="checkbox" checked={offhand} onChange={e=>setOffhand(e.target.checked)}/></label>}
    <Action className="full" onClick={() => drill(pack,seed,fixture,fixture==='dual-swords'&&offhand?'full-offhand-atk':'baseline')}>Start mechanic test</Action>
    <SettlementsCampaignPanel key={`campaign-${pack.revision}`} pack={pack} seed={seed}/>
    <FormError message={error}/>
  </details>;
}

export function SettlementsResume() {
  return <Action onClick={() => useSettlementsBattle.getState().restore()}>Resume Settlements save</Action>;
}

export function SettlementsImport() {
  const input = useRef<HTMLInputElement>(null);
  return <>
    <Action onClick={() => input.current?.click()}>Import Settlements battle file</Action>
    <input ref={input} type="file" className="sr-only" aria-label="Settlements battle file" accept="application/json,.json" onChange={async e => {
      const file = e.target.files?.[0]; e.target.value = '';
      if (file) try { if (file.size > 8_000_000) throw Error('Choose a Settlements battle under 8 MB.'); useSettlementsBattle.getState().restore(await file.text()); }
      catch (error) { useSettlementsBattle.setState({ error: (error as Error).message }); }
    }}/>
  </>;
}

const label = (battle: SettlementsBattle, id: string | null) => battle.setup.content.teams.find(team => team.id === id)?.name ?? '';
const name = (battle: SettlementsBattle, id: string) => battle.setup.units.find(unit => unit.id === id)?.profileSnapshot.name ?? id;

function DiceField({ value, setValue, count, detail }: {value: string; setValue: (value: string) => void; count: number; detail?: string}) {
  return <>{detail && <p className="hint">{detail}</p>}{count > 0 && <label className="field"><span>Manual dice ({count})</span><input value={value} onChange={event => setValue(event.target.value)} placeholder="Leave blank to roll from seed"/></label>}</>;
}

export function SettlementsDeploymentControls({setup}:{setup:BattleSetup}) {
  const {deploymentRoll,deploymentZone,error}=useSettlementsBattle();
  const {dice,setDice,faces}=useDice();
  const deployment=setup.rulesPack!.deployment!;
  const names=setup.teamIds.map(id=>setup.content.teams.find(team=>team.id===id)!.name);
  const winner=deploymentWinner(deployment), turn=guidedDeploymentTurn(setup);
  const last=deployment.rolls.at(-1);
  return <section className="mechanic-result" aria-label="Settlements deployment order">
    <h3>Choose deployment sides</h3>
    {last&&<p>{names[0]} rolled {last[0]} · {names[1]} rolled {last[1]}{winner===null?' · Tie, roll again':''}</p>}
    {winner===null?<>
      <DiceField value={dice} setValue={setDice} count={2} detail={`Enter ${names[0]}’s face first, then ${names[1]}’s.`}/>
      <Action onClick={()=>{if(deploymentRoll(faces))setDice('');}}>Roll for deployment</Action>
    </>:!deployment.zoneId?<>
      <p>{names[winner]} chooses a zone. {names[1-winner]} deploys first.</p>
      {settlementsDeploymentZones(setup.board).map(zone=><Action key={zone.id} onClick={()=>deploymentZone(zone.id)}>Choose {zone.name}</Action>)}
    </>:<p>{turn?`${setup.content.teams.find(team=>team.id===turn)!.name} places the next fighter.`:'Both crews deployed.'}</p>}
    <FormError message={error}/>
  </section>;
}

function Destination({ position, board, caption, onApply, elevation=false }: {position: UnitPosition; board: {width:number;depth:number}; caption: string; onApply: (destination: UnitPosition) => void;elevation?:boolean}) {
  const [x, setX] = useState(position.x), [y, setY] = useState(position.y),[z,setZ]=useState(position.z);
  return <><div className="field-grid"><NumberField label="Destination X" value={x} step={.001} max={board.width} onChange={setX}/>
    <NumberField label="Destination Y" value={y} step={.001} max={board.depth} onChange={setY}/>{elevation&&<NumberField label="Elevation" value={z} max={36} step={.25} onChange={setZ}/>}</div>
    <Action onClick={() => onApply({ x, y, z })}>{caption}</Action></>;
}

function PendingControls({ battle }: {battle: SettlementsBattle}) {
  const { dispatch } = useSettlementsBattle();
  const { dice, setDice, faces } = useDice();
  const [weaponId, setWeaponId] = useState('');
  const [providerId,setProviderId]=useState('');
  const [cleaveTarget,setCleaveTarget]=useState(''),[cleaveDefender,setCleaveDefender]=useState('');
  const [selected, setSelected] = useState<number[]>([]);
  const [ends, setEnds] = useState<Record<string,string>>({});
  const [meleeTarget,setMeleeTarget]=useState(''),[meleeOffhand,setMeleeOffhand]=useState(''),[meleeDefence,setMeleeDefence]=useState('');
  const pending = battle.pending!;
  const count = settlementsDiceNeeded(battle);
  if(pending.kind==='areaRoll')return <section className="mechanic-result">
    <h3>Resolve declared area attack</h3>
    <label className="field"><span>Manual hit and scatter dice</span><input value={dice} onChange={event=>setDice(event.target.value)} placeholder="d20, optional d6 on a miss"/></label>
    <Action onClick={()=>dispatch({type:'areaRoll',dice:faces})}>Roll area attack</Action>
  </section>;
  if(pending.kind==='deviceAttack')return <section className="mechanic-result">
    <h3>{pending.stage==='hit'?'Attack a device':'Device Injury'}</h3>
    <DiceField value={dice} setValue={setDice} count={count}/>
    <Action onClick={()=>dispatch({type:'deviceAttackDice',dice:faces})}>{pending.stage==='hit'?'Resolve device hits':'Resolve device Injury'}</Action>
  </section>;
  if(pending.kind==='shadows'){
    const actor=battle.setup.units.find(unit=>unit.id===pending.candidates[0])!;
    const observers=battle.setup.units.filter(unit=>unit.teamId!==actor.teamId&&unit.position);
    return <section className="mechanic-result">
      <h3>Return to the Shadows</h3><p>{actor.profileSnapshot.name} may retreat up to 6″.</p>
      <Pick label="Enemy cover reference" value={meleeTarget} onChange={setMeleeTarget} options={observers.map(unit=>({id:unit.id,name:unit.profileSnapshot.name}))}/>
      {meleeTarget&&<Destination position={actor.position!} board={battle.setup.board} caption="Retreat to Heavy cover" onApply={destination=>dispatch({type:'shadows',destination,observerId:meleeTarget})}/>}
      <Action onClick={()=>dispatch({type:'shadows'})}>Pass retreat</Action>
    </section>;
  }
  if(pending.kind==='riposte'||pending.kind==='bladeFury'){
    const actor=battle.setup.units.find(unit=>unit.id===pending.actorId)!;
    const target=pending.kind==='riposte'?pending.targetId:meleeTarget;
    const weapons=settlementsWeapons(battle,actor.id,'fight');
    const primary=weapons.find(item=>item.id===weaponId)??weapons[0];
    const offhand=weapons.find(item=>item.id===meleeOffhand&&item.id!==primary?.id);
    const ids=primary?[primary.id,...(offhand?[offhand.id]:[])]:[];
    const defenders=target?settlementsWeapons(battle,target,'defend'):[];
    const defenceId=defenders.find(item=>item.id===meleeDefence)?.id??defenders[0]?.id;
    const riposte=pending.kind==='riposte';
    return <section className="mechanic-result">
      <h3>{riposte?'Riposte':`Blade Fury · ${pending.step===1?'6″ follow-up':'3″ follow-up'}`}</h3>
      <p>{actor.profileSnapshot.name} may make a free melee attack.</p>
      {!riposte&&<Pick label="Follow-up target" value={target} onChange={id=>{setMeleeTarget(id);setMeleeDefence('');}} options={pending.targets.map(id=>({id,name:name(battle,id)}))}/>}
      <Pick label="Follow-up weapon" value={primary?.id??''} onChange={setWeaponId} options={weapons}/>
      {weapons.length>1&&<Pick label="Follow-up off-hand" value={offhand?.id??''} onChange={setMeleeOffhand} options={weapons.filter(item=>item.id!==primary?.id)}/>}
      {defenders.length>1&&<Pick label="Follow-up defence weapon" value={defenceId??''} onChange={setMeleeDefence} options={defenders}/>}
      {riposte?<Action disabled={!ids.length} onClick={()=>dispatch({type:'riposte',weaponIds:ids,defenceId})}>Counter with Riposte</Action>:
        target&&ids.length>0&&<Destination position={actor.position!} board={battle.setup.board} caption="Move and strike with Blade Fury" onApply={destination=>dispatch({type:'bladeFury',targetId:target,weaponIds:ids,defenceId,destination})}/>}
      <Action onClick={()=>dispatch(riposte?{type:'riposte'}:{type:'bladeFury'})}>Pass follow-up</Action>
    </section>;
  }
  if(pending.kind==='planningAhead')return <section className="mechanic-result">
    <h3>Planning Ahead · Select a ranged weapon</h3>
    {settlementsRangedChoices(battle,pending.actorId).map(item=><Action key={item.id} onClick={()=>dispatch({type:'selectRanged',weaponId:item.id})}>
      Ready {item.name}{item.loaded?'':' · unloaded'}
    </Action>)}
  </section>;
  if(pending.kind==='grappleEscape')return <section className="mechanic-result"><h3>Escape Grapple</h3>
    <p>{name(battle,pending.actorId)} can act only after escaping {name(battle,pending.holderId)}’s hold.</p>
    <DiceField count={count} value={dice} setValue={setDice} detail="Enter the captive’s STR die first and the holder’s second."/>
    <Action onClick={()=>dispatch({type:'escapeGrapple',dice:faces})}>Resolve Grapple escape</Action>
  </section>;
  if(pending.kind==='cleave'){
    const options=cleaveTarget?settlementsWeapons(battle,cleaveTarget,'defend'):[];
    return <section className="mechanic-result"><h3>Cleave · Free melee attack</h3>
      <Pick label="Cleave target" value={cleaveTarget} onChange={id=>{setCleaveTarget(id);setCleaveDefender('');}} options={pending.targets.map(id=>({id,name:name(battle,id)}))}/>
      {options.length>1&&<Pick label="Defence weapon" value={cleaveDefender} onChange={setCleaveDefender} options={options}/>}
      <div className="button-pair"><Action disabled={!cleaveTarget||options.length>1&&!cleaveDefender} onClick={()=>dispatch({type:'cleave',targetId:cleaveTarget,defenceId:cleaveDefender||undefined})}>Make Cleave attack</Action>
        <Action onClick={()=>dispatch({type:'cleave'})}>Pass Cleave</Action></div>
    </section>;
  }
  if(pending.kind==='collision')return <section className="mechanic-result"><h3>Structure collision Injury</h3>
    <DiceField value={dice} setValue={setDice} count={1} detail={`Roll d20 + ${STRUCTURE_COLLISION_DAMAGE} Damage − Armour against 13+.`}/>
    <Action onClick={()=>dispatch({type:'collisionInjury',dice:faces})}>Resolve collision Injury</Action>
  </section>;
  if(pending.kind==='bash')return <section className="mechanic-result"><h3>Bash · Reroll a successful defence die</h3>
    <DiceField value={dice} setValue={setDice} count={1}/>
    <div className="button-pair">{pending.eligible.map(index=><Action key={index} onClick={()=>dispatch({type:'bash',die:index,dice:faces})}>Reroll defence die {index+1}</Action>)}</div>
  </section>;
  if(pending.kind==='fall')return <section className="mechanic-result"><h3>Falling Injury · {pending.height.toFixed(1)}″</h3>
    <DiceField value={dice} setValue={setDice} count={count} detail="Injury dice ignore Armour and have no Damage bonus."/>
    <Action onClick={()=>dispatch({type:'fallDice',dice:faces})}>Resolve fall</Action>
  </section>;
  if(pending.kind==='machinery')return <section className="mechanic-result"><h3>{pending.stage==='escape'?'Crush escape':'Machinery Injury'}</h3>
    <p>{pending.hazards.map(hazard=>`${name(battle,hazard.actorId)} · ${hazard.kind==='fall'?`${hazard.height.toFixed(1)}″ fall`:`Crush${pending.escaped.includes(hazard.actorId)?' escaped':''}`}`).join(' / ')}</p>
    <DiceField value={dice} setValue={setDice} count={count} detail={pending.stage==='escape'?'Roll AGI for each conscious fighter in order.':'Fall dice are flat. Crush uses Damage 4. Both ignore Armour.'}/>
    <Action onClick={()=>dispatch({type:'machineryDice',dice:faces})}>{pending.stage==='escape'?'Resolve Crush escapes':'Resolve machinery Injury'}</Action>
  </section>;
  if(pending.kind==='retraction')return <section className="mechanic-result"><h3>Escape the retracting surface</h3>
    {pending.escaped===null?<>
      <DiceField value={dice} setValue={setDice} count={count} detail={`Roll AGI in this order. ${pending.plan.riders.filter(rider=>rider.canRoll).map(rider=>name(battle,rider.fall.actorId)).join(' → ')}`}/>
      <Action onClick={()=>dispatch({type:'retractionDice',dice:faces})}>Resolve escape tests</Action>
    </>:<>
      {pending.escaped.map(id=><Pick key={id} label={`Safe end for ${name(battle,id)}`} value={ends[id]??''} onChange={value=>setEnds({...ends,[id]:value})}
        options={pending.plan.exits.filter(end=>pending.plan.riders.find(rider=>rider.fall.actorId===id)?.exitIds.includes(end.id))}/>)}
      <Action disabled={pending.escaped.some(id=>!ends[id])} onClick={()=>dispatch({type:'retractionExits',exits:ends})}>Finish retraction</Action>
    </>}
  </section>;
  if(pending.kind === 'areaInjury')return <section className="mechanic-result"><h3>Area Injury</h3>
    <DiceField value={dice} setValue={setDice} count={count} detail={pending.targetIds.map(id => name(battle,id)).join(' → ')}/>
    <Action onClick={() => dispatch({type:'areaInjury',dice:faces})}>Resolve area dice</Action>
  </section>;
  if (pending.kind === 'charge') {
    const actor = battle.setup.units.find(unit => unit.id === battle.actorId)!;
    return <section className="mechanic-result"><h3>Charge movement</h3>
      <DiceField value={dice} setValue={setDice} count={count} detail={`Enter ${count===2?'two d6 faces':'the d6'} and an endpoint within engagement of ${name(battle, pending.charge.targetId)}.`}/>
      <Destination position={actor.position!} board={battle.setup.board} caption="Resolve Charge movement" onApply={destination => dispatch({ type: 'chargeMove', destination, dice: faces })}/>
    </section>;
  }
  if (pending.kind === 'reaction') {
    const actor = pending.candidates[0];
    const weapons = settlementsWeapons(battle, actor, 'shoot');
    const weapon = weapons.find(item => item.id === weaponId) ?? weapons[0];
    const alert=settlementsHasAlert(battle,actor);
    const providers=pending.then==='charge'?settlementsWatchOut(battle,actor):[];
    const provider=providers.find(unit=>unit.id===providerId);
    return <section className="mechanic-result" aria-label="Settlements reaction">
      <h3>{name(battle, actor)} · {alert?'ALERT':'Watch Out!'}</h3>
      <p>{pending.then === 'exchange' ? 'Return Fire before either attack rolls.' : pending.then === 'charge' ? 'React before the charger moves.' : `React to ${name(battle, pending.triggeringId)} ${pending.then === 'begin' ? 'starting' : 'ending'} their activation.`}</p>
      <Pick label="Reaction weapon" value={weapon?.id ?? ''} onChange={setWeaponId} options={weapons}/>
      <div className="button-pair">{alert&&<Action disabled={!weapon} onClick={() => dispatch({ type: 'reaction', weaponId: weapon?.id })}>{pending.then === 'exchange' ? 'Return Fire' : 'Reaction shot'}</Action>}<Action onClick={() => dispatch({ type: 'reaction' })}>Pass reaction</Action></div>
      {providers.length>0&&<details><summary>Watch Out!</summary>
        <Pick label="Watch Out provider" value={providerId} onChange={setProviderId} options={providers.map(unit=>({id:unit.id,name:unit.profileSnapshot.name}))}/>
        {provider&&<div className="button-pair">
          <Action disabled={!weapon||!battle.fighters[provider.id].core} onClick={()=>dispatch({type:'reaction',weaponId:weapon?.id,watchOut:{providerId:provider.id,resource:'core'}})}>Spend provider Core</Action>
          <Action disabled={!weapon||!settlementsHasAlert(battle,provider.id)} onClick={()=>dispatch({type:'reaction',weaponId:weapon?.id,watchOut:{providerId:provider.id,resource:'alert'}})}>Spend provider ALERT</Action>
        </div>}
      </details>}
      {alert&&['begin','end'].includes(pending.then)&&<details><summary>Reaction Move</summary>
        <Destination elevation position={battle.setup.units.find(unit=>unit.id===actor)!.position!} board={battle.setup.board} caption="Spend ALERT to Move" onApply={destination=>dispatch({type:'reactionMove',destination})}/>
      </details>}
      {alert&&(pending.then === 'charge' || pending.then === 'exchange') && <details><summary>Dive</summary>
        <DiceField value={dice} setValue={setDice} count={1} detail="Test AGI. On success, move up to 3 inches. Become Pinned either way."/>
        <Destination position={battle.setup.units.find(unit => unit.id === actor)!.position!} board={battle.setup.board} caption="Resolve Dive" onApply={destination => dispatch({ type: 'dive', destination, dice: faces })}/>
      </details>}
    </section>;
  }
  if (pending.kind === 'cancellation') {
    const options = settlementsCancellations(battle)!;
    return <section className="mechanic-result"><h3>Defender chooses cancelled dice</h3>
      <p>Cancel {options.cancelNormal} normal and {options.cancelCritical} critical successes.</p>
      {([...options.normal, ...options.critical]).map(({die, index}) => <label className="property-line" key={index}>
        <span>Die {index + 1} · {battle.pack.cards.find(card => card.id === die.weaponId)?.name} · {die.reroll ?? die.face}</span>
        <input type="checkbox" checked={selected.includes(index)} onChange={event => setSelected(event.target.checked ? [...selected, index] : selected.filter(value => value !== index))}/>
      </label>)}
      <Action onClick={() => dispatch({ type: 'cancelHits', dice: selected })}>Apply cancellations</Action>
    </section>;
  }
  if (pending.kind === 'reroll') return <section className="mechanic-result"><h3>Accurate rerolls</h3>
    {pending.eligible.map(({ attack, die }, index) => <label className="property-line" key={`${attack}:${die}`}>
      <span>{name(battle, pending.attacks[attack].actorId)} · die {die + 1} · {pending.attacks[attack].dice[die].face}</span>
      <input type="checkbox" checked={selected.includes(index)} onChange={event => setSelected(event.target.checked ? [...selected, index] : selected.filter(value => value !== index))}/>
    </label>)}
    <DiceField value={dice} setValue={setDice} count={selected.length}/>
    <Action onClick={() => dispatch({ type: 'reroll', choices: pending.eligible.filter((_, index) => selected.includes(index)), dice: selected.length ? faces : undefined })}>Resolve rerolls</Action>
  </section>;
  const title = pending.kind === 'hit' ? 'Attack and defence dice' : 'Injury dice';
  const description = pending.attacks.map(attack => `${name(battle, attack.actorId)} → ${name(battle, attack.targetId)}${pending.kind === 'hit' ? ` · ${attack.dice.filter(die => die.face === undefined).length} attack, ${attack.defence.length} defence` : ''}`).join(' / ');
  return <section className="mechanic-result"><h3>{title}</h3>
    <DiceField value={dice} setValue={setDice} count={count} detail={description}/>
    <Action onClick={() => dispatch({ type: pending.kind === 'hit' ? 'hitDice' : 'injuryDice', dice: faces })}>{count ? `Resolve ${title.toLowerCase()}` : 'Continue without dice'}</Action>
  </section>;
}

function Pick({ label, value, onChange, options }: {label: string; value: string; onChange: (id: string) => void; options: {id: string; name: string}[]}) {
  return <label className="field"><span>{label}</span><select value={value} onChange={event => onChange(event.target.value)}>
    <option value="">Choose</option>{options.map(option => <option key={option.id} value={option.id}>{option.name}</option>)}
  </select></label>;
}

function EyesPeeledControls({battle}:{battle:SettlementsBattle}) {
  const dispatch=useSettlementsBattle(state=>state.dispatch);
  const award=battle.eyesPeeled!.awards[0];
  const candidates=settlementsEyesRecipients(battle);
  return <section className="mechanic-result">
    <h3>Eyes Peeled · Grant ALERT</h3>
    <p>{name(battle,award.sourceId)} can grant ALERT now that the activation and its reactions are complete.</p>
    {candidates.map(unit=><Action key={unit.id} onClick={()=>dispatch({type:'eyesAlert',recipientId:unit.id})}>Grant ALERT to {unit.profileSnapshot.name}</Action>)}
  </section>;
}

function ImmediateBreakControls({battle}:{battle:SettlementsBattle}) {
  const dispatch=useSettlementsBattle(state=>state.dispatch);
  const {dice,setDice,faces}=useDice();
  return <section className="mechanic-result">
    <h3>{name(battle,battle.forcedBreak!.actorId)} · Immediate Break</h3>
    <DiceField value={dice} setValue={setDice} count={1} detail="Roll d20 + NRV − full Stress."/>
    <Action onClick={()=>dispatch({type:'forcedBreak',dice:faces})}>Resolve immediate Break</Action>
  </section>;
}

function FieldToolControls({battle,actorId,ready}:{battle:SettlementsBattle;actorId:string;ready:boolean}) {
  const [start,setStart]=useState<UnitPosition>();
  const dispatch=useSettlementsBattle(state=>state.dispatch);
  const actor=battle.setup.units.find(unit=>unit.id===actorId)!;
  const state=battle.fighters[actorId],board=battle.setup.board;
  const available=(id:string)=>(state.supplies[id]??0)>(state.fieldTools?.[id]??0);
  if(!ready||!actor.position||!available(CLIMBING_GEAR)&&!available(FOLDING_BARRICADE))return null;
  const spot=actor.position;
  return <details><summary>Deploy field tools</summary>
    {available(FOLDING_BARRICADE)&&<>
      <p className="hint">Choose the two ends of a barricade in base contact. Keep it along one board axis and no more than 3″ long.</p>
      <Destination position={spot} board={board} caption="Set barricade start" onApply={position=>setStart({...position,z:spot.z})}/>
      {start&&<Destination key={`${start.x},${start.y}`} position={start} board={board} caption="Deploy folding barricade" onApply={end=>{
        if(dispatch({type:'deployBarricade',start,end:{...end,z:spot.z}}))setStart(undefined);
      }}/>}
    </>}
    {available(CLIMBING_GEAR)&&<>
      <p className="hint">Place a ladder from your base to a supporting ledge. Either crew can Move between its endpoints.</p>
      <Destination elevation position={spot} board={board} caption="Deploy climbing gear" onApply={destination=>dispatch({type:'deployLadder',destination})}/>
    </>}
  </details>;
}

function ActivationControls({ battle }: {battle: SettlementsBattle}) {
  const { dispatch, armMove, moveMode, confirmMove } = useSettlementsBattle();
  const selectedBoardUnit = useBattle(state => state.selectedId);
  const preview = useSpatial(state => state.preview);
  const [target, setTarget] = useState('');
  const [primary, setPrimary] = useState('');
  const [secondary, setSecondary] = useState('');
  const [defence, setDefence] = useState('');
  const [mode, setMode] = useState<'shoot' | 'fight'>('shoot');
  const [facing, setFacing] = useState<number>();
  const [issuer, setIssuer] = useState('');
  const [featureId, setFeatureId] = useState('');
  const [terminalId, setTerminalId] = useState('');
  const [conveyorDirection,setConveyorDirection]=useState<1|-1>(1),[conveyorDistance,setConveyorDistance]=useState(3);
  const [areaItem, setAreaItem] = useState('');
  const [areaTargetId,setAreaTargetId]=useState('');
  const [skillId,setSkillId]=useState(''), [chemId,setChemId]=useState('');
  const [skillTargets,setSkillTargets]=useState<string[]>([]);
  const [followId,setFollowId]=useState('');
  const [traversal,setTraversal]=useState<'climb'|'jump'|'drop'>('climb');
  const [casualty,setCasualty]=useState(''),[loot,setLoot]=useState('');
  const [rage,setRage]=useState(0),[implode,setImplode]=useState(0);
  const [breachId,setBreachId]=useState(''),[breachWeapon,setBreachWeapon]=useState('');
  const [reloadOnMove,setReloadOnMove]=useState('');
  const [throwDirection,setThrowDirection]=useState(0);
  const { dice, setDice, faces } = useDice();
  if (!battle.actorId) return <section className="mechanic-result">
    <h3>{label(battle, battle.turn)} · Choose a fighter</h3>
    <div className="entity-list">{activationCandidates(battle).map(unit => <Action key={unit.id} onClick={() => dispatch({ type: 'activate', actorId: unit.id })}>Activate {unit.profileSnapshot.name}</Action>)}</div>
  </section>;
  const actor = battle.setup.units.find(unit => unit.id === battle.actorId)!;
  const state = battle.fighters[actor.id];
  const friend = battle.setup.units.filter(unit => unit.position && unit.teamId === actor.teamId).map(unit => ({ id: unit.id, name: unit.profileSnapshot.name }));
  const enemy = battle.setup.units.filter(unit => unit.position && unit.teamId !== actor.teamId).map(unit => ({ id: unit.id, name: unit.profileSnapshot.name }));
  const enemyId = enemy.find(item => item.id === target)?.id ?? enemy.find(item => item.id === selectedBoardUnit)?.id ?? '';
  const allyId = friend.find(item => item.id === target)?.id ?? actor.id;
  const weapons = settlementsWeapons(battle, actor.id, mode);
  const main = weapons.find(weapon => weapon.id === primary)?.id ?? weapons[0]?.id ?? '';
  const offhand = weapons.find(weapon => weapon.id === secondary && weapon.id !== main)?.id ?? '';
  const defender = enemyId && mode === 'fight' ? settlementsWeapons(battle, enemyId, 'defend') : [];
  const mayCore = state.core && state.health === 'standing' && !state.morale;
  const mayMove = state.move && state.health === 'standing' && !state.morale;
  const mayAttack=settlementsAttackAvailable(state);
  const board = battle.setup.board;
  const terminals = board.markers.filter(marker => marker.type === 'terminal');
  const terminal = terminals.find(marker => marker.id === terminalId);
  const objects = terminal ? terrainControls(board, terminal) : [...board.elements, ...board.structures, ...board.markers];
  const terrain = objects.filter(object => object.rules?.systemId === 'settlements' && GUIDED_TERRAIN.has(object.rules.cardId));
  const feature=terrain.find(object=>object.id===featureId);
  const conveyor=feature?.rules?.cardId===CONVEYOR;
  const crane=feature?.rules?.cardId===CRANE?feature:null;
  const compactor=feature?.rules?.cardId===COMPACTOR;
  const retractable=!!feature?.rules&&RETRACTABLE.has(feature.rules.cardId);
  const track=feature&&'parts'in feature&&MOVING_TERRAIN.has(feature.rules!.cardId)?feature:null;
  const area = settlementsAreaOptions(battle,actor.id);
  const areaTarget=battle.setup.units.find(unit=>unit.id===areaTargetId&&unit.position&&unit.teamId!==actor.teamId);
  const doors=board.elements.filter(element=>element.type==='doorway');
  const casualties = battle.setup.units.filter(unit=>unit.position&&battle.fighters[unit.id].health==='down').map(unit=>({id:unit.id,name:`${label(battle,unit.teamId)} · ${unit.profileSnapshot.name}`}));
  const lootOptions=settlementsLootOptions(battle,casualty);
  const availableSkill=(id:string)=>actor.profileSnapshot.loadout?.some(item=>item.equipmentId===`settlements:${id}`)&&!state.usedSkills.includes(id);
  const skills = (actor.profileSnapshot.loadout??[]).flatMap(item=>battle.pack.cards.filter(card=>item.equipmentId===`settlements:${card.id}`&&['V2-311','V2-316','V2-336','V2-340','V2-341','V2-342','V2-343','V2-344','V2-516','V2-536','V2-539'].includes(card.id)));
  const selfSkill=['V2-311','V2-343','V2-344','V2-516','V2-539'].includes(skillId);
  const mayRage=mode==='fight'&&actor.profileSnapshot.loadout?.some(item=>item.equipmentId==='settlements:V2-313');
  const mayImplode=mode==='fight'&&actor.profileSnapshot.loadout?.some(item=>item.equipmentId==='settlements:V2-538')&&!state.usedSkills.includes('V2-538');
  const chems = Object.entries(state.supplies).filter(([id,count])=>CHEM_STATS[id]&&count>0).map(([id])=>({id,name:battle.pack.cards.find(card=>card.id===id)!.name}));
  const followOptions=settlementsFollowOptions(battle).map(unit=>({id:unit.id,name:unit.profileSnapshot.name}));
  const action = (command: SettlementsCommand) => { if (dispatch(command)) setDice(''); };
  return <section className="mechanic-result" aria-label={`${actor.profileSnapshot.name} activation`}>
    <h3>{actor.profileSnapshot.name} · {label(battle, actor.teamId)}</h3>
    <p>Move {state.coordination==='extra-move'?'×2':state.move ? 'available' : 'spent'} · Core {state.extraCore?'×2':state.core ? 'available' : 'spent'} · {state.health} · {state.stress} Stress{state.morale ? ` · ${state.morale}` : ''}</p>
    {(state.morale === 'bolting' || state.morale === 'bugging-out') && <details open><summary>Forced flight</summary>
      <Destination position={actor.position!} board={battle.setup.board} caption="Resolve forced flight" onApply={destination => action({ type: 'flight', destination })}/>
    </details>}
    <div className="button-pair">
      <Action disabled={!mayMove} onClick={() => armMove('move')}>Move</Action>
      <Action disabled={!mayMove || !state.core || !!state.holding} onClick={() => armMove('sprint')}>Sprint</Action>
      {state.hidden && <Action disabled={!mayMove} onClick={() => armMove('sneak')}>Sneak</Action>}
      {state.health === 'pinned' && <Action disabled={!state.move || !!state.morale} onClick={() => action({ type: 'recover' })}>Recover</Action>}
    </div>
    {state.motivate&&mayMove&&!state.extraCore&&<Action onClick={()=>action({type:'convertMotivatedMove'})}>Convert Move to Core with Motivate</Action>}
    {moveMode && <><p className="hint">Choose a point on the board.{preview?.legal ? ` Route cost ${preview.cost.toFixed(2)}″.` : ''}</p>
      {availableSkill('V2-323')&&state.weapons.some(item=>!item.loaded)&&<Pick label="Speed Loader (optional)" value={reloadOnMove} onChange={setReloadOnMove} options={state.weapons.filter(item=>!item.loaded).map(item=>({id:item.id,name:battle.pack.cards.find(card=>card.id===item.ownerId)!.name}))}/>}
      <div className="button-pair"><Action disabled={!preview?.legal} onClick={()=>{confirmMove(reloadOnMove||undefined);setReloadOnMove('');}}>Confirm {moveMode}</Action><Action onClick={() => armMove(null)}>Cancel move</Action></div></>}
    {mayMove&&<details><summary>Climb, jump or drop</summary>
      <label className="field"><span>Traversal type</span><select value={traversal} onChange={e=>setTraversal(e.target.value as typeof traversal)}><option value="climb">Climb</option><option value="jump">Jump</option><option value="drop">Drop</option></select></label>
      <DiceField value={dice} setValue={setDice} count={1} detail="Enter AGI test die if required by the chosen route."/>
      <Destination elevation position={actor.position!} board={board} caption="Resolve traversal" onApply={destination=>action({type:'traverse',mode:traversal,destination,dice:faces})}/>
    </details>}
    <details><summary>Facing</summary><NumberField label="Facing" min={0} max={359} value={facing ?? actor.facing ?? 0} onChange={setFacing}/><Action disabled={!mayCore} onClick={() => action({ type: 'pivot', facing: facing ?? actor.facing ?? 0 })}>Face this direction</Action></details>
    <div className="button-pair">
      <Action disabled={!mayCore||!!state.holding} onClick={() => action({ type: 'alert' })}>Set ALERT</Action>
      <Action disabled={!mayCore} onClick={() => action({ type: 'aim' })}>Aim</Action>
      <Action disabled={!mayCore} onClick={() => action({ type: 'hide' })}>Hide</Action>
    </div>
    <details open><summary>Attack</summary>
      <label className="field"><span>Attack type</span><select value={mode} onChange={e => { setMode(e.target.value as 'shoot' | 'fight'); setPrimary(''); setSecondary(''); }}><option value="shoot">Shoot</option><option value="fight">Fight</option></select></label>
      <Pick label="Enemy target" value={enemyId} onChange={setTarget} options={enemy}/>
      <Pick label="Primary weapon" value={main} onChange={setPrimary} options={weapons}/>
      {mode === 'fight' && weapons.length > 1 && <Pick label="Off-hand weapon" value={offhand} onChange={setSecondary} options={weapons.filter(item => item.id !== main)}/>}
      {defender.length > 1 && <Pick label="Defender’s weapon" value={defence} onChange={setDefence} options={defender}/>}
      {mayRage&&<NumberField label="Rage Damage" value={rage} max={3} onChange={setRage}/>}
      {mayImplode&&<NumberField label="Stress to spend on Implode" value={Math.min(implode,Math.floor(state.stress/2))} max={Math.floor(state.stress/2)} onChange={setImplode}/>}
      <Action disabled={!mayCore || !enemyId || !main || !mayAttack} onClick={() => action({ type: 'attack', kind: mode, targetId: enemyId, weaponIds: [main, ...(offhand ? [offhand] : [])], defenceId: defence || undefined, rage:mayRage?rage:0,implode:mayImplode?Math.min(implode,Math.floor(state.stress/2)):0 })}>Declare {mode}</Action>
      {mode==='shoot'&&availableSkill('V2-325')&&<Action disabled={!mayCore||!enemyId||!mayAttack} onClick={()=>action({type:'attack',kind:'shoot',targetId:enemyId,weaponIds:['V2-325']})}>Declare Incapacitate</Action>}
      {mode === 'fight' && <Action disabled={!mayCore || !mayMove || !enemyId || !main || !mayAttack} onClick={() => action({ type: 'charge', targetId: enemyId, weaponIds: [main, ...(offhand ? [offhand] : [])], defenceId: defence || undefined })}>Declare Charge</Action>}
      {mode === 'fight' && <details><summary>Shove</summary>
        <DiceField value={dice} setValue={setDice} count={2} detail="Enter attacker and defender STR dice in that order, or roll from the seed."/>
        <Action disabled={!mayCore || !enemyId || !mayAttack} onClick={() => action({type:'shove',targetId:enemyId,dice:faces})}>Resolve Shove</Action>
      </details>}
      {state.weapons.filter(weapon => !weapon.loaded).map(weapon => <Action key={weapon.id} disabled={!mayCore} onClick={() => action({ type: 'reload', weaponId: weapon.id })}>Reload {battle.pack.cards.find(card => card.id === weapon.ownerId)?.name}</Action>)}
    </details>
    {(availableSkill('V2-308')||state.holding||state.carrying&&availableSkill('V2-310'))&&<details><summary>Grapple and Throw</summary>
      {state.holding?<><p>Holding {name(battle,state.holding)}.</p><Action disabled={state.health!=='standing'||!!state.morale} onClick={()=>action({type:'releaseGrapple'})}>Release captive</Action></>:
        availableSkill('V2-308')&&<><Pick label="Grapple target" value={enemyId} onChange={setTarget} options={enemy}/>
          <DiceField count={2} value={dice} setValue={setDice} detail="Enter the attacker’s STR die first and the defender’s second."/>
          <Action disabled={!mayCore||!enemyId} onClick={()=>action({type:'grapple',targetId:enemyId,dice:faces})}>Resolve Grapple</Action></>}
      {(state.holding||state.carrying)&&availableSkill('V2-310')&&<>
        {state.carrying&&<NumberField label="Away bearing" min={0} max={359} value={throwDirection} onChange={setThrowDirection}/>}
        <DiceField count={1} value={dice} setValue={setDice} detail="Enter one STR die or roll from the seed."/>
        <Action disabled={!mayCore} onClick={()=>action({type:'throwFighter',dice:faces,direction:state.carrying?throwDirection:undefined})}>Resolve Throw</Action>
      </>}
    </details>}
    {area.length > 0 && <details><summary>Blast, smoke and effect areas</summary>
      <Pick label="Area item" value={areaItem} onChange={setAreaItem} options={area}/>
      {areaItem && <><label className="field"><span>Manual hit and scatter dice</span><input value={dice} onChange={e => setDice(e.target.value)} placeholder="d20, optional d6 on a miss"/></label>
        <Pick label="Declared area target (optional)" value={areaTargetId} onChange={setAreaTargetId} options={enemy}/>
        {areaTarget?.position?<Action disabled={!mayCore} onClick={()=>action({type:'area',point:areaTarget.position!,targetId:areaTarget.id,itemId:areaItem,dice:faces})}>Declare area attack</Action>:
          <Destination elevation position={{...actor.position!,z:0}} board={board} caption="Resolve area attack" onApply={point=>{if(mayCore)action({type:'area',point,itemId:areaItem,dice:faces});}}/>}
      </>}
    </details>}
    <details><summary>Help, observe and orders</summary>
      <Pick label="Ally target" value={allyId} onChange={setTarget} options={friend}/>
      <DiceField value={dice} setValue={setDice} count={1}/>
      <div className="button-pair"><Action disabled={!state.core} onClick={() => action({ type: 'rally', targetId: allyId, dice: faces })}>Rally</Action>
        <Action disabled={!mayCore || !state.supplies['V2-257']} onClick={() => action({ type: 'revive', targetId: allyId })}>Revive with Medkit</Action>
        <Action disabled={!mayCore || !enemyId} onClick={() => action({ type: 'observe', targetId: enemyId, dice: faces })}>Observe enemy</Action></div>
      <Pick label="Order issuer" value={issuer} onChange={setIssuer} options={friend.filter(item => !!battle.fighters[item.id].orders)}/>
      <Action disabled={!issuer || !allyId} onClick={() => action({ type: 'order', issuerId: issuer, targetId: allyId })}>Give ALERT order</Action>
    </details>
    {(terrain.length > 0 || terminals.length > 0) && <details><summary>Operate terrain</summary>
      <Pick label="Terminal (optional)" value={terminalId} onChange={id => { setTerminalId(id); setFeatureId(''); }} options={terminals}/>
      <Pick label="Terrain feature" value={featureId} onChange={setFeatureId} options={terrain}/>
      {feature&&battle.terrainPower[feature.id]===false&&<p className="hint">{feature.rules?.cardId===JUNCTION_BOX?'Linked power is off.':'Power is off. Manual controls are available.'}</p>}
      {feature?.rules?.cardId===SERVICE_HATCH&&<Action disabled={!mayMove||!battle.terrainActive[feature.id]} onClick={()=>action({type:'hatchTravel',featureId})}>Cross open hatch</Action>}
      {(terminal||conveyor||retractable||crane||compactor) && <DiceField value={dice} setValue={setDice} count={1} detail={terminal?'Hack with INT at the terminal or within range of a Hacking kit.':'Roll INT when the operation threatens a fighter.'}/>}
      {crane?<>
        <Action disabled={!mayCore} onClick={()=>action({type:'interact',featureId,terminalId:terminalId||undefined,dice:faces,
          crane:{operation:battle.terrainActive[crane.id]?'drop':'pickup'}})}>{battle.terrainActive[crane.id]?'Drop cargo':'Collect cargo'}</Action>
        <Destination key={`${crane.id}:${terrainPosition(board,crane).x}:${terrainPosition(board,crane).y}`} elevation position={terrainPosition(board,crane)} board={board}
          caption="Move crane along cable" onApply={destination=>{if(mayCore)action({type:'interact',featureId,terminalId:terminalId||undefined,dice:faces,crane:{operation:'move',destination}});}}/>
      </>:conveyor?<>
        <label className="field"><span>Belt direction</span><select value={conveyorDirection} onChange={event=>setConveyorDirection(event.target.value==='1'?1:-1)}><option value={1}>Toward high end</option><option value={-1}>Toward low end</option></select></label>
        <NumberField label="Belt distance" value={conveyorDistance} min={.25} max={6} step={.25} suffix="IN" onChange={setConveyorDistance}/>
        <Action disabled={!mayCore} onClick={()=>action({type:'interact',featureId,terminalId:terminalId||undefined,dice:faces,conveyor:{direction:conveyorDirection,distance:conveyorDistance}})}>{terminal?'Hack conveyor':'Operate conveyor'}</Action>
      </>:track?<Destination key={track.id} elevation position={{...terrainPosition(board,track),z:terrainPosition(board,track).z+track.height}} board={board}
        caption={terminal?'Hack and move feature':'Move feature'} onApply={destination=>{if(mayCore)action({type:'interact',featureId,terminalId:terminalId||undefined,dice:faces,destination});}}/>:
        <Action disabled={!mayCore || !featureId} onClick={() => action({ type: 'interact', featureId, terminalId: terminalId || undefined, dice: faces })}>
          {compactor?(battle.terrainActive[featureId]?'Reopen compactor':'Close compactor'):terminal?'Hack linked feature':'Use physical control'}</Action>}
      {!terminal&&!track&&!crane&&featureId&&availableSkill('V2-339')&&<Action onClick={()=>action({type:'interact',featureId,free:true,dice:faces,
        conveyor:conveyor?{direction:conveyorDirection,distance:conveyorDistance}:undefined})}>Free Interact with Smart</Action>}
    </details>}
    {doors.length>0&&<details><summary>Breach doorway</summary>
      <Pick label="Doorway" value={breachId} onChange={setBreachId} options={doors}/>
      <Pick label="Breach weapon (optional)" value={breachWeapon} onChange={setBreachWeapon} options={state.weapons.filter(item=>{
        const keywords=battle.pack.cards.find(card=>card.id===item.ownerId)?.profile.keywords;
        return Array.isArray(keywords)&&keywords.some(entry=>entry.id==='V2-241');
      }).map(item=>({id:item.id,name:battle.pack.cards.find(card=>card.id===item.ownerId)!.name}))}/>
      <DiceField value={dice} setValue={setDice} count={1} detail="STR test, +4 if using a Breach weapon."/>
      <div className="button-pair"><Action disabled={!breachId||!mayCore} onClick={()=>action({type:'breach',doorId:breachId,weaponId:breachWeapon||undefined,dice:faces})}>Force doorway</Action>
        {!!state.supplies['V2-501']&&<Action disabled={!breachId||!mayCore} onClick={()=>action({type:'breach',doorId:breachId,charge:true})}>Use Breaching charge</Action>}</div>
    </details>}
    {(skills.length>0||chems.length>0||!!state.supplies['V2-509'])&&<details><summary>Skills and chems</summary>
      {skills.length>0&&<><Pick label="Skill" value={skillId} onChange={id=>{setSkillId(id);setSkillTargets([]);}} options={skills}/>
        {skillId&&!selfSkill&&(skillId==='V2-316'?enemy:friend).map(option=><label key={option.id} className="property-line"><span>{option.name}</span><input type="checkbox" checked={skillTargets.includes(option.id)} onChange={e=>setSkillTargets(e.target.checked?[...skillTargets,option.id]:skillTargets.filter(id=>id!==option.id))}/></label>)}
        {skillId&&<><DiceField value={dice} setValue={setDice} count={['V2-311','V2-536'].includes(skillId)?0:1}/><Action disabled={!mayCore||(!selfSkill&&!skillTargets.length)||['V2-536','V2-342'].includes(skillId)&&skillTargets.length!==2} onClick={()=>action({type:'skill',skillId,targetIds:skillTargets,dice:faces})}>{selfSkill||skillId==='V2-536'?'Activate skill':'Resolve skill test'}</Action></>}
      </>}
      {chems.length>0&&<><Pick label="Chem dose" value={chemId} onChange={setChemId} options={chems}/><Pick label="Chem recipient" value={allyId} onChange={setTarget} options={friend}/>
        <div className="button-pair"><Action disabled={!mayCore||!chemId} onClick={()=>action({type:'chem',ownerId:chemId,targetId:allyId})}>Use chem</Action>
          {actor.profileSnapshot.loadout?.some(item=>item.equipmentId==='settlements:V2-337')&&<Action disabled={!chemId} onClick={()=>action({type:'chem',ownerId:chemId,targetId:allyId,free:true})}>Administer with Doc</Action>}</div></>}
      {!!state.supplies['V2-509']&&<><Pick label="Antidote recipient" value={allyId} onChange={setTarget} options={friend.filter(option=>battle.fighters[option.id].poison)}/>
        <Action disabled={!mayCore||!allyId||!battle.fighters[allyId].poison} onClick={()=>action({type:'antidote',targetId:allyId})}>Use Antidote</Action></>}
    </details>}
    {(casualties.length>0||state.carrying)&&<details><summary>Carry, secure, rescue and loot</summary>
      <Pick label="Casualty" value={casualty} onChange={id=>{setCasualty(id);setLoot('');}} options={casualties}/>
      {casualty&&<><DiceField value={dice} setValue={setDice} count={1} detail="Use the STR test die for Carry."/>
        <div className="button-pair">{(['carry','secure','rescue'] as const).map(type=><Action key={type} disabled={!mayCore} onClick={()=>action({type,targetId:casualty,dice:faces})}>{type}</Action>)}</div>
        <Pick label="Loot item" value={loot} onChange={setLoot} options={lootOptions}/><Action disabled={!loot||!mayCore} onClick={()=>action({type:'loot',targetId:casualty,itemId:loot})}>Loot item</Action></>}
      {state.carrying&&<Destination position={actor.position!} board={board} caption="Drop at this point" onApply={destination=>action({type:'drop',destination})}/>}
    </details>}
    {mayCore&&<details><summary>Disengage</summary><DiceField value={dice} setValue={setDice} count={1} detail="Spend Core and test AGI to leave engagement."/>
      <Destination position={actor.position!} board={board} caption="Resolve Disengage" onApply={destination=>action({type:'disengage',destination,dice:faces})}/></details>}
    {(state.carrying||battle.withdrawal===actor.teamId)&&<Action onClick={()=>action({type:'exitBoard'})}>Leave through board edge</Action>}
    {battle.fixture===WORKSHOP_BREAKTHROUGH&&<Action disabled={!mayCore} onClick={()=>action({type:'breakthroughExit'})}>Extract at enemy edge for 3 VP</Action>}
    {battle.weaponTokens.length>0&&<details><summary>Retrieve weapons in contact</summary>{battle.weaponTokens.map(token=><Action key={token.item.id} onClick={()=>action({type:'retrieve',itemId:token.item.id})}>
      Retrieve {battle.pack.cards.find(card=>card.id===token.item.ownerId)?.name} · {token.position.x.toFixed(1)}, {token.position.y.toFixed(1)}″
    </Action>)}</details>}
    <FieldToolControls key={`tools-${actor.id}`} battle={battle} actorId={actor.id} ready={mayCore}/>
    <DeviceControls key={actor.id} battle={battle} actorId={actor.id} enemies={enemy}/>
    {followOptions.length>0&&<Pick label="On Me follow-up (optional)" value={followId} onChange={setFollowId} options={followOptions}/>}
    <Action className="primary full" onClick={() => {
      action({type:'endActivation',followId:followOptions.some(option=>option.id===followId)?followId:undefined});
      setFollowId('');
    }}>End activation</Action>
  </section>;
}

function DeviceControls({battle,actorId,enemies}:{battle:SettlementsBattle;actorId:string;enemies:{id:string;name:string}[]}) {
  const dispatch=useSettlementsBattle(state=>state.dispatch);
  const [toDeploy,setToDeploy]=useState(''),[chosen,setChosen]=useState(''),[target,setTarget]=useState(''),[live,setLive]=useState(1);
  const [positions,setPositions]=useState<UnitPosition[]>([]);
  const [attackMode,setAttackMode]=useState<'shoot'|'fight'>('shoot'),[arm,setArm]=useState('');
  const {dice,setDice,faces}=useDice();
  const choices=settlementsDeviceOptions(battle,actorId);
  const active=battle.devices.filter(device=>!['destroyed','disarmed'].includes(device.state));
  if(!choices.length&&!active.length)return null;
  const device=active.find(item=>item.id===chosen);
  const card=device&&battle.pack.cards.find(card=>card.id===device.ownerId);
  const controllable = device&&device.operatorId===actorId&&/ drone$/.test(String(card?.profile.device_type).toLowerCase());
  const actor=battle.setup.units.find(unit=>unit.id===actorId)!;
  const weapons=settlementsWeapons(battle,actorId,attackMode);
  const weaponId=weapons.find(item=>item.id===arm)?.id??weapons[0]?.id;
  const state=battle.fighters[actorId];
  return <details><summary>Devices and drones</summary>
    {choices.length>0&&<><Pick label="Device to deploy" value={toDeploy} onChange={id=>{setToDeploy(id);setPositions([]);}} options={choices}/>
      {toDeploy&&<><DiceField value={dice} setValue={setDice} count={1} detail="Spend Core and test INT to deploy."/>
        {toDeploy==='V2-551'&&<><NumberField label="Live token (1–3)" min={1} max={3} value={live} onChange={setLive}/><p className="hint">{positions.length}/3 positions chosen. Choose the three tokens privately.</p></>}
        <Destination position={actor.position!} board={battle.setup.board} caption={toDeploy==='V2-551'&&positions.length<2?'Add token position':'Deploy at this position'} onApply={position=>{
          const next=[...positions,position];if(toDeploy==='V2-551'&&next.length<3){setPositions(next);return;}
          if(dispatch({type:'deployDevices',ownerId:toDeploy,positions:next,dice:faces,liveToken:live-1})){setDice('');setPositions([]);}
        }}/>
      </>}
    </>}
    {active.length>0&&<Pick label="Fielded device" value={chosen} onChange={setChosen} options={active.map(item=>({id:item.id,name:`${item.concealed?'Concealed device':battle.pack.cards.find(card=>card.id===item.ownerId)?.name} · ${item.state}`}))}/>}
    {device&&settlementsDeviceTargets(battle,actorId).some(target=>target.id===device.id)&&<details><summary>Attack device</summary>
      <label className="field"><span>Device attack type</span><select value={attackMode} onChange={event=>{setAttackMode(event.target.value as typeof attackMode);setArm('');}}>
        <option value="shoot">Shoot</option><option value="fight">Fight</option>
      </select></label>
      <Pick label="Weapon against device" value={weaponId??''} onChange={setArm} options={weapons}/>
      <Action disabled={!weaponId||!state.core||!settlementsAttackAvailable(state)} onClick={()=>{
        if(weaponId)dispatch({type:'attackDevice',deviceId:device.id,mode:attackMode,weaponId});
      }}>Declare device attack</Action>
    </details>}
    {device&&<details><summary>Inspect, disarm or repair</summary><DiceField value={dice} setValue={setDice} count={1}/>
      <div className="button-pair">{(['observe','disarm','repair','power-up'] as const).map(operation=><Action key={operation} onClick={()=>{if(dispatch({type:'device',id:device.id,operation,dice:faces}))setDice('');}}>{operation}</Action>)}</div>
      {!!battle.fighters[actorId].supplies['V2-265']&&<Action onClick={()=>dispatch({type:'device',id:device.id,operation:'repair',repairPack:true})}>Use Repair pack</Action>}
    </details>}
    {controllable&&<details open><summary>Paired drone actions</summary>
      <Destination key={device.id} position={device.position} board={battle.setup.board} elevation={card?.profile.device_type==='Aerial drone'} caption="Move drone" onApply={point=>dispatch({type:'drone',id:device.id,operation:'move',point})}/>
      {card?.profile.device_type==='Aerial drone'&&<Action onClick={()=>dispatch({type:'drone',id:device.id,operation:'hover'})}>{device.flight?'Switch to Hover':'Switch to Flight'}</Action>}
      {card&&['V2-544','V2-546','V2-548'].includes(card.id)&&<><Pick label="Drone target" value={target} onChange={setTarget} options={enemies}/>
        <DiceField value={dice} setValue={setDice} count={card.id==='V2-544'?1:card.id==='V2-546'?2:0}/>
        <Action disabled={!target} onClick={()=>{if(dispatch({type:'drone',id:device.id,operation:card.id==='V2-544'?'mark':card.id==='V2-546'?'shoot':'ram',targetId:target,dice:faces}))setDice('');}}>{card.id==='V2-544'?'Mark target':card.id==='V2-546'?'Shoot Marked target':'Ram target'}</Action>
      </>}
      <Action onClick={()=>dispatch({type:'drone',id:device.id,operation:'end'})}>Finish drone activation</Action>
    </details>}
  </details>;
}

function PhaseControls({ battle }: {battle: SettlementsBattle}) {
  const { dispatch } = useSettlementsBattle();
  const { dice, setDice, faces } = useDice();
  const [support,setSupport]=useState<Record<string,string>>({});
  if(battle.phase==='fire')return <section className="mechanic-result"><h3>End Phase · On Fire</h3>
    <DiceField value={dice} setValue={setDice} count={1} detail="Roll a d6 for each burning fighter. A 4+ extinguishes the fire."/>
    <div className="button-pair">{battle.fireQueue.map(id=><Action key={id} onClick={()=>{if(dispatch({type:'fire',actorId:id,dice:faces}))setDice('');}}>Fire check · {name(battle,id)}</Action>)}</div>
  </section>;
  if (battle.phase === 'initiative') return <section className="mechanic-result"><h3>Round {battle.round} initiative</h3>
    <DiceField value={dice} setValue={setDice} count={2} detail={`Roll in crew order: ${battle.setup.teamIds.map(id => label(battle, id)).join(', ')}.`}/>
    <Action onClick={() => { if (dispatch({ type: 'initiative', dice: faces })) setDice(''); }}>Resolve initiative</Action>
  </section>;
  if (battle.phase === 'first-choice') return <section className="mechanic-result"><h3>{label(battle, battle.firstChoice)} chooses who goes first</h3>
    <div className="button-pair">{battle.setup.teamIds.map(id => <Action key={id} onClick={() => dispatch({ type: 'chooseFirst', teamId: id })}>{label(battle, id)} first</Action>)}</div>
  </section>;
  if (battle.phase === 'morale') return <section className="mechanic-result"><h3>End Phase · Break and Rally</h3>
    <DiceField value={dice} setValue={setDice} count={1} detail="Either crew may roll next. Choose one fighter at a time."/>
    {battle.setup.teamIds.map(id => <div key={id}><p>{label(battle, id)}</p>{battle.moraleQueue.filter(item => battle.setup.units.some(unit => unit.id === item.id && unit.teamId === id)).map(item => {
      const options = item.rally ? [] : commandingPresence(battle,item.id).map(unit=>({id:unit.id,name:unit.profileSnapshot.name}));
      const selected=options.find(option=>option.id===support[item.id])?.id;
      return <div className="button-pair" key={item.id}>
        {options.length>0&&<Pick label={`${name(battle,item.id)} · Commanding Presence (optional)`} value={selected??''} onChange={id=>setSupport({...support,[item.id]:id})} options={options}/>}
        <Action onClick={() => { if (dispatch({ type: 'morale', actorId: item.id, dice: faces,providerId:selected })) setDice(''); }}>{name(battle, item.id)} · {item.rally ? 'Rally' : 'Break'}</Action>
      </div>;
    })}</div>)}
  </section>;
  if (battle.phase === 'finished') return <section className="mechanic-result"><h3>{battle.winner ? `${label(battle, battle.winner)} wins` : 'Draw'}</h3><p>{battle.result}</p></section>;
  return <ActivationControls key={battle.actorId ?? 'choose'} battle={battle}/>;
}

function download(battle: SettlementsBattle) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(battle)], {type: 'application/json'}));
  const link = document.createElement('a'); link.href = url; link.download = 'settlements-battle.json'; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function TableRuling({ battle }: {battle: SettlementsBattle}) {
  const dispatch = useSettlementsBattle(state => state.dispatch);
  const [owner, setOwner] = useState('');
  const [target, setTarget] = useState('');
  const [reason, setReason] = useState('');
  const [cost, setCost] = useState<'none' | 'move' | 'core' | 'both'>('none');
  const [kind, setKind] = useState<SettlementsRulingEffect['kind']>('fighter');
  const [change, setChange] = useState('');
  const [effects, setEffects] = useState<{effect:SettlementsRulingEffect; label:string}[]>([]);
  const [value, setValue] = useState(0);
  const { dice, setDice, faces } = useDice();
  const [position,setPosition]=useState<UnitPosition>();
  const board=battle.setup.board;
  const features=[...board.structures,...board.elements,...board.markers].filter(object=>object.rules?.systemId==='settlements');
  const options=kind==='fighter'?battle.setup.units.map(unit=>({id:unit.id,name:`${label(battle,unit.teamId)} · ${name(battle,unit.id)}`})):
    kind==='device'?battle.devices.map(device=>({id:device.id,name:`${battle.pack.cards.find(card=>card.id===device.ownerId)?.name??device.ownerId} · ${device.state}`})):features;
  const deviceStates=['active','offline','down','destroyed','disarmed'] as const;
  const changeOptions=kind==='fighter'?[['wounds','Set Wounds'],['stress','Set Stress'],['pin','Pin fighter'],['poison','Apply Poisoned'],['releaseHold','Release Grapple'],['position','Place fighter'],['remove','Remove Out of Action']]:
    kind==='device'?[['position','Place device'],...deviceStates.map(state=>[state,`Set ${state}`])]:[['enable','Open or enable'],['disable','Close or disable']];
  const currentPosition=(kind==='device'?battle.devices.find(device=>device.id===target)?.position:battle.setup.units.find(unit=>unit.id===target)?.position)??{x:0,y:0,z:0};
  function queuedEffect():SettlementsRulingEffect {
    if(kind==='device')return change==='position'?{kind,id:target,position}:{kind,id:target,state:deviceStates.find(state=>state===change)};
    if(kind==='feature')return {kind,id:target,enabled:change==='enable'};
    if(change==='wounds'||change==='stress')return {kind,id:target,[change]:value};
    if(change==='position')return {kind,id:target,position};
    return {kind,id:target,[change]:true};
  }
  return <details><summary>Record a table ruling</summary>
    <p className="hint">Use this for improvised actions or a profile that needs a manual result. Rulings are included in the battle log.</p>
    <Pick label="Owning card" value={owner} onChange={setOwner} options={battle.pack.cards.map(card => ({id:card.id, name:`${card.name} · ${card.id}`}))}/>
    <label className="field"><span>Agreed outcome</span><textarea value={reason} maxLength={1000} onChange={e => setReason(e.target.value)}/></label>
    <label className="field"><span>Action spent</span><select value={cost} onChange={e => setCost(e.target.value as typeof cost)}><option value="none">None or already paid</option><option value="move">Move</option><option value="core">Core</option><option value="both">Move and Core</option></select></label>
    <details><summary>Apply board effects · {effects.length}</summary>
      <label className="field"><span>Target type</span><select value={kind} onChange={event=>{setKind(event.target.value as typeof kind);setTarget('');setChange('');setPosition(undefined);}}><option value="fighter">Fighter</option><option value="device">Device</option><option value="feature">Board feature</option></select></label>
      <Pick label="Affected target" value={target} onChange={id=>{setTarget(id);setPosition(undefined);}} options={options}/>
      {target&&<label className="field"><span>Effect</span><select value={change} onChange={event=>{setChange(event.target.value);setPosition(undefined);}}><option value="">Choose an effect</option>{changeOptions.map(([value,name])=><option key={value} value={value}>{name}</option>)}</select></label>}
      {target&&change==='position'&&<><Destination key={target} elevation position={currentPosition} board={board} caption="Use these coordinates" onApply={setPosition}/>{position&&<p className="hint">{position.x}, {position.y}, {position.z}″</p>}</>}
      {target&&(change==='wounds'||change==='stress')&&<NumberField label="New value" max={change==='wounds'?4:7} value={value} onChange={setValue}/>}
      <Action disabled={!target||!change||change==='position'&&!position||effects.length>=32} onClick={()=>{
        const option=options.find(option=>option.id===target);
        setEffects([...effects,{effect:queuedEffect(),label:`${option?.name} · ${changeOptions.find(([key])=>key===change)?.[1]}`}]);
        setChange('');setPosition(undefined);
      }}>Queue effect</Action>
      {effects.map((item,index)=><div className="property-line" key={index}><span>{item.label}</span><Action onClick={()=>setEffects(effects.filter((_,i)=>i!==index))}>Remove</Action></div>)}
    </details>
    <label className="field"><span>Recorded dice faces (optional)</span><input value={dice} onChange={e => setDice(e.target.value)}/></label>
    <Action disabled={!owner||!reason.trim()||!!change} onClick={() => {
      if (dispatch({type:'adjudicate',cardId:owner,reason,cost,dice:faces,effects:effects.map(item=>item.effect)})) {
        setReason('');setDice('');setChange('');setValue(0);setEffects([]);setCost('none');
      }
    }}>Record ruling</Action>
  </details>;
}

export default function SettlementsBattlePanel({ battle }: {battle: SettlementsBattle}) {
  const { save, reset, dispatch, message, error } = useSettlementsBattle();
  const [withdraw, setWithdraw] = useState('');
  return <>
    <section className="mechanic-result"><h3>{battle.setup.board.name} · Settlements r{battle.pack.revision}</h3>
      <p>Round {battle.round}/{battle.roundLimit} · {battle.setup.teamIds.map(id => `${label(battle, id)} ${battle.scores[id]} VP`).join(' / ')}</p>
      {battle.variant!=='baseline'&&<p className="hint">Variant · full off-hand ATK for two naturally one-handed ATK 2 melee weapons.</p>}
    </section>
    {battle.eyesPeeled?<EyesPeeledControls battle={battle}/>:
      battle.forcedBreak?<ImmediateBreakControls battle={battle}/>:
      battle.pending ? <PendingControls key={`${battle.pending.kind}/${battle.events.length}`} battle={battle}/> : <PhaseControls key={battle.phase} battle={battle}/>}
    {!battle.pending && battle.phase !== 'finished' && <TableRuling battle={battle}/>}
    {battle.phase === 'finished' && <SettlementsCampaignPanel battle={battle} pack={battle.pack}/>}
    <FormError message={error}/>{message && <p role="status">{message}</p>}
    <details><summary>Fighters and statuses</summary>{battle.setup.units.map(unit => {
      const state = battle.fighters[unit.id];
      return <div className="property-line" key={unit.id}><span>{label(battle, unit.teamId)} · {unit.profileSnapshot.name}</span><b>{unit.stats.wounds} W · {state.stress} Stress · {state.health}{state.alert ? ' · ALERT' : ''}{state.hidden ? ' · Hidden' : ''}{state.heldBy?' · Grappled':''}{state.holding?' · Grappling':''}{state.fire!==null?' · On Fire':''}{state.poison?` · Poisoned (−${state.poison.loss} MOVE)`:''}{state.morale ? ` · ${state.morale}` : ''}</b></div>;
    })}</details>
    <details><summary>Battle log · {battle.events.length} events</summary><ol>{battle.events.slice(-100).map(event => <li key={event.number}><p>{event.detail}</p><small>R{event.round} · {event.owners.join(', ')}</small></li>)}</ol></details>
    <details><summary>Save, reset and withdrawal</summary><div className="button-pair"><Action onClick={save}>Save Settlements battle</Action><Action onClick={() => download(battle)}>Export battle</Action></div>
      <Action onClick={reset}>Reset fixture</Action>
      {battle.phase !== 'finished' && !battle.pending && !battle.withdrawal && <><Pick label="Withdrawing crew" value={withdraw} onChange={setWithdraw} options={battle.setup.teamIds.map(id => ({ id, name: label(battle, id) }))}/><Action disabled={!withdraw} onClick={() => dispatch({ type: 'withdraw', teamId: withdraw, agreed: true })}>Both players agree to end battle</Action>
        <Action disabled={!withdraw||battle.round<=2} onClick={()=>dispatch({type:'withdraw',teamId:withdraw,agreed:false})}>Declare withdrawal and play on</Action></>}
    </details>
  </>;
}
