import RecoveryEditor from './RecoveryEditor';
import ResourceEditor from './ResourceEditor';
import {returnToBoardEditor} from './BattleExit';
import ReactionEditor from './ReactionEditor';
import ReactionWindow from './ReactionWindow';
import InitiativeEditor from './InitiativeEditor';
import InitiativeQueue from './InitiativeQueue';
import ActionEconomyEditor,{actionLabels} from './ActionEconomyEditor';
import {actionCost,canAffordAction,grantedBudget} from '../simulation/battleActionEconomy';
import { useEffect, useRef, useState } from "react";
import { Download, Flag, Pause, Play, Save, Upload, Undo2 } from "lucide-react";
import { Action, NumberField, TextField } from "./Controls";
import { useBattle } from "../state/battle";
import { useCombat } from "../state/combat";
import { useSpatial } from "../state/spatial";
import { defaultBattleRules } from "../simulation/battleRuntime";
import {
  activationCandidates,
  canUnitAct,
} from "../simulation/battleActivations";
import { type Mechanic } from "../simulation/mechanics";
import { readRecords } from "../simulation/storage";
import type {
  BattleAction,
  BattleRules,
  BattleRuntime,
} from "../simulation/battleRuntimeTypes";
import type { UnitPosition } from "../simulation/deployment";

