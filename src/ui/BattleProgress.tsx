import {useBattle} from '../state/battle';
import {useCombat} from '../state/combat';
import {useSettlementsBattle} from '../state/settlementsBattle';

/** Read-only progress stays outside the long roster/configuration scroll area. */
export default function BattleProgress() {
  const {active,interactionLocked,setup}=useBattle();
  const runtime=useCombat(s=>s.runtime);
  const settlementsFinished=useSettlementsBattle(s=>s.runtime?.phase==='finished');
  const reserve=setup?.units.filter(unit=>!unit.position).length ?? 0;
  const stage=!active?0:interactionLocked?3:reserve?1:2;
  const labels=['Choose teams','Deploy units','Review rules','Live battle'];
  const detail=!active?'Select teams below to begin.':interactionLocked?
    runtime?.status==='paused'?'Battle paused':runtime?.status==='finished'||settlementsFinished?'Battle finished':'Battle in progress':
    reserve?`${reserve} units in reserve`:'All units placed · review readiness before starting';

  return <div className="battle-progress" aria-label="Battle progress">
    {!active&&<ol>{labels.map((label,index)=><li key={label} aria-current={stage===index?'step':undefined}>
      <span aria-hidden="true">{index<stage?'✓':index+1}</span> {label}
    </li>)}</ol>}
    <p role="status">{detail}{interactionLocked&&runtime&&` / Round ${runtime.round} / ${runtime.setup.content.teams.find(team=>team.id===runtime.teamOrder[runtime.turnIndex])?.name??runtime.teamOrder[runtime.turnIndex]}`}</p>
  </div>;
}
