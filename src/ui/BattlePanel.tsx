/** The in-battle controls. Battle home, setup and the Load page live in `battle/`. */
import CombatPanel from './CombatPanel';
import SettlementsBattlePanel from './SettlementsBattlePanel';
import { useBattle } from '../state/battle';
import { useCombat } from '../state/combat';
import { useSettlementsBattle } from '../state/settlementsBattle';

export default function BattlePanel() {
  const locked = useBattle(s => s.active && s.interactionLocked);
  const runtime = useCombat(s => s.runtime);
  const settlements = useSettlementsBattle(s => s.runtime);
  if (!locked) return null;
  if (settlements) return <SettlementsBattlePanel battle={settlements} />;
  return runtime ? <CombatPanel key={runtime.id} /> : null;
}