import MilestoneAuthoring from './MilestoneAuthoring';
import MilestonePlay,{areaOutline} from './MilestonePlay';
import Phase2BattleControls from './Phase2BattleControls';
import {defaultMilestoneConfiguration,parseMilestoneConfiguration,type MilestoneConfiguration} from '../simulation/milestoneDefinitions';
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
  const [rules, setRules] = useState<BattleRules | null>(() =>
      setup ? defaultBattleRules(setup) : null,
    ),
    [setupId, setSetupId] = useState(""),
    [seed, setSeed] = useState(1),
    [manual, setManual] = useState(""),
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
    [roundLimit, setRoundLimit] = useState(6),
    [mechanics, setMechanics] = useState<Mechanic[]>([]),
    [attackId, setAttackId] = useState(""),
    [hackId, setHackId] = useState(""),
    [demoMode, setDemoMode] = useState<
      "team" | "alternating-unit" | "alternating-squad"
    >("team"),
    [error, setError] = useState(""),

    [milestoneConfig,setMilestoneConfig]=useState<MilestoneConfiguration|null>(null),

    [milestoneEditor,setMilestoneEditor]=useState(false),
    fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!setup) return;
    if (setupId !== setup.id) {
      const defaults=defaultBattleRules(setup);

      setRules(defaults);

      try{const saved=localStorage.getItem('nexus.manual-mechanics.v1');setMilestoneConfig(saved?parseMilestoneConfiguration(saved):defaultMilestoneConfiguration(setup,defaults.attack,defaults.hacking));}catch{setMilestoneConfig(defaultMilestoneConfiguration(setup,defaults.attack,defaults.hacking));}
      setSetupId(setup.id);
      setAttackId("");
      setHackId("");
    }
    const first = setup.units.find((u) => u.position);
    if (first && !selectedId) select(first.id);
  }, [setup, setupId, selectedId, select]);
  useEffect(() => {
    let live = true;
    readRecords<Mechanic>("mechanics")
      .then((value) => {
        if (live) setMechanics(value);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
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
        "manualRolls" in action ? parseRolls(manual) : undefined;
      void combat.dispatch({
        ...action,
        ...("manualRolls" in action ? { manualRolls } : {}),
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Invalid action input.");
    }
  };
  const importBattle = async (file: File) => {
    setError("");
    try {
      if (file.size > 10000000) throw Error("Choose a battle under 10 MB.");
      if (!combat.importBattle(await file.text()))
        throw Error("That battle file could not be loaded.");
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "That battle file could not be loaded.",
      );
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };
  const entry = (
    <>
      <Action
        className="full"
        disabled={busy}
        onClick={() => combat.loadSaved()}
      >
        <Save size={14} />
        Load saved battle
      </Action>
      <div className="field-grid">
        <Field label="Demo turn structure">
          <select
            aria-label="Demo turn structure"
            value={demoMode}
            onChange={(e) => setDemoMode(e.target.value as typeof demoMode)}
          >
            <option value="team">Whole team</option>
            <option value="alternating-unit">Alternating units</option>
            <option value="alternating-squad">Alternating squads</option>
          </select>
        </Field>
        <Action disabled={busy} onClick={() => combat.demo(demoMode)}>
          <Flag size={14} />
          Run demo battle
        </Action>
      </div>
      <Action
        className="full"
        disabled={busy}
        onClick={() => fileRef.current?.click()}
      >
        <Upload size={14} />
        Import battle
      </Action>
      <input
        ref={fileRef}
        className="sr-only"
        type="file"
        accept=".json,application/json"
        aria-label="Import battle"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void importBattle(f);
        }}
      />
    </>
  );

  if (runtime && !battleActive)
    return (
      <section
        className="mechanic-result combat-panel"
        aria-label="Resume battle"
      >
        <div className="section-label">SAVED BATTLE READY</div>
        <p className="hint">
          Round {runtime.round} / {runtime.status} / seed {runtime.seed}
        </p>
        <Action
          className="primary full"
          disabled={busy}
          onClick={() => combat.resume()}
        >
          <Play size={14} />
          Resume battle
        </Action>
        {entry}
        {(message || error) && (
          <p
            className={error ? "hazard-note" : "hint"}
            role={error ? "alert" : "status"}
          >
            {error || message}
          </p>
        )}
      </section>
    );
  if (!active) {
    if (!setup)
      return (
        <section
          className="mechanic-result combat-panel"
          aria-label="Battle start"
        >
          <div className="section-label">BATTLE</div>
          <p className="hint">Load, import, or run the demonstration battle.</p>
          {entry}
          {(message || error) && (
            <p
              className={error ? "hazard-note" : "hint"}
              role={error ? "alert" : "status"}
            >
              {error || message}
            </p>
          )}
        </section>
      );
    const configured = rules ?? defaultBattleRules(setup),
      stats = setup.content.stats;
    return (
      <section
        className="mechanic-result combat-panel"
        aria-label="Battle start"
      >
        <div className="section-label">BATTLE CONFIGURATION</div>
        <div className="field-grid">
          <Field label="Health stat">
            <select
              aria-label="Health stat"
              value={configured.healthStatId}
              onChange={(e) =>
                setRules({ ...configured, healthStatId: e.target.value })
              }
            >
              <option value="">Choose health stat</option>
              {stats.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Armor stat">
            <select
              aria-label="Armor stat"
              value={configured.armorStatId ?? ""}
              onChange={(e) =>
                setRules({ ...configured, armorStatId: e.target.value || null })
              }
            >
              <option value="">No armor stat</option>
              {stats.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Movement stat">
            <select
              aria-label="Movement stat"
              value={configured.movementStatId ?? ""}
              onChange={(e) =>
                setRules({
                  ...configured,
                  movementStatId: e.target.value || null,
                })
              }
            >
              <option value="">No movement stat</option>
              {stats.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Turn structure">
            <select
              aria-label="Turn structure"
              value={configured.turnMode ?? "team"}
              onChange={(e) =>
                setRules({
                  ...configured,
                  turnMode: e.target.value as NonNullable<
                    BattleRules["turnMode"]
                  >,
                })
              }
            >
              <option value="team">Whole team</option>
              <option value="alternating-unit">Alternating units</option>
              <option value="alternating-squad">Alternating squads</option>
              <option value="initiative-unit">Initiative units</option>
            </select>
          </Field>
          {configured.turnMode==='initiative-unit'&&<InitiativeEditor key={setup.id} rules={configured} stats={stats} onSave={setRules}/>}
          <ReactionEditor rules={configured} onSave={setRules}/>
          <RecoveryEditor key={`recovery:${setup.id}`} rules={configured} stats={setup.content.stats} onSave={setRules}/>
          <ResourceEditor key={`resources:${setup.id}`} rules={configured} stats={setup.content.stats} onSave={setRules}/>
          <ActionEconomyEditor key={setup.id} rules={configured} stats={setup.content.stats} onSave={setRules}/>

          <div className="section-label">GAME SYSTEM PACKAGE</div>

          <div className="property-line"><span>System</span><b>{milestoneConfig?.name??'Loading'}</b></div>

          <div className="property-line"><span>Definitions</span><b>{milestoneConfig?`${milestoneConfig.system.actions.length} actions / ${milestoneConfig.system.statuses.length} statuses`:'—'}</b></div>

          <Action className="full" disabled={!milestoneConfig} onClick={()=>setMilestoneEditor(true)}>Author actions, effects and advanced rules</Action>

          {milestoneEditor&&milestoneConfig&&<MilestoneAuthoring value={milestoneConfig} onChange={next=>{setMilestoneConfig(next);localStorage.setItem('nexus.manual-mechanics.v1',JSON.stringify(next));setRules(current=>current?{...current,milestone:next,phase2:next.phase2}:current);}} onClose={()=>setMilestoneEditor(false)}/>}
          <NumberField
            label="Move allowance"
            value={configured.moveAllowance}
            min={0}
            max={1000}
            step={0.25}
            onChange={(v) => setRules({ ...configured, moveAllowance: v })}
          />
          <NumberField
            label="Ranged range"
            value={configured.rangedRange}
            min={0}
            max={1000}
            step={0.25}
            onChange={(v) => setRules({ ...configured, rangedRange: v })}
          />
          <NumberField
            label="Melee range"
            value={configured.meleeRange}
            min={0}
            max={100}
            step={0.25}
            onChange={(v) => setRules({ ...configured, meleeRange: v })}
          />
          <NumberField
            label="Interaction range"
            value={configured.interactionRange}
            min={0}
            max={1000}
            step={0.25}
            onChange={(v) => setRules({ ...configured, interactionRange: v })}
          />
          <NumberField
            label="Damage"
            value={configured.damage}
            min={0}
            max={1000}
            onChange={(v) => setRules({ ...configured, damage: v })}
          />
          <NumberField
            label="Dangerous terrain damage"
            value={configured.dangerousDamage ?? 0}
            min={0}
            max={1000}
            onChange={(v) => setRules({ ...configured, dangerousDamage: v })}
          />
          <NumberField
            label="Penetration"
            value={configured.penetration}
            min={0}
            max={1000}
            onChange={(v) => setRules({ ...configured, penetration: v })}
          />
          <NumberField
            label="Round limit"
            value={roundLimit}
            min={1}
            max={1000}
            onChange={setRoundLimit}
          />
        </div>
        <details>
          <summary>Checks and objective</summary>
          <Field label="Attack mechanic">
            <select
              aria-label="Attack mechanic"
              value={attackId}
              onChange={(e) => {
                setAttackId(e.target.value);
                const m = mechanics.find((x) => x.id === e.target.value);
                setRules({
                  ...configured,
                  attack: m ?? defaultBattleRules(setup).attack,
                });
              }}
            >
              <option value="">Use default attack</option>
              {mechanics.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Hacking mechanic">
            <select
              aria-label="Hacking mechanic"
              value={hackId}
              onChange={(e) => {
                setHackId(e.target.value);
                const m = mechanics.find((x) => x.id === e.target.value);
                setRules({
                  ...configured,
                  hacking: m ?? defaultBattleRules(setup).hacking,
                });
              }}
            >
              <option value="">Use default hack</option>
              {mechanics.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Objective">
            <select
              aria-label="Objective"
              value={configured.objectiveId ?? ""}
              onChange={(e) =>
                setRules({ ...configured, objectiveId: e.target.value || null })
              }
            >
              <option value="">No objective selected</option>
              {setup.board.markers
                .filter((m) => m.type === "objective")
                .map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
            </select>
          </Field>
          <NumberField
            label="Points to win"
            value={configured.objectivePoints}
            min={1}
            max={1000}
            onChange={(v) => setRules({ ...configured, objectivePoints: v })}
          />
        </details>
        <NumberField
          label="Seed"
          value={seed}
          min={0}
          max={2147483647}
          onChange={setSeed}
        />
        <div className="field-grid">
          <Action
            className="primary"
            disabled={busy || !setup.units.length || !configured.healthStatId || (configured.turnMode==='initiative-unit'&&!stats.some(s=>s.id===configured.initiativeStatId))}
            onClick={() => combat.start({ ...configured, roundLimit, ...(milestoneConfig?{milestone:milestoneConfig,phase2:milestoneConfig.phase2}:{}) }, seed)}
          >
            <Play size={14} />
            Start battle
          </Action>
          {entry}
        </div>
        {(message || error) && (
          <p
            className={error ? "hazard-note" : "hint"}
            role={error ? "alert" : "status"}
          >
            {error || message}
          </p>
        )}
      </section>
    );
  }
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
      <div className="combat-readouts">
        <div className="property-line">
          <span>TURN</span>
          <b>{currentTeam ? teamName(currentTeam) : " - "}</b>
        </div>
        <div className="property-line">
          <span>STATUS</span>
          <b>{active.status.toUpperCase()}</b>
        </div>
        <div className="property-line">
          <span>SCORES</span>
          <b>
            {Object.entries(active.scores)
              .map(([k, v]) => `${teamName(k)}: ${v}`)
              .join(" / ") || " - "}
          </b>
        </div>
      </div>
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
      <details>
        <summary>Full event log / {active.events.length}</summary>
        {active.events.map((e) => (
          <div key={e.seq}>
            <p className="hint">
              Round {e.round} / {e.summary}
            </p>
            {e.details.map((x, i) => (
              <p className="hint" key={i}>
                {x}
              </p>
            ))}
          </div>
        ))}
      </details>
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
      <Action className="full" disabled={busy} onClick={returnToBoardEditor}>
        <Undo2 size={14} />
        Return to editor
      </Action>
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


