import type {BattleRuntime} from '../simulation/battleRuntimeTypes';
import {scenarioCheckModifier, scenarioEffects} from '../simulation/scenarioTerrain';

export default function TerrainEnvironmentControls({runtime}:{runtime:BattleRuntime}) {
  const phase=runtime.phase2;if(!phase)return null;
  const config=phase.configuration,effects=scenarioEffects(runtime);
  if(!config.environment.length&&!config.hazards.length&&!config.terrainLinks.length)return null;
  return <section aria-label="Terrain and environment">
    <div className="section-label">TERRAIN / ENVIRONMENT</div>
    {!!config.environment.length&&<>
      <p className="hint">Movement surcharge: {effects.movementCostAdd} per inch. Sight range: ×{effects.sightRangeMultiplier}. Check modifier: {scenarioCheckModifier(runtime)}.</p>
      {config.environment.map(effect=>{const live=phase.environment[effect.id];return <p className="hint" key={effect.id}>{effect.name}: {live.enabled?'active':'inactive'} · {live.remaining??'unlimited'} interval(s) remaining · {effect.boundary}</p>;})}
    </>}
    {!!config.hazards.length&&<details><summary>Hazard zones / {config.hazards.length}</summary>{config.hazards.map(hazard=><p className="hint" key={hazard.id}>{hazard.name}: {phase.hazardEnabled[hazard.id]?'enabled':'disabled'} · {hazard.trigger} · damage {hazard.damage} · movement +{hazard.movementCost}/inch{hazard.statusId&&` · status ${hazard.statusId}`} · {hazard.stacking} priority {hazard.priority}</p>)}</details>}
    {!!config.terrainLinks.length&&<details><summary>Terrain links / {config.terrainLinks.length}</summary>{config.terrainLinks.map(link=><p className="hint" key={link.id}>{link.name}: {link.trigger} · {link.cost??0} AP · uses {phase.linkUses?.[link.id]??phase.terrain[`link:${link.id}`]?.durability??0}/{link.uses??'unlimited'}{link.requiredTags?.length?` · requires ${link.requiredTags.join(', ')}`:''}</p>)}</details>}
  </section>;
}
