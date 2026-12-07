import AutomatedPlayerControls from './AutomatedPlayerControls';
import PortableBattleControls from './PortableBattleControls';
import { DemoBattle, ImportBattle, SavedBattleActions } from './battle/BattleFiles';
import BattleFeed from './BattleFeed';
import BattleExit from './BattleExit';
import UnitMark from './battle/UnitMark';
import ReactionWindow from './ReactionWindow';

import InitiativeQueue from './InitiativeQueue';

import {actionLabels} from './ActionEconomyEditor';

import {actionCost,canAffordAction,grantedBudget} from '../simulation/battleActionEconomy';

import { useBattleNav } from '../state/battleNav';
import { useEditor } from '../state/editor';
import { rosterLook, unitNumbers } from '../simulation/battleSetupFlow';

import { useEffect, useRef, useState } from "react";

import { ChevronsLeft, ChevronsRight, Download, Ellipsis, Flag, List, Pause, Play, Save, Users } from "lucide-react";
import { Action, NumberField, TextField } from "./Controls";

import { Button, Dialog, Meter, Tab, tabListKeys } from './components';

import { useBattle } from "../state/battle";

import { useCombat } from "../state/combat";

import { useSpatial } from "../state/spatial";

import { useBattleVisuals } from '../state/battleVisuals';

import { useReducedMotion } from './useReducedMotion';

import { goToWorkspace } from './shell/navigate';

import { handoffUnitId, turnKey } from './hud/turnHandoff';

import { outcomeCue, presentBattleText } from './hud/presentBattleText';

import './hud/hud.css';

import {

  activationCandidates,

  canUnitAct,

} from "../simulation/battleActivations";

import type {

  BattleAction,

  BattleRuntime,

} from "../simulation/battleRuntimeTypes";

import type { UnitPosition } from "../simulation/deployment";

import MilestonePlay,{areaOutline} from './MilestonePlay';
import Phase2BattleControls from './Phase2BattleControls';
import {previewArea,type AreaRule} from '../simulation/areaEffects';
import {defaultSpatialConfig} from '../simulation/spatialGeometry';


function Field({

  label,

  children,

}: {

  label: string;

  children: React.ReactNode;

}) {

  return (

    <label className="field">

      <span>{label}</span>

      {children}

    </label>

  );

}

function clone<T>(value: T): T {

  return structuredClone(value);

}

function parseRolls(raw: string): number[] | undefined {

  const text = raw.trim();

  if (!text) return undefined;

  const values = text

    .split(/[\s,]+/)

    .filter(Boolean)

    .map(Number);

  if (values.some((value) => !Number.isFinite(value)))

    throw Error("Manual rolls must be finite numbers separated by commas.");

  return values;

}



