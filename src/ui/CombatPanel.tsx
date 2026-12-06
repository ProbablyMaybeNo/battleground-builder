import AutomatedPlayerControls from './AutomatedPlayerControls';
import PortableBattleControls from './PortableBattleControls';
import { DemoBattle, ImportBattle, SavedBattleActions } from './battle/BattleFiles';
import BattleEventLog from './BattleEventLog';

import ReactionWindow from './ReactionWindow';
import InitiativeQueue from './InitiativeQueue';
import {actionLabels} from './ActionEconomyEditor';
import {actionCost,canAffordAction,grantedBudget} from '../simulation/battleActionEconomy';
import { useEffect, useState } from "react";
import { Download, Pause, Play, Save } from "lucide-react";
import { Action, NumberField, TextField } from "./Controls";
import { useBattle } from "../state/battle";
import { useCombat } from "../state/combat";
import { useSpatial } from "../state/spatial";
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
  useEffect(() => {
    const first = setup?.units.find((u) => u.position);
    if (runtime && battleActive && first && !selectedId) select(first.id);
  }, [setup, selectedId, select, runtime, battleActive]);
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
    `${unit.profileSnapshot.name} #${units.indexOf(unit) + 1} / ${teamName(unit.teamId)}`;
  const affordable = (key:keyof typeof actionLabels) => !!active && canAffordAction(active,actorId,key);
  const targets = units.filter(
      (u) => u.id !== actorId && u.position && u.teamId !== actorTeam,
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
    areaTarget=activeSetup?.units.find(unit=>unit.id===target),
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
  return (
    <section
      className="mechanic-result combat-panel"
      aria-label="Combat controls"
    >
      <div className="section-label">BATTLE / ROUND {active.round}</div>
      {active.reaction&&<ReactionWindow key={`${active.reaction.triggerActorId}:${active.reaction.index}:${active.checkIndex}`} runtime={active} busy={busy} onAction={action=>{setError('');void combat.dispatch(action);}}/>}
      {finished && (
        <p className="battle-outcome" role="status">
          {active.winner
            ? `Winner: ${active.setup.content.teams.find((t) => t.id === active.winner)?.name ?? active.winner}`
            : "Battle finished in a draw."}
        </p>
      )}
      <div className="live-status"><span>{currentTeam ? teamName(currentTeam) : 'No active team'}</span><span>{active.status}</span></div>
      <details className="live-status-details"><summary>Scores &amp; turn mode</summary><div className="property-line"><span>Scores</span><b>{Object.entries(active.scores).map(([id,score])=>`${teamName(id)}: ${score}`).join(' / ')}</b></div>
      <div className="combat-readouts">
        <div className="property-line">
          <span>MODE</span>
          <b>
            {turnMode === "team"
              ? "WHOLE TEAM"
              : turnMode === "alternating-unit"
                ? "ALTERNATING UNITS"
                : turnMode === "initiative-unit" ? "INITIATIVE UNITS" : "ALTERNATING SQUADS"}
          </b>
        </div>


      {turnMode !== "team" && (
          <div className="property-line">
            <span>ACTIVE GROUP</span>
            <b>
              {activationUnits.length
                ? activationUnits.map(unitLabel).join(", ")
                : "None"}
            </b>
          </div>
        )}
      </div>
      </details>
      {turnMode !== "team" && (
        <>
          <p className="hint">
            Completed {activationCompleted.length} / Waiting {activationRemaining}
          </p>
          <details>
            <summary>Activation rules</summary>
            <p className="hint">{turnMode==='initiative-unit'?'Select the next unit in the initiative queue, then activate it. Scores are fixed for this round and recalculated next round. ':'Choose a model from the current team, then activate it. '}{turnMode === 'alternating-squad' ? 'All living members of its squad activate together; unassigned models act alone. ' : ''}End activation forfeits unused actions. Exhausted teams are skipped. A new round starts after every surviving model has finished.</p>
            <p className="hint">Status duration decreases once when its team finishes all activations for the round. Objective capture is limited to once per activation.</p>
          </details>
          {!activationIds.length && (
            <div className="field-grid">
              {turnMode !== "alternating-squad" ? (
                <Action
                  disabled={
                    busy || !!active.reaction || active.status !== "playing" || !selectedCandidate
                  }
                  onClick={() =>
                    dispatch({ type: "activate", actorId: selectedCandidate })
                  }
                >
                  Activate unit
                </Action>
              ) : (
                <Action
                  disabled={
                    busy || !!active.reaction || active.status !== "playing" || !selectedCandidate
                  }
                  onClick={() =>
                    dispatch({ type: "activate", actorId: selectedCandidate })
                  }
                >
                  Activate squad
                </Action>
              )}
              {!selectedCandidate && (
                <p className="hint">
                  {turnMode==='initiative-unit'?'Select the next unit from the initiative queue below.':'Select an eligible unit from the current team.'}
                </p>
              )}
            </div>
          )}
        </>
      )}
      {turnMode==='initiative-unit'&&<InitiativeQueue runtime={active} busy={busy} onSelect={select}/>}
      <Field label="Active unit">
        <select
          aria-label="Active unit"
          value={actorId}
          onChange={(e) => {
            select(e.target.value);
            setTarget("");
          }}
        >
          {units.map((u) => (
            <option key={u.id} value={u.id}>
              {u.profileSnapshot.name} #{units.indexOf(u) + 1} /{" "}
              {teamName(u.teamId)}
            </option>
          ))}
        </select>
      </Field>
      {current && (
        <>
          <p className="hint">
            {current.profileSnapshot.name}
            {active.eliminated.includes(actorId) ? " / ELIMINATED" : ""} / HP{" "}
            {current.stats[active.rules.healthStatId] ?? " - "} / actions{" "}
            {actionCount}/{grantedBudget(active,actorId)} AP
          </p>
          {(Object.values(active.rules.resourceCosts??{}).flat().length>0||!!active.rules.resourceRecovery?.length)&&<section aria-label="Unit resources"><div className="section-label">RESOURCES</div>{[...new Set([...Object.values(active.rules.resourceCosts??{}).flat().map(c=>c.statId),...(active.rules.resourceRecovery??[]).map(r=>r.statId)])].map(id=><div className="property-line" key={id}><span>{active.setup.content.stats.find(s=>s.id===id)?.name??id}</span><b>{current.stats[id]??0}</b></div>)}{active.rules.resourceRecovery?.length?<p className="hint">New round: {active.rules.resourceRecovery.map(r=>`${active.setup.content.stats.find(s=>s.id===r.statId)?.name??r.statId} +${r.amount} (cap ${r.cap})`).join(" · ")}</p>:null}</section>}
          <details className="action-cost-readout"><summary>Action costs · {actionCount} AP available</summary>
            <table className="compact-table"><thead><tr><th>Action</th><th>AP</th><th>Resources</th><th>Budget</th></tr></thead><tbody>{Object.entries(actionLabels).map(([key,label])=><tr key={key}><td>{label}</td><td>{actionCost(active.rules,key as keyof typeof actionLabels)}</td><td>{active.rules.resourceCosts?.[key as keyof typeof actionLabels]?.map(c=>`${c.amount} ${active.setup.content.stats.find(s=>s.id===c.statId)?.name??c.statId}`).join(', ')||'None'}</td><td>{affordable(key as keyof typeof actionLabels)?'Affordable':'Insufficient AP/resources'}</td></tr>)}</tbody></table>
            <p className="hint">Costs are per attempt. Range, target and turn rules also apply. End the turn or activation if no affordable action remains.</p>
          </details>
          {Object.entries(active.statuses?.[actorId] ?? {}).map(
            ([name, value]) => (
              <p className="hint" key={name}>
                {name}: {value.value} /{" "}
                {value.remaining === null
                  ? "ongoing"
                  : `${value.remaining} ${turnMode === "team" ? "own turns" : "own team rounds"}`}
              </p>
            ),
          )}
          <div className="field-grid">
            <Field label="Target">
              <select
                aria-label="Target"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
              >
                <option value="">Choose enemy</option>
                {targets.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.profileSnapshot.name} #{units.indexOf(u) + 1} /{" "}
                    {teamName(u.teamId)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Weapon">
              <select
                aria-label="Weapon"
                value={weapon}
                onChange={(e) => setWeapon(e.target.value)}
              >
                <option value="">Default weapon</option>
                {weapons.map((w, i) => (
                  <option key={`${w.equipmentId}-${i}`} value={w.equipmentId}>
                    {
                      activeSetup?.content.equipment?.find(
                        (e) => e.id === w.equipmentId,
                      )?.name
                    }{" "}
                    x {w.quantity}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className="field-grid">
            {legacyAreaPreview&&legacyAreaRule&&<section className={legacyAreaPreview.legal?'preview-note':'hazard-note'} aria-label="Legacy area weapon preview"><b>{legacyAreaRule.shape.toUpperCase()} WEAPON TEMPLATE</b><p>{legacyAreaPreview.legal?`Affected: ${legacyAreaPreview.targets.map(entry=>active.setup.units.find(unit=>unit.id===entry.unitId)?.profileSnapshot.name??entry.unitId).join(', ')}`:legacyAreaPreview.errors.join(' ')}</p><Action disabled={!legacyAreaPreview.legal} onClick={()=>useSpatial.setState({authoredArea:{outline:areaOutline(legacyAreaPreview,legacyAreaRule),targetIds:legacyAreaPreview.targets.map(entry=>entry.unitId)},preview:null,destination:null})}>Show weapon template on board</Action></section>}
            <Action
              disabled={!canAct || !target || !affordable('ranged') || !!legacyAreaPreview&&!legacyAreaPreview.legal}
              onClick={() =>
                dispatch({
                  type: "attack",
                  actorId,
                  targetId: target,
                  mode: "ranged",
                  weaponId: weapon || undefined,
                  manualRolls: undefined,
                })
              }
            >
              Ranged attack <small className="ap-cost" aria-hidden="true">{actionCost(active.rules,'ranged')} AP</small>
            </Action>
            <Action
              disabled={!canAct || !target || !affordable('melee')}
              onClick={() =>
                dispatch({
                  type: "attack",
                  actorId,
                  targetId: target,
                  mode: "melee",
                  weaponId: weapon || undefined,
                  manualRolls: undefined,
                })
              }
            >
              Melee attack <small className="ap-cost" aria-hidden="true">{actionCost(active.rules,'melee')} AP</small>
            </Action>
          </div>
          <details>
            <summary>Manual dice entry</summary>
            <TextField label="Rolls" value={manual} onChange={setManual} />
            <p className="hint">Blank uses the seeded resolver.</p>
          </details>
          <details open>
            <summary>Movement</summary>
            <div className="field-grid">
              {(["x", "y", "z"] as const).map((a) => (
                <NumberField
                  key={a}
                  label={`Destination ${a.toUpperCase()}`}
                  value={destination[a]}
                  min={0}
                  max={300}
                  step={0.25}
                  onChange={(v) => setDestination({ ...destination, [a]: v })}
                />
              ))}
            </div>
            <div className="field-grid">
              <Action
                disabled={!canAct || !affordable('move')}
                onClick={() => spatial.arm(!spatial.armed)}
              >
                {spatial.armed ? "Cancel board pick" : "Pick on board"}
              </Action>
              <Action
                disabled={!canAct || !affordable('move')}
                onClick={() => spatial.previewAt(destination)}
              >
                Preview move
              </Action>
              <Action
                className="primary"
                disabled={!canAct || !affordable('move') || !spatial.preview?.legal}
                onClick={() => {
                  const p = spatial.destination ?? destination;
                  dispatch({ type: "move", actorId, destination: p });
                  spatial.clear();
                }}
              >
                Commit move <small className="ap-cost" aria-hidden="true">{actionCost(active.rules,'move')} AP</small>
              </Action>
            </div>
          </details>
          <p className="hint">
            {spatial.preview
              ? `${spatial.preview.legal ? "Legal path" : "Blocked path"} / cost ${spatial.preview.cost.toFixed(2)} / ${spatial.preview.errors.join(" ")}`
              : spatial.message}
          </p>
          <details>
            <summary>Terrain and objective</summary>
            <Field label="Terrain">
              <select
                aria-label="Terrain"
                value={terrain}
                onChange={(e) => {
                  setTerrain(e.target.value);
                  const item = interactables.find(
                    (x) => x.id === e.target.value,
                  );
                  setTerrainOp(item?.type === "doorway" ? "open" : "use");
                }}
              >
                <option value="">Choose terrain</option>
                {interactables.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name} / {e.type}
                  </option>
                ))}
              </select>
            </Field>
            {chosenEntity?.type === "doorway" && (
              <Field label="Door operation">
                <select
                  aria-label="Door operation"
                  value={terrainOp}
                  onChange={(e) =>
                    setTerrainOp(e.target.value as typeof terrainOp)
                  }
                >
                  {(["open", "close", "unlock", "lock"] as const).map((x) => (
                    <option key={x} value={x}>
                      {x}
                    </option>
                  ))}
                </select>
              </Field>
            )}
            <div className="field-grid">
              <Action
                disabled={!canAct || !terrain || !affordable('hack')}
                onClick={() =>
                  dispatch({
                    type: "hack",
                    actorId,
                    terrainId: terrain,
                    manualRolls: undefined,
                  })
                }
              >
                Hack <small className="ap-cost" aria-hidden="true">{actionCost(active.rules,'hack')} AP</small>
              </Action>
              <Action
                disabled={!canAct || !terrain || !affordable('interact')}
                onClick={() =>
                  dispatch({
                    type: "interact",
                    actorId,
                    terrainId: terrain,
                    operation:
                      chosenEntity?.type === "doorway" ? terrainOp : "use",
                  })
                }
              >
                Interact <small className="ap-cost" aria-hidden="true">{actionCost(active.rules,'interact')} AP</small>
              </Action>
              <Action
                disabled={!canAct || !affordable('capture')}
                onClick={() => dispatch({ type: "capture", actorId })}
              >
                Capture <small className="ap-cost" aria-hidden="true">{actionCost(active.rules,'capture')} AP</small>
              </Action>
              <Action
                disabled={!canAct || !terrain || !affordable('demolish')}
                onClick={() =>
                  dispatch({ type: "demolish", actorId, terrainId: terrain })
                }
              >
                Damage terrain <small className="ap-cost" aria-hidden="true">{actionCost(active.rules,'demolish')} AP</small>
              </Action>
            </div>
          </details>
        </>
      )}
      {active.milestone&&current&&<MilestonePlay runtime={active} actorId={actorId} targetId={target} destination={destination} busy={busy} dispatch={dispatch}/>} 
      <AutomatedPlayerControls />
      {active.phase2&&<Phase2BattleControls runtime={active} actorId={actorId} busy={busy} dispatch={dispatch}/>}

      {last && (
        <details open>
          <summary>Latest event / {last.summary}</summary>
          {last.details.map((x, i) => (
            <p className="hint" key={i}>
              {x}
            </p>
          ))}
        </details>
      )}
      <BattleEventLog key={active.id} battleId={active.id} events={active.events}/>
      <div className="field-grid">
        <Action
          disabled={busy || !!active.reaction || active.status !== "playing" || (turnMode !== "team" && !activationIds.length && activationCandidatesList.length > 0)}
          onClick={() => dispatch({ type: "endTurn" })}
        >
          {turnMode === "team" ? "End turn" : "End activation"}
        </Action>
        {pauseOrResume}
        <Action disabled={busy} onClick={() => combat.save()}>
          <Save size={14} />
          Save
        </Action>
      </div>
      <div className="field-grid">
        <Action
          disabled={busy}
          onClick={() => {
            const url = URL.createObjectURL(
              new Blob([JSON.stringify(active)], { type: "application/json" }),
            );
            const a = document.createElement("a");
            a.href = url;
            a.download = "nexus-battle.json";
            a.click();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
          }}
        >
          <Download size={14} />
          Export
        </Action>
      </div>
      <details>
        <summary>Battle files and examples</summary>
        {entry}
      </details>

      {(message || error || finished) && (
        <p
          className={error ? "hazard-note" : "hint"}
          role={error ? "alert" : "status"}
        >
          {error ||
            message ||
            (active.winner
              ? `Winner: ${active.winner}`
              : "Battle finished in a draw.")}
        </p>
      )}
    </section>
  );
}