export default function CombatPanel() {
  const setup = useBattle((s) => s.setup),
    battleActive = useBattle((s) => s.active),
    locked = useBattle((s) => s.interactionLocked),
    selectedId = useBattle((s) => s.selectedId),
    select = useBattle((s) => s.select);
  const spatial = useSpatial(),
    runtime = useCombat((s) => s.runtime),
    busy = useCombat((s) => s.busy),
    message = useCombat((s) => s.message),
    combat = useCombat();
  const [manual, setManual] = useState(""),
    [weapon, setWeapon] = useState(""),
    [target, setTarget] = useState(""),
    [terrain, setTerrain] = useState(""),
    [terrainOp, setTerrainOp] = useState<
      "open" | "close" | "unlock" | "lock" | "use"
    >("use"),
    [destination, setDestination] = useState<UnitPosition>({
      x: 1,
      y: 1,
      z: 0,
    }),
    [error, setError] = useState("");
  const [confirm, setConfirm] = useState<null | 'reset' | 'end'>(null);
  const [side, setSide] = useState<'log' | 'units' | 'objectives' | 'more'>('log');
  const [sideOpen, setSideOpen] = useState<boolean | null>(null);
  const [compactSide, setCompactSide] = useState(() => window.matchMedia('(max-width: 1279px)').matches);
  const sideTabs = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const media = window.matchMedia('(max-width: 1279px)');
    const sync = () => {
      if (media.matches && document.activeElement?.closest('.hud-side-content')) {
        sideTabs.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus();
      }
      setSideOpen(null);
      setCompactSide(media.matches);
    };
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);
  const sideVisible = sideOpen ?? !compactSide;
  const [flash, setFlash] = useState(false);
  const seenTurn = useRef<string | null>(null);
  const reduced = useReducedMotion();
  const handoffKey = runtime && battleActive && locked ? turnKey(runtime) : '';
  useEffect(() => {
    if (!handoffKey) return;
    const currentRuntime = useCombat.getState().runtime;
    if (!currentRuntime) return;
    const changed = seenTurn.current !== null && seenTurn.current !== handoffKey;
    seenTurn.current = handoffKey;
    const id = handoffUnitId(currentRuntime);
    if (id) select(id);
    const unit = currentRuntime.setup.units.find(item => item.id === id);
    if (unit?.position) useBattleVisuals.getState().requestFocus(unit.position);
    if (!changed || reduced) return;
    setFlash(true);
    const timer = window.setTimeout(() => setFlash(false), 700);
    return () => window.clearTimeout(timer);
  }, [handoffKey, reduced, select]);
  const active = (

      runtime && battleActive && locked ? runtime : null

    ) as BattleRuntime | null,

    activeSetup = active?.setup ?? setup,

    units = activeSetup?.units ?? [],

    current = units.find((u) => u.id === selectedId) ?? units[0] ?? null,

    actorId = current?.id ?? "",

    actorTeam = current?.teamId;

  useEffect(() => {

    if (current?.position) setDestination(clone(current.position));

  }, [

    current?.id,

    current?.position?.x,

    current?.position?.y,

    current?.position?.z,

  ]);

  const teamName = (id: string) =>

    activeSetup?.content.teams.find((t) => t.id === id)?.name ?? id;

  const unitLabel = (unit: (typeof units)[number]) =>

    `${unit.profileSnapshot.name}${numbers[unit.id] ? ` #${numbers[unit.id]}` : ''} / ${teamName(unit.teamId)}`;

  const affordable = (key:keyof typeof actionLabels) => !!active && canAffordAction(active,actorId,key);

  const targets = units.filter(

      (u) => u.id !== actorId && u.position && u.teamId !== actorTeam && !active?.eliminated.includes(u.id),

    ),

    entities = activeSetup

      ? [

          ...activeSetup.board.structures,

          ...activeSetup.board.elements,

          ...activeSetup.board.markers,

        ]

      : [],

    interactables = entities,

    weapons = (current?.profileSnapshot.loadout ?? []).filter(

      (w) =>

        activeSetup?.content.equipment?.find((e) => e.id === w.equipmentId)

          ?.weapon,

    );

  const selectedWeapon=weapon?activeSetup?.content.equipment?.find(equipment=>equipment.id===weapon)?.weapon:undefined,
    areaTarget=targets.find(unit=>unit.id===target),
    legacyAreaRule:AreaRule|undefined=selectedWeapon&&selectedWeapon.targetShape!=="single"?{shape:selectedWeapon.targetShape,size:selectedWeapon.areaSize,coneAngle:selectedWeapon.coneAngle??60,lineWidth:selectedWeapon.lineWidth??1,range:Math.max(0,...selectedWeapon.rangeBands.map(band=>band.max)),sameFloor:false,heightTolerance:Math.max(activeSetup?.board.width??0,activeSetup?.board.depth??0),requireSight:true,obstruction:"block",includeSelf:false,friendlyFire:false,maxTargets:500,order:"setup",checks:"shared",damage:"shared",falloff:[{distance:0,multiplier:1}]}:undefined,
    legacyAreaPreview=active&&current?.position&&areaTarget?.position&&legacyAreaRule?previewArea(active.setup,active.setup.spatial??defaultSpatialConfig(active.setup.board),current.id,legacyAreaRule.shape==="circle"?areaTarget.position:current.position,areaTarget.position,legacyAreaRule):null;
  const turnMode = active?.rules.turnMode ?? "team",

    activationIds = active?.activation?.unitIds ?? [],

    activationCompleted = active?.activation?.completed ?? [],

    activationUnits = units.filter((u) => activationIds.includes(u.id)),

    activationCandidatesList =

      active && turnMode !== "team" ? activationCandidates(active) : [],

    activationRemaining = activationIds.length

      ? activationIds.filter((id) => !activationCompleted.includes(id)).length

      : units.filter(

          (unit) =>

            !active?.eliminated.includes(unit.id) &&

            (unit.stats[active?.rules.healthStatId ?? ""] ?? 0) > 0 &&

            !activationCompleted.includes(unit.id),

        ).length,

    selectedCandidate = activationCandidatesList.includes(actorId)

      ? actorId

      : "",

    currentTeam =

      activationUnits[0]?.teamId ??

      active?.teamOrder[

        active.turnIndex % Math.max(1, active.teamOrder.length)

      ],

    actionCount = active?.actions[actorId] ?? 0,

    canAct =

      !!active &&

      !busy &&

      !active.reaction &&

      active.status === "playing" &&

      canUnitAct(active, actorId) &&

      !active.eliminated.includes(actorId) &&

      actionCount > 0,

    finished = active?.status === "finished";

  const dispatch = (action: BattleAction) => {

    try {

      setError("");

      const manualRolls =

        "manualRolls" in action && action.type !== 'objectiveInteract' ? parseRolls(manual) : undefined;
      void combat.dispatch({

        ...action,

        ...("manualRolls" in action && action.type !== 'objectiveInteract' ? { manualRolls } : {}),
      });

    } catch (e) {

      setError(e instanceof Error ? e.message : "Invalid action input.");

    }

  };

  const entry = (
    <>
      <PortableBattleControls />
      <SavedBattleActions />
      <DemoBattle />
      <ImportBattle onError={setError} />
    </>
  );
  if (!active) return null;
  const last = active.events.at(-1),
    chosenEntity = interactables.find((e) => e.id === terrain),
    pauseOrResume =
      active.status === "paused" ? (
        <Action disabled={busy || finished} onClick={() => combat.resume()}>
          <Play size={14} />
          Resume
        </Action>
      ) : (
        <Action disabled={busy || finished} onClick={() => combat.pause()}>
          <Pause size={14} />
          Pause
        </Action>
      );
  const numbers = unitNumbers(active.setup);
  const namePairs: Array<[string, string]> = [];
  for (const unit of units) {
    const number = numbers[unit.id];
    namePairs.push([unit.id, number == null ? unit.profileSnapshot.name : `${unit.profileSnapshot.name} ${number}`]);
  }
  for (const team of active.setup.content.teams) namePairs.push([team.id, team.name]);
  const show = (value: string) => presentBattleText(value, namePairs);
  const teamLook = currentTeam ? rosterLook(active.setup.content.teams, currentTeam) : null;
  const currentLook = current ? rosterLook(active.setup.content.teams, current.teamId) : null;
  const currentNumber = current ? numbers[current.id] : null;
  const healthId = active.rules.healthStatId;
  const hp = current?.stats[healthId] ?? 0;
  const maxHp = active.setup.content.stats.find(stat => stat.id === healthId)?.max ?? Math.max(1, hp);
  const budget = current ? grantedBudget(active, actorId) : 0;
  const blocked = (key?: keyof typeof actionLabels) => {
    if (busy) return 'Resolving the last action.';
    if (finished) return 'The battle is over.';
    if (active.status === 'paused') return 'The battle is paused.';
    if (active.reaction) return 'Resolve the reaction first.';
    if (active.status !== 'playing') return 'The battle is not in progress.';
    if (active.eliminated.includes(actorId)) return 'This unit is out of the battle.';
    if (!canUnitAct(active, actorId)) return 'It is not this unit’s turn.';
    if (actionCount <= 0) return 'No actions left.';
    if (key && !affordable(key)) return `Not enough actions for ${actionLabels[key]}.`;
    return '';
  };
  const moveReason = blocked('move');
  const attackReason = blocked('ranged') || (!areaTarget ? 'Choose an enemy first.' : '');
  const rangedOff = !canAct || !areaTarget || !affordable('ranged') || (!!legacyAreaPreview && !legacyAreaPreview.legal);
  const reason = [moveReason ? `Move: ${moveReason}` : '', rangedOff && attackReason ? `Attack: ${attackReason}` : ''].filter(Boolean).join(' ');
  const jump = (next: typeof side, focus = false) => {
    setSide(next);
    setSideOpen(true);
    requestAnimationFrame(() => {
      const section = document.getElementById(`hud-${next}`);
      section?.scrollIntoView({ block: 'nearest' });
      if (focus) section?.focus({ preventScroll: true });
    });
  };
  const scenario = active.phase2?.configuration.scenarios.find(item => item.id === active.phase2?.scenarioId);
  const cue = last ? outcomeCue(show(last.summary)) : null;
  const runConfirm = () => {
    const which = confirm;
    setConfirm(null);
    if (which === 'reset') dispatch({ type: 'scenarioReset' });
    else if (which === 'end' && active.phase2) dispatch({ type: 'endBattle' });
    else combat.leave();
  };
  return (
    <section className="live-hud" aria-label="Combat controls" data-side-open={sideVisible}>
      <header className="hud-top">
        <BattleExit />
        <p className="hud-round">Round {active.round}</p>
        <p className={`hud-team${flash ? ' flash' : ''}`} data-testid="active-team">{teamLook && <UnitMark look={teamLook} label={teamName(currentTeam!).slice(0, 1)} />}{currentTeam ? teamName(currentTeam) : 'No active team'}</p>
        <p className="hud-scores">{active.teamOrder.map(id => <span key={id}><UnitMark look={rosterLook(active.setup.content.teams, id)} label={teamName(id).slice(0, 1)} />{teamName(id)} {active.scores[id] ?? 0}</span>)}</p>
        {pauseOrResume}
        <Action disabled={busy} onClick={() => combat.save()}><Save size={14} />Save</Action>
        <Action disabled={busy} onClick={() => {
          const url = URL.createObjectURL(new Blob([JSON.stringify(active)], { type: 'application/json' }));
          const a = document.createElement('a');
          a.href = url; a.download = 'nexus-battle.json'; a.click();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        }}><Download size={14} />Export</Action>
        <details className="hud-menu">
          <summary>Battle menu</summary>
          <div>
            <Button disabled={busy} onClick={() => useBattleNav.getState().show({view:'load',tab:'batches'})}>Load or simulate</Button>
            {!!scenario?.resettable && <Button variant="danger" disabled={busy || !active.phase2?.resetSnapshot} onClick={() => setConfirm('reset')}><span aria-hidden="true">✗ </span>Reset scenario</Button>}
            <Button variant="danger" disabled={busy} onClick={() => setConfirm('end')}><span aria-hidden="true">✗ </span>End battle</Button>
          </div>
        </details>
        <Button variant="tertiary" aria-label="Reset to isometric view" onClick={() => useEditor.getState().resetCamera()}>Reset view</Button>
        <button type="button" className="action" onClick={() => goToWorkspace('board')}>Close Battle controls</button>
      </header>
      <div className="hud-side" onKeyDown={event => {
        if (event.key === 'Escape' && sideVisible && compactSide && !event.defaultPrevented) {
          event.stopPropagation();
          sideTabs.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus();
          setSideOpen(false);
        }
      }}>
        <div className="hud-side-nav">
          <Button variant="tertiary" aria-expanded={sideVisible} aria-controls="hud-side-content"
            aria-label={sideVisible ? 'Collapse battle side panel' : 'Expand battle side panel'}
            title={sideVisible ? 'Collapse battle side panel' : 'Expand battle side panel'}
            onClick={() => setSideOpen(!sideVisible)}>
            {sideVisible ? <ChevronsRight size={18} aria-hidden="true" /> : <ChevronsLeft size={18} aria-hidden="true" />}
          </Button>
          <div className="hud-tabs" ref={sideTabs} role="tablist" aria-label="Battle side tabs"
            aria-orientation={compactSide || !sideVisible ? 'vertical' : 'horizontal'} onKeyDown={tabListKeys}>
            {([{ id: 'log', label: 'Log', icon: List }, { id: 'units', label: 'Units', icon: Users },
              { id: 'objectives', label: 'Objectives', icon: Flag }, { id: 'more', label: 'More', icon: Ellipsis }] as const).map(({ id, label, icon: Icon }) =>
              <Tab key={id} selected={side === id} aria-label={label} aria-controls={`hud-${id}`} title={label} onClick={() => jump(id)}>
                <Icon size={18} aria-hidden="true" /><span className="hud-tab-label">{label}</span>
              </Tab>)}
          </div>
        </div>
        <div id="hud-side-content" className="hud-side-content" hidden={!sideVisible}>
        <div className="battle-progress" aria-label="Battle progress"><p role="status">{finished ? 'Battle finished' : active.status === 'paused' ? 'Battle paused' : 'Battle in progress'} / Round {active.round} / {currentTeam ? teamName(currentTeam) : 'No active team'}</p></div>
        {active.reaction && <ReactionWindow key={`${active.reaction.triggerActorId}:${active.reaction.index}:${active.checkIndex}`} runtime={active} busy={busy} onAction={action => { setError(''); void combat.dispatch(action); }} />}
        {finished && <p className="battle-outcome" role="status">{active.winner ? `Winner: ${teamName(active.winner)}` : 'Battle finished in a draw.'}</p>}
        <div id="hud-log" tabIndex={-1}><BattleFeed /></div>
        <section id="hud-units" tabIndex={-1} aria-label="Units">
          <details className="live-status-details"><summary>Scores &amp; turn mode</summary>
            <div className="property-line"><span>Scores</span><b>{Object.entries(active.scores).map(([id, score]) => `${teamName(id)}: ${score}`).join(' / ')}</b></div>
            <div className="property-line"><span>MODE</span><b>{turnMode === 'team' ? 'WHOLE TEAM' : turnMode === 'alternating-unit' ? 'ALTERNATING UNITS' : turnMode === 'initiative-unit' ? 'INITIATIVE UNITS' : 'ALTERNATING SQUADS'}</b></div>
            {turnMode !== 'team' && <div className="property-line"><span>ACTIVE GROUP</span><b>{activationUnits.length ? activationUnits.map(unitLabel).join(', ') : 'None'}</b></div>}
          </details>
          {turnMode !== 'team' && <>
            <p className="hint">Completed {activationCompleted.length} / Waiting {activationRemaining}</p>
            <details><summary>Activation rules</summary>
              <p className="hint">{turnMode === 'initiative-unit' ? 'Select the next unit in the initiative queue, then activate it. Scores are fixed for this round and recalculated next round. ' : 'Choose a model from the current team, then activate it. '}{turnMode === 'alternating-squad' ? 'All living members of its squad activate together; unassigned models act alone. ' : ''}End activation forfeits unused actions. Exhausted teams are skipped. A new round starts after every surviving model has finished.</p>
              <p className="hint">Status duration decreases once when its team finishes all activations for the round. Objective capture is limited to once per activation.</p>
            </details>
            {!activationIds.length && <div className="field-grid">
              <Action disabled={busy || !!active.reaction || active.status !== 'playing' || !selectedCandidate} onClick={() => dispatch({ type: 'activate', actorId: selectedCandidate })}>{turnMode === 'alternating-squad' ? 'Activate squad' : 'Activate unit'}</Action>
              {!selectedCandidate && <p className="hint">{turnMode === 'initiative-unit' ? 'Select the next unit from the initiative queue below.' : 'Select an eligible unit from the current team.'}</p>}
            </div>}
          </>}
          {turnMode === 'initiative-unit' && <InitiativeQueue runtime={active} busy={busy} onSelect={select} />}
          {current && <>
            <p className="hint">{current.profileSnapshot.name}{active.eliminated.includes(actorId) ? ' / ELIMINATED' : ''} / HP {current.stats[healthId] ?? ' - '} / actions {actionCount}/{budget} AP</p>
            {(Object.values(active.rules.resourceCosts ?? {}).flat().length > 0 || !!active.rules.resourceRecovery?.length) && <section aria-label="Unit resources"><div className="section-label">RESOURCES</div>{[...new Set([...Object.values(active.rules.resourceCosts ?? {}).flat().map(cost => cost.statId), ...(active.rules.resourceRecovery ?? []).map(rule => rule.statId)])].map(id => <div className="property-line" key={id}><span>{active.setup.content.stats.find(stat => stat.id === id)?.name ?? id}</span><b>{current.stats[id] ?? 0}</b></div>)}{active.rules.resourceRecovery?.length ? <p className="hint">New round: {active.rules.resourceRecovery.map(rule => `${active.setup.content.stats.find(stat => stat.id === rule.statId)?.name ?? rule.statId} +${rule.amount} (cap ${rule.cap})`).join(' · ')}</p> : null}</section>}
            <details className="action-cost-readout"><summary>Action costs · {actionCount} AP available</summary>
              <table className="compact-table"><thead><tr><th>Action</th><th>AP</th><th>Resources</th><th>Budget</th></tr></thead><tbody>{Object.entries(actionLabels).map(([key, label]) => <tr key={key}><td>{label}</td><td>{actionCost(active.rules, key as keyof typeof actionLabels)}</td><td>{active.rules.resourceCosts?.[key as keyof typeof actionLabels]?.map(cost => `${cost.amount} ${active.setup.content.stats.find(stat => stat.id === cost.statId)?.name ?? cost.statId}`).join(', ') || 'None'}</td><td>{affordable(key as keyof typeof actionLabels) ? 'Affordable' : 'Insufficient AP/resources'}</td></tr>)}</tbody></table>
              <p className="hint">Costs are per attempt. Range, target and turn rules also apply. End the turn or activation if no affordable action remains.</p>
            </details>
            {Object.entries(active.statuses?.[actorId] ?? {}).map(([name, value]) => <p className="hint" key={name}>{name}: {value.value} / {value.remaining === null ? 'ongoing' : `${value.remaining} ${turnMode === 'team' ? 'own turns' : 'own team rounds'}`}</p>)}
            <div className="field-grid">
              <Field label="Target"><select aria-label="Target" value={areaTarget?.id ?? ''} onChange={event => setTarget(event.target.value)}><option value="">Choose enemy</option>{targets.map(unit => <option key={unit.id} value={unit.id}>{unitLabel(unit)}</option>)}</select></Field>
              <Field label="Weapon"><select aria-label="Weapon" value={weapon} onChange={event => setWeapon(event.target.value)}><option value="">Default weapon</option>{weapons.map((item, index) => <option key={`${item.equipmentId}-${index}`} value={item.equipmentId}>{activeSetup?.content.equipment?.find(equipment => equipment.id === item.equipmentId)?.name} x {item.quantity}</option>)}</select></Field>
            </div>
            {legacyAreaPreview && legacyAreaRule && <section className={legacyAreaPreview.legal ? 'preview-note' : 'hazard-note'} aria-label="Legacy area weapon preview"><b>{legacyAreaRule.shape.toUpperCase()} WEAPON AREA</b><p>{legacyAreaPreview.legal ? `Affected: ${legacyAreaPreview.targets.map(entry => active.setup.units.find(unit => unit.id === entry.unitId)?.profileSnapshot.name ?? entry.unitId).join(', ')}` : legacyAreaPreview.errors.join(' ')}</p><Action disabled={!legacyAreaPreview.legal} onClick={() => useSpatial.setState({ authoredArea: { outline: areaOutline(legacyAreaPreview, legacyAreaRule), targetIds: legacyAreaPreview.targets.map(entry => entry.unitId) }, preview: null, destination: null })}>Show weapon area on board</Action></section>}
            <details><summary>Manual dice entry</summary><TextField label="Rolls" value={manual} onChange={setManual} /><p className="hint">Blank uses the seeded resolver.</p></details>
            <details open><summary>Movement</summary>
              <div className="field-grid">{(['x', 'y', 'z'] as const).map(axis => <NumberField key={axis} label={`Destination ${axis.toUpperCase()}`} value={destination[axis]} min={0} max={300} step={0.25} onChange={value => setDestination({ ...destination, [axis]: value })} />)}</div>
              <Action disabled={!!moveReason} onClick={() => spatial.previewAt(destination)}>Preview move</Action>
            </details>
            <p className="hint">{spatial.preview ? `${spatial.preview.legal ? 'Legal path' : 'Blocked path'} / cost ${spatial.preview.cost.toFixed(2)} / ${spatial.preview.errors.join(' ')}` : spatial.message}</p>
          </>}
        </section>
        <section id="hud-objectives" tabIndex={-1} aria-label="Objectives">
          <details><summary>Terrain and objective</summary>
            <Field label="Terrain"><select aria-label="Terrain" value={terrain} onChange={event => { setTerrain(event.target.value); const item = interactables.find(entity => entity.id === event.target.value); setTerrainOp(item?.type === 'doorway' ? 'open' : 'use'); }}><option value="">Choose terrain</option>{interactables.map(entity => <option key={entity.id} value={entity.id}>{entity.name} / {entity.type}</option>)}</select></Field>
            {chosenEntity?.type === 'doorway' && <Field label="Door operation"><select aria-label="Door operation" value={terrainOp} onChange={event => setTerrainOp(event.target.value as typeof terrainOp)}>{(['open', 'close', 'unlock', 'lock'] as const).map(operation => <option key={operation} value={operation}>{operation}</option>)}</select></Field>}
            <div className="field-grid">
              <Action disabled={!canAct || !terrain || !affordable('hack')} title={blocked('hack') || undefined} onClick={() => dispatch({ type: 'hack', actorId, terrainId: terrain, manualRolls: undefined })}>Hack <small className="ap-cost" aria-hidden="true">{actionCost(active.rules, 'hack')} AP</small></Action>
              <Action disabled={!canAct || !terrain || !affordable('interact')} onClick={() => dispatch({ type: 'interact', actorId, terrainId: terrain, operation: chosenEntity?.type === 'doorway' ? terrainOp : 'use' })}>Interact <small className="ap-cost" aria-hidden="true">{actionCost(active.rules, 'interact')} AP</small></Action>
              <Action disabled={!canAct || !terrain || !affordable('demolish')} onClick={() => dispatch({ type: 'demolish', actorId, terrainId: terrain })}>Damage terrain <small className="ap-cost" aria-hidden="true">{actionCost(active.rules, 'demolish')} AP</small></Action>
            </div>
          </details>
          {active.milestone && current && <MilestonePlay runtime={active} actorId={actorId} targetId={areaTarget?.id ?? ''} destination={destination} busy={busy} dispatch={dispatch} format={show} />}
          {active.phase2 && <Phase2BattleControls runtime={active} actorId={actorId} busy={busy} dispatch={dispatch} />}
        </section>
        <section id="hud-more" tabIndex={-1} aria-label="More battle controls">
          <AutomatedPlayerControls />
          <details><summary>Battle files and examples</summary>{entry}</details>
        </section>
        {(message || error || finished) && <p className={error ? 'hazard-note' : 'hint'} role={error ? 'alert' : 'status'}>{error || message || (active.winner ? `Winner: ${active.winner}` : 'Battle finished in a draw.')}</p>}
        </div>
      </div>
      <div className="hud-dock">
        {cue && last && <div className="hud-toast" role="status"><span aria-hidden="true">{cue.glyph}</span> <b>{cue.word}.</b> {show(last.summary)}</div>}
        {current && currentLook && <aside className="hud-card" aria-label="Unit card">
          <UnitMark look={currentLook} label={currentNumber ?? '–'} />
          <div><b>{current.profileSnapshot.name}{currentNumber == null ? '' : ` ${currentNumber}`}</b><span data-testid="unit-card-team">{teamName(current.teamId)}</span></div>
          <Meter label="Health" value={hp} max={maxHp} />
          <Meter label="Actions" value={actionCount} max={Math.max(budget, actionCount, 1)} text={`${actionCount} / ${budget}`} />
        </aside>}
      </div>
      <div className="hud-bar">
        <select aria-label="Active unit" value={actorId} onChange={event => { select(event.target.value); setTarget(''); }}>
          {units.map(unit => <option key={unit.id} value={unit.id}>{unit.profileSnapshot.name}{numbers[unit.id] == null ? '' : ` ${numbers[unit.id]}`} / {teamName(unit.teamId)}</option>)}
        </select>
        <Action disabled={!!moveReason} title={moveReason || undefined} onClick={() => spatial.arm(!spatial.armed)}>{spatial.armed ? 'Cancel move' : 'Move'}</Action>
        <Action disabled={!!moveReason || !spatial.preview?.legal} title={moveReason || (spatial.preview && !spatial.preview.legal ? spatial.preview.errors.join(' ') : 'Pick a destination on the board first.')} onClick={() => { const point = spatial.destination ?? destination; dispatch({ type: 'move', actorId, destination: point }); spatial.clear(); }}>Confirm</Action>
        <Action disabled={rangedOff} title={attackReason || undefined} onClick={() => areaTarget && dispatch({ type: 'attack', actorId, targetId: areaTarget.id, mode: 'ranged', weaponId: weapon || undefined, manualRolls: undefined })}>Ranged attack <small className="ap-cost" aria-hidden="true">{actionCost(active.rules, 'ranged')} AP</small></Action>
        <Action disabled={!canAct || !areaTarget || !affordable('melee')} title={blocked('melee') || (!areaTarget ? 'Choose an enemy first.' : undefined)} onClick={() => areaTarget && dispatch({ type: 'attack', actorId, targetId: areaTarget.id, mode: 'melee', weaponId: weapon || undefined, manualRolls: undefined })}>Melee attack <small className="ap-cost" aria-hidden="true">{actionCost(active.rules, 'melee')} AP</small></Action>
        {(active.rules.objectiveId || active.phase2) && <Action disabled={!canAct || !affordable('capture')} title={blocked('capture') || undefined} onClick={() => dispatch({ type: 'capture', actorId })}>Capture <small className="ap-cost" aria-hidden="true">{actionCost(active.rules, 'capture')} AP</small></Action>}
        <button type="button" className="action" onClick={() => jump('objectives', true)}>Actions</button>
        {reason && <p className="hud-reason" id="action-reason" data-testid="action-reason">{reason}</p>}
        <Action className="primary hud-end" disabled={busy || !!active.reaction || active.status !== 'playing' || (turnMode !== 'team' && !activationIds.length && activationCandidatesList.length > 0)} title={blocked() || undefined} onClick={() => dispatch({ type: 'endTurn' })}>{turnMode === 'team' ? 'End turn' : 'End activation'}</Action>
      </div>
      <Dialog open={confirm !== null} title={confirm === 'end' ? 'End this battle now?' : 'Reset this scenario?'} onClose={() => setConfirm(null)} footer={<><Button className="hud-danger-fill" onClick={runConfirm}>{confirm === 'end' ? 'End battle' : 'Reset scenario'}</Button><Button onClick={() => setConfirm(null)}>Keep playing</Button></>}>
        <p>{confirm === 'end' ? (active.phase2 ? 'Scores are final.' : 'The battle is saved, then you leave the table.') : 'The board returns to the saved snapshot.'}</p>
      </Dialog>
    </section>
  );
}
